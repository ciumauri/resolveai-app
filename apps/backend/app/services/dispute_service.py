"""Serviço de chamados (disputas) — Pedido ≠ Chamado.

Pedido = ServiceOrder (transação paga).
Chamado = ServiceDispute (problema aberto pelo cliente; trava repasse até D7).
"""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.service_dispute import (
    DisputeResolution,
    DisputeStatus,
    ServiceDispute,
    default_deadline,
)
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_request import ServiceRequest
from app.models.user import User, UserRole
from app.models.wallet import TransactionType, Wallet, WalletTransaction
from app.services.ledger_service import release_order_ledger


HOLD_REASONS = (
    "PROVIDER_EARNING_HOLD",
    "MANAGER_COMMISSION_HOLD",
    "REFERRAL_COMMISSION_HOLD",
)


def has_open_dispute(db: Session, order_id: UUID) -> bool:
    return (
        db.scalar(
            select(func.count())
            .select_from(ServiceDispute)
            .where(
                ServiceDispute.service_order_id == order_id,
                ServiceDispute.status == DisputeStatus.OPEN.value,
            )
        )
        or 0
    ) > 0


def open_dispute(
    db: Session,
    *,
    user: User,
    order_id: UUID,
    reason: str,
    client_message: str | None = None,
) -> ServiceDispute:
    order = db.get(ServiceOrder, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    if order.payment_status != ServiceOrderPaymentStatus.PAID.value:
        raise HTTPException(status_code=400, detail="Só é possível abrir chamado após o pagamento")
    if user.role == UserRole.CONTRATANTE and order.contratante_id != user.id:
        raise HTTPException(status_code=403, detail="Só o contratante abre chamado neste pedido")
    if user.role not in (UserRole.CONTRATANTE, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Sem permissão para abrir chamado")
    if has_open_dispute(db, order.id):
        raise HTTPException(status_code=400, detail="Já existe um chamado aberto neste pedido")

    reason_clean = (reason or "").strip()
    if len(reason_clean) < 3:
        raise HTTPException(status_code=400, detail="Informe o motivo do chamado")

    held = (
        Decimal(str(order.provider_net or 0))
        + Decimal(str(getattr(order, "manager_fee", 0) or 0))
        + Decimal(str(getattr(order, "referrer_fee", 0) or 0))
    )

    dispute = ServiceDispute(
        service_order_id=order.id,
        request_id=order.request_id,
        opened_by_user_id=user.id,
        reason=reason_clean[:120],
        client_message=(client_message or "").strip() or None,
        held_amount=held.quantize(Decimal("0.01")),
        status=DisputeStatus.OPEN.value,
        deadline_at=default_deadline(),
    )
    db.add(dispute)
    db.commit()
    db.refresh(dispute)
    return dispute


def list_disputes(
    db: Session,
    *,
    status_filter: str | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[dict], int, Decimal]:
    q = select(ServiceDispute)
    count_q = select(func.count()).select_from(ServiceDispute)
    if status_filter:
        status = status_filter.strip().upper()
        q = q.where(ServiceDispute.status == status)
        count_q = count_q.where(ServiceDispute.status == status)
    total = db.scalar(count_q) or 0
    rows = db.scalars(
        q.order_by(ServiceDispute.created_at.desc()).offset(skip).limit(limit)
    ).all()

    held_open = db.scalar(
        select(func.coalesce(func.sum(ServiceDispute.held_amount), 0)).where(
            ServiceDispute.status == DisputeStatus.OPEN.value
        )
    )

    items = []
    for d in rows:
        order = db.get(ServiceOrder, d.service_order_id)
        contratante = db.get(User, order.contratante_id) if order else None
        prestador = db.get(User, order.prestador_id) if order else None
        items.append(_dispute_dict(d, order, contratante, prestador))
    return items, int(total), Decimal(str(held_open or 0)).quantize(Decimal("0.01"))


def get_dispute(db: Session, dispute_id: UUID) -> dict:
    d = db.get(ServiceDispute, dispute_id)
    if not d:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")
    order = db.get(ServiceOrder, d.service_order_id)
    contratante = db.get(User, order.contratante_id) if order else None
    prestador = db.get(User, order.prestador_id) if order else None
    return _dispute_dict(d, order, contratante, prestador)


def resolve_dispute(
    db: Session,
    *,
    dispute_id: UUID,
    resolution: str,
    admin_notes: str | None = None,
    provider_message: str | None = None,
) -> dict:
    d = db.get(ServiceDispute, dispute_id)
    if not d:
        raise HTTPException(status_code=404, detail="Chamado não encontrado")
    if d.status != DisputeStatus.OPEN.value:
        raise HTTPException(status_code=400, detail="Chamado já resolvido")

    res = resolution.strip().upper()
    if res not in (
        DisputeResolution.RELEASE_FULL.value,
        DisputeResolution.SPLIT.value,
        DisputeResolution.REFUND.value,
    ):
        raise HTTPException(status_code=400, detail="Resolução inválida")

    order = db.get(ServiceOrder, d.service_order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")

    if provider_message:
        d.provider_message = provider_message.strip()

    if res == DisputeResolution.RELEASE_FULL.value:
        release_order_ledger(db, order)
        req = db.get(ServiceRequest, order.request_id)
        if req and req.status != "DONE":
            req.status = "DONE"
    elif res == DisputeResolution.REFUND.value:
        _void_pending_holds(db, order, reason="DISPUTE_REFUND_VOID")
    elif res == DisputeResolution.SPLIT.value:
        _release_fraction(db, order, fraction=Decimal("0.5"))
        _void_pending_holds(db, order, reason="DISPUTE_SPLIT_VOID")

    d.status = DisputeStatus.RESOLVED.value
    d.resolution = res
    d.admin_notes = (admin_notes or "").strip() or None
    d.resolved_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(d)
    return get_dispute(db, d.id)


def _release_fraction(db: Session, order: ServiceOrder, *, fraction: Decimal) -> None:
    from app.services.ledger_service import _release_pending

    provider = (Decimal(str(order.provider_net or 0)) * fraction).quantize(Decimal("0.01"))
    manager = (Decimal(str(getattr(order, "manager_fee", 0) or 0)) * fraction).quantize(
        Decimal("0.01")
    )
    referrer = (Decimal(str(getattr(order, "referrer_fee", 0) or 0)) * fraction).quantize(
        Decimal("0.01")
    )

    _release_pending(
        db,
        user_id=order.prestador_id,
        amount=provider,
        reason="PROVIDER_EARNING",
        service_order_id=order.id,
    )
    if order.city_manager_user_id and manager > 0:
        _release_pending(
            db,
            user_id=order.city_manager_user_id,
            amount=manager,
            reason="MANAGER_COMMISSION",
            service_order_id=order.id,
        )
    if (
        order.referred_by_user_id
        and referrer > 0
        and order.referred_by_user_id != order.city_manager_user_id
    ):
        _release_pending(
            db,
            user_id=order.referred_by_user_id,
            amount=referrer,
            reason="REFERRAL_COMMISSION",
            service_order_id=order.id,
        )


def _void_pending_holds(db: Session, order: ServiceOrder, *, reason: str) -> None:
    """Remove o pending remanescente deste pedido (não mexe em outros pedidos)."""
    holds = db.scalars(
        select(WalletTransaction).where(
            WalletTransaction.service_order_id == order.id,
            WalletTransaction.reason.in_(HOLD_REASONS),
        )
    ).all()

    release_reasons = {
        "PROVIDER_EARNING_HOLD": "PROVIDER_EARNING",
        "MANAGER_COMMISSION_HOLD": "MANAGER_COMMISSION",
        "REFERRAL_COMMISSION_HOLD": "REFERRAL_COMMISSION",
    }

    for h in holds:
        w = db.get(Wallet, h.wallet_id)
        if not w:
            continue
        release_reason = release_reasons.get(h.reason or "")
        already = Decimal("0")
        if release_reason:
            already = Decimal(
                str(
                    db.scalar(
                        select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(
                            WalletTransaction.wallet_id == w.id,
                            WalletTransaction.service_order_id == order.id,
                            WalletTransaction.reason == release_reason,
                        )
                    )
                    or 0
                )
            )
        remaining = max(Decimal("0"), Decimal(str(h.amount)) - already)
        if remaining <= 0:
            continue
        pending = Decimal(str(w.balance_pending or 0))
        take = min(pending, remaining).quantize(Decimal("0.01"))
        if take <= 0:
            continue
        w.balance_pending = pending - take
        db.add(
            WalletTransaction(
                wallet_id=w.id,
                amount=take,
                type=TransactionType.DEBIT,
                reason=reason,
                reference_id=order.id,
                service_order_id=order.id,
            )
        )


def dispute_for_order(db: Session, order_id: UUID) -> ServiceDispute | None:
    return db.scalar(
        select(ServiceDispute)
        .where(ServiceDispute.service_order_id == order_id)
        .order_by(ServiceDispute.created_at.desc())
    )


def _dispute_dict(d: ServiceDispute, order, contratante, prestador) -> dict:
    return {
        "id": str(d.id),
        "service_order_id": str(d.service_order_id),
        "request_id": str(d.request_id),
        "reason": d.reason,
        "client_message": d.client_message,
        "provider_message": d.provider_message,
        "held_amount": str(d.held_amount),
        "status": d.status,
        "resolution": d.resolution,
        "admin_notes": d.admin_notes,
        "deadline_at": d.deadline_at.isoformat() if d.deadline_at else None,
        "created_at": d.created_at.isoformat() if d.created_at else None,
        "resolved_at": d.resolved_at.isoformat() if d.resolved_at else None,
        "contratante_email": contratante.email if contratante else None,
        "prestador_email": prestador.email if prestador else None,
        "gross_amount": str(order.gross_amount) if order else None,
        "order_ref": str(d.service_order_id).replace("-", "")[:4].upper()
        if d.service_order_id
        else None,
    }
