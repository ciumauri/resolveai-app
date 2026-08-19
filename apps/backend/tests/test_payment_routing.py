"""Encaminhamento PIX/cartão e falhas de checkout PIX."""

from unittest.mock import patch

import pytest
from fastapi import HTTPException

from app.schemas.payment_routing import AdminPaymentRoutingUpdate
from app.services.payment_routing_service import PaymentRoutingService
from app.services.service_checkout_service import create_pix_for_order
from tests.conftest import auth_header
from tests.helpers_flow import quote_and_accept


@pytest.mark.integration
def test_payment_routing_default_and_update(db, client, admin_user):
    svc = PaymentRoutingService(db)
    resp = svc.get_admin_response()
    assert resp.pix_provider == "mercado_pago"
    assert resp.card_provider == "stripe"

    updated = svc.update(AdminPaymentRoutingUpdate(pix_provider="none", card_provider="mercado_pago"))
    assert updated.pix_provider == "none"
    assert updated.card_provider == "mercado_pago"

    with pytest.raises(ValueError, match="PIX"):
        svc.resolve_provider("pix")
    assert svc.resolve_provider("card").value == "mercado_pago"

    api = client.get("/api/admin/payment-routing", headers=auth_header(admin_user))
    assert api.status_code == 200
    assert api.json()["pix_provider"] == "none"

    put = client.put(
        "/api/admin/payment-routing",
        headers=auth_header(admin_user),
        json={"pix_provider": "mercado_pago", "card_provider": "stripe"},
    )
    assert put.status_code == 200
    assert put.json()["pix_provider"] == "mercado_pago"


@pytest.mark.integration
def test_public_checkout_config(db):
    cfg = PaymentRoutingService(db).get_public_config()
    assert cfg.pix.enabled is True
    assert cfg.pix.provider == "mercado_pago"
    assert cfg.card.enabled is True


@pytest.mark.integration
def test_checkout_pix_rejects_when_routing_disabled(
    db, city, category, contratante, prestador
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    PaymentRoutingService(db).update(AdminPaymentRoutingUpdate(pix_provider="none"))
    with pytest.raises(HTTPException) as exc:
        create_pix_for_order(
            db,
            order,
            contratante,
            payer_first_name="Ana",
            payer_last_name="Silva",
            payer_document_type="CPF",
            payer_document_number="52998224725",
        )
    assert exc.value.status_code == 400
    assert "PIX" in exc.value.detail


@pytest.mark.integration
def test_checkout_pix_rejects_without_mp_creds(
    db, city, category, contratante, prestador
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    PaymentRoutingService(db).update(AdminPaymentRoutingUpdate(pix_provider="mercado_pago"))
    with pytest.raises(HTTPException) as exc:
        create_pix_for_order(
            db,
            order,
            contratante,
            payer_first_name="Ana",
            payer_last_name="Silva",
            payer_document_type="CPF",
            payer_document_number="52998224725",
        )
    assert exc.value.status_code == 400
    assert "não configurado" in exc.value.detail.lower()


@pytest.mark.integration
def test_checkout_pix_success_with_mocks(
    db, city, category, contratante, prestador
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    PaymentRoutingService(db).update(AdminPaymentRoutingUpdate(pix_provider="mercado_pago"))

    with (
        patch(
            "app.services.service_checkout_service.MercadoPagoSettingsService.get_active_credentials",
            return_value={"access_token": "TEST-TOKEN", "public_key": "TEST-PK"},
        ),
        patch(
            "app.services.service_checkout_service.create_pix_payment",
            return_value={
                "payment_id": 4242,
                "status": "pending",
                "qr_code": "00020126",
                "qr_code_base64": "abc",
            },
        ),
    ):
        result = create_pix_for_order(
            db,
            order,
            contratante,
            payer_first_name="Ana",
            payer_last_name="Silva",
            payer_document_type="CPF",
            payer_document_number="52998224725",
        )

    assert result["payment_id"] == 4242
    assert result["qr_code"] == "00020126"
    db.refresh(order)
    assert order.psp_provider == "mercado_pago"
    assert order.psp_payment_id == "4242"


@pytest.mark.integration
def test_checkout_pix_forbidden_for_other_user(
    db, city, category, contratante, prestador, admin_user
):
    from tests.conftest import make_user
    from app.models.user import UserRole

    other = make_user(db, email="outro@example.com", role=UserRole.CONTRATANTE)
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    with pytest.raises(HTTPException) as exc:
        create_pix_for_order(
            db,
            order,
            other,
            payer_first_name="X",
            payer_last_name="Y",
            payer_document_type="CPF",
            payer_document_number="52998224725",
        )
    assert exc.value.status_code == 403
