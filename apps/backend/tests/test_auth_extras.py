"""Auth — me, refresh, slug, payout e forgot-password."""

from unittest.mock import patch

import pytest

from tests.conftest import auth_header

@pytest.mark.integration
def test_me_and_slug(client, contratante):
    me = client.get("/api/auth/me", headers=auth_header(contratante))
    assert me.status_code == 200
    assert me.json()["email"] == contratante.email

    slug = client.patch(
        "/api/auth/me/slug",
        headers=auth_header(contratante),
        json={"slug": "meu-slug-unico"},
    )
    assert slug.status_code == 200
    assert slug.json()["slug"] == "meu-slug-unico"


@pytest.mark.integration
def test_refresh_token(client, contratante):
    login = client.post(
        "/api/auth/login",
        json={"email": contratante.email, "password": "senha123"},
    )
    assert login.status_code == 200
    body = login.json()
    assert "refresh_token" in body

    refreshed = client.post(
        "/api/auth/refresh",
        json={"refresh_token": body["refresh_token"]},
    )
    assert refreshed.status_code == 200
    assert "access_token" in refreshed.json()

    bad = client.post("/api/auth/refresh", json={"refresh_token": "invalid"})
    assert bad.status_code == 401


@pytest.mark.integration
def test_payout_profile(client, prestador):
    res = client.patch(
        "/api/auth/me/payout",
        headers=auth_header(prestador),
        json={
            "payout_pix_key": "chave@pix.com",
            "payout_pix_key_type": "email",
            "payout_account_holder": "João Prestador",
        },
    )
    assert res.status_code == 200
    assert res.json()["payout_pix_key"] == "chave@pix.com"


@pytest.mark.integration
def test_contratante_cannot_set_payout(client, contratante):
    res = client.patch(
        "/api/auth/me/payout",
        headers=auth_header(contratante),
        json={"payout_pix_key": "x"},
    )
    assert res.status_code == 403


@pytest.mark.integration
def test_forgot_password_does_not_leak_user(client, contratante):
    with (
        patch("app.services.auth_service.email_service.is_configured", return_value=True),
        patch(
            "app.services.auth_service.email_service.send_password_reset_email",
            return_value=True,
        ),
    ):
        res = client.post(
            "/api/auth/forgot-password",
            json={"email": contratante.email},
        )
        assert res.status_code == 200

        res2 = client.post(
            "/api/auth/forgot-password",
            json={"email": "naoexiste@example.com"},
        )
        assert res2.status_code == 200


@pytest.mark.integration
def test_forgot_password_unavailable_without_email(client):
    with patch("app.services.auth_service.email_service.is_configured", return_value=False):
        res = client.post(
            "/api/auth/forgot-password",
            json={"email": "alguem@example.com"},
        )
    assert res.status_code == 503

