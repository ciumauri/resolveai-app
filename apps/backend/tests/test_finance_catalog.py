"""Finance summary, catálogo admin e time_br."""

from datetime import datetime, timezone
from decimal import Decimal

import pytest

from app.core.time_br import month_bounds
from app.services import admin_finance_service, catalog_service
from tests.conftest import auth_header
from tests.helpers_flow import pay_order, quote_and_accept


def test_month_bounds_known_month():
    start, end, y, m = month_bounds(2026, 8)
    assert y == 2026 and m == 8
    assert start.tzinfo == timezone.utc
    assert end > start
    # Agosto em BR (UTC-3): 01/08 00:00 BRT = 01/08 03:00 UTC
    assert start == datetime(2026, 8, 1, 3, 0, tzinfo=timezone.utc)
    assert end == datetime(2026, 9, 1, 3, 0, tzinfo=timezone.utc)


def test_month_bounds_rejects_invalid():
    with pytest.raises(ValueError):
        month_bounds(2026, 13)
    with pytest.raises(ValueError):
        month_bounds(1999, 1)


@pytest.mark.integration
def test_finance_summary_after_paid_order(
    client, db, city, category, contratante, prestador, admin_user
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_order(db, order)

    summary = admin_finance_service.finance_summary(db)
    assert summary["paid_orders_count"] >= 1
    assert Decimal(summary["total_gross_brl"]) >= Decimal("100.00")
    assert "funnel" in summary

    res = client.get("/api/admin/finance/summary", headers=auth_header(admin_user))
    assert res.status_code == 200
    assert res.json()["paid_orders_count"] >= 1

    orders_res = client.get("/api/admin/finance/orders", headers=auth_header(admin_user))
    assert orders_res.status_code == 200
    assert orders_res.json()["total"] >= 1


@pytest.mark.integration
def test_gerente_network(db, city, category, contratante, gerente, prestador):
    req, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_order(db, order)
    net = admin_finance_service.gerente_network(db, gerente)
    assert net["prestadores_count"] >= 1
    # Pago mas ainda em escrow → previsto pendente, creditado 0
    assert Decimal(net["total_commission_brl"]) == Decimal("0.00")
    assert Decimal(net["total_pending_brl"]) == Decimal("10.00")
    assert net["commissions"][0]["status"] == "pendente"

    from tests.helpers_flow import confirm_complete

    confirm_complete(db, contratante, req.id)
    net2 = admin_finance_service.gerente_network(db, gerente)
    assert Decimal(net2["total_commission_brl"]) == Decimal("10.00")
    assert Decimal(net2["total_pending_brl"]) == Decimal("0.00")
    assert net2["commissions"][0]["status"] == "creditado"
    assert len(net2["commission_series"]) == 6


@pytest.mark.integration
def test_gerente_network_respeita_disputa_split(
    db, city, category, contratante, gerente, prestador
):
    """SPLIT pela metade: creditado = 5 de 10 previstos (carteira alinhada)."""
    from app.services import dispute_service

    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_order(db, order)
    dispute = dispute_service.open_dispute(
        db,
        user=contratante,
        order_id=order.id,
        reason="Problema no serviço",
        client_message="não ficou bom",
    )
    dispute_service.resolve_dispute(db, dispute_id=dispute.id, resolution="SPLIT")

    net = admin_finance_service.gerente_network(db, gerente)
    assert Decimal(net["total_commission_brl"]) == Decimal("5.00")
    row = net["commissions"][0]
    assert Decimal(row["credited_fee"]) == Decimal("5.00")
    assert Decimal(row["expected_fee"]) == Decimal("10.00")
    assert Decimal(row["gross_amount"]) == Decimal("50.00")
    assert Decimal(row["expected_gross"]) == Decimal("100.00")
    assert row["status"] == "ajustado"


@pytest.mark.integration
def test_c6_kyc_and_open_dispute_are_real(
    db, city, category, contratante, gerente, prestador
):
    from app.services import dispute_service

    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_order(db, order)
    prestador.verification_status = "APPROVED"
    db.commit()

    detail = admin_finance_service.gerente_network_member(db, gerente, prestador.id)
    assert detail["kyc_status"] == "aprovado"
    assert detail["open_dispute"] is False

    dispute_service.open_dispute(
        db, user=contratante, order_id=order.id, reason="Problema no serviço"
    )
    detail2 = admin_finance_service.gerente_network_member(db, gerente, prestador.id)
    assert detail2["open_dispute"] is True


@pytest.mark.integration
def test_catalog_create_patch_and_lists(client, db, city, category, admin_user, prestador):
    cities = catalog_service.list_active_cities(db)
    assert any(c.id == city.id for c in cities)

    cats = catalog_service.list_active_categories(db)
    assert any(c.id == category.id for c in cats)

    new_city = catalog_service.create_city(db, name="Cascavel", slug="cascavel")
    assert new_city.slug == "cascavel"
    patched = catalog_service.patch_city(db, new_city.id, active=False)
    assert patched.active is False

    new_cat = catalog_service.create_category(db, name="Elétrica", description="fios")
    assert new_cat.slug  # slugify ASCII-only: "Elétrica" → "el-trica"
    assert "trica" in new_cat.slug
    catalog_service.patch_category(db, new_cat.id, active=False)

    admin_cities = catalog_service.list_cities_admin(db)
    assert len(admin_cities) >= 2

    admin_cats = catalog_service.list_categories_admin(db)
    assert len(admin_cats) >= 2

    # API pública
    res = client.get("/api/cities")
    assert res.status_code == 200
    # cascavel inativa não deve aparecer
    assert all(c["slug"] != "cascavel" for c in res.json())

    res_cat = client.get("/api/categories")
    assert res_cat.status_code == 200

    # API admin
    res_admin = client.get("/api/admin/cities", headers=auth_header(admin_user))
    assert res_admin.status_code == 200


@pytest.mark.integration
def test_catalog_duplicate_slug_rejected(db):
    catalog_service.create_city(db, name="A", slug="dup-city")
    with pytest.raises(Exception) as exc:
        catalog_service.create_city(db, name="B", slug="dup-city")
    assert exc.value.status_code == 400
