"""Capacidades derivadas de role (Opção A)."""

import pytest

from app.models.user import User, UserRole
from app.services.role_capabilities import can_provide, can_refer, is_provider_role


@pytest.mark.unit
@pytest.mark.parametrize(
    "role,refer,provide",
    [
        (UserRole.PRESTADOR, True, True),
        (UserRole.GERENTE, True, True),
        (UserRole.CONTRATANTE, False, False),
        (UserRole.ADMIN, False, False),
    ],
)
def test_capabilities_by_role(role, refer, provide):
    user = User(role=role)
    assert can_refer(user) is refer
    assert can_provide(user) is provide


@pytest.mark.unit
def test_is_provider_role():
    assert is_provider_role(UserRole.PRESTADOR) is True
    assert is_provider_role("GERENTE") is True
    assert is_provider_role(UserRole.CONTRATANTE) is False
    assert is_provider_role("ADMIN") is False
