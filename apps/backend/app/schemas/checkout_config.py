"""Config pública de checkout (PIX / cartão) para o frontend."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

GatewayName = Literal["stripe", "mercado_pago"]


class CheckoutMethodInfo(BaseModel):
    enabled: bool = False
    provider: GatewayName | None = None
    display_name: str = "Não disponível"


class StripePublicSnippet(BaseModel):
    publishable_key: str = ""


class MercadoPagoPublicSnippet(BaseModel):
    public_key: str = ""


class PublicCheckoutConfigResponse(BaseModel):
    pix: CheckoutMethodInfo = Field(default_factory=CheckoutMethodInfo)
    card: CheckoutMethodInfo = Field(default_factory=CheckoutMethodInfo)
    stripe: StripePublicSnippet = Field(default_factory=StripePublicSnippet)
    mercado_pago: MercadoPagoPublicSnippet = Field(default_factory=MercadoPagoPublicSnippet)
