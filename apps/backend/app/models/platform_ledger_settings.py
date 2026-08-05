"""Configuração global do split ledger (linha única id=1)."""

from sqlalchemy import Column, Integer, Numeric, DateTime
from sqlalchemy.sql import func

from app.core.database import Base


class PlatformLedgerSettings(Base):
    """
    Percentagens usadas ao aceitar orçamento (congeladas em cada ServiceOrder).
    Alterar aqui só afeta pedidos futuros.
    """

    __tablename__ = "platform_ledger_settings"

    id = Column(Integer, primary_key=True)  # sempre 1
    platform_fee_percent = Column(Numeric(5, 2), nullable=False, default=10)
    referral_fee_percent = Column(Numeric(5, 2), nullable=False, default=10)
    # Fatia do prestador indicador (sobre o bruto), quando quem indicou é PRESTADOR.
    # Gerente da cidade fica com (referral_fee_percent - referrer_fee_percent) nesse caso;
    # se o gerente indicou direto, leva referral_fee_percent inteiro.
    referrer_fee_percent = Column(Numeric(5, 2), nullable=False, default=5)
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now(), nullable=False
    )
