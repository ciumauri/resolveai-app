"""Pedidos de saque e dados PIX no perfil."""

from datetime import datetime
from decimal import Decimal
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator


class UserPayoutProfileUpdate(BaseModel):
    """Cadastro de chave PIX para receber repasses (prestador/gerente)."""

    payout_pix_key: Optional[str] = Field(None, max_length=255)
    payout_pix_key_type: Optional[str] = Field(None, max_length=32)
    payout_account_holder: Optional[str] = Field(None, max_length=200)

    @field_validator("payout_pix_key", "payout_account_holder")
    @classmethod
    def strip_opt(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        s = v.strip()
        return s if s else None

    @field_validator("payout_pix_key_type")
    @classmethod
    def normalize_pix_type(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        raw = v.strip().lower()
        aliases = {
            "email": "email",
            "e-mail": "email",
            "cpf": "cpf",
            "cnpj": "cnpj",
            "phone": "phone",
            "celular": "phone",
            "telefone": "phone",
            "random": "random",
            "aleatoria": "random",
            "aleatória": "random",
        }
        mapped = aliases.get(raw)
        if not mapped:
            raise ValueError("Tipo de chave PIX inválido")
        return mapped


class WithdrawalCreate(BaseModel):
    amount_brl: Decimal = Field(gt=Decimal("0"))
    pix_key: Optional[str] = Field(None, max_length=255)
    pix_key_type: Optional[Literal["email", "cpf", "cnpj", "phone", "random"]] = None
    account_holder: Optional[str] = Field(None, max_length=200)

    @field_validator("pix_key", "account_holder")
    @classmethod
    def strip_opt(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        s = v.strip()
        return s if s else None


class WithdrawalRequestResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    amount_brl: Decimal
    status: str
    pix_key_snapshot: str
    created_at: datetime


class AdminWithdrawalRequestItem(BaseModel):
    id: UUID
    user_id: UUID
    user_email: str
    amount_brl: Decimal
    pix_key_snapshot: str
    pix_key_type_snapshot: Optional[str]
    account_holder_snapshot: Optional[str]
    status: str
    admin_notes: Optional[str]
    created_at: datetime
    processed_at: Optional[datetime] = None


class AdminWithdrawalRequestList(BaseModel):
    items: list[AdminWithdrawalRequestItem]
    total: int
    skip: int
    limit: int


class AdminWithdrawalPatch(BaseModel):
    status: Literal["PAID", "REJECTED"]
    admin_notes: Optional[str] = Field(None, max_length=500)
