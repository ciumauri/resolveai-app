"""Fulfillment de pagamento de ServiceOrder."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_request import ServiceRequest, ServiceRequestStatus
from app.services.ledger_service import apply_order_ledger


def mark_order_paid(
    db: Session,
    order: ServiceOrder,
    *,
    psp_provider: str,
    psp_payment_id: str | None = None,
) -> ServiceOrder:
    if order.payment_status == ServiceOrderPaymentStatus.PAID.value:
        return order
    if order.payment_status != ServiceOrderPaymentStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Pedido não está pendente de pagamento")

    order.payment_status = ServiceOrderPaymentStatus.PAID.value
    order.psp_provider = psp_provider
    if psp_payment_id:
        order.psp_payment_id = psp_payment_id
    order.paid_at = datetime.now(timezone.utc)

    req = db.get(ServiceRequest, order.request_id)
    if req:
        req.status = ServiceRequestStatus.PAID.value

    apply_order_ledger(db, order)
    db.commit()
    db.refresh(order)
    return order


def mark_order_paid_by_id(db: Session, order_id: UUID, *, psp_provider: str = "manual") -> ServiceOrder:
    order = db.get(ServiceOrder, order_id)
    if not order:
        raise HTTPException(status_code=404, detail="Pedido não encontrado")
    return mark_order_paid(db, order, psp_provider=psp_provider)


def try_fulfill_by_psp_payment_id(db: Session, psp_payment_id: str, psp_provider: str) -> ServiceOrder | None:
    from sqlalchemy import select

    order = db.scalar(
        select(ServiceOrder).where(ServiceOrder.psp_payment_id == str(psp_payment_id))
    )
    if not order:
        return None
    return mark_order_paid(db, order, psp_provider=psp_provider, psp_payment_id=str(psp_payment_id))
