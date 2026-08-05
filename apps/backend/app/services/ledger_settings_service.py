"""Constantes do ledger (split plataforma / indicação / prestador)."""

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
    """Fatia total de indicação (gerente sozinho, ou gerente+prestador indicador)."""
    manager_fee_percent: Decimal
    """Comissão do gerente quando a indicação é compartilhada (prestador indicou)."""
    referrer_fee_percent: Decimal
    """Taxa do prestador indicador (sobre o bruto), quando aplicável."""
    provider_net_percent: Decimal


class LedgerSettingsUpdate(BaseModel):
    platform_fee_percent: Decimal | None = Field(None, ge=0, le=100)
    manager_fee_percent: Decimal | None = Field(None, ge=0, le=100)
    referrer_fee_percent: Decimal | None = Field(None, ge=0, le=100)
    provider_net_percent: Decimal | None = Field(None, ge=0, le=100)
    # Compat: ainda aceita referral_fee_percent como soma manager+referrer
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
                referrer_fee_percent=Decimal("5.00"),
            )
            self.db.add(row)
            self.db.commit()
            self.db.refresh(row)
        return row

    def get_percents(self) -> tuple[Decimal, Decimal, Decimal]:
        """Retorna (plataforma, fatia_indicação_total, taxa_prestador_indicador)."""
        row = self._get_row()
        platform = Decimal(str(row.platform_fee_percent)).quantize(Decimal("0.01"))
        referral = Decimal(str(row.referral_fee_percent)).quantize(Decimal("0.01"))
        referrer = Decimal(str(getattr(row, "referrer_fee_percent", 5) or 5)).quantize(
            Decimal("0.01")
        )
        if referrer > referral:
            referrer = referral
        return platform, referral, referrer

    def get_response(self) -> LedgerSettingsResponse:
        platform, referral, referrer = self.get_percents()
        manager = (referral - referrer).quantize(Decimal("0.01"))
        return LedgerSettingsResponse(
            platform_fee_percent=platform,
            referral_fee_percent=referral,
            manager_fee_percent=manager,
            referrer_fee_percent=referrer,
            provider_net_percent=(Decimal("100") - platform - referral).quantize(Decimal("0.01")),
        )

    def update(self, data: LedgerSettingsUpdate) -> LedgerSettingsResponse:
        row = self._get_row()
        payload = data.model_dump(exclude_unset=True)
        platform = Decimal(str(payload.get("platform_fee_percent", row.platform_fee_percent)))
        current_referrer = Decimal(str(getattr(row, "referrer_fee_percent", 5) or 5))
        current_referral = Decimal(str(row.referral_fee_percent))

        if "manager_fee_percent" in payload or "referrer_fee_percent" in payload:
            manager = Decimal(
                str(
                    payload.get(
                        "manager_fee_percent",
                        (current_referral - current_referrer),
                    )
                )
            )
            referrer = Decimal(str(payload.get("referrer_fee_percent", current_referrer)))
            referral = (manager + referrer).quantize(Decimal("0.01"))
        elif "referral_fee_percent" in payload:
            referral = Decimal(str(payload["referral_fee_percent"]))
            referrer = min(current_referrer, referral)
        else:
            referral = current_referral
            referrer = min(current_referrer, referral)

        provider = payload.get("provider_net_percent")
        if provider is not None:
            provider_d = Decimal(str(provider)).quantize(Decimal("0.01"))
            total = (platform + referral + provider_d).quantize(Decimal("0.01"))
            if total != Decimal("100.00"):
                raise HTTPException(
                    status_code=400,
                    detail=(
                        "Soma de plataforma + indicação (gerente+indicador) + prestador "
                        f"deve ser 100 (recebido {total})"
                    ),
                )
        elif platform + referral > Decimal("100"):
            raise HTTPException(
                status_code=400,
                detail="Soma de taxas de plataforma + indicação não pode passar de 100",
            )

        if referrer > referral:
            raise HTTPException(
                status_code=400,
                detail="Taxa do prestador indicador não pode ser maior que a fatia de indicação",
            )

        row.platform_fee_percent = platform.quantize(Decimal("0.01"))
        row.referral_fee_percent = referral.quantize(Decimal("0.01"))
        row.referrer_fee_percent = referrer.quantize(Decimal("0.01"))
        self.db.add(row)
        self.db.commit()
        self.db.refresh(row)
        return self.get_response()


def get_split_percents(db: Session) -> tuple[Decimal, Decimal]:
    """Compat: (plataforma, fatia_indicação_total)."""
    platform, referral, _ = LedgerSettingsService(db).get_percents()
    return platform, referral


def get_referral_split_percents(db: Session) -> tuple[Decimal, Decimal, Decimal]:
    """(plataforma, fatia_indicação_total, taxa_prestador_indicador sobre o bruto)."""
    return LedgerSettingsService(db).get_percents()
