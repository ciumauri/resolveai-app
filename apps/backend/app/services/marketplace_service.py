"""Fluxo solicitação → orçamento → aceite → pedido."""

from __future__ import annotations

import logging
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_quote import ServiceQuote, ServiceQuoteStatus
from app.models.service_request import ServiceRequest, ServiceRequestStatus, ServiceUrgency
from app.models.user import User, UserRole
from app.services.catalog_service import get_category, get_city
from app.services import matching_service
from app.services.ledger_settings_service import get_referral_split_percents
from app.services.platform_fee import split_service_gross

logger = logging.getLogger(__name__)


def _safe_push(what: str, fn, **kwargs) -> None:
    """Push é acessório: nunca deve derrubar o fluxo de negócio."""
    try:
        fn(**kwargs)
    except Exception:
        logger.exception("Falha ao enviar push (%s)", what)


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
        lat=getattr(data, "lat", None),
        lng=getattr(data, "lng", None),
        status=ServiceRequestStatus.OPEN.value,
    )
    db.add(req)
    if not contratante.city_id:
        contratante.city_id = data.city_id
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

    # RN: só demandas das categorias do prestador (admin vê todas)
    if prestador.role != UserRole.ADMIN:
        my_cats = matching_service.list_prestador_category_ids(db, prestador.id)
        if not my_cats:
            return []
        q = q.where(ServiceRequest.category_id.in_(my_cats))

    # Ranking: TODAY primeiro, depois THIS_WEEK, depois FLEX; depois mais recentes
    urgency_order = {
        ServiceUrgency.TODAY.value: 0,
        ServiceUrgency.THIS_WEEK.value: 1,
        ServiceUrgency.FLEX.value: 2,
    }
    items = list(db.scalars(q).unique().all())
    if prestador.role != UserRole.ADMIN:
        from app.services.prestador_profile_service import within_service_radius

        items = [r for r in items if within_service_radius(prestador, lat=r.lat, lng=r.lng)]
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
    from app.services.verification_service import assert_can_quote

    if not can_provide(prestador) and prestador.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Apenas quem presta envia orçamento")
    # PRESTADOR precisa de indicador; GERENTE criado pelo admin pode prestar sem referred_by
    if prestador.role == UserRole.PRESTADOR and not prestador.referred_by_user_id:
        raise HTTPException(status_code=400, detail="Prestador sem indicador vinculado")
    assert_can_quote(prestador)

    req = get_request(db, request_id)
    if req.status not in (ServiceRequestStatus.OPEN.value, ServiceRequestStatus.QUOTED.value):
        raise HTTPException(status_code=400, detail="Solicitação não aceita novos orçamentos")
    if prestador.city_id and req.city_id != prestador.city_id:
        raise HTTPException(status_code=400, detail="Solicitação fora da sua cidade")
    # RN: só orça na categoria em que atende
    if prestador.role != UserRole.ADMIN and not matching_service.prestador_serves_category(
        db, prestador.id, req.category_id
    ):
        raise HTTPException(
            status_code=403,
            detail="Você não atende a categoria deste serviço. Atualize suas categorias na conta.",
        )
    if prestador.role != UserRole.ADMIN:
        from app.services.prestador_profile_service import within_service_radius

        if not within_service_radius(prestador, lat=req.lat, lng=req.lng):
            raise HTTPException(
                status_code=403,
                detail="Este serviço está fora da sua área de atendimento.",
            )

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

    contratante = db.get(User, req.contratante_id)
    contratante_id = contratante.id if contratante else None
    request_title = req.title or (req.category.name if req.category else None)
    prestador_name = prestador.full_name

    db.commit()
    db.refresh(quote)

    if contratante_id:
        from app.services import push_service

        _safe_push(
            "novo orçamento",
            push_service.notify_contratante_novo_orcamento,
            db=db,
            user_id=contratante_id,
            request_id=str(request_id),
            amount=quote.amount,
            prestador_name=prestador_name,
            request_title=request_title,
            quote_id=str(quote.id),
        )
    return quote


def update_quote(
    db: Session, prestador: User, request_id: UUID, quote_id: UUID, data
) -> ServiceQuote:
    """Atualiza orçamento PENDING do próprio prestador (antes do aceite do cliente)."""
    from app.services.role_capabilities import can_provide
    from app.services.verification_service import assert_can_quote

    if not can_provide(prestador) and prestador.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Apenas quem presta edita orçamento")
    assert_can_quote(prestador)

    req = get_request(db, request_id)
    quote = db.get(ServiceQuote, quote_id)
    if not quote or quote.request_id != request_id:
        raise HTTPException(status_code=404, detail="Orçamento não encontrado")
    if quote.prestador_id != prestador.id and prestador.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Sem permissão")
    if quote.status != ServiceQuoteStatus.PENDING.value:
        raise HTTPException(
            status_code=400,
            detail="Só é possível editar orçamento enquanto o cliente não aprovou",
        )
    if req.status not in (ServiceRequestStatus.OPEN.value, ServiceRequestStatus.QUOTED.value):
        raise HTTPException(status_code=400, detail="Solicitação não aceita alteração de orçamento")

    quote.amount = data.amount
    quote.message = (data.message or "").strip() or None

    contratante = db.get(User, req.contratante_id)
    contratante_id = contratante.id if contratante else None
    request_title = req.title or (req.category.name if req.category else None)
    prestador_name = prestador.full_name

    db.commit()
    db.refresh(quote)

    if contratante_id:
        from app.services import push_service

        _safe_push(
            "orçamento atualizado",
            push_service.notify_contratante_orcamento_atualizado,
            db=db,
            user_id=contratante_id,
            request_id=str(request_id),
            amount=quote.amount,
            prestador_name=prestador_name,
            request_title=request_title,
            quote_id=str(quote.id),
        )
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
    rejected_prestador_ids = [o.prestador_id for o in others]
    for o in others:
        o.status = ServiceQuoteStatus.REJECTED.value

    quote.status = ServiceQuoteStatus.ACCEPTED.value
    req.accepted_quote_id = quote.id
    req.status = ServiceRequestStatus.AWAITING_PAYMENT.value

    gross = Decimal(str(quote.amount))
    from app.services.referral_split import allocate_referral_slice

    platform_pct, referral_pct, referrer_pct = get_referral_split_percents(db)
    split = split_service_gross(gross, platform_pct, referral_pct)

    allocation = allocate_referral_slice(
        db,
        prestador=prestador,
        city_id=req.city_id,
        referral_total=split.referral,
        referrer_of_gross=(gross * referrer_pct / Decimal("100")).quantize(Decimal("0.01")),
    )

    order = ServiceOrder(
        request_id=req.id,
        quote_id=quote.id,
        contratante_id=req.contratante_id,
        prestador_id=quote.prestador_id,
        referred_by_user_id=allocation.referred_by_user_id or prestador.referred_by_user_id,
        city_manager_user_id=allocation.city_manager_user_id,
        gross_amount=gross,
        platform_fee=split.platform,
        referral_fee=split.referral,
        manager_fee=allocation.manager_fee,
        referrer_fee=allocation.referrer_fee,
        provider_net=split.provider,
        payment_status=ServiceOrderPaymentStatus.PENDING.value,
    )
    db.add(order)

    request_title = req.title or (req.category.name if req.category else None)

    db.commit()
    db.refresh(order)

    from app.services import push_service

    _safe_push(
        "orçamento aceito",
        push_service.notify_prestador_orcamento_respondido,
        db=db,
        user_id=prestador.id,
        request_id=str(request_id),
        accepted=True,
        request_title=request_title,
        amount=gross,
    )
    for rejected_id in rejected_prestador_ids:
        _safe_push(
            "orçamento recusado",
            push_service.notify_prestador_orcamento_respondido,
            db=db,
            user_id=rejected_id,
            request_id=str(request_id),
            accepted=False,
            request_title=request_title,
        )
    return order


def get_order(db: Session, order_id: UUID) -> ServiceOrder:
    order = db.get(ServiceOrder, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return order


def _order_for_request(db: Session, request_id: UUID) -> ServiceOrder:
    order = db.scalar(
        select(ServiceOrder)
        .where(ServiceOrder.request_id == request_id)
        .order_by(ServiceOrder.created_at.desc())
    )
    if not order:
        raise HTTPException(status_code=404, detail="Pedido ainda não criado")
    return order


def provider_mark_complete(db: Session, prestador: User, request_id: UUID) -> ServiceRequest:
    """Prestador sinaliza que executou o serviço; liberação do $ só após o cliente confirmar."""
    from sqlalchemy.orm import joinedload

    from app.services.role_capabilities import can_provide

    if not can_provide(prestador) and prestador.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Apenas quem presta pode sinalizar conclusão")

    req = get_request(db, request_id)
    order = _order_for_request(db, request_id)
    if order.prestador_id != prestador.id and prestador.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Este job não é seu")
    if order.payment_status != ServiceOrderPaymentStatus.PAID.value:
        raise HTTPException(status_code=400, detail="Aguarde o pagamento do contratante")
    if req.status == ServiceRequestStatus.DONE.value:
        raise HTTPException(status_code=400, detail="Serviço já concluído pelo cliente")
    if req.status not in (
        ServiceRequestStatus.PAID.value,
        ServiceRequestStatus.IN_PROGRESS.value,
    ):
        raise HTTPException(status_code=400, detail="Pedido não está em execução")

    req.status = ServiceRequestStatus.IN_PROGRESS.value
    db.commit()
    return db.scalar(
        select(ServiceRequest)
        .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
        .where(ServiceRequest.id == request_id)
    )


def client_confirm_complete(db: Session, contratante: User, request_id: UUID) -> ServiceRequest:
    """Cliente valida o serviço e libera o saldo na carteira do prestador/indicador."""
    from sqlalchemy.orm import joinedload

    from app.services.ledger_service import release_order_ledger

    req = get_request(db, request_id)
    if req.contratante_id != contratante.id and contratante.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Só o contratante confirma a conclusão")
    order = _order_for_request(db, request_id)
    if order.payment_status != ServiceOrderPaymentStatus.PAID.value:
        raise HTTPException(status_code=400, detail="Pagamento ainda não confirmado")
    if req.status == ServiceRequestStatus.DONE.value:
        return db.scalar(
            select(ServiceRequest)
            .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
            .where(ServiceRequest.id == request_id)
        )
    if req.status not in (
        ServiceRequestStatus.PAID.value,
        ServiceRequestStatus.IN_PROGRESS.value,
    ):
        raise HTTPException(status_code=400, detail="Pedido não está pronto para confirmação")

    from app.services.dispute_service import has_open_dispute

    if has_open_dispute(db, order.id):
        raise HTTPException(
            status_code=400,
            detail="Há um chamado aberto neste pedido — o repasse fica travado até a decisão do admin",
        )

    req.status = ServiceRequestStatus.DONE.value
    release_order_ledger(db, order)
    db.commit()
    return db.scalar(
        select(ServiceRequest)
        .options(joinedload(ServiceRequest.city), joinedload(ServiceRequest.category))
        .where(ServiceRequest.id == request_id)
    )
