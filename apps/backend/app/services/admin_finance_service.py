"""Resumo financeiro e listagens do gerente."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import and_, func, select
from sqlalchemy.orm import Session

from app.core.time_br import month_bounds
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_quote import ServiceQuote
from app.models.service_request import ServiceRequest, ServiceRequestStatus
from app.models.user import User, UserRole
from app.models.withdrawal_request import WithdrawalRequest, WithdrawalRequestStatus
from app.services.ledger_settings_service import get_split_percents


def _paid_in_period(start, end):
    """Pedido PAID cuja data de pagamento (ou created_at) cai no período."""
    paid_ts = func.coalesce(ServiceOrder.paid_at, ServiceOrder.created_at)
    return and_(
        ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
        paid_ts >= start,
        paid_ts < end,
    )


def finance_summary(
    db: Session,
    *,
    year: int | None = None,
    month: int | None = None,
) -> dict:
    fee, referral = get_split_percents(db)
    start, end, y, m = month_bounds(year, month)

    rows = db.execute(
        select(
            func.coalesce(func.sum(ServiceOrder.gross_amount), 0),
            func.coalesce(func.sum(ServiceOrder.platform_fee), 0),
            func.coalesce(func.sum(ServiceOrder.referral_fee), 0),
            func.coalesce(func.sum(ServiceOrder.provider_net), 0),
            func.count(ServiceOrder.id),
        ).where(_paid_in_period(start, end))
    ).one()

    published = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(ServiceRequest.created_at >= start, ServiceRequest.created_at < end)
        )
        or 0
    )
    with_quote = (
        db.scalar(
            select(func.count(func.distinct(ServiceQuote.request_id)))
            .select_from(ServiceQuote)
            .where(ServiceQuote.created_at >= start, ServiceQuote.created_at < end)
        )
        or 0
    )
    accepted = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(
                ServiceRequest.created_at >= start,
                ServiceRequest.created_at < end,
                ServiceRequest.status.in_(
                    [
                        ServiceRequestStatus.ACCEPTED.value,
                        ServiceRequestStatus.IN_PROGRESS.value,
                        ServiceRequestStatus.AWAITING_PAYMENT.value,
                        ServiceRequestStatus.PAID.value,
                        ServiceRequestStatus.DONE.value,
                    ]
                ),
            )
        )
        or 0
    )
    paid_reqs = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(
                ServiceRequest.created_at >= start,
                ServiceRequest.created_at < end,
                ServiceRequest.status.in_(
                    [ServiceRequestStatus.PAID.value, ServiceRequestStatus.DONE.value]
                ),
            )
        )
        or 0
    )
    done = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(
                ServiceRequest.created_at >= start,
                ServiceRequest.created_at < end,
                ServiceRequest.status == ServiceRequestStatus.DONE.value,
            )
        )
        or 0
    )
    # Saques pendentes = fila operacional atual (não filtrada por mês)
    pending_withdrawals = (
        db.scalar(
            select(func.count())
            .select_from(WithdrawalRequest)
            .where(WithdrawalRequest.status == WithdrawalRequestStatus.PENDING.value)
        )
        or 0
    )

    paid_orders = int(rows[4] or 0)
    return {
        "product": "resolveai-app",
        "timezone": "America/Sao_Paulo",
        "period_year": y,
        "period_month": m,
        "period_start": start.isoformat(),
        "period_end": end.isoformat(),
        "platform_fee_percent": fee,
        "referral_fee_percent": referral,
        "provider_net_percent": Decimal("100") - fee - referral,
        "paid_orders_count": paid_orders,
        "total_gross_brl": str(Decimal(str(rows[0])).quantize(Decimal("0.01"))),
        "total_platform_fee_brl": str(Decimal(str(rows[1])).quantize(Decimal("0.01"))),
        "total_referral_fee_brl": str(Decimal(str(rows[2])).quantize(Decimal("0.01"))),
        "total_provider_net_brl": str(Decimal(str(rows[3])).quantize(Decimal("0.01"))),
        "pending_withdrawals_count": int(pending_withdrawals),
        "funnel": {
            "published": int(published),
            "with_quote": int(with_quote),
            "accepted": int(accepted),
            "paid": int(paid_reqs) if paid_reqs else paid_orders,
            "done": int(done),
        },
    }


def list_paid_orders(db: Session, skip: int = 0, limit: int = 50) -> tuple[list[dict], int]:
    total = db.scalar(
        select(func.count()).select_from(ServiceOrder).where(
            ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value
        )
    ) or 0
    orders = db.scalars(
        select(ServiceOrder)
        .where(ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value)
        .order_by(ServiceOrder.paid_at.desc().nullslast(), ServiceOrder.created_at.desc())
        .offset(skip)
        .limit(limit)
    ).all()
    items = []
    for o in orders:
        contratante = db.get(User, o.contratante_id)
        prestador = db.get(User, o.prestador_id)
        manager = db.get(User, o.city_manager_user_id) if o.city_manager_user_id else None
        referrer = db.get(User, o.referred_by_user_id) if o.referred_by_user_id else None
        items.append(
            {
                "id": str(o.id),
                "request_id": str(o.request_id),
                "gross_amount": str(o.gross_amount),
                "platform_fee": str(o.platform_fee),
                "referral_fee": str(o.referral_fee),
                "manager_fee": str(getattr(o, "manager_fee", 0) or 0),
                "referrer_fee": str(getattr(o, "referrer_fee", 0) or 0),
                "provider_net": str(o.provider_net),
                "contratante_email": contratante.email if contratante else None,
                "prestador_email": prestador.email if prestador else None,
                "city_manager_email": manager.email if manager else None,
                "referrer_email": referrer.email if referrer else None,
                "paid_at": o.paid_at.isoformat() if o.paid_at else None,
                "psp_provider": o.psp_provider,
            }
        )
    return items, total


def get_paid_order_detail(db: Session, order_id) -> dict:
    from uuid import UUID

    from app.models.service_quote import ServiceQuote
    from app.models.service_request import ServiceRequest
    from app.models.wallet import WalletTransaction

    oid = order_id if isinstance(order_id, UUID) else UUID(str(order_id))
    order = db.get(ServiceOrder, oid)
    if not order:
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail="Pedido não encontrado")

    req = db.get(ServiceRequest, order.request_id)
    contratante = db.get(User, order.contratante_id)
    prestador = db.get(User, order.prestador_id)
    manager = db.get(User, order.city_manager_user_id) if order.city_manager_user_id else None
    referrer = db.get(User, order.referred_by_user_id) if order.referred_by_user_id else None
    quotes = []
    if req:
        quotes = list(
            db.scalars(select(ServiceQuote).where(ServiceQuote.request_id == req.id)).all()
        )

    txs = list(
        db.scalars(
            select(WalletTransaction)
            .where(WalletTransaction.service_order_id == order.id)
            .order_by(WalletTransaction.created_at.asc())
        ).all()
    )

    timeline = []
    if req and req.created_at:
        timeline.append({"at": req.created_at.isoformat(), "event": "publicado", "status": req.status})
    for q in quotes:
        timeline.append(
            {
                "at": q.created_at.isoformat() if q.created_at else None,
                "event": "orcamento",
                "status": q.status,
                "detail": str(q.amount),
            }
        )
    if order.created_at:
        timeline.append({"at": order.created_at.isoformat(), "event": "pedido_criado", "status": order.payment_status})
    if order.paid_at:
        timeline.append({"at": order.paid_at.isoformat(), "event": "pago", "status": "PAID"})
    if req and req.status in ("IN_PROGRESS", "DONE", "PAID"):
        timeline.append({"at": None, "event": "status_pedido", "status": req.status})

    from app.services.dispute_service import dispute_for_order, has_open_dispute

    dispute = dispute_for_order(db, order.id)
    if dispute:
        timeline.append(
            {
                "at": dispute.created_at.isoformat() if dispute.created_at else None,
                "event": "chamado",
                "status": dispute.status,
                "detail": dispute.reason,
            }
        )

    return {
        "id": str(order.id),
        "request_id": str(order.request_id),
        "gross_amount": str(order.gross_amount),
        "platform_fee": str(order.platform_fee),
        "referral_fee": str(order.referral_fee),
        "manager_fee": str(getattr(order, "manager_fee", 0) or 0),
        "referrer_fee": str(getattr(order, "referrer_fee", 0) or 0),
        "provider_net": str(order.provider_net),
        "payment_status": order.payment_status,
        "psp_provider": order.psp_provider,
        "open_dispute": has_open_dispute(db, order.id),
        "dispute": {
            "id": str(dispute.id),
            "status": dispute.status,
            "reason": dispute.reason,
            "held_amount": str(dispute.held_amount),
            "resolution": dispute.resolution,
        }
        if dispute
        else None,
        "created_at": order.created_at.isoformat() if order.created_at else None,
        "paid_at": order.paid_at.isoformat() if order.paid_at else None,
        "request": {
            "id": str(req.id) if req else None,
            "title": req.title if req else None,
            "status": req.status if req else None,
            "address_text": req.address_text if req else None,
            "neighborhood": req.neighborhood if req else None,
            "description": req.description if req else None,
        }
        if req
        else None,
        "parties": {
            "contratante": {"id": str(contratante.id), "email": contratante.email} if contratante else None,
            "prestador": {"id": str(prestador.id), "email": prestador.email} if prestador else None,
            "city_manager": {"id": str(manager.id), "email": manager.email} if manager else None,
            "referrer": {"id": str(referrer.id), "email": referrer.email} if referrer else None,
        },
        "quotes": [
            {
                "id": str(q.id),
                "prestador_id": str(q.prestador_id),
                "amount": str(q.amount),
                "status": q.status,
                "created_at": q.created_at.isoformat() if q.created_at else None,
            }
            for q in quotes
        ],
        "ledger_transactions": [
            {
                "id": str(t.id),
                "amount": str(t.amount),
                "type": t.type.value if hasattr(t.type, "value") else str(t.type),
                "reason": t.reason,
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
            for t in txs
        ],
        "timeline": timeline,
    }


def list_service_requests(
    db: Session,
    *,
    skip: int = 0,
    limit: int = 50,
    status_filter: str | None = None,
) -> tuple[list[dict], int]:
    """Demandas publicadas pelo contratante (antes/depois do pagamento)."""
    from sqlalchemy.orm import joinedload

    from app.services import matching_service

    q = select(ServiceRequest).options(
        joinedload(ServiceRequest.city),
        joinedload(ServiceRequest.category),
    )
    count_q = select(func.count()).select_from(ServiceRequest)
    if status_filter:
        status = status_filter.strip().upper()
        q = q.where(ServiceRequest.status == status)
        count_q = count_q.where(ServiceRequest.status == status)

    total = db.scalar(count_q) or 0
    rows = db.scalars(
        q.order_by(ServiceRequest.created_at.desc()).offset(skip).limit(limit)
    ).unique().all()

    items = []
    for r in rows:
        contratante = db.get(User, r.contratante_id)
        quotes = (
            db.scalar(
                select(func.count())
                .select_from(ServiceQuote)
                .where(ServiceQuote.request_id == r.id)
            )
            or 0
        )
        items.append(
            {
                "id": str(r.id),
                "title": r.title,
                "description": r.description,
                "status": r.status,
                "urgency": r.urgency,
                "neighborhood": r.neighborhood,
                "address_text": r.address_text,
                "city_name": r.city.name if r.city else None,
                "category_name": r.category.name if r.category else None,
                "contratante_email": contratante.email if contratante else None,
                "quotes_count": int(quotes),
                "notified_count": matching_service.notified_count(db, r.id),
                "created_at": r.created_at.isoformat() if r.created_at else None,
            }
        )
    return items, total


def _gerente_expected_cut(order: ServiceOrder, gerente: User) -> tuple[Decimal, Decimal, Decimal]:
    """Fatia prevista no pedido (antes de disputa/liberação)."""
    manager_fee = Decimal(str(getattr(order, "manager_fee", 0) or 0))
    referrer_fee = Decimal(str(getattr(order, "referrer_fee", 0) or 0))
    my_cut = Decimal("0")
    if manager_fee > 0 or referrer_fee > 0:
        if order.city_manager_user_id == gerente.id:
            my_cut += manager_fee
        if (
            order.referred_by_user_id == gerente.id
            and order.referred_by_user_id != order.city_manager_user_id
        ):
            my_cut += referrer_fee
    elif order.referred_by_user_id == gerente.id:
        my_cut = Decimal(str(order.referral_fee or 0))
    return my_cut, manager_fee, referrer_fee


def _gerente_ledger_for_order(db: Session, gerente: User, order_id) -> tuple[Decimal, Decimal]:
    """
    Retorna (creditado_available, ainda_pendente) deste pedido na carteira do gerente.
    Creditado = liberações (MANAGER/REFERRAL_COMMISSION). Pendente = holds restantes.
    """
    from app.models.wallet import WalletTransaction
    from app.services.ledger_service import get_or_create_wallet

    wallet = get_or_create_wallet(db, gerente.id)
    credited = Decimal(
        str(
            db.scalar(
                select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(
                    WalletTransaction.wallet_id == wallet.id,
                    WalletTransaction.service_order_id == order_id,
                    WalletTransaction.reason.in_(
                        ("MANAGER_COMMISSION", "REFERRAL_COMMISSION")
                    ),
                )
            )
            or 0
        )
    )
    held = Decimal(
        str(
            db.scalar(
                select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(
                    WalletTransaction.wallet_id == wallet.id,
                    WalletTransaction.service_order_id == order_id,
                    WalletTransaction.reason.in_(
                        ("MANAGER_COMMISSION_HOLD", "REFERRAL_COMMISSION_HOLD")
                    ),
                )
            )
            or 0
        )
    )
    voided = Decimal(
        str(
            db.scalar(
                select(func.coalesce(func.sum(WalletTransaction.amount), 0)).where(
                    WalletTransaction.wallet_id == wallet.id,
                    WalletTransaction.service_order_id == order_id,
                    WalletTransaction.reason.in_(
                        ("DISPUTE_SPLIT_VOID", "DISPUTE_REFUND_VOID")
                    ),
                )
            )
            or 0
        )
    )
    pending = max(Decimal("0"), held - credited - voided)
    return credited.quantize(Decimal("0.01")), pending.quantize(Decimal("0.01"))


def _commission_status(*, expected: Decimal, credited: Decimal, pending: Decimal) -> str:
    if pending > 0 and credited <= 0:
        return "pendente"
    if credited > 0 and credited + Decimal("0.005") < expected:
        return "ajustado"
    if credited > 0:
        return "creditado"
    if expected > 0:
        return "pendente"
    return "creditado"


def gerente_network(db: Session, gerente: User) -> dict:
    prestadores = list(
        db.scalars(
            select(User).where(
                User.referred_by_user_id == gerente.id,
                User.deleted_at.is_(None),
                User.role.in_([UserRole.PRESTADOR, UserRole.GERENTE]),
            )
        ).all()
    )
    commissions = []
    total_commission = Decimal("0")
    total_pending = Decimal("0")
    stats_by_prestador: dict[str, dict] = {
        str(p.id): {"jobs": 0, "commission": Decimal("0"), "gross": Decimal("0")} for p in prestadores
    }

    # Pedidos onde o gerente recebe manager_fee e/ou referrer_fee
    orders = db.scalars(
        select(ServiceOrder).where(
            ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
            (
                (ServiceOrder.city_manager_user_id == gerente.id)
                | (ServiceOrder.referred_by_user_id == gerente.id)
            ),
        )
    ).all()
    for o in orders:
        my_cut, manager_fee, referrer_fee = _gerente_expected_cut(o, gerente)

        if my_cut <= 0 and o.city_manager_user_id != gerente.id and o.referred_by_user_id != gerente.id:
            continue

        credited, pending = _gerente_ledger_for_order(db, gerente, o.id)
        # Exibe o que já foi à carteira; se ainda retido, mostra o previsto
        if credited > 0:
            shown = credited
        elif pending > 0:
            shown = my_cut
        else:
            shown = Decimal("0")

        order_gross = Decimal(str(o.gross_amount or 0))
        # Bruto acompanha a mesma fração liberada (SPLIT 50% → bruto metade)
        if my_cut > 0 and credited > 0:
            shown_gross = (order_gross * credited / my_cut).quantize(Decimal("0.01"))
        elif pending > 0:
            shown_gross = order_gross
        else:
            shown_gross = Decimal("0.00")

        status = _commission_status(expected=my_cut, credited=credited, pending=pending)
        total_commission += credited
        total_pending += pending

        prestador = db.get(User, o.prestador_id)
        pid = str(o.prestador_id)
        if pid in stats_by_prestador:
            stats_by_prestador[pid]["jobs"] += 1
            stats_by_prestador[pid]["commission"] += credited if credited > 0 else pending
            stats_by_prestador[pid]["gross"] += shown_gross
        commissions.append(
            {
                "order_id": str(o.id),
                "prestador_id": pid,
                "prestador_email": prestador.email if prestador else None,
                "referral_fee": str(shown.quantize(Decimal("0.01"))),
                "expected_fee": str(my_cut.quantize(Decimal("0.01"))),
                "credited_fee": str(credited.quantize(Decimal("0.01"))),
                "pending_fee": str(pending.quantize(Decimal("0.01"))),
                "manager_fee": str(manager_fee.quantize(Decimal("0.01"))),
                "referrer_fee": str(referrer_fee.quantize(Decimal("0.01"))),
                "gross_amount": str(shown_gross),
                "expected_gross": str(order_gross.quantize(Decimal("0.01"))),
                "paid_at": o.paid_at.isoformat() if o.paid_at else None,
                "status": status,
            }
        )

    # série últimos 6 meses (calendário BR) para gráfico C1
    _, _, y_now, m_now = month_bounds()
    from datetime import datetime, timezone

    series = []
    for i in range(5, -1, -1):
        m = m_now - i
        y = y_now
        while m <= 0:
            m += 12
            y -= 1
        s, e, yy, mm = month_bounds(y, m)
        total_m = Decimal("0")
        for c in commissions:
            if not c["paid_at"]:
                continue
            paid = datetime.fromisoformat(c["paid_at"].replace("Z", "+00:00"))
            if paid.tzinfo is None:
                paid = paid.replace(tzinfo=timezone.utc)
            if s <= paid < e:
                total_m += Decimal(c["credited_fee"])
        series.append(
            {
                "year": yy,
                "month": mm,
                "label": ["jan", "fev", "mar", "abr", "mai", "jun", "jul", "ago", "set", "out", "nov", "dez"][
                    mm - 1
                ],
                "commission_brl": str(total_m.quantize(Decimal("0.01"))),
            }
        )

    ativos = sum(1 for s in stats_by_prestador.values() if s["jobs"] > 0)

    return {
        "prestadores": [
            {
                "id": str(p.id),
                "email": p.email,
                "city_id": str(p.city_id) if p.city_id else None,
                "created_at": p.created_at.isoformat() if p.created_at else None,
                "paid_jobs": int(stats_by_prestador[str(p.id)]["jobs"]),
                "commission_brl": str(
                    stats_by_prestador[str(p.id)]["commission"].quantize(Decimal("0.01"))
                ),
                "gross_brl": str(stats_by_prestador[str(p.id)]["gross"].quantize(Decimal("0.01"))),
                "status": "ativo" if stats_by_prestador[str(p.id)]["jobs"] > 0 else "indicado",
            }
            for p in prestadores
        ],
        "commissions": commissions,
        "total_commission_brl": str(total_commission.quantize(Decimal("0.01"))),
        "total_pending_brl": str(total_pending.quantize(Decimal("0.01"))),
        "prestadores_count": len(prestadores),
        "ativos_count": ativos,
        "commission_series": series,
    }


def gerente_network_member(db: Session, gerente: User, prestador_id) -> dict:
    """Detalhe C6: um indicado da rede do gerente."""
    from uuid import UUID

    pid = prestador_id if isinstance(prestador_id, UUID) else UUID(str(prestador_id))
    member = db.get(User, pid)
    if (
        not member
        or member.deleted_at
        or member.referred_by_user_id != gerente.id
        or member.role not in (UserRole.PRESTADOR, UserRole.GERENTE)
    ):
        from fastapi import HTTPException

        raise HTTPException(status_code=404, detail="Indicado não encontrado na sua rede")

    net = gerente_network(db, gerente)
    stats = next((p for p in net["prestadores"] if p["id"] == str(pid)), None)
    jobs = [c for c in net["commissions"] if c["prestador_id"] == str(pid)]
    return {
        "prestador": stats
        or {
            "id": str(member.id),
            "email": member.email,
            "city_id": str(member.city_id) if member.city_id else None,
            "created_at": member.created_at.isoformat() if member.created_at else None,
            "paid_jobs": 0,
            "commission_brl": "0.00",
            "gross_brl": "0.00",
            "status": "indicado",
        },
        "jobs": jobs,
        "kyc_status": _kyc_label(getattr(member, "verification_status", None)),
        "open_dispute": _prestador_has_open_dispute(db, member.id),
    }


def _kyc_label(status: str | None) -> str:
    mapping = {
        "APPROVED": "aprovado",
        "PENDING": "pendente",
        "REJECTED": "rejeitado",
        "UNVERIFIED": "não enviado",
    }
    return mapping.get((status or "").upper(), (status or "—").lower())


def _prestador_has_open_dispute(db: Session, prestador_id) -> bool:
    from app.models.service_dispute import DisputeStatus, ServiceDispute
    from app.models.service_order import ServiceOrder

    return (
        db.scalar(
            select(func.count())
            .select_from(ServiceDispute)
            .join(ServiceOrder, ServiceOrder.id == ServiceDispute.service_order_id)
            .where(
                ServiceOrder.prestador_id == prestador_id,
                ServiceDispute.status == DisputeStatus.OPEN.value,
            )
        )
        or 0
    ) > 0
