"""Webhooks PSP — fulfillment de ServiceOrder com verificação MP."""

from __future__ import annotations

import logging
from decimal import Decimal
from typing import Any

from fastapi import APIRouter, Depends, Request
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models.service_order import ServiceOrder
from app.services.mercado_pago_payment_verify import verify_mercado_pago_payment_for_order
from app.services.mercado_pago_settings_service import MercadoPagoSettingsService
from app.services.service_order_payment import mark_order_paid
from app.services import webhook_log_service

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])


def _extract_mp_payment_id(payload: dict[str, Any], query: dict[str, Any]) -> str | None:
    data = payload.get("data") if isinstance(payload.get("data"), dict) else {}
    pid = data.get("id") or payload.get("id") or query.get("data.id") or query.get("id")
    if pid is None:
        return None
    return str(pid)


@router.post("/mercadopago")
@router.get("/mercadopago")
async def mercadopago_webhook(request: Request, db: Session = Depends(get_db)):
    query = dict(request.query_params)
    payload: dict[str, Any] = {}
    if request.method == "POST":
        try:
            payload = await request.json()
        except Exception:
            payload = {}

    topic = (payload.get("type") or payload.get("action") or query.get("type") or "").lower()
    pid = _extract_mp_payment_id(payload, query)
    logger.info("MP webhook topic=%s payment_id=%s", topic, pid)

    if not pid:
        webhook_log_service.log_webhook_event(
            db,
            provider="mercado_pago",
            topic=topic or None,
            status="ignored",
            detail="Sem payment_id",
            http_status=200,
            payload=payload or query,
        )
        return {"ok": True, "product": "resolveai-app"}

    order = db.scalar(select(ServiceOrder).where(ServiceOrder.psp_payment_id == str(pid)))
    if not order:
        webhook_log_service.log_webhook_event(
            db,
            provider="mercado_pago",
            topic=topic or None,
            external_id=pid,
            status="ignored",
            detail="Nenhum ServiceOrder com psp_payment_id",
            http_status=200,
            payload=payload or query,
        )
        return {"ok": True}

    creds = MercadoPagoSettingsService(db).get_active_credentials()
    if not creds or not creds.get("access_token"):
        webhook_log_service.log_webhook_event(
            db,
            provider="mercado_pago",
            topic=topic or None,
            external_id=pid,
            status="error",
            detail="Credenciais MP ausentes",
            http_status=200,
            payload=payload or query,
        )
        return {"ok": True}

    try:
        verify_mercado_pago_payment_for_order(
            creds["access_token"],
            int(pid),
            Decimal(str(order.gross_amount)),
            is_pix=True,
        )
        mark_order_paid(db, order, psp_provider="mercado_pago", psp_payment_id=str(pid))
        webhook_log_service.log_webhook_event(
            db,
            provider="mercado_pago",
            topic=topic or None,
            external_id=pid,
            status="processed",
            detail=f"Order {order.id} PAID",
            http_status=200,
            payload=payload or query,
        )
    except ValueError as e:
        webhook_log_service.log_webhook_event(
            db,
            provider="mercado_pago",
            topic=topic or None,
            external_id=pid,
            status="ignored",
            detail=str(e)[:500],
            http_status=200,
            payload=payload or query,
        )
    except Exception as e:
        logger.exception("Falha webhook MP payment_id=%s", pid)
        webhook_log_service.log_webhook_event(
            db,
            provider="mercado_pago",
            topic=topic or None,
            external_id=pid,
            status="error",
            detail=str(e)[:500],
            http_status=200,
            payload=payload or query,
        )

    return {"ok": True, "product": "resolveai-app"}


@router.post("/stripe")
async def stripe_webhook(request: Request, db: Session = Depends(get_db)):
    payload: dict[str, Any] = {}
    try:
        payload = await request.json()
    except Exception:
        payload = {}
    webhook_log_service.log_webhook_event(
        db,
        provider="stripe",
        topic=str(payload.get("type") or "stripe")[:120],
        external_id=str((payload.get("id") or "")) or None,
        status="ignored",
        detail="Stripe card — evolução (não processado)",
        http_status=200,
        payload=payload,
    )
    return {"ok": True, "product": "resolveai-app"}
