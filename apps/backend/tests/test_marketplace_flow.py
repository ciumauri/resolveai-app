"""Marketplace — orçamento e aceite com papéis acumuláveis."""

from decimal import Decimal

import pytest

from app.models.service_order import ServiceOrder
from app.models.service_request import ServiceRequest, ServiceRequestStatus, ServiceUrgency
from app.models.user import UserRole
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service
from app.services.matching_service import set_prestador_categories
from tests.conftest import make_user


def _open_request(db, contratante, city, category) -> ServiceRequest:
    req = ServiceRequest(
        contratante_id=contratante.id,
        city_id=city.id,
        category_id=category.id,
        address_text="Rua Teste 100",
        description="Vazamento",
        urgency=ServiceUrgency.FLEX.value,
        status=ServiceRequestStatus.OPEN.value,
    )
    db.add(req)
    db.commit()
    db.refresh(req)
    return req


@pytest.mark.integration
def test_gerente_can_quote_without_referred_by(db, city, category, contratante, gerente):
    set_prestador_categories(db, gerente, [category.id])
    assert gerente.referred_by_user_id is None
    req = _open_request(db, contratante, city, category)
    quote = marketplace_service.create_quote(
        db, gerente, req.id, ServiceQuoteCreate(amount=Decimal("150.00"), message="ok")
    )
    assert quote.prestador_id == gerente.id

    order = marketplace_service.accept_quote(db, contratante, req.id, quote.id)
    assert order.prestador_id == gerente.id
    assert order.referred_by_user_id is None
    assert Decimal(str(order.provider_net)) == Decimal("120.00")


@pytest.mark.integration
def test_prestador_without_indicator_cannot_quote(db, city, category, contratante):
    orphan = make_user(
        db,
        email="orphan@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=None,
    )
    req = _open_request(db, contratante, city, category)
    with pytest.raises(Exception) as exc:
        marketplace_service.create_quote(
            db, orphan, req.id, ServiceQuoteCreate(amount=Decimal("100.00"))
        )
    assert "indicador" in str(exc.value.detail).lower()


@pytest.mark.integration
def test_prestador_quote_and_accept_sets_referred_by(
    db, city, category, contratante, gerente, prestador
):
    set_prestador_categories(db, prestador, [category.id])
    req = _open_request(db, contratante, city, category)
    quote = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("200.00"))
    )
    order = marketplace_service.accept_quote(db, contratante, req.id, quote.id)
    assert order.referred_by_user_id == gerente.id
    assert Decimal(str(order.platform_fee)) == Decimal("20.00")
    assert Decimal(str(order.referral_fee)) == Decimal("20.00")
    assert Decimal(str(order.provider_net)) == Decimal("160.00")
    assert db.get(ServiceOrder, order.id) is not None


@pytest.mark.integration
def test_contratante_cannot_quote(db, city, category, contratante):
    req = _open_request(db, contratante, city, category)
    with pytest.raises(Exception):
        marketplace_service.create_quote(
            db, contratante, req.id, ServiceQuoteCreate(amount=Decimal("50.00"))
        )


@pytest.mark.integration
def test_update_pending_quote_and_block_second(
    db, city, category, contratante, gerente, prestador
):
    set_prestador_categories(db, prestador, [category.id])
    req = _open_request(db, contratante, city, category)
    quote = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("200.00"), message="primeiro")
    )
    with pytest.raises(Exception) as duplicate:
        marketplace_service.create_quote(
            db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("250.00"))
        )
    assert "pendente" in str(duplicate.value.detail).lower()

    updated = marketplace_service.update_quote(
        db,
        prestador,
        req.id,
        quote.id,
        ServiceQuoteCreate(amount=Decimal("240.00"), message="atualizado"),
    )
    assert Decimal(str(updated.amount)) == Decimal("240.00")
    assert updated.message == "atualizado"
    assert updated.status == "PENDING"

    marketplace_service.accept_quote(db, contratante, req.id, quote.id)
    with pytest.raises(Exception) as after_accept:
        marketplace_service.update_quote(
            db,
            prestador,
            req.id,
            quote.id,
            ServiceQuoteCreate(amount=Decimal("300.00")),
        )
    assert "aprovou" in str(after_accept.value.detail).lower() or "editar" in str(
        after_accept.value.detail
    ).lower()
