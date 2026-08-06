"""Gate KYC: prestador UNVERIFIED/PENDING não orça."""

from decimal import Decimal

import pytest
from fastapi import HTTPException

from app.models.user import UserRole, VerificationStatus
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service
from app.services.matching_service import set_prestador_categories
from tests.conftest import make_user
from tests.helpers_flow import open_request


def test_create_quote_blocked_until_approved(db, city, category, gerente, contratante):
    prestador = make_user(
        db,
        email="p-kyc@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=gerente.id,
    )
    prestador.verification_status = VerificationStatus.UNVERIFIED.value
    db.add(prestador)
    db.commit()
    db.refresh(prestador)

    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)

    with pytest.raises(HTTPException) as ei:
        marketplace_service.create_quote(
            db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("100.00"), message="oi")
        )
    assert ei.value.status_code == 403

    prestador.verification_status = VerificationStatus.APPROVED.value
    db.add(prestador)
    db.commit()
    db.refresh(prestador)

    quote = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("100.00"), message="ok")
    )
    assert quote.id is not None
