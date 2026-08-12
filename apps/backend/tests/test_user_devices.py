"""Registro e troca de dispositivo para Expo Push."""

from app.models.user_device import UserDevice
from tests.conftest import auth_header

TOKEN_A = "ExponentPushToken[abc123abc123abc123]"
TOKEN_B = "ExponentPushToken[xyz987xyz987xyz987]"


def _register(client, user, token=TOKEN_A, platform="android", device_id="phone-1"):
    return client.post(
        "/api/notifications/register-device",
        json={
            "expo_push_token": token,
            "platform": platform,
            "device_id": device_id,
            "app_version": "1.0.0",
        },
        headers=auth_header(user),
    )


def test_register_device_exige_login(client):
    r = client.post(
        "/api/notifications/register-device",
        json={"expo_push_token": TOKEN_A, "platform": "android"},
    )
    assert r.status_code == 401


def test_register_device_rejeita_token_invalido(client, contratante):
    r = client.post(
        "/api/notifications/register-device",
        json={"expo_push_token": "token-falso-sem-formato", "platform": "android"},
        headers=auth_header(contratante),
    )
    assert r.status_code == 422


def test_register_e_unregister_device(client, db, contratante):
    r = _register(client, contratante)
    assert r.status_code == 200
    body = r.json()
    assert body["is_active"] is True
    assert body["platform"] == "android"

    row = db.query(UserDevice).filter(UserDevice.user_id == contratante.id).one()
    assert row.expo_push_token == TOKEN_A

    off = client.post(
        "/api/notifications/unregister-device",
        json={"expo_push_token": TOKEN_A},
        headers=auth_header(contratante),
    )
    assert off.status_code == 204
    db.refresh(row)
    assert row.is_active is False


def test_mesmo_token_muda_de_usuario(client, db, contratante, prestador):
    assert _register(client, contratante).status_code == 200
    assert _register(client, prestador, device_id="phone-2").status_code == 200

    rows = db.query(UserDevice).filter(UserDevice.expo_push_token == TOKEN_A).all()
    assert len(rows) == 1
    assert rows[0].user_id == prestador.id
    assert rows[0].is_active is True


def test_mesmo_aparelho_atualiza_token(client, db, contratante):
    assert _register(client, contratante, TOKEN_A).status_code == 200
    assert _register(client, contratante, TOKEN_B).status_code == 200

    rows = db.query(UserDevice).filter(UserDevice.user_id == contratante.id).all()
    assert len(rows) == 1
    assert rows[0].expo_push_token == TOKEN_B
