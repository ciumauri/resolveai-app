"""Solicitação de serviço do contratante."""

from __future__ import annotations

import enum
import uuid
import os

from sqlalchemy import Column, DateTime, Float, ForeignKey, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class ServiceRequestStatus(str, enum.Enum):
    OPEN = "OPEN"
    QUOTED = "QUOTED"
    ACCEPTED = "ACCEPTED"
    IN_PROGRESS = "IN_PROGRESS"
    AWAITING_PAYMENT = "AWAITING_PAYMENT"
    PAID = "PAID"
    DONE = "DONE"
    CANCELED = "CANCELED"


class ServiceUrgency(str, enum.Enum):
    TODAY = "TODAY"
    THIS_WEEK = "THIS_WEEK"
    FLEX = "FLEX"


class ServiceRequest(Base):
    __tablename__ = "service_requests"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    contratante_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    city_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("cities.id"),
        nullable=False,
        index=True,
    )
    category_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("service_categories.id"),
        nullable=False,
        index=True,
    )
    title = Column(String(200), nullable=True)
    address_text = Column(String(500), nullable=False)
    neighborhood = Column(String(120), nullable=True, index=True)
    description = Column(Text, nullable=False)
    urgency = Column(String(32), nullable=False, default=ServiceUrgency.FLEX.value, index=True)
    # Preparado para geo futura
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)
    status = Column(String(32), nullable=False, default=ServiceRequestStatus.OPEN.value, index=True)
    accepted_quote_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        nullable=True,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    contratante = relationship("User", foreign_keys=[contratante_id])
    city = relationship("City")
    category = relationship("ServiceCategory")
    quotes = relationship("ServiceQuote", back_populates="request", cascade="all, delete-orphan")
