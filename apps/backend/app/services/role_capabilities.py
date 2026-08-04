"""Capacidades derivadas do role (Opção A — papéis acumuláveis)."""

from __future__ import annotations

from app.models.user import User, UserRole


def can_refer(user: User) -> bool:
    """Possui/gera ReferralCode e pode receber 10% dos indicados."""
    return user.role in (UserRole.PRESTADOR, UserRole.GERENTE)


def can_provide(user: User) -> bool:
    """Pode entrar no matching, orçar e receber 80% como prestador."""
    return user.role in (UserRole.PRESTADOR, UserRole.GERENTE)


def is_provider_role(role: UserRole | str) -> bool:
    value = role.value if isinstance(role, UserRole) else str(role)
    return value in (UserRole.PRESTADOR.value, UserRole.GERENTE.value)
