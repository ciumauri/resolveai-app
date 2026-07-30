"""Códigos de indicação do gerente."""

from __future__ import annotations

import secrets
import string

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.referral_code import ReferralCode
from app.models.user import User, UserRole


def _generate_code(length: int = 8) -> str:
    alphabet = string.ascii_uppercase + string.digits
    return "".join(secrets.choice(alphabet) for _ in range(length))


def ensure_referral_code(db: Session, gerente: User) -> ReferralCode:
    if gerente.role != UserRole.GERENTE and gerente.role != UserRole.ADMIN:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Apenas gerente gera código")
    existing = db.scalar(select(ReferralCode).where(ReferralCode.user_id == gerente.id))
    if existing:
        return existing
    for _ in range(20):
        code = _generate_code()
        if db.scalar(select(ReferralCode).where(ReferralCode.code == code)) is None:
            rc = ReferralCode(user_id=gerente.id, code=code, active=True)
            db.add(rc)
            db.commit()
            db.refresh(rc)
            return rc
    raise HTTPException(status_code=500, detail="Não foi possível gerar código")


def resolve_referral_code(db: Session, code: str) -> ReferralCode:
    normalized = (code or "").strip().upper()
    if not normalized:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação obrigatório")
    rc = db.scalar(
        select(ReferralCode).where(ReferralCode.code == normalized, ReferralCode.active.is_(True))
    )
    if not rc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação inválido")
    owner = db.get(User, rc.user_id)
    if not owner or owner.deleted_at is not None or owner.is_blocked:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Código de indicação indisponível")
    return rc
