from datetime import datetime
from decimal import Decimal
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class CityOut(BaseModel):
    id: UUID
    slug: str
    name: str
    active: bool

    class Config:
        from_attributes = True


class ServiceCategoryOut(BaseModel):
    id: UUID
    slug: str
    name: str
    description: str | None = None
    active: bool

    class Config:
        from_attributes = True


class ServiceRequestCreate(BaseModel):
    city_id: UUID
    category_id: UUID
    address_text: str = Field(min_length=5, max_length=500)
    description: str = Field(min_length=10, max_length=5000)


class ServiceRequestOut(BaseModel):
    id: UUID
    contratante_id: UUID
    city_id: UUID
    category_id: UUID
    address_text: str
    description: str
    status: str
    accepted_quote_id: UUID | None = None
    created_at: datetime
    city_name: str | None = None
    category_name: str | None = None

    class Config:
        from_attributes = True


class ServiceQuoteCreate(BaseModel):
    amount: Decimal = Field(gt=Decimal("0"))
    message: str | None = Field(None, max_length=2000)

    @field_validator("amount")
    @classmethod
    def quantize_amount(cls, v: Decimal) -> Decimal:
        return Decimal(str(v)).quantize(Decimal("0.01"))


class ServiceQuoteOut(BaseModel):
    id: UUID
    request_id: UUID
    prestador_id: UUID
    amount: Decimal
    message: str | None = None
    status: str
    created_at: datetime
    prestador_email: str | None = None

    class Config:
        from_attributes = True


class ServiceOrderOut(BaseModel):
    id: UUID
    request_id: UUID
    quote_id: UUID
    contratante_id: UUID
    prestador_id: UUID
    referred_by_user_id: UUID | None = None
    gross_amount: Decimal
    platform_fee: Decimal
    referral_fee: Decimal
    provider_net: Decimal
    payment_status: str
    psp_provider: str | None = None
    created_at: datetime
    paid_at: datetime | None = None

    class Config:
        from_attributes = True


class ReferralCodeOut(BaseModel):
    code: str
    active: bool

    class Config:
        from_attributes = True


class WalletOut(BaseModel):
    balance_available: Decimal
    balance_pending: Decimal

    class Config:
        from_attributes = True
