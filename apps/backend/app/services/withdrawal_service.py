"""Saques PIX a partir da carteira do usuário."""

from __future__ import annotations

from datetime import datetime, timezone
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.wallet import TransactionType, Wallet, WalletTransaction
from app.models.withdrawal_request import WithdrawalRequest, WithdrawalRequestStatus
from app.services.ledger_service import get_or_create_wallet


def request_withdrawal(db: Session, user: User, amount: Decimal) -> WithdrawalRequest:
    if user.role not in (UserRole.PRESTADOR, UserRole.GERENTE, UserRole.ADMIN):
        raise HTTPException(status_code=403, detail="Sem permissão para saque")
    amount = Decimal(str(amount)).quantize(Decimal("0.01"))
    if amount <= 0:
        raise HTTPException(status_code=400, detail="Valor inválido")

    pix = (user.payout_pix_key or "").strip()
    if not pix:
        raise HTTPException(
            status_code=400,
            detail="Cadastre chave PIX no perfil antes de solicitar saque",
        )

    wallet = get_or_create_wallet(db, user.id)
    available = Decimal(str(wallet.balance_available or 0))
    if amount > available:
        raise HTTPException(status_code=400, detail="Saldo insuficiente")

    wallet.balance_available = available - amount
    wallet.balance_pending = Decimal(str(wallet.balance_pending or 0)) + amount
    db.add(
        WalletTransaction(
            wallet_id=wallet.id,
            amount=amount,
            type=TransactionType.DEBIT,
            reason="WITHDRAWAL_PENDING",
            reference_id=None,
        )
    )

    wr = WithdrawalRequest(
        user_id=user.id,
        amount_brl=amount,
        pix_key_snapshot=pix,
        pix_key_type_snapshot=user.payout_pix_key_type,
        account_holder_snapshot=user.payout_account_holder,
        status=WithdrawalRequestStatus.PENDING.value,
    )
    db.add(wr)
    db.commit()
    db.refresh(wr)
    return wr


def list_my_withdrawals(db: Session, user: User) -> list[WithdrawalRequest]:
    return list(
        db.scalars(
            select(WithdrawalRequest)
            .where(WithdrawalRequest.user_id == user.id)
            .order_by(WithdrawalRequest.created_at.desc())
        ).all()
    )


def admin_list_withdrawal_requests(
    db: Session,
    skip: int = 0,
    limit: int = 50,
    status_filter: str | None = None,
) -> tuple[list[dict], int]:
    q = select(WithdrawalRequest, User).join(User, WithdrawalRequest.user_id == User.id)
    count_q = select(func.count()).select_from(WithdrawalRequest)
    if status_filter:
        q = q.where(WithdrawalRequest.status == status_filter)
        count_q = count_q.where(WithdrawalRequest.status == status_filter)
    total = db.scalar(count_q) or 0
    rows = db.execute(
        q.order_by(WithdrawalRequest.created_at.desc()).offset(skip).limit(limit)
    ).all()
    items = []
    for wr, u in rows:
        short = str(wr.id).replace("-", "")[:6].upper()
        role = u.role.value if u.role else None
        ref = f"#{short}"
        if role == UserRole.GERENTE.value:
            ref = f"comissões · {ref}"
        elif role == UserRole.PRESTADOR.value:
            ref = f"wallet · {ref}"
        items.append(
            {
                "id": wr.id,
                "user_id": wr.user_id,
                "user_email": u.email,
                "user_role": role,
                "amount_brl": wr.amount_brl,
                "pix_key_snapshot": wr.pix_key_snapshot,
                "pix_key_type_snapshot": wr.pix_key_type_snapshot,
                "account_holder_snapshot": wr.account_holder_snapshot,
                "status": wr.status,
                "admin_notes": wr.admin_notes,
                "ref": ref,
                "created_at": wr.created_at,
                "processed_at": wr.processed_at,
            }
        )
    return items, total


def admin_set_withdrawal_status(
    db: Session,
    withdrawal_id: UUID,
    new_status: str,
    admin_notes: str | None = None,
) -> WithdrawalRequest:
    wr = db.get(WithdrawalRequest, withdrawal_id)
    if not wr:
        raise HTTPException(status_code=404, detail="Saque não encontrado")
    if wr.status != WithdrawalRequestStatus.PENDING.value:
        raise HTTPException(status_code=400, detail="Saque já processado")
    if new_status not in (WithdrawalRequestStatus.PAID.value, WithdrawalRequestStatus.REJECTED.value):
        raise HTTPException(status_code=400, detail="Status inválido")

    wallet = get_or_create_wallet(db, wr.user_id)
    amount = Decimal(str(wr.amount_brl))
    pending = Decimal(str(wallet.balance_pending or 0))

    if new_status == WithdrawalRequestStatus.PAID.value:
        wallet.balance_pending = max(Decimal("0"), pending - amount)
        db.add(
            WalletTransaction(
                wallet_id=wallet.id,
                amount=amount,
                type=TransactionType.DEBIT,
                reason="WITHDRAWAL_PAID",
                reference_id=wr.id,
            )
        )
    else:
        # devolve ao disponível
        wallet.balance_pending = max(Decimal("0"), pending - amount)
        wallet.balance_available = Decimal(str(wallet.balance_available or 0)) + amount
        db.add(
            WalletTransaction(
                wallet_id=wallet.id,
                amount=amount,
                type=TransactionType.CREDIT,
                reason="WITHDRAWAL_REJECTED",
                reference_id=wr.id,
            )
        )

    wr.status = new_status
    wr.admin_notes = (admin_notes or "").strip() or None
    wr.processed_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(wr)
    return wr
