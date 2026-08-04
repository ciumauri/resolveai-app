"""Fluxo solicitação → orçamento → aceite → pedido."""

from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.core.config import settings
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_quote import ServiceQuote, ServiceQuoteStatus
from app.models.service_request import ServiceRequest, ServiceRequestStatus, ServiceUrgency
from app.models.user import User, UserRole
from app.services.catalog_service import get_category, get_city
from app.services import matching_service
from app.services.platform_fee import split_service_gross


def create_request(db: Session, contratante: User, data) -> ServiceRequest:
    if contratante.role not in (UserRole.CONTRATANTE, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Apenas contratante pode solicitar serviço")
    city = get_city(db, data.city_id)
    if not city or not city.active:
        raise HTTPException(status_code=400, detail="Cidade inválida ou inativa")
    category = get_category(db, data.category_id)
    if not category or not category.active:
        raise HTTPException(status_code=400, detail="Categoria inválida ou inativa")

    urgency = getattr(data, "urgency", None) or ServiceUrgency.FLEX.value
    title = (getattr(data, "title", None) or "").strip() or None
    neighborhood = (getattr(data, "neighborhood", None) or "").strip() or None

    req = ServiceRequest(
        contratante_id=contratante.id,
        city_id=data.city_id,
        category_id=data.category_id,
        title=title,
        address_text=data.address_text.strip(),
        neighborhood=neighborhood,
        description=data.description.strip(),
        urgency=urgency,
        status=ServiceRequestStatus.OPEN.value,
    )
    db.add(req)
    db.flush()
    matching_service.notify_eligible(db, req)
    db.commit()
    db.refresh(req)
    return db.scalar(
        select(ServiceRequest)
        .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
        .where(ServiceRequest.id == req.id)
    )


def list_open_for_prestador(
    db: Session,
    prestador: User,
    *,
    urgency: str | None = None,
    neighborhood: str | None = None,
    category_id: UUID | None = None,
) -> list[ServiceRequest]:
    if prestador.role not in (UserRole.PRESTADOR, UserRole.GERENTE, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Apenas quem presta (prestador/gerente)")
    q = (
        select(ServiceRequest)
        .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
        .where(ServiceRequest.status.in_([ServiceRequestStatus.OPEN.value, ServiceRequestStatus.QUOTED.value]))
    )
    if prestador.city_id:
        q = q.where(ServiceRequest.city_id == prestador.city_id)
    if urgency:
        q = q.where(ServiceRequest.urgency == urgency.upper())
    if neighborhood:
        q = q.where(ServiceRequest.neighborhood.ilike(f"%{neighborhood.strip()}%"))
    if category_id:
        q = q.where(ServiceRequest.category_id == category_id)

    # Ranking: TODAY primeiro, depois THIS_WEEK, depois FLEX; depois mais recentes
    urgency_order = {
        ServiceUrgency.TODAY.value: 0,
        ServiceUrgency.THIS_WEEK.value: 1,
        ServiceUrgency.FLEX.value: 2,
    }
    items = list(db.scalars(q).unique().all())
    items.sort(
        key=lambda r: (urgency_order.get(r.urgency, 9), -(r.created_at.timestamp() if r.created_at else 0))
    )
    return items


def list_mine_contratante(db: Session, user: User) -> list[ServiceRequest]:
    q = (
        select(ServiceRequest)
        .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
        .where(ServiceRequest.contratante_id == user.id)
        .order_by(ServiceRequest.created_at.desc())
    )
    return list(db.scalars(q).unique().all())


def get_request(db: Session, request_id: UUID) -> ServiceRequest:
    req = db.scalar(
        select(ServiceRequest)
        .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
        .where(ServiceRequest.id == request_id)
    )
    if not req:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    return req


def create_quote(db: Session, prestador: User, request_id: UUID, data) -> ServiceQuote:
    from app.services.role_capabilities import can_provide

    if not can_provide(prestador) and prestador.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Apenas quem presta envia orçamento")
    # PRESTADOR precisa de indicador; GERENTE criado pelo admin pode prestar sem referred_by
    if prestador.role == UserRole.PRESTADOR and not prestador.referred_by_user_id:
        raise HTTPException(status_code=400, detail="Prestador sem indicador vinculado")

    req = get_request(db, request_id)
    if req.status not in (ServiceRequestStatus.OPEN.value, ServiceRequestStatus.QUOTED.value):
        raise HTTPException(status_code=400, detail="Solicitação não aceita novos orçamentos")
    if prestador.city_id and req.city_id != prestador.city_id:
        raise HTTPException(status_code=400, detail="Solicitação fora da sua cidade")

    existing = db.scalar(
        select(ServiceQuote).where(
            ServiceQuote.request_id == request_id,
            ServiceQuote.prestador_id == prestador.id,
            ServiceQuote.status == ServiceQuoteStatus.PENDING.value,
        )
    )
    if existing:
        raise HTTPException(status_code=400, detail="Você já enviou um orçamento pendente")

    quote = ServiceQuote(
        request_id=request_id,
        prestador_id=prestador.id,
        amount=data.amount,
        message=(data.message or "").strip() or None,
        status=ServiceQuoteStatus.PENDING.value,
    )
    db.add(quote)
    if req.status == ServiceRequestStatus.OPEN.value:
        req.status = ServiceRequestStatus.QUOTED.value
    db.commit()
    db.refresh(quote)
    return quote


def list_quotes(db: Session, request_id: UUID, user: User) -> list[ServiceQuote]:
    req = get_request(db, request_id)
    if user.role not in (UserRole.ADMIN,) and user.id not in (req.contratante_id,):
        # quem presta vê só o próprio
        if user.role in (UserRole.PRESTADOR, UserRole.GERENTE):
            return list(
                db.scalars(
                    select(ServiceQuote).where(
                        ServiceQuote.request_id == request_id,
                        ServiceQuote.prestador_id == user.id,
                    )
                ).all()
            )
        raise HTTPException(status_code=403, detail="Sem acesso")
    return list(
        db.scalars(
            select(ServiceQuote)
            .where(ServiceQuote.request_id == request_id)
            .order_by(ServiceQuote.created_at.desc())
        ).all()
    )


def accept_quote(db: Session, contratante: User, request_id: UUID, quote_id: UUID) -> ServiceOrder:
    req = get_request(db, request_id)
    if req.contratante_id != contratante.id and contratante.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Sem permissão")
    if req.status not in (
        ServiceRequestStatus.OPEN.value,
        ServiceRequestStatus.QUOTED.value,
    ):
        raise HTTPException(status_code=400, detail="Solicitação não pode aceitar orçamento")

    quote = db.get(ServiceQuote, quote_id)
    if not quote or quote.request_id != request_id:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado")
    if quote.status != ServiceQuoteStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Orçamento não está pendente")

    prestador = db.get(User, quote.prestador_id)
    from app.services.role_capabilities import can_provide

    if not prestador or not can_provide(prestador):
        raise HTTPException(status_code=400, detail="Orçamento de usuário que não presta")
    if prestador.role == UserRole.PRESTADOR and not prestador.referred_by_user_id:
        raise HTTPException(status_code=400, detail="Prestador sem indicador — não é possível aceitar")

    # rejeita demais pendentes
    others = db.scalars(
        select(ServiceQuote).where(
            ServiceQuote.request_id == request_id,
            ServiceQuote.id != quote_id,
            ServiceQuote.status == ServiceQuoteStatus.PENDING.value,
        )
    ).all()
    for o in others:
        o.status = ServiceQuoteStatus.REJECTED.value

    quote.status = ServiceQuoteStatus.ACCEPTED.value
    req.accepted_quote_id = quote.id
    req.status = ServiceRequestStatus.AWAITING_PAYMENT.value

    gross = Decimal(str(quote.amount))
    split = split_service_gross(
        gross,
        Decimal(str(settings.platform_fee_percent)),
        Decimal(str(settings.referral_fee_percent)),
    )

    order = ServiceOrder(
        request_id=req.id,
        quote_id=quote.id,
        contratante_id=req.contratante_id,
        prestador_id=quote.prestador_id,
        referred_by_user_id=prestador.referred_by_user_id,
        gross_amount=gross,
        platform_fee=split.platform,
        referral_fee=split.referral,
        provider_net=split.provider,
        payment_status=ServiceOrderPaymentStatus.PENDING.value,
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return order


def get_order(db: Session, order_id: UUID) -> ServiceOrder:
    order = db.get(ServiceOrder, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return order
