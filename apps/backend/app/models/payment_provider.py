"""Gateway de pagamento (legado do Registraaê; usado no routing admin)."""

from __future__ import annotations

import enum


class PaymentProvider(str, enum.Enum):
    MERCADO_PAGO = "mercado_pago"
    STRIPE = "stripe"
