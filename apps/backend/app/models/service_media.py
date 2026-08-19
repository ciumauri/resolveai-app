"""Fotos anexadas a uma solicitação / job (A3 REQUEST, B5 BEFORE/AFTER)."""

from __future__ import annotations

import enum
import os
import uuid

from sqlalchemy import Column, DateTime, ForeignKey, String
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class ServiceMediaKind(str, enum.Enum):
    REQUEST = "REQUEST"
    BEFORE = "BEFORE"
    AFTER = "AFTER"


class ServiceMedia(Base):
    __tablename__ = "service_media"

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
    uploaded_by_user_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
    )
    kind = Column(String(32), nullable=False, default=ServiceMediaKind.REQUEST.value, index=True)
    url = Column(String(1000), nullable=False)
    storage_key = Column(String(500), nullable=True)
    content_type = Column(String(120), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    request = relationship("ServiceRequest", foreign_keys=[request_id])
    uploaded_by = relationship("User", foreign_keys=[uploaded_by_user_id])
