"""Webhook log + endpoints MP/Stripe."""

from decimal import Decimal
from unittest.mock import patch

import pytest

from app.models.wallet import WalletTransaction
from app.models.webhook_event import WebhookEvent
from app.services import webhook_log_service
from app.services.ledger_service import get_or_create_wallet
from tests.conftest import auth_header
from tests.helpers_flow import quote_and_accept


@pytest.mark.integration
def test_log_webhook_event_and_list(db, admin_user, client):
    row = webhook_log_service.log_webhook_event(
        db,
        provider="mercado_pago",
        topic="payment",
        external_id="123",
        status="ignored",
        detail="Sem payment_id",
        http_status=200,
        payload={"hello": "world"},
    )
    assert row.id is not None
    assert "hello" in (row.payload_preview or "")

    items, total = webhook_log_service.list_webhook_events(db)
    assert total == 1
    assert items[0]["provider"] == "mercado_pago"

    res = client.get("/api/admin/webhooks", headers=auth_header(admin_user))
    assert res.status_code == 200
    assert res.json()["total"] == 1


@pytest.mark.integration
def test_mp_webhook_without_payment_id_logs_ignored(client, db):
    res = client.post("/api/webhooks/mercadopago", json={"type": "payment"})
    assert res.status_code == 200
    assert res.json()["ok"] is True
    assert db.query(WebhookEvent).filter(WebhookEvent.status == "ignored").count() >= 1


@pytest.mark.integration
def test_mp_webhook_unknown_order_logs_ignored(client, db):
    with (
        patch(
            "app.api.webhooks.MercadoPagoSettingsService.get_active_credentials",
            return_value={"access_token": "TEST", "public_key": "PK", "webhook_secret": None},
        ),
        patch(
            "app.api.webhooks.get_mercado_pago_payment",
            side_effect=ValueError("not found"),
        ),
    ):
        res = client.post(
            "/api/webhooks/mercadopago",
            json={"type": "payment", "data": {"id": "999888"}},
        )
    assert res.status_code == 200
    ev = db.query(WebhookEvent).order_by(WebhookEvent.created_at.desc()).first()
    assert ev is not None
    assert ev.external_id == "999888"
    assert "Nenhum ServiceOrder" in (ev.detail or "")


@pytest.mark.integration
def test_mp_webhook_order_without_mp_creds_logs_error(
    client, db, city, category, contratante, prestador
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    order.psp_payment_id = "555444"
    db.commit()

    res = client.post(
        "/api/webhooks/mercadopago",
        json={"type": "payment", "data": {"id": "555444"}},
    )
    assert res.status_code == 200
    ev = db.query(WebhookEvent).filter(WebhookEvent.external_id == "555444").one()
    assert ev.status == "error"
    assert "Credenciais" in (ev.detail or "")


@pytest.mark.integration
def test_mp_webhook_happy_path_marks_paid_and_ledger(
    client, db, city, category, contratante, prestador, gerente
):
    _, _, order = quote_and_accept(
        db,
        contratante=contratante,
        provider=prestador,
        city=city,
        category=category,
        amount="100.00",
    )
    order.psp_payment_id = "777001"
    db.commit()

    with (
        patch(
            "app.api.webhooks.MercadoPagoSettingsService.get_active_credentials",
            return_value={"access_token": "TEST", "public_key": "PK", "webhook_secret": None},
        ),
        patch(
            "app.api.webhooks.verify_mercado_pago_payment_for_order",
            return_value=None,
        ),
    ):
        res = client.post(
            "/api/webhooks/mercadopago",
            json={"type": "payment", "data": {"id": "777001"}},
        )
    assert res.status_code == 200
    db.refresh(order)
    assert order.payment_status == "PAID"
    assert Decimal(str(get_or_create_wallet(db, prestador.id).balance_pending)) == Decimal("80.00")
    assert Decimal(str(get_or_create_wallet(db, gerente.id).balance_pending)) == Decimal("10.00")
    ev = db.query(WebhookEvent).filter(WebhookEvent.external_id == "777001").one()
    assert ev.status == "processed"
    assert db.query(WalletTransaction).filter(WalletTransaction.reason == "PROVIDER_EARNING_HOLD").count() == 1


@pytest.mark.integration
def test_mp_webhook_rejects_bad_signature_when_secret_configured(
    client, db, city, category, contratante, prestador
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    order.psp_payment_id = "888002"
    db.commit()

    with patch(
        "app.api.webhooks.MercadoPagoSettingsService.get_active_credentials",
        return_value={
            "access_token": "TEST",
            "public_key": "PK",
            "webhook_secret": "whsec_test",
        },
    ):
        res = client.post(
            "/api/webhooks/mercadopago",
            json={"type": "payment", "data": {"id": "888002"}},
            headers={"x-signature": "ts=1,v1=deadbeef", "x-request-id": "req-1"},
        )
    assert res.status_code == 200
    db.refresh(order)
    assert order.payment_status == "PENDING"
    ev = db.query(WebhookEvent).filter(WebhookEvent.external_id == "888002").one()
    assert ev.status == "error"
    assert "Assinatura" in (ev.detail or "")


@pytest.mark.integration
def test_confirm_pix_endpoint(client, db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    order.psp_payment_id = "333444"
    db.commit()

    with (
        patch(
            "app.services.mercado_pago_settings_service.MercadoPagoSettingsService.get_active_credentials",
            return_value={"access_token": "TEST", "public_key": "PK"},
        ),
        patch(
            "app.services.mercado_pago_payment_verify.verify_mercado_pago_payment_for_order",
            return_value=None,
        ),
    ):
        res = client.post(
            f"/api/service-orders/{order.id}/confirm-pix",
            headers=auth_header(contratante),
        )
    assert res.status_code == 200, res.text
    assert res.json()["payment_status"] == "PAID"


@pytest.mark.integration
def test_stripe_webhook_logs_ignored(client, db):
    res = client.post(
        "/api/webhooks/stripe",
        json={"id": "evt_1", "type": "payment_intent.succeeded"},
    )
    assert res.status_code == 200
    assert res.json()["ok"] is True
    ev = db.query(WebhookEvent).filter(WebhookEvent.provider == "stripe").one()
    assert ev.status == "ignored"
