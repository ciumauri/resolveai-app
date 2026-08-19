"""Categorias de serviço (hidráulica, elétrica, limpeza/diarista, etc.)."""

from __future__ import annotations

import uuid
import os

from sqlalchemy import Boolean, Column, DateTime, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class ServiceCategory(Base):
    __tablename__ = "service_categories"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    slug = Column(String(80), unique=True, nullable=False, index=True)
    name = Column(String(120), nullable=False)
    description = Column(Text, nullable=True)
    active = Column(Boolean, nullable=False, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
