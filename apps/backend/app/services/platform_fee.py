"""Split do valor bruto do serviço: plataforma + indicação + prestador."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal


@dataclass(frozen=True)
class SplitResult:
    platform: Decimal
    referral: Decimal
    provider: Decimal


def split_service_gross(
    gross: Decimal,
    platform_pct: Decimal,
    referral_pct: Decimal,
) -> SplitResult:
    """
    Divide V em taxa da plataforma, comissão do indicador e líquido do prestador.
    O prestador recebe o residual para garantir platform + referral + provider == gross.
    """
    g = Decimal(str(gross)).quantize(Decimal("0.01"))
    p_pct = Decimal(str(platform_pct))
    r_pct = Decimal(str(referral_pct))
    platform = (g * p_pct / Decimal("100")).quantize(Decimal("0.01"))
    referral = (g * r_pct / Decimal("100")).quantize(Decimal("0.01"))
    provider = (g - platform - referral).quantize(Decimal("0.01"))
    return SplitResult(platform=platform, referral=referral, provider=provider)


def photographer_net_from_gross(gross: Decimal, fee_percent: Decimal) -> Decimal:
    """Compat: líquido após só a taxa da plataforma (sem indicação). Preferir split_service_gross."""
    g = Decimal(str(gross)).quantize(Decimal("0.01"))
    if fee_percent <= 0:
        return g
    pct = (Decimal(str(fee_percent)) / Decimal("100")).quantize(Decimal("0.0001"))
    return (g * (Decimal("1") - pct)).quantize(Decimal("0.01"))
