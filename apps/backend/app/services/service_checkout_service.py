"""Checkout PIX (Mercado Pago) para ServiceOrder + fallback manual."""

from __future__ import annotations

from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.user import User
from app.services.mercado_pago_pix_service import create_pix_payment
from app.services.mercado_pago_settings_service import MercadoPagoSettingsService
from app.services.payment_routing_service import PaymentRoutingService


def _pix_notification_url() -> str | None:
    base = (settings.api_public_url or "").strip().rstrip("/")
    if not base:
        return None
    return f"{base}/api/webhooks/mercadopago"


def create_pix_for_order(
    db: Session,
    order: ServiceOrder,
    contratante: User,
    *,
    payer_first_name: str,
    payer_last_name: str,
    payer_document_type: str,
    payer_document_number: str,
) -> dict:
    if order.payment_status != ServiceOrderPaymentStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Pedido não está pendente")
    if order.contratante_id != contratante.id and contratante.role.value != "ADMIN":
        raise HTTPException(status_code=403, detail="Sem acesso")

    routing = PaymentRoutingService(db).get_admin_response()
    if (routing.pix_provider or "").lower() not in ("mercado_pago", "mercadopago"):
        raise HTTPException(
            status_code=400,
            detail="PIX Mercado Pago não está ativo no encaminhamento. Use pay-manual ou configure o gateway.",
        )

    creds = MercadoPagoSettingsService(db).get_active_credentials()
    if not creds or not creds.get("access_token"):
        raise HTTPException(status_code=400, detail="Mercado Pago não configurado no admin")

    try:
        result = create_pix_payment(
            creds["access_token"],
            transaction_amount=Decimal(str(order.gross_amount)),
            payer_email=contratante.email,
            payer_first_name=payer_first_name,
            payer_last_name=payer_last_name,
            payer_identification_type=payer_document_type,
            payer_identification_number=payer_document_number,
            description=f"resolveai-app pedido {order.id}",
            external_reference=str(order.id),
            notification_url=_pix_notification_url(),
        )
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e

    order.psp_provider = "mercado_pago"
    order.psp_payment_id = str(result.get("payment_id") or "")
    db.commit()
    db.refresh(order)
    return {
        "order_id": str(order.id),
        "payment_id": result.get("payment_id"),
        "status": result.get("status"),
        "qr_code": result.get("qr_code"),
        "qr_code_base64": result.get("qr_code_base64"),
    }
