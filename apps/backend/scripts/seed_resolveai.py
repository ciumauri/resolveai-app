#!/usr/bin/env python3
"""Seed mínimo: admin + gerente com código (Foz já vem na migration)."""

from __future__ import annotations

import os
import sys

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.core.auth import get_password_hash
from app.core.database import SessionLocal
from app.models.user import User, UserRole, UserPlan
from app.services.referral_service import ensure_referral_code
from sqlalchemy import select


def main() -> None:
    db = SessionLocal()
    try:
        admin_email = os.environ.get("SEED_ADMIN_EMAIL", "admin@resolveai.app")
        gerente_email = os.environ.get("SEED_GERENTE_EMAIL", "gerente@resolveai.app")
        password = os.environ.get("SEED_PASSWORD", "resolveai123")

        admin = db.scalar(select(User).where(User.email == admin_email))
        if not admin:
            admin = User(
                email=admin_email,
                password_hash=get_password_hash(password),
                role=UserRole.ADMIN,
                plan=UserPlan.FREE,
                slug="admin",
            )
            db.add(admin)
            db.commit()
            print(f"Admin criado: {admin_email}")
        else:
            print(f"Admin já existe: {admin_email}")

        gerente = db.scalar(select(User).where(User.email == gerente_email))
        if not gerente:
            gerente = User(
                email=gerente_email,
                password_hash=get_password_hash(password),
                role=UserRole.GERENTE,
                plan=UserPlan.FREE,
                slug="gerente-foz",
            )
            db.add(gerente)
            db.commit()
            db.refresh(gerente)
            print(f"Gerente criado: {gerente_email}")
        else:
            print(f"Gerente já existe: {gerente_email}")

        rc = ensure_referral_code(db, gerente)
        print(f"Código de indicação: {rc.code}")
        print(f"Senha padrão: {password}")
    finally:
        db.close()


if __name__ == "__main__":
    main()
