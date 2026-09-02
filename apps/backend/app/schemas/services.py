from datetime import datetime
from decimal import Decimal
from typing import Literal
from uuid import UUID

from pydantic import BaseModel, ConfigDict, Field, field_validator

UrgencyLiteral = Literal["TODAY", "THIS_WEEK", "FLEX"]


class ServiceOrderOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    request_id: UUID
    quote_id: UUID
    contratante_id: UUID
    prestador_id: UUID
    referred_by_user_id: UUID | None = None
    city_manager_user_id: UUID | None = None
    gross_amount: Decimal
    platform_fee: Decimal
    referral_fee: Decimal
    manager_fee: Decimal = Decimal("0")
    referrer_fee: Decimal = Decimal("0")
    provider_net: Decimal
    payment_status: str
    psp_provider: str | None = None
    created_at: datetime
    paid_at: datetime | None = None
    scheduled_at: datetime | None = None


class FeePreviewOut(BaseModel):
    gross: Decimal
    platform_fee: Decimal
    referral_fee: Decimal
    manager_fee: Decimal = Decimal("0")
    referrer_fee: Decimal = Decimal("0")
    provider_net: Decimal
    platform_fee_percent: Decimal
    referral_fee_percent: Decimal


class CityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    name: str
    active: bool
    manager_user_id: UUID | None = None


class AdminCityOut(CityOut):
    prestadores_count: int = 0
    gerentes_count: int = 0
    gmv_brl: str = "0"
    period_year: int | None = None
    period_month: int | None = None
    manager_email: str | None = None

class ServiceCategoryOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str
    name: str
    description: str | None = None
    active: bool
    prestadores_count: int = 0


class AdminCategoryOut(ServiceCategoryOut):
    pass


class ServiceRequestCreate(BaseModel):
    city_id: UUID
    category_id: UUID
    address_text: str = Field(min_length=5, max_length=500)
    description: str = Field(min_length=10, max_length=5000)
    title: str | None = Field(None, max_length=200)
    neighborhood: str | None = Field(None, max_length=120)
    urgency: UrgencyLiteral = "FLEX"
    lat: float | None = None
    lng: float | None = None


class ServiceMediaOut(BaseModel):
    id: str
    kind: str
    url: str
    content_type: str | None = None
    created_at: str | None = None


class ServiceRequestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    contratante_id: UUID
    city_id: UUID
    category_id: UUID
    title: str | None = None
    address_text: str
    neighborhood: str | None = None
    description: str
    urgency: str = "FLEX"
    status: str
    accepted_quote_id: UUID | None = None
    created_at: datetime
    city_name: str | None = None
    category_name: str | None = None
    notified_count: int = 0
    quotes_count: int = 0
    quoted_by_me: bool = False
    my_quote_id: UUID | None = None
    photos: list[ServiceMediaOut] = Field(default_factory=list)


class ServiceQuoteCreate(BaseModel):
    amount: Decimal = Field(gt=Decimal("0"))
    message: str | None = Field(None, max_length=2000)

    @field_validator("amount")
    @classmethod
    def quantize_amount(cls, v: Decimal) -> Decimal:
        return Decimal(str(v)).quantize(Decimal("0.01"))


class ServiceQuoteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    request_id: UUID
    prestador_id: UUID
    amount: Decimal
    message: str | None = None
    status: str
    created_at: datetime
    prestador_email: str | None = None
    prestador_slug: str | None = None
    prestador_name: str | None = None
    prestador_rating: float | None = None
    prestador_paid_jobs: int | None = None


class ServiceMessageCreate(BaseModel):
    body: str = Field(min_length=1, max_length=2000)


class ServiceMessageOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    request_id: UUID
    prestador_id: UUID
    sender_id: UUID
    body: str
    created_at: datetime
    read_at: datetime | None = None
    mine: bool = False
    sender_name: str | None = None


class ReferralCodeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    active: bool


class WalletOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    balance_available: Decimal
    balance_pending: Decimal


class PrestadorProfileOut(BaseModel):
    id: UUID
    email: str
    full_name: str | None = None
    slug: str | None = None
    city_id: UUID | None = None
    city_name: str | None = None
    paid_jobs: int = 0
    rating: float = 0.0
    rating_count: int = 0
    avg_response_hours: int = 2
    category_ids: list[UUID] = []
    verified: bool = False
    bio: str | None = None
    service_radius_km: float | None = None
    portfolio_urls: list[str] = []


class ServiceReviewCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str | None = Field(None, max_length=1000)


class ServiceReviewOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    service_order_id: UUID
    request_id: UUID
    reviewer_id: UUID
    reviewed_user_id: UUID
    rating: int
    comment: str | None = None
    created_at: datetime
    reviewer_email: str | None = None


class InviteLinkOut(BaseModel):
    code: str
    message: str
    whatsapp_url: str
