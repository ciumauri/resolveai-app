"""APIs de catálogo, solicitações, orçamentos e pedidos."""

from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user, require_role
from app.core.database import get_db
from app.models.user import User, UserRole
from app.schemas.services import (
    CityOut,
    ReferralCodeOut,
    ServiceCategoryOut,
    ServiceOrderOut,
    ServiceQuoteCreate,
    ServiceQuoteOut,
    ServiceRequestCreate,
    ServiceRequestOut,
    WalletOut,
)
from app.services import catalog_service, marketplace_service, referral_service
from app.services.ledger_service import get_or_create_wallet
from app.services.service_order_payment import mark_order_paid_by_id
from app.schemas.services import ServiceOrderOut as OrderOut

router = APIRouter(prefix="/api", tags=["services"])


@router.get("/cities", response_model=list[CityOut])
def cities(db: Session = Depends(get_db)):
    return catalog_service.list_active_cities(db)


@router.get("/categories", response_model=list[ServiceCategoryOut])
def categories(db: Session = Depends(get_db)):
    return catalog_service.list_active_categories(db)


@router.post("/service-requests", response_model=ServiceRequestOut, status_code=201)
def create_service_request(
    data: ServiceRequestCreate,
    current_user: User = Depends(require_role(["CONTRATANTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    req = marketplace_service.create_request(db, current_user, data)
    base = ServiceRequestOut.model_validate(req)
    return base.model_copy(
        update={
            "city_name": req.city.name if req.city else None,
            "category_name": req.category.name if req.category else None,
        }
    )


@router.get("/service-requests/mine", response_model=list[ServiceRequestOut])
def my_requests(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    items = marketplace_service.list_mine_contratante(db, current_user)
    out = []
    for req in items:
        base = ServiceRequestOut.model_validate(req)
        out.append(
            base.model_copy(
                update={
                    "city_name": req.city.name if req.city else None,
                    "category_name": req.category.name if req.category else None,
                }
            )
        )
    return out


@router.get("/service-requests/open", response_model=list[ServiceRequestOut])
def open_requests(
    current_user: User = Depends(require_role(["PRESTADOR", "ADMIN"])),
    db: Session = Depends(get_db),
):
    items = marketplace_service.list_open_for_prestador(db, current_user)
    out = []
    for req in items:
        base = ServiceRequestOut.model_validate(req)
        out.append(
            base.model_copy(
                update={
                    "city_name": req.city.name if req.city else None,
                    "category_name": req.category.name if req.category else None,
                }
            )
        )
    return out


@router.get("/service-requests/{request_id}", response_model=ServiceRequestOut)
def get_request(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req = marketplace_service.get_request(db, request_id)
    if current_user.role not in (UserRole.ADMIN, UserRole.PRESTADOR) and req.contratante_id != current_user.id:
        raise HTTPException(status_code=403, detail="Sem acesso")
    base = ServiceRequestOut.model_validate(req)
    return base.model_copy(
        update={
            "city_name": req.city.name if req.city else None,
            "category_name": req.category.name if req.category else None,
        }
    )


@router.post("/service-requests/{request_id}/quotes", response_model=ServiceQuoteOut, status_code=201)
def post_quote(
    request_id: UUID,
    data: ServiceQuoteCreate,
    current_user: User = Depends(require_role(["PRESTADOR"])),
    db: Session = Depends(get_db),
):
    quote = marketplace_service.create_quote(db, current_user, request_id, data)
    return ServiceQuoteOut.model_validate(quote)


@router.get("/service-requests/{request_id}/quotes", response_model=list[ServiceQuoteOut])
def get_quotes(
    request_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    quotes = marketplace_service.list_quotes(db, request_id, current_user)
    out = []
    for q in quotes:
        item = ServiceQuoteOut.model_validate(q)
        email = q.prestador.email if getattr(q, "prestador", None) else None
        if email is None:
            u = db.get(User, q.prestador_id)
            email = u.email if u else None
        out.append(item.model_copy(update={"prestador_email": email}))
    return out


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


@router.get("/me/referral-code", response_model=ReferralCodeOut)
def my_referral_code(
    current_user: User = Depends(require_role(["GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    rc = referral_service.ensure_referral_code(db, current_user)
    return ReferralCodeOut.model_validate(rc)


@router.get("/me/wallet", response_model=WalletOut)
def my_wallet(
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    wallet = get_or_create_wallet(db, current_user.id)
    db.commit()
    return WalletOut.model_validate(wallet)


@router.get("/me/network")
def my_network(
    current_user: User = Depends(require_role(["GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services.admin_finance_service import gerente_network

    return gerente_network(db, current_user)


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
