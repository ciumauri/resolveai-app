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
    stats_by_prestador: dict[str, dict] = {
        str(p.id): {"jobs": 0, "commission": Decimal("0"), "gross": Decimal("0")} for p in prestadores
    }
    orders = db.scalars(
        select(ServiceOrder).where(
            ServiceOrder.referred_by_user_id == gerente.id,
            ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
        )
    ).all()
    for o in orders:
        total_commission += Decimal(str(o.referral_fee))
        prestador = db.get(User, o.prestador_id)
        pid = str(o.prestador_id)
        if pid in stats_by_prestador:
            stats_by_prestador[pid]["jobs"] += 1
            stats_by_prestador[pid]["commission"] += Decimal(str(o.referral_fee))
            stats_by_prestador[pid]["gross"] += Decimal(str(o.gross_amount))
        commissions.append(
            {
                "order_id": str(o.id),
                "prestador_id": pid,
                "prestador_email": prestador.email if prestador else None,
                "referral_fee": str(o.referral_fee),
                "gross_amount": str(o.gross_amount),
                "paid_at": o.paid_at.isoformat() if o.paid_at else None,
                "status": "creditado",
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
            # SQLite / drivers podem devolver naive; month_bounds é aware (UTC)
            if paid.tzinfo is None:
                paid = paid.replace(tzinfo=timezone.utc)
            if s <= paid < e:
                total_m += Decimal(c["referral_fee"])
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
        "prestadores_count": len(prestadores),
        "ativos_count": ativos,
        "commission_series": series,
    }
