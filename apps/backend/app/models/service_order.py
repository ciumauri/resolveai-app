"""Pedido pago do serviço (objeto cobrado na plataforma)."""

from __future__ import annotations

import enum
import uuid
import os

from sqlalchemy import Column, DateTime, ForeignKey, Numeric, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class ServiceOrderPaymentStatus(str, enum.Enum):
    PENDING = "PENDING"
    PAID = "PAID"
    CANCELED = "CANCELED"
    REFUNDED = "REFUNDED"


class ServiceOrder(Base):
    __tablename__ = "service_orders"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    request_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("service_requests.id"),
        nullable=False,
        index=True,
    )
    quote_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("service_quotes.id"),
        nullable=False,
    )
    contratante_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    prestador_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    # Snapshot: quem indicou o prestador (código) + gerente da cidade
    referred_by_user_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=True,
    )
    city_manager_user_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )
    gross_amount = Column(Numeric(12, 2), nullable=False)
    platform_fee = Column(Numeric(12, 2), nullable=False)
    referral_fee = Column(Numeric(12, 2), nullable=False)  # manager_fee + referrer_fee
    manager_fee = Column(Numeric(12, 2), nullable=False, default=0)
    referrer_fee = Column(Numeric(12, 2), nullable=False, default=0)
    provider_net = Column(Numeric(12, 2), nullable=False)
    payment_status = Column(
        String(32), nullable=False, default=ServiceOrderPaymentStatus.PENDING.value, index=True
    )
    psp_provider = Column(String(32), nullable=True)  # mercado_pago | stripe | manual
    psp_payment_id = Column(String(128), nullable=True, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    paid_at = Column(DateTime(timezone=True), nullable=True)
    scheduled_at = Column(DateTime(timezone=True), nullable=True)

    request = relationship("ServiceRequest")
    quote = relationship("ServiceQuote")
    contratante = relationship("User", foreign_keys=[contratante_id])
    prestador = relationship("User", foreign_keys=[prestador_id])
    referred_by = relationship("User", foreign_keys=[referred_by_user_id])
    city_manager = relationship("User", foreign_keys=[city_manager_user_id])
