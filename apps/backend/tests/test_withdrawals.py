"""Saques PIX — solicitar, listar, aprovar, pagar e recusar."""

from decimal import Decimal

import pytest
from fastapi import HTTPException

from app.services.ledger_service import get_or_create_wallet
from app.services import withdrawal_service
from tests.conftest import auth_header
from tests.helpers_flow import pay_and_release, quote_and_accept


def _fund_prestador(db, contratante, prestador, city, category):
    req, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_and_release(db, order, contratante, req.id)
    prestador.payout_pix_key = "pix@example.com"
    prestador.payout_pix_key_type = "email"
    db.commit()
    return get_or_create_wallet(db, prestador.id)


@pytest.mark.integration
def test_withdrawal_requires_pix(db, city, category, contratante, prestador):
    _fund_prestador(db, contratante, prestador, city, category)
    prestador.payout_pix_key = None
    db.commit()
    with pytest.raises(HTTPException) as exc:
        withdrawal_service.request_withdrawal(db, prestador, Decimal("10.00"))
    assert exc.value.status_code == 400


@pytest.mark.integration
def test_withdrawal_insufficient_balance(db, city, category, contratante, prestador):
    _fund_prestador(db, contratante, prestador, city, category)
    with pytest.raises(HTTPException) as exc:
        withdrawal_service.request_withdrawal(db, prestador, Decimal("999.00"))
    assert exc.value.status_code == 400


@pytest.mark.integration
def test_withdrawal_flow_request_reject_approve_and_pay(
    client, db, city, category, contratante, prestador, admin_user
):
    wallet = _fund_prestador(db, contratante, prestador, city, category)
    assert Decimal(str(wallet.balance_available)) == Decimal("80.00")

    wr = withdrawal_service.request_withdrawal(db, prestador, Decimal("30.00"))
    assert wr.status == "PENDING"
    db.refresh(wallet)
    assert Decimal(str(wallet.balance_available)) == Decimal("50.00")
    assert Decimal(str(wallet.balance_pending)) == Decimal("30.00")

    # recusa devolve saldo
    withdrawal_service.admin_set_withdrawal_status(db, wr.id, "REJECTED", "doc inválido")
    db.refresh(wallet)
    assert Decimal(str(wallet.balance_available)) == Decimal("80.00")
    assert Decimal(str(wallet.balance_pending)) == Decimal("0.00")

    wr2 = withdrawal_service.request_withdrawal(db, prestador, Decimal("20.00"))
    # Aprovar não baixa o pending — só autoriza
    withdrawal_service.admin_set_withdrawal_status(db, wr2.id, "APPROVED")
    db.refresh(wallet)
    db.refresh(wr2)
    assert wr2.status == "APPROVED"
    assert Decimal(str(wallet.balance_available)) == Decimal("60.00")
    assert Decimal(str(wallet.balance_pending)) == Decimal("20.00")

    # Pagar confirma a transferência
    withdrawal_service.admin_set_withdrawal_status(db, wr2.id, "PAID")
    db.refresh(wallet)
    assert Decimal(str(wallet.balance_available)) == Decimal("60.00")
    assert Decimal(str(wallet.balance_pending)) == Decimal("0.00")

    res = client.get(
        "/api/admin/finance/withdrawals?status=PAID",
        headers=auth_header(admin_user),
    )
    assert res.status_code == 200
    assert res.json()["total"] >= 1


@pytest.mark.integration
def test_cannot_mark_pending_as_paid_directly(db, city, category, contratante, prestador):
    _fund_prestador(db, contratante, prestador, city, category)
    wr = withdrawal_service.request_withdrawal(db, prestador, Decimal("10.00"))
    with pytest.raises(HTTPException) as exc:
        withdrawal_service.admin_set_withdrawal_status(db, wr.id, "PAID")
    assert exc.value.status_code == 400


@pytest.mark.integration
def test_contratante_cannot_withdraw(db, contratante):
    with pytest.raises(HTTPException) as exc:
        withdrawal_service.request_withdrawal(db, contratante, Decimal("10.00"))
    assert exc.value.status_code == 403
