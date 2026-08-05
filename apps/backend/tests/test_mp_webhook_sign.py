"""Validação HMAC x-signature Mercado Pago."""

import hashlib
import hmac
import json

import pytest

from app.services.mercado_pago_webhook_sign import verify_mercado_pago_x_signature


@pytest.mark.unit
def test_verify_mp_x_signature_ok():
    body = json.dumps({"data": {"id": "12345"}, "type": "payment"}).encode()
    request_id = "abc-req"
    ts = "1700000000"
    secret = "test_secret"
    manifest = f"id:12345;request-id:{request_id};ts:{ts};"
    v1 = hmac.new(secret.encode(), manifest.encode(), hashlib.sha256).hexdigest()
    sig = f"ts={ts},v1={v1}"
    assert verify_mercado_pago_x_signature(body, sig, request_id, secret) is True


@pytest.mark.unit
def test_verify_mp_x_signature_rejects_tamper():
    body = b'{"data":{"id":"1"},"type":"payment"}'
    assert (
        verify_mercado_pago_x_signature(body, "ts=1,v1=00", "rid", "secret") is False
    )
