"""Helpers compartilhados para montar um pedido aceito/pago nos testes."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy.orm import Session

from app.models.service_request import ServiceRequest, ServiceRequestStatus, ServiceUrgency
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service
from app.services.matching_service import set_prestador_categories
from app.services.service_order_payment import mark_order_paid


def open_request(db: Session, contratante, city, category) -> ServiceRequest:
    req = ServiceRequest(
        contratante_id=contratante.id,
        city_id=city.id,
        category_id=category.id,
        address_text="Rua Teste 100",
        description="Serviço de teste para cobertura",
        urgency=ServiceUrgency.FLEX.value,
        status=ServiceRequestStatus.OPEN.value,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


def quote_and_accept(db: Session, *, contratante, provider, city, category, amount="100.00"):
    set_prestador_categories(db, provider, [category.id])
    req = open_request(db, contratante, city, category)
    quote = marketplace_service.create_quote(
        db, provider, req.id, ServiceQuoteCreate(amount=Decimal(amount), message="ok")
    )
    order = marketplace_service.accept_quote(db, contratante, req.id, quote.id)
    return req, quote, order


def pay_order(db: Session, order, *, psp_provider="manual", psp_payment_id=None):
    return mark_order_paid(
        db,
        order,
        psp_provider=psp_provider,
        psp_payment_id=psp_payment_id,
    )


def confirm_complete(db: Session, contratante, request_id):
    """Cliente confirma e libera escrow."""
    return marketplace_service.client_confirm_complete(db, contratante, request_id)


def pay_and_release(db: Session, order, contratante, request_id, **kwargs):
    pay_order(db, order, **kwargs)
    return confirm_complete(db, contratante, request_id)
