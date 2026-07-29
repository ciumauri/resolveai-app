"""Financeiro admin — placeholder até ServiceOrder/ledger na Fase 2."""

from __future__ import annotations

from decimal import Decimal

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.api.dependencies import require_role
from app.models.user import User
from app.core.config import settings

router = APIRouter(tags=["admin-finance"])


@router.get("/finance/summary")
def finance_summary(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    fee = Decimal(str(settings.platform_fee_percent))
    referral = Decimal(str(getattr(settings, "referral_fee_percent", 10.0)))
    return {
        "product": "resolveai-app",
        "platform_fee_percent": fee,
        "referral_fee_percent": referral,
        "provider_net_percent": Decimal("100") - fee - referral,
        "message": "Resumo financeiro completo na Fase 2 (ServiceOrder + split 10/10/80).",
        "total_gross_brl": "0.00",
        "total_platform_fee_brl": "0.00",
        "total_referral_fee_brl": "0.00",
        "total_provider_net_brl": "0.00",
    }


@router.get("/finance/withdrawals")
def list_withdrawals(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return {"items": [], "total": 0, "skip": skip, "limit": limit, "message": "Saques na Fase 2"}
