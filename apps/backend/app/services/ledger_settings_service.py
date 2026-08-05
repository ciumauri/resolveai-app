"""Constantes do ledger (split plataforma / indicação)."""

from __future__ import annotations

from decimal import Decimal

from fastapi import HTTPException
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models.platform_ledger_settings import PlatformLedgerSettings

ROW_ID = 1


class LedgerSettingsResponse(BaseModel):
    platform_fee_percent: Decimal
    referral_fee_percent: Decimal
    provider_net_percent: Decimal


class LedgerSettingsUpdate(BaseModel):
    platform_fee_percent: Decimal | None = Field(None, ge=0, le=100)
    referral_fee_percent: Decimal | None = Field(None, ge=0, le=100)


class LedgerSettingsService:
    def __init__(self, db: Session):
        self.db = db

    def _get_row(self) -> PlatformLedgerSettings:
        row = self.db.get(PlatformLedgerSettings, ROW_ID)
        if row is None:
            row = PlatformLedgerSettings(
                id=ROW_ID,
                platform_fee_percent=Decimal(str(settings.platform_fee_percent)),
                referral_fee_percent=Decimal(str(settings.referral_fee_percent)),
            )
            self.db.add(row)
            self.db.commit()
            self.db.refresh(row)
        return row

    def get_percents(self) -> tuple[Decimal, Decimal]:
        row = self._get_row()
        return (
            Decimal(str(row.platform_fee_percent)).quantize(Decimal("0.01")),
            Decimal(str(row.referral_fee_percent)).quantize(Decimal("0.01")),
        )

    def get_response(self) -> LedgerSettingsResponse:
        platform, referral = self.get_percents()
        return LedgerSettingsResponse(
            platform_fee_percent=platform,
            referral_fee_percent=referral,
            provider_net_percent=(Decimal("100") - platform - referral).quantize(Decimal("0.01")),
        )

    def update(self, data: LedgerSettingsUpdate) -> LedgerSettingsResponse:
        row = self._get_row()
        payload = data.model_dump(exclude_unset=True)
        platform = Decimal(str(payload.get("platform_fee_percent", row.platform_fee_percent)))
        referral = Decimal(str(payload.get("referral_fee_percent", row.referral_fee_percent)))
        if platform + referral > Decimal("100"):
            raise HTTPException(
                status_code=400,
                detail="Soma de PLATFORM_FEE_PERCENT + REFERRAL_FEE_PERCENT não pode passar de 100",
            )
        row.platform_fee_percent = platform.quantize(Decimal("0.01"))
        row.referral_fee_percent = referral.quantize(Decimal("0.01"))
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return self.get_response()


def get_split_percents(db: Session) -> tuple[Decimal, Decimal]:
    """Helper usado no accept_quote / fee preview / finance summary."""
    return LedgerSettingsService(db).get_percents()
