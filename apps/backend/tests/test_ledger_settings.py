"""Constantes do ledger configuráveis no admin Gateways."""

from decimal import Decimal

import pytest

from app.services.ledger_settings_service import LedgerSettingsService, LedgerSettingsUpdate
from tests.conftest import auth_header
from tests.helpers_flow import quote_and_accept


@pytest.mark.integration
def test_ledger_settings_default_and_update(client, db, admin_user):
    svc = LedgerSettingsService(db)
    got = svc.get_response()
    assert got.platform_fee_percent == Decimal("10.00")
    assert got.referral_fee_percent == Decimal("10.00")
    assert got.provider_net_percent == Decimal("80.00")

    updated = svc.update(
        LedgerSettingsUpdate(platform_fee_percent=Decimal("12"), referral_fee_percent=Decimal("8"))
    )
    assert updated.platform_fee_percent == Decimal("12.00")
    assert updated.referral_fee_percent == Decimal("8.00")
    assert updated.provider_net_percent == Decimal("80.00")

    api = client.get("/api/admin/ledger-settings", headers=auth_header(admin_user))
    assert api.status_code == 200
    assert Decimal(str(api.json()["platform_fee_percent"])) == Decimal("12.00")

    put = client.put(
        "/api/admin/ledger-settings",
        headers=auth_header(admin_user),
        json={
            "platform_fee_percent": 15,
            "referral_fee_percent": 5,
            "provider_net_percent": 80,
        },
    )
    assert put.status_code == 200
    assert Decimal(str(put.json()["provider_net_percent"])) == Decimal("80.00")


@pytest.mark.integration
def test_ledger_settings_rejects_provider_sum_not_100(db):
    svc = LedgerSettingsService(db)
    with pytest.raises(Exception) as exc:
        svc.update(
            LedgerSettingsUpdate(
                platform_fee_percent=Decimal("10"),
                referral_fee_percent=Decimal("10"),
                provider_net_percent=Decimal("70"),
            )
        )
    assert exc.value.status_code == 400


@pytest.mark.integration
def test_ledger_settings_rejects_sum_over_100(db):
    svc = LedgerSettingsService(db)
    with pytest.raises(Exception) as exc:
        svc.update(
            LedgerSettingsUpdate(
                platform_fee_percent=Decimal("60"), referral_fee_percent=Decimal("50")
            )
        )
    assert exc.value.status_code == 400


@pytest.mark.integration
def test_accept_quote_uses_configured_percents(
    db, city, category, contratante, prestador
):
    LedgerSettingsService(db).update(
        LedgerSettingsUpdate(platform_fee_percent=Decimal("20"), referral_fee_percent=Decimal("5"))
    )
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    assert Decimal(str(order.platform_fee)) == Decimal("20.00")
    assert Decimal(str(order.referral_fee)) == Decimal("5.00")
    assert Decimal(str(order.provider_net)) == Decimal("75.00")
