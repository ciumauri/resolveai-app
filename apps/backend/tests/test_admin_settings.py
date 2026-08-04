"""Admin — Mercado Pago settings e listagens básicas."""

from unittest.mock import patch

import pytest

from app.services.mercado_pago_settings_service import MercadoPagoSettingsService
from app.schemas.admin_mercado_pago import AdminMercadoPagoSettingsUpdate
from tests.conftest import auth_header


@pytest.mark.integration
def test_mp_settings_update_and_credentials(db, client, admin_user):
    with patch("app.services.mercado_pago_settings_service.encrypt_secret", side_effect=lambda x: f"enc:{x}"):
        with patch(
            "app.services.mercado_pago_settings_service.decrypt_secret",
            side_effect=lambda x: (x[4:] if x and str(x).startswith("enc:") else x),
        ):
            svc = MercadoPagoSettingsService(db)
            out = svc.update(
                AdminMercadoPagoSettingsUpdate(
                    mp_mode="test",
                    test_public_key="TEST-PK",
                    test_access_token="TEST-AT",
                )
            )
            assert out.test_public_key == "TEST-PK"
            assert out.test_access_token_configured is True

            creds = svc.get_active_credentials()
            assert creds is not None
            assert creds["access_token"] == "TEST-AT"
            assert creds["public_key"] == "TEST-PK"

    # API admin (sem tokens reais — só leitura)
    res = client.get("/api/admin/mercado-pago/settings", headers=auth_header(admin_user))
    assert res.status_code == 200


@pytest.mark.integration
def test_admin_users_list(client, admin_user, contratante):
    res = client.get("/api/admin/users", headers=auth_header(admin_user))
    assert res.status_code == 200
    # pode ser lista ou paginado
    body = res.json()
    assert isinstance(body, list) or "items" in body or "total" in body
