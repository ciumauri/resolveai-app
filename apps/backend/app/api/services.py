"""APIs de catálogo, solicitações, orçamentos e pedidos."""

from __future__ import annotations

from datetime import datetime, timedelta, timezone
from decimal import Decimal
from urllib.parse import quote
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_role
from app.core.config import settings
from app.core.database import get_db
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_quote import ServiceQuote
from app.models.user import User, UserRole, VerificationStatus
from app.schemas.services import (
    CityOut,
    FeePreviewOut,
    InviteLinkOut,
    PrestadorProfileOut,
    ReferralCodeOut,
    ServiceCategoryOut,
    ServiceMessageCreate,
    ServiceMessageOut,
    ServiceOrderOut,
    ServiceQuoteCreate,
    ServiceQuoteOut,
    ServiceRequestCreate,
    ServiceRequestOut,
    ServiceReviewCreate,
    ServiceReviewOut,
    WalletOut,
)
from app.services import catalog_service, marketplace_service, matching_service, referral_service
from app.services.ledger_service import get_or_create_wallet
from app.services.platform_fee import split_service_gross
from app.services.service_order_payment import mark_order_paid_by_id
from app.schemas.services import ServiceOrderOut as OrderOut

router = APIRouter(prefix="/api", tags=["services"])


class OpenDisputeIn(BaseModel):
    reason: str = Field(..., min_length=3, max_length=120)
    client_message: str | None = Field(None, max_length=2000)


class ScheduleOrderIn(BaseModel):
    scheduled_at: datetime | None = Field(
        ..., description="Data e hora combinadas; null remove o agendamento"
    )


def _quotes_count(db: Session, request_id) -> int:
    return (
        db.scalar(
            select(func.count()).select_from(ServiceQuote).where(ServiceQuote.request_id == request_id)
        )
        or 0
    )


def _my_quote_id(db: Session, request_id, prestador_id) -> UUID | None:
    return db.scalar(
        select(ServiceQuote.id).where(
            ServiceQuote.request_id == request_id,
            ServiceQuote.prestador_id == prestador_id,
        )
    )


def _request_out(db: Session, req, *, viewer: User | None = None) -> ServiceRequestOut:
    from app.services import service_media_service

    base = ServiceRequestOut.model_validate(req)
    update: dict = {
        "city_name": req.city.name if req.city else None,
        "category_name": req.category.name if req.category else None,
        "notified_count": matching_service.notified_count(db, req.id),
        "quotes_count": _quotes_count(db, req.id),
        "photos": service_media_service.media_dicts(db, req.id),
    }
    if viewer and viewer.role in (UserRole.PRESTADOR, UserRole.GERENTE, UserRole.ADMIN):
        qid = _my_quote_id(db, req.id, viewer.id)
        update["quoted_by_me"] = qid is not None
        update["my_quote_id"] = qid
    return base.model_copy(update=update)


@router.get("/cities", response_model=list[CityOut])
def cities(db: Session = Depends(get_db)):
    return catalog_service.list_active_cities(db)


@router.get("/categories", response_model=list[ServiceCategoryOut])
def categories(db: Session = Depends(get_db)):
    rows = catalog_service.list_categories_admin(db)
    return [
        ServiceCategoryOut(
            id=r["id"],
            slug=r["slug"],
            name=r["name"],
            description=r.get("description"),
            active=r["active"],
            prestadores_count=r.get("prestadores_count", 0),
        )
        for r in rows
        if r.get("active")
    ]


@router.get("/fees/preview", response_model=FeePreviewOut)
def fee_preview(
    amount: Decimal = Query(..., gt=Decimal("0")),
    db: Session = Depends(get_db),
):
    from app.services.ledger_settings_service import get_referral_split_percents

    gross = Decimal(str(amount)).quantize(Decimal("0.01"))
    platform_pct, referral_pct, referrer_pct = get_referral_split_percents(db)
    split = split_service_gross(gross, platform_pct, referral_pct)
    referrer_fee = (gross * referrer_pct / Decimal("100")).quantize(Decimal("0.01"))
    manager_fee = (split.referral - referrer_fee).quantize(Decimal("0.01"))
    return FeePreviewOut(
        gross=gross,
        platform_fee=split.platform,
        referral_fee=split.referral,
        manager_fee=manager_fee,
        referrer_fee=referrer_fee,
        provider_net=split.provider,
        platform_fee_percent=platform_pct,
        referral_fee_percent=referral_pct,
    )


@router.post("/service-requests", response_model=ServiceRequestOut, status_code=201)
def create_service_request(
    data: ServiceRequestCreate,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    req = marketplace_service.create_request(db, current_user, data)
    return _request_out(db, req)


@router.get("/service-requests/mine", response_model=list[ServiceRequestOut])
def my_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = marketplace_service.list_mine_contratante(db, current_user)
    return [_request_out(db, req) for req in items]


@router.get("/service-requests/open", response_model=list[ServiceRequestOut])
def open_requests(
    urgency: str | None = Query(None),
    bairro: str | None = Query(None),
    category_id: UUID | None = Query(None),
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    items = marketplace_service.list_open_for_prestador(
        db,
        current_user,
        urgency=urgency,
        neighborhood=bairro,
        category_id=category_id,
    )
    return [_request_out(db, req, viewer=current_user) for req in items]


@router.get("/service-requests/{request_id}", response_model=ServiceRequestOut)
def get_request(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req = marketplace_service.get_request(db, request_id)
    if current_user.role not in (UserRole.ADMIN, UserRole.PRESTADOR, UserRole.GERENTE) and req.contratante_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem acesso")
    return _request_out(db, req, viewer=current_user)


@router.post("/service-requests/{request_id}/photos", status_code=201)
async def upload_request_photo(
    request_id: UUID,
    file: UploadFile = File(...),
    kind: str = Query("REQUEST"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import service_media_service

    row = await service_media_service.upload_media(
        db, user=current_user, request_id=request_id, kind=kind, file=file
    )
    return {
        "id": str(row.id),
        "kind": row.kind,
        "url": row.url,
        "content_type": row.content_type,
    }


@router.get("/service-requests/{request_id}/photos")
def list_request_photos(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import service_media_service

    req = marketplace_service.get_request(db, request_id)
    if current_user.role not in (UserRole.ADMIN, UserRole.PRESTADOR, UserRole.GERENTE) and req.contratante_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem acesso")
    return {"items": service_media_service.media_dicts(db, request_id)}


def _message_out(msg, current_user: User) -> ServiceMessageOut:
    sender = msg.sender
    name = None
    if sender:
        name = sender.full_name or (sender.email.split("@")[0] if sender.email else None)
    return ServiceMessageOut(
        id=msg.id,
        request_id=msg.request_id,
        prestador_id=msg.prestador_id,
        sender_id=msg.sender_id,
        body=msg.body,
        created_at=msg.created_at,
        read_at=msg.read_at,
        mine=msg.sender_id == current_user.id,
        sender_name=name,
    )


@router.get("/service-requests/{request_id}/messages", response_model=list[ServiceMessageOut])
def list_request_messages(
    request_id: UUID,
    prestador_id: UUID | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import chat_service

    items = chat_service.list_messages(db, request_id, current_user, prestador_id)
    return [_message_out(m, current_user) for m in items]


@router.post(
    "/service-requests/{request_id}/messages",
    response_model=ServiceMessageOut,
    status_code=201,
)
def create_request_message(
    request_id: UUID,
    payload: ServiceMessageCreate,
    prestador_id: UUID | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import chat_service

    msg = chat_service.send_message(
        db, request_id, current_user, payload.body, prestador_id
    )
    return _message_out(msg, current_user)


@router.post("/service-requests/{request_id}/messages/read")
def read_request_messages(
    request_id: UUID,
    prestador_id: UUID | None = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import chat_service

    return {"read": chat_service.mark_read(db, request_id, current_user, prestador_id)}


@router.get("/me/unread-messages")
def my_unread_messages(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import chat_service

    by_request, by_thread = chat_service.unread_counts(db, current_user)
    return {
        "total": sum(by_request.values()),
        "by_request": by_request,
        "by_thread": by_thread,
    }


@router.post("/service-requests/{request_id}/quotes", response_model=ServiceQuoteOut, status_code=201)
def post_quote(
    request_id: UUID,
    data: ServiceQuoteCreate,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE"])),
    db: Session = Depends(get_db),
):
    quote = marketplace_service.create_quote(db, current_user, request_id, data)
    return ServiceQuoteOut.model_validate(quote)


@router.patch(
    "/service-requests/{request_id}/quotes/{quote_id}",
    response_model=ServiceQuoteOut,
)
def patch_quote(
    request_id: UUID,
    quote_id: UUID,
    data: ServiceQuoteCreate,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE"])),
    db: Session = Depends(get_db),
):
    quote = marketplace_service.update_quote(db, current_user, request_id, quote_id, data)
    return ServiceQuoteOut.model_validate(quote)


@router.get("/service-requests/{request_id}/quotes", response_model=list[ServiceQuoteOut])
def get_quotes(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quotes = marketplace_service.list_quotes(db, request_id, current_user)
    from app.services import prestador_profile_service, review_service

    enriched: list[tuple] = []
    for q in quotes:
        item = ServiceQuoteOut.model_validate(q)
        u = getattr(q, "prestador", None) or db.get(User, q.prestador_id)
        email = u.email if u else None
        name = (getattr(u, "full_name", None) if u else None) or (email.split("@")[0] if email else None)
        rating, _ = review_service.average_rating_for_user(db, q.prestador_id) if u else (0.0, 0)
        paid_jobs = (
            db.scalar(
                select(func.count())
                .select_from(ServiceOrder)
                .where(
                    ServiceOrder.prestador_id == q.prestador_id,
                    ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
                )
            )
            or 0
        )
        filled = item.model_copy(
            update={
                "prestador_email": email,
                "prestador_name": name,
                "prestador_rating": rating,
                "prestador_paid_jobs": int(paid_jobs),
            }
        )
        enriched.append((filled, u))
    enriched.sort(key=lambda pair: prestador_profile_service.quote_sort_key(pair[0], pair[1]))
    return [item for item, _ in enriched]


@router.post(
    "/service-requests/{request_id}/quotes/{quote_id}/accept",
    response_model=ServiceOrderOut,
)
def accept_quote(
    request_id: UUID,
    quote_id: UUID,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    order = marketplace_service.accept_quote(db, current_user, request_id, quote_id)
    return ServiceOrderOut.model_validate(order)


@router.get("/service-requests/{request_id}/order", response_model=ServiceOrderOut)
def get_order_for_request(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from sqlalchemy import select
    from app.models.service_order import ServiceOrder

    req = marketplace_service.get_request(db, request_id)
    order = db.scalar(
        select(ServiceOrder)
        .where(ServiceOrder.request_id == request_id)
        .order_by(ServiceOrder.created_at.desc())
    )
    if not order:
        raise HTTPException(status_code=404, detail="Pedido ainda não criado")

    allowed = {
        req.contratante_id,
        order.prestador_id,
        order.referred_by_user_id,
    }
    if current_user.role != UserRole.ADMIN and current_user.id not in allowed:
        raise HTTPException(status_code=403, detail="Sem acesso")
    return ServiceOrderOut.model_validate(order)


@router.post("/service-requests/{request_id}/provider-complete", response_model=ServiceRequestOut)
def provider_complete(
    request_id: UUID,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """Prestador sinaliza execução. O valor só libera quando o cliente confirmar."""
    req = marketplace_service.provider_mark_complete(db, current_user, request_id)
    return _request_out(db, req)


@router.post("/service-requests/{request_id}/confirm-complete", response_model=ServiceRequestOut)
def confirm_complete(
    request_id: UUID,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """Cliente confirma conclusão e libera escrow na carteira."""
    req = marketplace_service.client_confirm_complete(db, current_user, request_id)
    return _request_out(db, req)


@router.post("/service-orders/{order_id}/disputes")
def open_order_dispute(
    order_id: UUID,
    body: OpenDisputeIn,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """Cliente abre chamado (A12) — trava o repasse até decisão no admin (D7)."""
    from app.services import dispute_service

    d = dispute_service.open_dispute(
        db,
        user=current_user,
        order_id=order_id,
        reason=body.reason,
        client_message=body.client_message,
    )
    return dispute_service.get_dispute(db, d.id)


@router.get("/service-orders/{order_id}", response_model=ServiceOrderOut)
def get_order(
    order_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    order = marketplace_service.get_order(db, order_id)
    if current_user.role != UserRole.ADMIN and current_user.id not in (
        order.contratante_id,
        order.prestador_id,
        order.referred_by_user_id,
    ):
        raise HTTPException(status_code=403, detail="Sem acesso")
    return ServiceOrderOut.model_validate(order)


@router.post("/service-orders/{order_id}/schedule", response_model=ServiceOrderOut)
def schedule_order(
    order_id: UUID,
    payload: ScheduleOrderIn,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Combina (ou remove) a data e hora de execução do job pago."""
    order = marketplace_service.get_order(db, order_id)
    if current_user.role != UserRole.ADMIN and current_user.id not in (
        order.contratante_id,
        order.prestador_id,
    ):
        raise HTTPException(status_code=403, detail="Sem acesso")
    if order.payment_status != ServiceOrderPaymentStatus.PAID.value:
        raise HTTPException(
            status_code=400,
            detail="O pedido precisa estar pago para combinar data e hora.",
        )

    when = payload.scheduled_at
    if when is not None:
        if when.tzinfo is None:
            when = when.replace(tzinfo=timezone.utc)
        if when < datetime.now(timezone.utc) - timedelta(minutes=5):
            raise HTTPException(status_code=400, detail="Escolha uma data e hora futuras.")

    order.scheduled_at = when
    db.commit()
    db.refresh(order)
    return OrderOut.model_validate(order)


@router.post("/service-orders/{order_id}/pay-manual", response_model=ServiceOrderOut)
def pay_manual(
    order_id: UUID,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """
    Confirma pagamento na plataforma (MVP / sandbox).
    Em produção, preferir PIX MP + webhook; este endpoint simula o PAID + ledger.
    """
    order = marketplace_service.get_order(db, order_id)
    if current_user.role != UserRole.ADMIN and order.contratante_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem acesso")
    paid = mark_order_paid_by_id(db, order_id, psp_provider="manual")
    return OrderOut.model_validate(paid)


@router.post("/service-orders/{order_id}/confirm-pix", response_model=ServiceOrderOut)
def confirm_pix(
    order_id: UUID,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """
    Reconsulta o pagamento PIX no Mercado Pago e marca PAID se aprovado.
    Útil quando o webhook atrasa ou o app está em ambiente local sem URL pública.
    """
    from decimal import Decimal

    from app.services.mercado_pago_payment_verify import verify_mercado_pago_payment_for_order
    from app.services.mercado_pago_settings_service import MercadoPagoSettingsService
    from app.services.service_order_payment import mark_order_paid

    order = marketplace_service.get_order(db, order_id)
    if current_user.role != UserRole.ADMIN and order.contratante_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem acesso")
    if not order.psp_payment_id:
        raise HTTPException(status_code=400, detail="Pedido sem pagamento PIX gerado")
    creds = MercadoPagoSettingsService(db).get_active_credentials()
    if not creds or not creds.get("access_token"):
        raise HTTPException(status_code=400, detail="Mercado Pago não configurado no admin")
    try:
        verify_mercado_pago_payment_for_order(
            creds["access_token"],
            int(order.psp_payment_id),
            Decimal(str(order.gross_amount)),
            is_pix=True,
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e
    paid = mark_order_paid(
        db, order, psp_provider="mercado_pago", psp_payment_id=str(order.psp_payment_id)
    )
    return OrderOut.model_validate(paid)


@router.get("/me/referral-code", response_model=ReferralCodeOut)
def my_referral_code(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE"])),
    db: Session = Depends(get_db),
):
    rc = referral_service.ensure_referral_code(db, current_user)
    return ReferralCodeOut.model_validate(rc)


@router.post("/me/referral-code/regenerate", response_model=ReferralCodeOut)
def regenerate_my_referral_code(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE"])),
    db: Session = Depends(get_db),
):
    rc = referral_service.regenerate_referral_code(db, current_user)
    return ReferralCodeOut.model_validate(rc)


@router.get("/me/invite", response_model=InviteLinkOut)
def my_invite(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE"])),
    db: Session = Depends(get_db),
):
    rc = referral_service.ensure_referral_code(db, current_user)
    base = (settings.frontend_url or "https://resolveai.app").rstrip("/")
    deep = f"{base}/entrar?codigo={rc.code}"
    message = (
        f"Olá! Quero te indicar no Resolveaí. Use o código {rc.code} no cadastro de prestador: {deep}"
    )
    return InviteLinkOut(
        code=rc.code,
        message=message,
        whatsapp_url=f"https://wa.me/?text={quote(message)}",
    )


class PrestadorCategoriesBody(BaseModel):
    category_ids: list[UUID] = Field(default_factory=list)


@router.get("/me/prestador-categories", response_model=list[UUID])
def get_my_prestador_categories(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    return matching_service.list_prestador_category_ids(db, current_user.id)


@router.put("/me/prestador-categories", response_model=list[UUID])
def put_my_prestador_categories(
    data: PrestadorCategoriesBody,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    return matching_service.set_prestador_categories(db, current_user, data.category_ids)


@router.get("/prestadores/{user_id}/profile", response_model=PrestadorProfileOut)
def prestador_profile(
    user_id: UUID,
    db: Session = Depends(get_db),
):
    user = db.get(User, user_id)
    from app.services.role_capabilities import can_provide

    if not user or not can_provide(user) or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Prestador não encontrado")
    paid_jobs = (
        db.scalar(
            select(func.count())
            .select_from(ServiceOrder)
            .where(
                ServiceOrder.prestador_id == user_id,
                ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
            )
        )
        or 0
    )
    city_name = None
    if user.city_id:
        from app.models.city import City

        city = db.get(City, user.city_id)
        city_name = city.name if city else None
    from app.services import review_service, prestador_profile_service

    rating, rating_count = review_service.average_rating_for_user(db, user_id)
    return PrestadorProfileOut(
        id=user.id,
        email=user.email,
        full_name=getattr(user, "full_name", None),
        slug=getattr(user, "slug", None),
        city_id=user.city_id,
        city_name=city_name,
        paid_jobs=paid_jobs,
        rating=rating,
        rating_count=rating_count,
        avg_response_hours=2,
        category_ids=matching_service.list_prestador_category_ids(db, user.id),
        verified=getattr(user, "verification_status", None) == VerificationStatus.APPROVED.value,
        bio=getattr(user, "bio", None),
        service_radius_km=getattr(user, "service_radius_km", None),
        portfolio_urls=prestador_profile_service.portfolio_urls(user),
    )


class PrestadorProfileUpdate(BaseModel):
    bio: str | None = None
    service_radius_km: float | None = None
    base_lat: float | None = None
    base_lng: float | None = None


@router.patch("/me/prestador-profile", response_model=PrestadorProfileOut)
def patch_my_prestador_profile(
    data: PrestadorProfileUpdate,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import prestador_profile_service

    user = prestador_profile_service.update_profile(
        db,
        current_user,
        bio=data.bio,
        service_radius_km=data.service_radius_km,
        base_lat=data.base_lat,
        base_lng=data.base_lng,
    )
    return prestador_profile(
        user_id=user.id,
        db=db,
    )


@router.post("/me/prestador-photos")
async def upload_my_portfolio_photo(
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import prestador_profile_service

    urls = await prestador_profile_service.add_portfolio_photo(db, current_user, file)
    return {"portfolio_urls": urls}


@router.delete("/me/prestador-photos")
def delete_my_portfolio_photo(
    url: str = Query(...),
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import prestador_profile_service

    urls = prestador_profile_service.remove_portfolio_photo(db, current_user, url)
    return {"portfolio_urls": urls}


@router.post(
    "/service-orders/{order_id}/reviews",
    response_model=ServiceReviewOut,
    status_code=201,
)
def create_order_review(
    order_id: UUID,
    data: ServiceReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Avaliação mútua: contratante ↔ prestador, uma vez cada, após conclusão."""
    from app.services import review_service

    order = marketplace_service.get_order(db, order_id)
    review = review_service.create_review(
        db,
        order=order,
        reviewer=current_user,
        rating=data.rating,
        comment=data.comment,
    )
    return ServiceReviewOut.model_validate(review).model_copy(
        update={"reviewer_email": current_user.email}
    )


@router.get("/service-orders/{order_id}/reviews", response_model=list[ServiceReviewOut])
def list_order_reviews(
    order_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import review_service

    order = marketplace_service.get_order(db, order_id)
    if current_user.role != UserRole.ADMIN and current_user.id not in (
        order.contratante_id,
        order.prestador_id,
    ):
        raise HTTPException(status_code=403, detail="Sem acesso")
    items = []
    for r in review_service.list_reviews_for_order(db, order_id):
        u = db.get(User, r.reviewer_id)
        items.append(
            ServiceReviewOut.model_validate(r).model_copy(
                update={"reviewer_email": u.email if u else None}
            )
        )
    return items


@router.get("/service-orders/{order_id}/my-review")
def my_order_review(
    order_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    from app.services import review_service

    order = marketplace_service.get_order(db, order_id)
    if current_user.role != UserRole.ADMIN and current_user.id not in (
        order.contratante_id,
        order.prestador_id,
    ):
        raise HTTPException(status_code=403, detail="Sem acesso")
    review = review_service.get_my_review_for_order(db, order_id, current_user.id)
    if not review:
        return {"review": None}
    return {
        "review": ServiceReviewOut.model_validate(review).model_copy(
            update={"reviewer_email": current_user.email}
        )
    }


@router.get("/me/wallet", response_model=WalletOut)
def my_wallet(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    wallet = get_or_create_wallet(db, current_user.id)
    db.commit()
    return WalletOut.model_validate(wallet)


@router.get("/me/wallet/transactions")
def my_wallet_transactions(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
    limit: int = Query(50, ge=1, le=100),
):
    """Extrato / movimentação da carteira (B6).

    Não lista *_HOLD: são retenção interna; o saldo 'Pendente' já cobre isso.
    Evita parecer crédito duplicado (HOLD + liberação).
    """
    from sqlalchemy import select

    from app.models.wallet import WalletTransaction

    wallet = get_or_create_wallet(db, current_user.id)
    db.commit()
    rows = list(
        db.scalars(
            select(WalletTransaction)
            .where(WalletTransaction.wallet_id == wallet.id)
            .order_by(WalletTransaction.created_at.desc())
            .limit(limit * 3)  # margem p/ filtrar HOLDs
        ).all()
    )

    def label_for(reason: str | None, tx_type: str) -> str:
        r = (reason or "").upper()
        if r == "PROVIDER_EARNING":
            return "Serviço · 80%"
        if r == "WITHDRAWAL_PENDING":
            return "Saque PIX · em análise"
        if r == "WITHDRAWAL_PAID":
            return "Saque PIX · pago"
        if r == "WITHDRAWAL_REJECTED":
            return "Saque PIX · devolvido"
        if r == "MANAGER_COMMISSION":
            return "Comissão de rede"
        if r == "REFERRAL_COMMISSION":
            return "Indicação"
        return "Movimentação" if tx_type == "CREDIT" else "Débito"

    items = []
    for t in rows:
        reason = (t.reason or "").upper()
        if reason.endswith("_HOLD"):
            continue
        tx_type = t.type.value if hasattr(t.type, "value") else str(t.type)
        short = None
        if t.service_order_id:
            short = str(t.service_order_id).replace("-", "")[:4].upper()
        label = label_for(t.reason, tx_type)
        if short and label.startswith("Serviço"):
            label = f"Serviço #{short} · 80%"
        items.append(
            {
                "id": str(t.id),
                "amount": str(t.amount),
                "type": tx_type,
                "reason": t.reason,
                "label": label,
                "service_order_id": str(t.service_order_id) if t.service_order_id else None,
                "created_at": t.created_at.isoformat() if t.created_at else None,
            }
        )
        if len(items) >= limit:
            break

    return {"items": items}


@router.get("/me/service-orders")
def my_service_orders(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """Jobs do prestador (aceitos / pagos / em execução)."""
    from sqlalchemy import select

    from app.models.service_request import ServiceRequest

    orders = db.scalars(
        select(ServiceOrder)
        .where(ServiceOrder.prestador_id == current_user.id)
        .order_by(ServiceOrder.created_at.desc())
        .limit(100)
    ).all()
    items = []
    for o in orders:
        req = db.get(ServiceRequest, o.request_id)
        title = None
        if req:
            title = req.title
            if not title and req.category_id:
                from app.models.service_category import ServiceCategory

                cat = db.get(ServiceCategory, req.category_id)
                title = cat.name if cat else None
        contratante = db.get(User, o.contratante_id) if o.contratante_id else None
        items.append(
            {
                "id": str(o.id),
                "request_id": str(o.request_id),
                "gross_amount": str(o.gross_amount),
                "provider_net": str(o.provider_net),
                "payment_status": o.payment_status,
                "title": title,
                "status": req.status if req else None,
                "address_text": req.address_text if req else None,
                "neighborhood": req.neighborhood if req else None,
                "urgency": req.urgency if req else None,
                "contratante_name": (contratante.full_name if contratante else None),
                "requested_at": req.created_at.isoformat() if req and req.created_at else None,
                "created_at": o.created_at.isoformat() if o.created_at else None,
                "paid_at": o.paid_at.isoformat() if o.paid_at else None,
                "scheduled_at": o.scheduled_at.isoformat() if o.scheduled_at else None,
            }
        )
    return {"items": items}


@router.get("/me/quotes")
def my_quotes(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    """Orçamentos enviados pelo prestador (aba Orçados em B11)."""
    from sqlalchemy import select

    from app.models.service_quote import ServiceQuote
    from app.models.service_request import ServiceRequest

    quotes = db.scalars(
        select(ServiceQuote)
        .where(ServiceQuote.prestador_id == current_user.id)
        .order_by(ServiceQuote.created_at.desc())
        .limit(100)
    ).all()
    items = []
    for q in quotes:
        req = db.get(ServiceRequest, q.request_id)
        title = None
        if req:
            title = req.title
            if not title and req.category_id:
                from app.models.service_category import ServiceCategory

                cat = db.get(ServiceCategory, req.category_id)
                title = cat.name if cat else None
        items.append(
            {
                "id": str(q.id),
                "request_id": str(q.request_id),
                "amount": str(q.amount),
                "status": q.status,
                "message": q.message,
                "title": title,
                "request_status": req.status if req else None,
                "neighborhood": req.neighborhood if req else None,
                "created_at": q.created_at.isoformat() if q.created_at else None,
            }
        )
    return {"items": items}


@router.get("/me/network")
def my_network(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE"])),
    db: Session = Depends(get_db),
):
    from app.services.admin_finance_service import gerente_network

    return gerente_network(db, current_user)


@router.get("/me/network/{user_id}")
def my_network_member(
    user_id: UUID,
    current_user: User = Depends(require_role(["GERENTE"])),
    db: Session = Depends(get_db),
):
    from app.services.admin_finance_service import gerente_network_member

    return gerente_network_member(db, current_user, user_id)


class WithdrawalCreateBody(BaseModel):
    amount: Decimal = Field(gt=Decimal("0"))


@router.post("/me/withdrawals", status_code=201)
def create_withdrawal(
    data: WithdrawalCreateBody,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services.withdrawal_service import request_withdrawal

    wr = request_withdrawal(db, current_user, data.amount)
    return {
        "id": str(wr.id),
        "amount_brl": str(wr.amount_brl),
        "status": wr.status,
        "created_at": wr.created_at.isoformat() if wr.created_at else None,
    }


@router.get("/me/withdrawals")
def my_withdrawals(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services.withdrawal_service import list_my_withdrawals

    items = list_my_withdrawals(db, current_user)
    return {
        "items": [
            {
                "id": str(w.id),
                "amount_brl": str(w.amount_brl),
                "status": w.status,
                "created_at": w.created_at.isoformat() if w.created_at else None,
                "processed_at": w.processed_at.isoformat() if w.processed_at else None,
            }
            for w in items
        ]
    }


class PixCheckoutBody(BaseModel):
    payer_first_name: str = Field(min_length=1, max_length=50)
    payer_last_name: str = Field(min_length=1, max_length=50)
    payer_document_type: str = Field(pattern="^(CPF|CNPJ|cpf|cnpj)$")
    payer_document_number: str = Field(min_length=11, max_length=18)


@router.post("/service-orders/{order_id}/checkout/pix")
def checkout_pix(
    order_id: UUID,
    data: PixCheckoutBody,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services.service_checkout_service import create_pix_for_order

    order = marketplace_service.get_order(db, order_id)
    return create_pix_for_order(
        db,
        order,
        current_user,
        payer_first_name=data.payer_first_name,
        payer_last_name=data.payer_last_name,
        payer_document_type=data.payer_document_type.upper(),
        payer_document_number=data.payer_document_number,
    )
