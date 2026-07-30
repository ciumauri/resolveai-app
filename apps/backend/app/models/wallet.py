from sqlalchemy import Column, String, DateTime, ForeignKey, Numeric, Enum as SQLEnum
from sqlalchemy.dialects.postgresql import UUID as PG_UUID
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
import uuid
import enum
import os

from app.core.database import Base
from app.core.db_compat import CompatUUID


def _use_sqlite():
    return "sqlite" in (os.environ.get("DATABASE_URL") or "").lower()


class TransactionType(str, enum.Enum):
    CREDIT = "CREDIT"
    DEBIT = "DEBIT"


class Wallet(Base):
    """Carteira por usuário (prestador ou gerente)."""

    __tablename__ = "wallets"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    owner_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
    )
    balance_available = Column(Numeric(12, 2), nullable=False, default=0)
    balance_pending = Column(Numeric(12, 2), nullable=False, default=0)

    owner = relationship("User", backref="wallet", uselist=False)
    transactions = relationship(
        "WalletTransaction", back_populates="wallet", cascade="all, delete-orphan"
    )


class WalletTransaction(Base):
    """IMUTÁVEL — histórico financeiro."""

    __tablename__ = "wallet_transactions"

    id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        primary_key=True,
        default=uuid.uuid4,
    )
    wallet_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("wallets.id"),
        nullable=False,
    )
    amount = Column(Numeric(12, 2), nullable=False)
    type = Column(SQLEnum(TransactionType, create_type=_use_sqlite()), nullable=False)
    reason = Column(String(64), nullable=True)
    reference_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        nullable=True,
    )
    service_order_id = Column(
        PG_UUID(as_uuid=True) if not _use_sqlite() else CompatUUID(),
        ForeignKey("service_orders.id"),
        nullable=True,
    )
    created_at = Column(DateTime(timezone=True), server_default=func.now(), nullable=False)

    wallet = relationship("Wallet", back_populates="transactions")
