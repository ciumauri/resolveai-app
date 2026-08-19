"""Aloca a fatia de indicação (10%): gerente 10% ou 5%+5%."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.city import City
from app.models.user import User, UserRole


@dataclass(frozen=True)
class ReferralAllocation:
    city_manager_user_id: UUID | None
    manager_fee: Decimal
    referred_by_user_id: UUID | None
    referrer_fee: Decimal


def allocate_referral_slice(
    db: Session,
    *,
    prestador: User,
    city_id: UUID | None,
    referral_total: Decimal,
    referrer_of_gross: Decimal | None = None,
) -> ReferralAllocation:
    """
    Fatia de indicação = referral_total (tipicamente 10% do bruto).

    - Indicador é o gerente da cidade → manager 100% da fatia.
    - Indicador é um prestador → referrer_of_gross ao indicador (default metade);
      resto ao gerente da cidade.
    - Executor é o próprio gerente da cidade → sem crédito de comissão.
    """
    total = Decimal(str(referral_total)).quantize(Decimal("0.01"))
    zero = Decimal("0.00")
    if total <= 0:
        return ReferralAllocation(None, zero, prestador.referred_by_user_id, zero)

    city: City | None = db.get(City, city_id) if city_id else None
    manager_id = city.manager_user_id if city else None
    referred_by = prestador.referred_by_user_id

    if manager_id and manager_id == prestador.id:
        return ReferralAllocation(None, zero, None, zero)

    if referrer_of_gross is None:
        referrer_cut = (total / Decimal("2")).quantize(Decimal("0.01"))
    else:
        referrer_cut = min(Decimal(str(referrer_of_gross)).quantize(Decimal("0.01")), total)
    manager_cut = (total - referrer_cut).quantize(Decimal("0.01"))

    if referred_by and referred_by != manager_id:
        referrer = db.get(User, referred_by)
        if referrer and referrer.role == UserRole.PRESTADOR and referrer.id != prestador.id:
            return ReferralAllocation(
                city_manager_user_id=manager_id,
                manager_fee=manager_cut if manager_id else zero,
                referred_by_user_id=referred_by,
                referrer_fee=referrer_cut if manager_id else total,
            )

    if manager_id:
        return ReferralAllocation(
            city_manager_user_id=manager_id,
            manager_fee=total,
            referred_by_user_id=referred_by if referred_by == manager_id else referred_by,
            referrer_fee=zero,
        )

    if referred_by and referred_by != prestador.id:
        return ReferralAllocation(None, zero, referred_by, total)

    return ReferralAllocation(None, zero, referred_by, zero)
