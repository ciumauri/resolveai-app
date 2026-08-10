"""Fixtures pytest — SQLite in-memory para o domínio resolveai-app.

DATABASE_URL deve ser definido ANTES de importar app.* (models leem o env na definição das classes).
"""

from __future__ import annotations

import os
import sys
from pathlib import Path

# Garante que `import app` funcione mesmo sem PYTHONPATH (pytest a partir de apps/backend)
_ROOT = Path(__file__).resolve().parents[1]
if str(_ROOT) not in sys.path:
    sys.path.insert(0, str(_ROOT))

os.environ["DATABASE_URL"] = "sqlite://"
os.environ["SECRET_KEY"] = "pytest-secret-key-not-for-production"
os.environ["ENVIRONMENT"] = "development"
os.environ["RATE_LIMIT_ENABLED"] = "false"
os.environ["DEBUG"] = "false"
# Push desligado: teste não deve chamar o Native Notify de verdade
os.environ["NN_APP_ID"] = "0"
os.environ["NN_APP_TOKEN"] = ""

import uuid
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

# Imports após setar env
from app.core.auth import create_access_token, get_password_hash
from app.core.database import Base, SessionLocal, engine, get_db
from app.main import app
from app.models import (  # noqa: F401 — registra metadata
    City,
    PlatformLedgerSettings,
    PlatformMercadoPagoSettings,
    PlatformPaymentRouting,
    PlatformStripeSettings,
    PrestadorCategory,
    ReferralCode,
    ServiceCategory,
    ServiceOrder,
    ServiceQuote,
    ServiceRequest,
    ServiceRequestNotification,
    User,
    Wallet,
    WalletTransaction,
    WebhookEvent,
    WithdrawalRequest,
)
from app.models.user import UserPlan, UserRole
from app.services.referral_service import ensure_referral_code


@pytest.fixture()
def db() -> Session:
    Base.metadata.create_all(bind=engine)
    session = SessionLocal()
    try:
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client(db: Session):
    def _override_get_db():
        try:
            yield db
        finally:
            pass

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as test_client:
        yield test_client
    app.dependency_overrides.clear()


@pytest.fixture()
def city(db: Session) -> City:
    row = City(id=uuid.uuid4(), slug="foz-do-iguacu", name="Foz do Iguaçu", active=True)
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


@pytest.fixture()
def category(db: Session) -> ServiceCategory:
    row = ServiceCategory(
        id=uuid.uuid4(),
        slug="hidraulica",
        name="Hidráulica",
        description="Teste",
        active=True,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def make_user(
    db: Session,
    *,
    email: str,
    role: UserRole,
    password: str = "senha123",
    city_id=None,
    referred_by_user_id=None,
    with_referral_code: bool = False,
) -> User:
    user = User(
        id=uuid.uuid4(),
        email=email,
        password_hash=get_password_hash(password),
        role=role,
        plan=UserPlan.FREE,
        slug=email.split("@")[0].replace(".", "-") + "-" + uuid.uuid4().hex[:6],
        city_id=city_id,
        referred_by_user_id=referred_by_user_id,
        is_blocked=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    if with_referral_code:
        ensure_referral_code(db, user)
        db.refresh(user)
    return user


def auth_header(user: User) -> dict[str, str]:
    token = create_access_token(
        {"sub": str(user.id), "email": user.email, "role": user.role.value}
    )
    return {"Authorization": f"Bearer {token}"}


@pytest.fixture()
def admin_user(db: Session) -> User:
    return make_user(db, email="admin@example.com", role=UserRole.ADMIN)


@pytest.fixture()
def gerente(db: Session, city: City) -> User:
    user = make_user(
        db,
        email="gerente@example.com",
        role=UserRole.GERENTE,
        city_id=city.id,
        with_referral_code=True,
    )
    city.manager_user_id = user.id
    db.commit()
    db.refresh(city)
    return user


@pytest.fixture()
def prestador(db: Session, city: City, gerente: User) -> User:
    return make_user(
        db,
        email="prestador@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=gerente.id,
        with_referral_code=True,
    )


@pytest.fixture()
def contratante(db: Session, city: City) -> User:
    return make_user(
        db, email="contratante@example.com", role=UserRole.CONTRATANTE, city_id=city.id
    )
