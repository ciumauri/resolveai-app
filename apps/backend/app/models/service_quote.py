"""Orçamento enviado pelo prestador."""

from __future__ import annotations

import enum
import uuid
import os

from sqlalchemy import Column, DateTime, ForeignKey, Numeric, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class ServiceQuoteStatus(str, enum.Enum):
    PENDING = "PENDING"
    ACCEPTED = "ACCEPTED"
    REJECTED = "REJECTED"
    EXPIRED = "EXPIRED"


class ServiceQuote(Base):
    __tablename__ = "service_quotes"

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
    prestador_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    amount = Column(Numeric(12, 2), nullable=False)
    message = Column(Text, nullable=True)
    status = Column(String(32), nullable=False, default=ServiceQuoteStatus.PENDING.value, index=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )

    request = relationship("ServiceRequest", back_populates="quotes")
    prestador = relationship("User", foreign_keys=[prestador_id])
