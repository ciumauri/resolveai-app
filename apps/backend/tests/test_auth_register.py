"""Cadastro — PRESTADOR com código, gera próprio ReferralCode; CONTRATANTE sem código."""

import pytest

from app.models.referral_code import ReferralCode
from app.models.user import User
from app.services.referral_service import get_referral_code_value


@pytest.mark.integration
def test_register_prestador_requires_code_and_gets_own_code(client, db, city, gerente):
    code = get_referral_code_value(db, gerente.id)
    assert code

    res = client.post(
        "/api/auth/register",
        json={
            "email": "novo.prestador@example.com",
            "password": "senha123",
            "role": "PRESTADOR",
            "referral_code": code,
            "city_id": str(city.id),
        },
    )
    assert res.status_code == 201, res.text
    body = res.json()
    assert body["role"] == "PRESTADOR"
    assert body["referred_by_user_id"] == str(gerente.id)

    db.expire_all()
    created = db.query(User).filter(User.email == "novo.prestador@example.com").one()
    own = get_referral_code_value(db, created.id)
    assert own and own != code


@pytest.mark.integration
def test_register_prestador_rejects_invalid_code(client, city):
    res = client.post(
        "/api/auth/register",
        json={
            "email": "x@example.com",
            "password": "senha123",
            "role": "PRESTADOR",
            "referral_code": "INVALID1",
            "city_id": str(city.id),
        },
    )
    assert res.status_code == 400


@pytest.mark.integration
def test_register_contratante_rejects_referral_code(client):
    res = client.post(
        "/api/auth/register",
        json={
            "email": "cli@example.com",
            "password": "senha123",
            "role": "CONTRATANTE",
            "referral_code": "ABCDEFGH",
        },
    )
    assert res.status_code == 400


@pytest.mark.integration
def test_register_contratante_ok(client, db):
    res = client.post(
        "/api/auth/register",
        json={
            "email": "cli2@example.com",
            "password": "senha123",
            "role": "CONTRATANTE",
        },
    )
    assert res.status_code == 201
    assert res.json()["role"] == "CONTRATANTE"
    db.expire_all()
    u = db.query(User).filter(User.email == "cli2@example.com").one()
    assert db.query(ReferralCode).filter(ReferralCode.user_id == u.id).count() == 0
