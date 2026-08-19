"""Ledger: escrow no pagamento e liberação após o cliente confirmar o serviço."""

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


def _credit_pending(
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
    wallet.balance_pending = Decimal(str(wallet.balance_pending or 0)) + amount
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


def _release_pending(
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
    pending = Decimal(str(wallet.balance_pending or 0))
    release = min(pending, amount)
    wallet.balance_pending = pending - release
    wallet.balance_available = Decimal(str(wallet.balance_available or 0)) + release
    db.add(
        WalletTransaction(
            wallet_id=wallet.id,
            amount=release,
            type=TransactionType.CREDIT,
            reason=reason,
            reference_id=service_order_id,
            service_order_id=service_order_id,
        )
    )


def apply_order_ledger(db: Session, order: ServiceOrder) -> None:
    """Segura o split em balance_pending até o cliente confirmar a conclusão."""
    existing = db.scalar(
        select(WalletTransaction).where(
            WalletTransaction.service_order_id == order.id,
            WalletTransaction.reason == "PROVIDER_EARNING_HOLD",
        )
    )
    if existing:
        return

    _credit_pending(
        db,
        user_id=order.prestador_id,
        amount=Decimal(str(order.provider_net)),
        reason="PROVIDER_EARNING_HOLD",
        service_order_id=order.id,
    )

    manager_fee = Decimal(str(getattr(order, "manager_fee", 0) or 0))
    referrer_fee = Decimal(str(getattr(order, "referrer_fee", 0) or 0))
    # Legado: orders antigos só tinham referral_fee
    if manager_fee == 0 and referrer_fee == 0 and order.referred_by_user_id:
        referrer_fee = Decimal(str(order.referral_fee or 0))

    if order.city_manager_user_id and manager_fee > 0:
        _credit_pending(
            db,
            user_id=order.city_manager_user_id,
            amount=manager_fee,
            reason="MANAGER_COMMISSION_HOLD",
            service_order_id=order.id,
        )
    if (
        order.referred_by_user_id
        and referrer_fee > 0
        and order.referred_by_user_id != order.city_manager_user_id
    ):
        _credit_pending(
            db,
            user_id=order.referred_by_user_id,
            amount=referrer_fee,
            reason="REFERRAL_COMMISSION_HOLD",
            service_order_id=order.id,
        )


def release_order_ledger(db: Session, order: ServiceOrder) -> None:
    """Libera pending → available após confirmação do contratante."""
    existing = db.scalar(
        select(WalletTransaction).where(
            WalletTransaction.service_order_id == order.id,
            WalletTransaction.reason == "PROVIDER_EARNING",
        )
    )
    if existing:
        return

    hold = db.scalar(
        select(WalletTransaction).where(
            WalletTransaction.service_order_id == order.id,
            WalletTransaction.reason == "PROVIDER_EARNING_HOLD",
        )
    )
    if not hold:
        return

    _release_pending(
        db,
        user_id=order.prestador_id,
        amount=Decimal(str(order.provider_net)),
        reason="PROVIDER_EARNING",
        service_order_id=order.id,
    )

    manager_fee = Decimal(str(getattr(order, "manager_fee", 0) or 0))
    referrer_fee = Decimal(str(getattr(order, "referrer_fee", 0) or 0))
    if manager_fee == 0 and referrer_fee == 0 and order.referred_by_user_id:
        referrer_fee = Decimal(str(order.referral_fee or 0))

    if order.city_manager_user_id and manager_fee > 0:
        _release_pending(
            db,
            user_id=order.city_manager_user_id,
            amount=manager_fee,
            reason="MANAGER_COMMISSION",
            service_order_id=order.id,
        )
    if (
        order.referred_by_user_id
        and referrer_fee > 0
        and order.referred_by_user_id != order.city_manager_user_id
    ):
        _release_pending(
            db,
            user_id=order.referred_by_user_id,
            amount=referrer_fee,
            reason="REFERRAL_COMMISSION",
            service_order_id=order.id,
        )
