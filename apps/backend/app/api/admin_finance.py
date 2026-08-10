"""Financeiro admin — resumo real + saques."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, Body
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.api.dependencies import require_role
from app.core.database import get_db
from app.models.user import User
from app.schemas.verification import VerificationApproveBody, VerificationRejectBody
from app.services import admin_finance_service, withdrawal_service

router = APIRouter(tags=["admin-finance"])


class AdminWithdrawalPatch(BaseModel):
    status: str = Field(..., pattern="^(APPROVED|PAID|REJECTED)$")
    admin_notes: str | None = Field(None, max_length=500)


@router.get("/finance/summary")
def finance_summary(
    year: int | None = Query(None, ge=2000, le=2100),
    month: int | None = Query(None, ge=1, le=12),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    try:
        return admin_finance_service.finance_summary(db, year=year, month=month)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.get("/finance/orders")
def finance_orders(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    items, total = admin_finance_service.list_paid_orders(db, skip=skip, limit=limit)
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/finance/orders/{order_id}")
def finance_order_detail(
    order_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return admin_finance_service.get_paid_order_detail(db, order_id)


@router.get("/finance/requests")
def finance_requests(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    items, total = admin_finance_service.list_service_requests(
        db, skip=skip, limit=limit, status_filter=status_filter
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.get("/finance/withdrawals")
def list_withdrawals(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    items, total = withdrawal_service.admin_list_withdrawal_requests(
        db, skip=skip, limit=limit, status_filter=status_filter
    )
    return {"items": items, "total": total, "skip": skip, "limit": limit}


@router.patch("/finance/withdrawals/{withdrawal_id}")
def patch_withdrawal(
    withdrawal_id: UUID,
    data: AdminWithdrawalPatch,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    wr = withdrawal_service.admin_set_withdrawal_status(
        db, withdrawal_id, data.status, data.admin_notes
    )
    return {
        "id": wr.id,
        "status": wr.status,
        "admin_notes": wr.admin_notes,
        "processed_at": wr.processed_at,
    }


class OpenDisputeBody(BaseModel):
    reason: str = Field(..., min_length=3, max_length=120)
    client_message: str | None = Field(None, max_length=2000)


class ResolveDisputeBody(BaseModel):
    resolution: str = Field(..., pattern="^(RELEASE_FULL|SPLIT|REFUND)$")
    admin_notes: str | None = Field(None, max_length=2000)
    provider_message: str | None = Field(None, max_length=2000)


@router.get("/disputes")
def list_disputes(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import dispute_service

    items, total, held_open = dispute_service.list_disputes(
        db, status_filter=status_filter, skip=skip, limit=limit
    )
    return {
        "items": items,
        "total": total,
        "held_open": str(held_open),
        "skip": skip,
        "limit": limit,
    }


@router.get("/disputes/{dispute_id}")
def get_dispute(
    dispute_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import dispute_service

    return dispute_service.get_dispute(db, dispute_id)


@router.post("/disputes/{dispute_id}/resolve")
def resolve_dispute(
    dispute_id: UUID,
    data: ResolveDisputeBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import dispute_service

    return dispute_service.resolve_dispute(
        db,
        dispute_id=dispute_id,
        resolution=data.resolution,
        admin_notes=data.admin_notes,
        provider_message=data.provider_message,
    )


@router.post("/finance/orders/{order_id}/disputes")
def admin_open_dispute(
    order_id: UUID,
    data: OpenDisputeBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    """Admin pode abrir chamado em nome do fluxo (suporte)."""
    from app.services import dispute_service

    d = dispute_service.open_dispute(
        db,
        user=current_user,
        order_id=order_id,
        reason=data.reason,
        client_message=data.client_message,
    )
    return dispute_service.get_dispute(db, d.id)


# --- D6 Verificação KYC ---


@router.get("/verifications")
def list_verifications(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    status_filter: str | None = Query(None, alias="status"),
    oldest_first: bool = Query(True),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.schemas.verification import VerificationQueueResponse
    from app.services import verification_service

    rows, total, pending_count, oldest_pending_at = verification_service.list_verifications(
        db,
        status_filter=status_filter,
        skip=skip,
        limit=limit,
        oldest_first=oldest_first,
    )
    return VerificationQueueResponse(
        items=[verification_service.to_queue_item(db, u) for u in rows],
        total=total,
        pending_count=pending_count,
        oldest_pending_at=oldest_pending_at,
    )


@router.post("/verifications/{user_id}/approve")
def approve_verification(
    user_id: UUID,
    data: VerificationApproveBody = Body(default={}),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import verification_service

    user = verification_service.approve_verification(
        db, user_id=user_id, admin_notes=data.admin_notes
    )
    return verification_service.to_queue_item(db, user)


@router.post("/verifications/{user_id}/reject")
def reject_verification(
    user_id: UUID,
    data: VerificationRejectBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import verification_service

    user = verification_service.reject_verification(
        db, user_id=user_id, reason=data.reason, admin_notes=data.admin_notes
    )
    return verification_service.to_queue_item(db, user)
