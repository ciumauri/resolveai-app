"""Chamado / disputa do cliente sobre um pedido pago (A12 → D7)."""

from __future__ import annotations

import enum
import os
import uuid
from datetime import datetime, timedelta, timezone

from sqlalchemy import Column, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class DisputeStatus(str, enum.Enum):
    OPEN = "OPEN"
    RESOLVED = "RESOLVED"


class DisputeResolution(str, enum.Enum):
    RELEASE_FULL = "RELEASE_FULL"  # libera 100% ao prestador
    SPLIT = "SPLIT"  # dividir / reembolsar parte
    REFUND = "REFUND"  # reembolsar o cliente (não libera wallets)


class ServiceDispute(Base):
    __tablename__ = "service_disputes"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    service_order_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("service_orders.id"),
        nullable=False,
        index=True,
    )
    request_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("service_requests.id"),
        nullable=False,
        index=True,
    )
    opened_by_user_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
    )
    reason = Column(String(120), nullable=False)
    client_message = Column(Text, nullable=True)
    provider_message = Column(Text, nullable=True)
    held_amount = Column(Numeric(12, 2), nullable=False)
    status = Column(String(32), nullable=False, default=DisputeStatus.OPEN.value, index=True)
    resolution = Column(String(32), nullable=True)
    admin_notes = Column(Text, nullable=True)
    deadline_at = Column(DateTime(timezone=True), nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    resolved_at = Column(DateTime(timezone=True), nullable=True)

    order = relationship("ServiceOrder", foreign_keys=[service_order_id])
    request = relationship("ServiceRequest", foreign_keys=[request_id])
    opened_by = relationship("User", foreign_keys=[opened_by_user_id])


def default_deadline() -> datetime:
    return datetime.now(timezone.utc) + timedelta(hours=48)
