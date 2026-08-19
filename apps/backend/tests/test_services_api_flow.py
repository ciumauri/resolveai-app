"""Fluxo HTTP completo: quote → accept → pay-manual → wallet / referral."""

from decimal import Decimal

import pytest

from app.services.matching_service import set_prestador_categories
from tests.conftest import auth_header
from tests.helpers_flow import open_request, quote_and_accept, pay_and_release, pay_order


@pytest.mark.integration
def test_api_quote_accept_pay_manual_and_wallet(
    client, db, city, category, contratante, prestador, gerente
):
    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)

    # list open
    open_res = client.get(
        "/api/service-requests/open",
        headers=auth_header(prestador),
    )
    assert open_res.status_code == 200
    assert any(r["id"] == str(req.id) for r in open_res.json())

    # quote
    q = client.post(
        f"/api/service-requests/{req.id}/quotes",
        headers=auth_header(prestador),
        json={"amount": "100.00", "message": "posso"},
    )
    assert q.status_code == 201, q.text
    quote_id = q.json()["id"]

    # accept
    acc = client.post(
        f"/api/service-requests/{req.id}/quotes/{quote_id}/accept",
        headers=auth_header(contratante),
    )
    assert acc.status_code == 200, acc.text
    order_id = acc.json()["id"]
    assert Decimal(acc.json()["provider_net"]) == Decimal("80.00")

    # get order
    got = client.get(
        f"/api/service-orders/{order_id}",
        headers=auth_header(contratante),
    )
    assert got.status_code == 200

    # pay manual → escrow pending
    paid = client.post(
        f"/api/service-orders/{order_id}/pay-manual",
        headers=auth_header(contratante),
    )
    assert paid.status_code == 200
    assert paid.json()["payment_status"] == "PAID"

    wallet = client.get("/api/me/wallet", headers=auth_header(prestador))
    assert wallet.status_code == 200
    assert Decimal(wallet.json()["balance_pending"]) == Decimal("80.00")
    assert Decimal(wallet.json()["balance_available"]) == Decimal("0.00")

    # cliente confirma → libera
    done = client.post(
        f"/api/service-requests/{req.id}/confirm-complete",
        headers=auth_header(contratante),
    )
    assert done.status_code == 200
    assert done.json()["status"] == "DONE"

    wallet = client.get("/api/me/wallet", headers=auth_header(prestador))
    assert Decimal(wallet.json()["balance_available"]) == Decimal("80.00")
    assert Decimal(wallet.json()["balance_pending"]) == Decimal("0.00")

    # network gerente
    net = client.get("/api/me/network", headers=auth_header(gerente))
    assert net.status_code == 200
    assert Decimal(net.json()["total_commission_brl"]) == Decimal("10.00")

    # referral + invite
    code = client.get("/api/me/referral-code", headers=auth_header(prestador))
    assert code.status_code == 200
    assert code.json()["code"]

    invite = client.get("/api/me/invite", headers=auth_header(gerente))
    assert invite.status_code == 200
    assert "wa.me" in invite.json()["whatsapp_url"]
    assert invite.json()["code"]

    # categories self-service
    cats = client.put(
        "/api/me/prestador-categories",
        headers=auth_header(prestador),
        json={"category_ids": [str(category.id)]},
    )
    assert cats.status_code == 200
    assert str(category.id) in [str(c) for c in cats.json()]

    # profile público
    profile = client.get(f"/api/prestadores/{prestador.id}/profile")
    assert profile.status_code == 200
    assert profile.json()["paid_jobs"] >= 1

    patched = client.patch(
        "/api/me/prestador-profile",
        headers=auth_header(prestador),
        json={"bio": "Encanador em Foz", "service_radius_km": 8, "base_lat": -25.52, "base_lng": -54.58},
    )
    assert patched.status_code == 200, patched.text
    assert patched.json()["bio"] == "Encanador em Foz"
    assert patched.json()["service_radius_km"] == 8

    # fees preview
    fees = client.get("/api/fees/preview?amount=100")
    assert fees.status_code == 200
    assert Decimal(fees.json()["provider_net"]) == Decimal("80.00")


@pytest.mark.integration
def test_api_withdrawal_list_after_fund(
    client, db, city, category, contratante, prestador
):
    req, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_and_release(db, order, contratante, req.id)
    prestador.payout_pix_key = "pix@test.com"
    prestador.payout_pix_key_type = "email"
    db.commit()

    wr = client.post(
        "/api/me/withdrawals",
        headers=auth_header(prestador),
        json={"amount": "25.00"},
    )
    assert wr.status_code == 201, wr.text

    listed = client.get("/api/me/withdrawals", headers=auth_header(prestador))
    assert listed.status_code == 200
    assert listed.json()["items"][0]["status"] == "PENDING"
