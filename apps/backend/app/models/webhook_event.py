"""Log de webhooks PSP para o painel admin."""

from __future__ import annotations

import uuid
import os

from sqlalchemy import Column, DateTime, Integer, String, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class WebhookEvent(Base):
    __tablename__ = "webhook_events"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    provider = Column(String(32), nullable=False, index=True)  # mercado_pago | stripe
    topic = Column(String(120), nullable=True)
    external_id = Column(String(128), nullable=True, index=True)
    status = Column(String(32), nullable=False, default="received")  # received | processed | ignored | error
    detail = Column(String(500), nullable=True)
    http_status = Column(Integer, nullable=True)
    payload_preview = Column(Text, nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False, index=True)
