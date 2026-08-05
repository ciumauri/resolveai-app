"""Ledger e pagamento manual."""

from decimal import Decimal

import pytest

from app.models.wallet import Wallet, WalletTransaction
from app.services.ledger_service import apply_order_ledger, get_or_create_wallet, release_order_ledger
from app.services.service_order_payment import mark_order_paid, mark_order_paid_by_id, try_fulfill_by_psp_payment_id
from tests.helpers_flow import confirm_complete, pay_order, quote_and_accept


@pytest.mark.integration
def test_mark_order_paid_holds_then_client_release_credits(
    db, city, category, contratante, gerente, prestador
):
    req, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    paid = pay_order(db, order, psp_provider="manual")
    assert paid.payment_status == "PAID"
    assert paid.paid_at is not None

    provider_wallet = get_or_create_wallet(db, prestador.id)
    referral_wallet = get_or_create_wallet(db, gerente.id)
    assert Decimal(str(provider_wallet.balance_pending)) == Decimal("80.00")
    assert Decimal(str(provider_wallet.balance_available)) == Decimal("0.00")
    assert Decimal(str(referral_wallet.balance_pending)) == Decimal("10.00")

    confirm_complete(db, contratante, req.id)
    db.refresh(provider_wallet)
    db.refresh(referral_wallet)
    assert Decimal(str(provider_wallet.balance_available)) == Decimal("80.00")
    assert Decimal(str(provider_wallet.balance_pending)) == Decimal("0.00")
    assert Decimal(str(referral_wallet.balance_available)) == Decimal("10.00")

    reasons = {t.reason for t in db.query(WalletTransaction).all()}
    assert "PROVIDER_EARNING_HOLD" in reasons
    assert "PROVIDER_EARNING" in reasons
    assert "REFERRAL_COMMISSION" in reasons


@pytest.mark.integration
def test_mark_order_paid_is_idempotent(db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    pay_order(db, order)
    pay_order(db, order)
    txs = db.query(WalletTransaction).filter(WalletTransaction.reason == "PROVIDER_EARNING_HOLD").all()
    assert len(txs) == 1


@pytest.mark.integration
def test_gerente_job_without_referral_only_credits_provider(
    db, city, category, contratante, gerente
):
    req, _, order = quote_and_accept(
        db, contratante=contratante, provider=gerente, city=city, category=category, amount="100.00"
    )
    assert order.referred_by_user_id is None
    pay_order(db, order)
    assert Decimal(str(get_or_create_wallet(db, gerente.id).balance_pending)) == Decimal("80.00")
    confirm_complete(db, contratante, req.id)
    assert Decimal(str(get_or_create_wallet(db, gerente.id).balance_available)) == Decimal("80.00")
    assert db.query(WalletTransaction).filter(WalletTransaction.reason == "REFERRAL_COMMISSION").count() == 0


@pytest.mark.integration
def test_try_fulfill_by_psp_payment_id(db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    order.psp_payment_id = "mp-999"
    db.commit()
    fulfilled = try_fulfill_by_psp_payment_id(db, "mp-999", "mercado_pago")
    assert fulfilled is not None
    assert fulfilled.payment_status == "PAID"
    assert try_fulfill_by_psp_payment_id(db, "missing", "mercado_pago") is None


@pytest.mark.integration
def test_mark_order_paid_by_id(db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    paid = mark_order_paid_by_id(db, order.id, psp_provider="manual")
    assert paid.id == order.id
    assert paid.payment_status == "PAID"
