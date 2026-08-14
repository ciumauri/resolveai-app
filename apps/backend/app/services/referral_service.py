"""Códigos de indicação (PRESTADOR e GERENTE)."""

from __future__ import annotations

import secrets
import string

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.referral_code import ReferralCode
from app.models.user import User
from app.services.role_capabilities import can_refer


def _generate_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def ensure_referral_code(db: Session, user: User) -> ReferralCode:
    if not can_refer(user):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Este papel não possui código de indicação",
        )
    existing = db.scalar(select(ReferralCode).where(ReferralCode.user_id == user.id))
    if existing:
        return existing
    for _ in range(20):
        code = _generate_code()
        if db.scalar(select(ReferralCode).where(ReferralCode.code == code)) is None:
            rc = ReferralCode(user_id=user.id, code=code, active=True)
            db.add(rc)
            db.commit()
            db.refresh(rc)
            return rc
    raise HTTPException(status_code=500, detail="Não foi possível gerar código")


def regenerate_referral_code(db: Session, user: User) -> ReferralCode:
    """Troca o código na mesma linha; códigos antigos deixam de resolver. Histórico de indicação não muda."""
    if not can_refer(user):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Este papel não regenera código de indicação",
        )
    existing = ensure_referral_code(db, user)
    for _ in range(20):
        code = _generate_code()
        if code == existing.code:
            continue
        if db.scalar(select(ReferralCode).where(ReferralCode.code == code)) is None:
            existing.code = code
            existing.active = True
            db.add(existing)
            db.commit()
            db.refresh(existing)
            return existing
    raise HTTPException(status_code=500, detail="Não foi possível regenerar código")


def get_referral_code_value(db: Session, user_id) -> str | None:
    rc = db.scalar(select(ReferralCode).where(ReferralCode.user_id == user_id))
    if rc and rc.active:
        return rc.code
    return None


def resolve_referral_code(
    db: Session,
    code: str,
    *,
    exclude_user_id=None,
) -> ReferralCode:
    # Aceita colagem com hífen/ponto (mock antigo FOZ·7K2M); códigos reais são 8 A–Z/0–9.
    normalized = "".join(ch for ch in (code or "").strip().upper() if ch.isalnum())
    if not normalized:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação obrigatório")
    rc = db.scalar(
        select(ReferralCode).where(ReferralCode.code == normalized, ReferralCode.active.is_(True))
    )
    if not rc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação inválido")
    if exclude_user_id is not None and rc.user_id == exclude_user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Não é permitido usar o próprio código de indicação",
        )
    owner = db.get(User, rc.user_id)
    if not owner or owner.deleted_at is not None or owner.is_blocked:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação indisponível")
    if not can_refer(owner):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação indisponível")
    return rc
