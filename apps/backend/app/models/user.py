from sqlalchemy import Column, String, DateTime, Boolean, Enum as SQLEnum, ForeignKey, Float, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.sql import func
from sqlalchemy.orm import relationship
import uuid
import enum
import os

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class UserRole(str, enum.Enum):
    CONTRATANTE = "CONTRATANTE"
    PRESTADOR = "PRESTADOR"
    GERENTE = "GERENTE"
    ADMIN = "ADMIN"


class UserPlan(str, enum.Enum):
    """Reservado; no resolveai-app o plano SaaS de IA do Registraaê não se aplica."""

    FREE = "FREE"
    PRO = "PRO"
    PRO_PLUS = "PRO_PLUS"
    ENTERPRISE = "ENTERPRISE"


class VerificationStatus(str, enum.Enum):
    """KYC do prestador — gate para orçar (Fase 4b / D6)."""

    UNVERIFIED = "UNVERIFIED"
    PENDING = "PENDING"
    APPROVED = "APPROVED"
    REJECTED = "REJECTED"


class User(Base):
    __tablename__ = "users"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    role = Column(
        SQLEnum(UserRole, name="userrole", create_type=False)
        if not _use_sqlite()
        else SQLEnum(UserRole, name="userrole", create_type=True),
        nullable=False,
        default=UserRole.CONTRATANTE,
    )
    plan = Column(
        SQLEnum(UserPlan, name="userplan", create_type=True)
        if _use_sqlite()
        else SQLEnum(UserPlan, name="userplan", create_type=False),
        nullable=False,
        default=UserPlan.FREE,
    )
    slug = Column(String, unique=True, index=True, nullable=True)
    is_blocked = Column(Boolean, nullable=False, default=False)
    block_reason = Column(String(500), nullable=True)
    must_change_password = Column(Boolean, nullable=False, default=False)

    city_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("cities.id"),
        nullable=True,
        index=True,
    )

    # Indicação: prestador aponta para o gerente (imutável após cadastro)
    referred_by_user_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=True,
    )

    google_access_token = Column(String, nullable=True)
    google_refresh_token = Column(String, nullable=True)
    google_token_expires_at = Column(DateTime(timezone=True), nullable=True)

    payout_pix_key = Column(String(255), nullable=True)
    payout_pix_key_type = Column(String(32), nullable=True)
    payout_account_holder = Column(String(200), nullable=True)

    # KYC prestador (B7–B10 / D6) — default APPROVED não quebra legados/testes
    verification_status = Column(
        String(32),
        nullable=False,
        default=VerificationStatus.APPROVED.value,
        server_default=VerificationStatus.APPROVED.value,
        index=True,
    )
    full_name = Column(String(200), nullable=True)
    cpf = Column(String(11), nullable=True, index=True)
    birth_date = Column(String(32), nullable=True)
    verification_doc_front = Column(Boolean, nullable=False, default=False)
    verification_doc_back = Column(Boolean, nullable=False, default=False)
    verification_selfie = Column(Boolean, nullable=False, default=False)
    verification_doc_front_url = Column(String(1000), nullable=True)
    verification_doc_back_url = Column(String(1000), nullable=True)
    verification_selfie_url = Column(String(1000), nullable=True)
    verification_submitted_at = Column(DateTime(timezone=True), nullable=True)
    verification_reviewed_at = Column(DateTime(timezone=True), nullable=True)
    verification_admin_notes = Column(String(2000), nullable=True)
    verification_reject_reason = Column(String(500), nullable=True)

    bio = Column(Text, nullable=True)
    service_radius_km = Column(Float, nullable=True)
    base_lat = Column(Float, nullable=True)
    base_lng = Column(Float, nullable=True)
    portfolio_urls = Column(Text, nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    deleted_at = Column(DateTime(timezone=True), nullable=True)

    referred_by = relationship("User", remote_side=[id], foreign_keys=[referred_by_user_id])
    city = relationship("City", foreign_keys=[city_id])
