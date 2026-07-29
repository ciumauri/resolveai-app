"""Webhooks PSP — skeleton. Fulfillment de ServiceOrder na Fase 2."""

from __future__ import annotations

import logging

from fastapi import APIRouter, Request

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/api/webhooks", tags=["webhooks"])


@router.post("/mercadopago")
@router.get("/mercadopago")
async def mercadopago_webhook(request: Request):
    logger.info("MP webhook received (skeleton — fulfillment na Fase 2)")
    return {"ok": True, "product": "resolveai-app"}


@router.post("/stripe")
async def stripe_webhook(request: Request):
    logger.info("Stripe webhook received (skeleton — fulfillment na Fase 2)")
    return {"ok": True, "product": "resolveai-app"}
