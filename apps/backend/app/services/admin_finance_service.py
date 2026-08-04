"""Resumo financeiro e listagens do gerente."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_quote import ServiceQuote
from app.models.service_request import ServiceRequest, ServiceRequestStatus
from app.models.user import User, UserRole
from app.models.withdrawal_request import WithdrawalRequest, WithdrawalRequestStatus


def finance_summary(db: Session) -> dict:
    fee = Decimal(str(settings.platform_fee_percent))
    referral = Decimal(str(settings.referral_fee_percent))
    rows = db.execute(
        select(
            func.coalesce(func.sum(ServiceOrder.gross_amount), 0),
            func.coalesce(func.sum(ServiceOrder.platform_fee), 0),
            func.coalesce(func.sum(ServiceOrder.referral_fee), 0),
            func.coalesce(func.sum(ServiceOrder.provider_net), 0),
            func.count(ServiceOrder.id),
        ).where(ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value)
    ).one()

    published = db.scalar(select(func.count()).select_from(ServiceRequest)) or 0
    with_quote = (
        db.scalar(
            select(func.count(func.distinct(ServiceQuote.request_id))).select_from(ServiceQuote)
        )
        or 0
    )
    accepted = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(
                ServiceRequest.status.in_(
                    [
                        ServiceRequestStatus.ACCEPTED.value,
                        ServiceRequestStatus.IN_PROGRESS.value,
                        ServiceRequestStatus.AWAITING_PAYMENT.value,
                        ServiceRequestStatus.PAID.value,
                        ServiceRequestStatus.DONE.value,
                    ]
                )
            )
        )
        or 0
    )
    paid_reqs = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(
                ServiceRequest.status.in_(
                    [ServiceRequestStatus.PAID.value, ServiceRequestStatus.DONE.value]
                )
            )
        )
        or 0
    )
    done = (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequest)
            .where(ServiceRequest.status == ServiceRequestStatus.DONE.value)
        )
        or 0
    )
    pending_withdrawals = (
        db.scalar(
            select(func.count())
            .select_from(WithdrawalRequest)
            .where(WithdrawalRequest.status == WithdrawalRequestStatus.PENDING.value)
        )
        or 0
    )

    return {
        "product": "resolveai-app",
        "platform_fee_percent": fee,
        "referral_fee_percent": referral,
        "provider_net_percent": Decimal("100") - fee - referral,
        "paid_orders_count": int(rows[4] or 0),
        "total_gross_brl": str(Decimal(str(rows[0])).quantize(Decimal("0.01"))),
        "total_platform_fee_brl": str(Decimal(str(rows[1])).quantize(Decimal("0.01"))),
        "total_referral_fee_brl": str(Decimal(str(rows[2])).quantize(Decimal("0.01"))),
        "total_provider_net_brl": str(Decimal(str(rows[3])).quantize(Decimal("0.01"))),
        "pending_withdrawals_count": int(pending_withdrawals),
        "funnel": {
            "published": int(published),
            "with_quote": int(with_quote),
            "accepted": int(accepted),
            "paid": int(paid_reqs) if paid_reqs else int(rows[4] or 0),
            "done": int(done) if done else int(rows[4] or 0),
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
        items.append(
            {
                "id": str(o.id),
                "gross_amount": str(o.gross_amount),
                "platform_fee": str(o.platform_fee),
                "referral_fee": str(o.referral_fee),
                "provider_net": str(o.provider_net),
                "contratante_email": contratante.email if contratante else None,
                "prestador_email": prestador.email if prestador else None,
                "paid_at": o.paid_at.isoformat() if o.paid_at else None,
                "psp_provider": o.psp_provider,
            }
        )
    return items, total


def gerente_network(db: Session, gerente: User) -> dict:
    prestadores = list(
        db.scalars(
            select(User).where(
                User.referred_by_user_id == gerente.id,
                User.deleted_at.is_(None),
                User.role == UserRole.PRESTADOR,
            )
        ).all()
    )
    prestador_ids = [p.id for p in prestadores]
    commissions = []
    total_commission = Decimal("0")
    if prestador_ids:
        orders = db.scalars(
            select(ServiceOrder).where(
                ServiceOrder.referred_by_user_id == gerente.id,
                ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
            )
        ).all()
        for o in orders:
            total_commission += Decimal(str(o.referral_fee))
            prestador = db.get(User, o.prestador_id)
            commissions.append(
                {
                    "order_id": str(o.id),
                    "prestador_email": prestador.email if prestador else None,
                    "referral_fee": str(o.referral_fee),
                    "gross_amount": str(o.gross_amount),
                    "paid_at": o.paid_at.isoformat() if o.paid_at else None,
                }
            )
    return {
        "prestadores": [
            {
                "id": str(p.id),
                "email": p.email,
                "city_id": str(p.city_id) if p.city_id else None,
                "created_at": p.created_at.isoformat() if p.created_at else None,
            }
            for p in prestadores
        ],
        "commissions": commissions,
        "total_commission_brl": str(total_commission.quantize(Decimal("0.01"))),
        "prestadores_count": len(prestadores),
    }
