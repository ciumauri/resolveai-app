"""Schemas KYC prestador (B7–B10 / D6)."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

from app.models.user import VerificationStatus
from app.utils.br_documents import digits_only, is_valid_cpf


class VerificationSubmit(BaseModel):
    full_name: str = Field(..., min_length=3, max_length=200)
    cpf: str
    birth_date: str | None = Field(None, max_length=32)
    doc_front: bool = False
    doc_back: bool = False
    selfie: bool = False

    @field_validator("full_name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        return (v or "").strip()

    @field_validator("cpf")
    @classmethod
    def validate_cpf(cls, v: str) -> str:
        d = digits_only(v)
        if not is_valid_cpf(d):
            raise ValueError("CPF inválido")
        return d


class VerificationRejectBody(BaseModel):
    reason: str = Field(..., min_length=3, max_length=500)
    admin_notes: str | None = Field(None, max_length=2000)


class VerificationApproveBody(BaseModel):
    admin_notes: str | None = Field(None, max_length=2000)


class VerificationQueueItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    full_name: str | None = None
    cpf: str | None = None
    birth_date: str | None = None
    verification_status: str
    verification_doc_front: bool = False
    verification_doc_back: bool = False
    verification_selfie: bool = False
    verification_doc_front_url: str | None = None
    verification_doc_back_url: str | None = None
    verification_selfie_url: str | None = None
    verification_submitted_at: datetime | None = None
    verification_reviewed_at: datetime | None = None
    verification_admin_notes: str | None = None
    verification_reject_reason: str | None = None
    city_id: UUID | None = None
    city_name: str | None = None
    created_at: datetime | None = None
    payout_pix_key: str | None = None
    payout_pix_key_type: str | None = None
    payout_account_holder: str | None = None
    referred_by_email: str | None = None
    referred_by_name: str | None = None
    referral_code: str | None = None


class VerificationQueueResponse(BaseModel):
    items: list[VerificationQueueItem]
    total: int
    pending_count: int
    oldest_pending_at: datetime | None = None
