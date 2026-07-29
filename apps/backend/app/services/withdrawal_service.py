"""Saques PIX — placeholder até wallet por usuário na Fase 2."""

from __future__ import annotations

from decimal import Decimal
from uuid import UUID

from sqlalchemy.orm import Session

from app.models.user import User
from app.models.withdrawal_request import WithdrawalRequest, WithdrawalRequestStatus


def admin_list_withdrawal_requests(
    db: Session,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[dict], int]:
    return [], 0


def admin_set_withdrawal_status(
    db: Session,
    withdrawal_id: UUID,
    status: str,
    admin_notes: str | None = None,
) -> WithdrawalRequest | None:
    return None
