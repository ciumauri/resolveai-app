"""ReferralCode — ensure, resolve, anti-autoindicação."""

import pytest
from fastapi import HTTPException

from app.models.user import UserRole
from app.services.referral_service import (
    ensure_referral_code,
    get_referral_code_value,
    regenerate_referral_code,
    resolve_referral_code,
)
from tests.conftest import make_user


@pytest.mark.unit
def test_ensure_code_for_prestador_and_gerente(db, city):
    p = make_user(db, email="p1@example.com", role=UserRole.PRESTADOR, city_id=city.id)
    g = make_user(db, email="g1@example.com", role=UserRole.GERENTE, city_id=city.id)
    rc_p = ensure_referral_code(db, p)
    rc_g = ensure_referral_code(db, g)
    assert rc_p.code and len(rc_p.code) == 8
    assert rc_g.code != rc_p.code
    # idempotente
    assert ensure_referral_code(db, p).id == rc_p.id


@pytest.mark.unit
def test_ensure_rejects_contratante(db, contratante):
    with pytest.raises(HTTPException) as exc:
        ensure_referral_code(db, contratante)
    assert exc.value.status_code == 400


@pytest.mark.unit
def test_resolve_and_self_referral_blocked(db, city):
    owner = make_user(
        db,
        email="owner@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        with_referral_code=True,
    )
    code = get_referral_code_value(db, owner.id)
    assert code
    rc = resolve_referral_code(db, code.lower())
    assert rc.user_id == owner.id

    with pytest.raises(HTTPException) as exc:
        resolve_referral_code(db, code, exclude_user_id=owner.id)
    assert exc.value.status_code == 400
    assert "próprio" in exc.value.detail.lower()


@pytest.mark.unit
def test_resolve_strips_separators(db, city):
    """Colagem no estilo mock FOZ·7K2M ainda resolve se o código alfanumérico bater."""
    owner = make_user(
        db,
        email="sep@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        with_referral_code=True,
    )
    code = get_referral_code_value(db, owner.id)
    assert code and len(code) == 8
    decorated = f"{code[:3]}·{code[3:]}"
    rc = resolve_referral_code(db, decorated)
    assert rc.user_id == owner.id


@pytest.mark.unit
def test_regenerate_changes_code(db, gerente):
    old = get_referral_code_value(db, gerente.id)
    regenerated = regenerate_referral_code(db, gerente)
    assert regenerated.code != old
    with pytest.raises(HTTPException):
        resolve_referral_code(db, old)
