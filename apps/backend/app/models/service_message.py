"""Mensagem do chat de um pedido (A10 / B12).

Cada conversa é o par contratante ↔ prestador: `prestador_id` identifica a
thread, então prestadores que orçaram o mesmo pedido não se cruzam.
"""

from __future__ import annotations

import os
import uuid

from sqlalchemy import Column, DateTime, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class ServiceMessage(Base):
    __tablename__ = "service_messages"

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
    # Lado prestador da conversa — não é necessariamente quem enviou
    prestador_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    sender_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )
    body = Column(Text, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)
    # Preenchido quando o destinatário abre o chat — base do badge de não lidas
    read_at = Column(DateTime(timezone=True), nullable=True)

    request = relationship("ServiceRequest", foreign_keys=[request_id])
    prestador = relationship("User", foreign_keys=[prestador_id])
    sender = relationship("User", foreign_keys=[sender_id])
