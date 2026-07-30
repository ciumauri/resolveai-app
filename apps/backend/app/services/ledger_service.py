"""Ledger: credita wallets no split 10/10/80 após pagamento."""

from __future__ import annotations

from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.service_order import ServiceOrder
from app.models.wallet import TransactionType, Wallet, WalletTransaction


def get_or_create_wallet(db: Session, user_id) -> Wallet:
    wallet = db.scalar(select(Wallet).where(Wallet.owner_id == user_id))
    if wallet:
        return wallet
    wallet = Wallet(owner_id=user_id, balance_available=Decimal("0"), balance_pending=Decimal("0"))
    db.add(wallet)
    db.flush()
    return wallet


def credit_wallet(
    db: Session,
    *,
    user_id,
    amount: Decimal,
    reason: str,
    service_order_id,
) -> None:
    if amount <= 0:
        return
    wallet = get_or_create_wallet(db, user_id)
    wallet.balance_available = Decimal(str(wallet.balance_available or 0)) + amount
    db.add(
        WalletTransaction(
            wallet_id=wallet.id,
            amount=amount,
            type=TransactionType.CREDIT,
            reason=reason,
            reference_id=service_order_id,
            service_order_id=service_order_id,
        )
    )


def apply_order_ledger(db: Session, order: ServiceOrder) -> None:
    """Credita prestador (provider_net) e indicador (referral_fee). Idempotente se já houver txs."""
    existing = db.scalar(
        select(WalletTransaction).where(
            WalletTransaction.service_order_id == order.id,
            WalletTransaction.reason == "PROVIDER_EARNING",
        )
    )
    if existing:
        return

    credit_wallet(
        db,
        user_id=order.prestador_id,
        amount=Decimal(str(order.provider_net)),
        reason="PROVIDER_EARNING",
        service_order_id=order.id,
    )
    if order.referred_by_user_id and Decimal(str(order.referral_fee)) > 0:
        credit_wallet(
            db,
            user_id=order.referred_by_user_id,
            amount=Decimal(str(order.referral_fee)),
            reason="REFERRAL_COMMISSION",
            service_order_id=order.id,
        )
