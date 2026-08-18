"""Matching — elegíveis incluem PRESTADOR e GERENTE."""

import uuid
from decimal import Decimal

import pytest

from app.models.prestador_category import PrestadorCategory
from app.models.service_category import ServiceCategory
from app.models.user import UserRole
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service
from app.services.matching_service import eligible_prestadores, set_prestador_categories
from tests.conftest import make_user
from tests.helpers_flow import open_request


@pytest.mark.unit
def test_eligible_includes_gerente_and_prestador(db, city, category, gerente, prestador):
    set_prestador_categories(db, prestador, [category.id])
    set_prestador_categories(db, gerente, [category.id])

    users = eligible_prestadores(db, city_id=city.id, category_id=category.id)
    emails = {u.email for u in users}
    assert prestador.email in emails
    assert gerente.email in emails


@pytest.mark.unit
def test_eligible_excludes_other_city(db, city, category, prestador):
    other = make_user(
        db,
        email="outra-cidade@example.com",
        role=UserRole.PRESTADOR,
        city_id=None,
        referred_by_user_id=prestador.referred_by_user_id,
    )
    set_prestador_categories(db, prestador, [category.id])
    users = eligible_prestadores(db, city_id=city.id, category_id=category.id)
    assert all(u.id != other.id for u in users)


@pytest.mark.unit
def test_eligible_excludes_without_categories(db, city, category, prestador):
    """RN: sem categorias no perfil → fora do matching (sem fallback aberto)."""
    users = eligible_prestadores(db, city_id=city.id, category_id=category.id)
    assert prestador.id not in {u.id for u in users}


@pytest.mark.unit
def test_eligible_excludes_wrong_category(db, city, category, prestador):
    other_cat = ServiceCategory(
        id=uuid.uuid4(),
        slug="eletrica",
        name="Elétrica",
        description="Outra",
        active=True,
    )
    db.add(other_cat)
    db.commit()
    set_prestador_categories(db, prestador, [other_cat.id])

    users = eligible_prestadores(db, city_id=city.id, category_id=category.id)
    assert prestador.id not in {u.id for u in users}


@pytest.mark.unit
def test_set_categories_flush_allows_replace(db, prestador, category):
    set_prestador_categories(db, prestador, [category.id])
    set_prestador_categories(db, prestador, [category.id])  # replace same — no UniqueViolation
    rows = db.query(PrestadorCategory).filter(PrestadorCategory.user_id == prestador.id).all()
    assert len(rows) == 1


@pytest.mark.integration
def test_list_open_only_own_categories(db, city, category, contratante, prestador):
    other_cat = ServiceCategory(
        id=uuid.uuid4(),
        slug="pintura",
        name="Pintura",
        description="Outra",
        active=True,
    )
    db.add(other_cat)
    db.commit()

    set_prestador_categories(db, prestador, [category.id])
    mine = open_request(db, contratante, city, category)
    other = open_request(db, contratante, city, other_cat)

    open_list = marketplace_service.list_open_for_prestador(db, prestador)
    ids = {r.id for r in open_list}
    assert mine.id in ids
    assert other.id not in ids


@pytest.mark.integration
def test_cannot_quote_outside_category(db, city, category, contratante, prestador):
    other_cat = ServiceCategory(
        id=uuid.uuid4(),
        slug="limpeza",
        name="Limpeza",
        description="Outra",
        active=True,
    )
    db.add(other_cat)
    db.commit()
    set_prestador_categories(db, prestador, [other_cat.id])
    req = open_request(db, contratante, city, category)

    with pytest.raises(Exception) as exc:
        marketplace_service.create_quote(
            db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("80.00"), message="ok")
        )
    assert exc.value.status_code == 403
    assert "categoria" in exc.value.detail.lower()


@pytest.mark.unit
def test_eligible_excludes_outside_radius(db, city, category, prestador):
    set_prestador_categories(db, prestador, [category.id])
    prestador.base_lat = -25.5165
    prestador.base_lng = -54.5854
    prestador.service_radius_km = 5
    db.commit()

    from app.services.matching_service import eligible_prestadores

    far = eligible_prestadores(
        db, city_id=city.id, category_id=category.id, lat=-25.80, lng=-54.90
    )
    assert prestador.id not in {u.id for u in far}

    near = eligible_prestadores(
        db, city_id=city.id, category_id=category.id, lat=-25.520, lng=-54.590
    )
    assert prestador.id in {u.id for u in near}


@pytest.mark.unit
def test_eligible_keeps_without_geo(db, city, category, prestador):
    set_prestador_categories(db, prestador, [category.id])
    from app.services.matching_service import eligible_prestadores

    users = eligible_prestadores(
        db, city_id=city.id, category_id=category.id, lat=-25.80, lng=-54.90
    )
    assert prestador.id in {u.id for u in users}


def test_profile_rank_score_counts_bio_photos_and_geo(db, prestador):
    from app.services.prestador_profile_service import profile_rank_score

    assert profile_rank_score(prestador) == 0

    prestador.full_name = "Ana Lima"
    prestador.bio = "Encanadora em Foz"
    prestador.portfolio_urls = '["/uploads/a.jpg","/uploads/b.jpg","/uploads/c.jpg"]'
    prestador.base_lat = -25.52
    prestador.base_lng = -54.59
    prestador.service_radius_km = 8
    db.add(prestador)
    db.commit()
    db.refresh(prestador)
    assert profile_rank_score(prestador) == 7


@pytest.mark.integration
def test_quotes_list_ranks_complete_profile_first(
    client, db, city, category, contratante, gerente, prestador
):
    from tests.conftest import auth_header, make_user

    complete = prestador
    complete.full_name = "Perfil Completo"
    complete.bio = "Bio pública"
    complete.portfolio_urls = '["/uploads/1.jpg"]'
    db.add(complete)
    db.commit()

    empty = make_user(
        db,
        email="p-vazio@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=gerente.id,
    )
    set_prestador_categories(db, complete, [category.id])
    set_prestador_categories(db, empty, [category.id])
    req = open_request(db, contratante, city, category)

    marketplace_service.create_quote(
        db, complete, req.id, ServiceQuoteCreate(amount=Decimal("120.00"), message="completo")
    )
    marketplace_service.create_quote(
        db, empty, req.id, ServiceQuoteCreate(amount=Decimal("90.00"), message="vazio")
    )

    res = client.get(
        f"/api/service-requests/{req.id}/quotes",
        headers=auth_header(contratante),
    )
    assert res.status_code == 200, res.text
    ids = [row["prestador_id"] for row in res.json()]
    assert ids[0] == str(complete.id)
    assert ids[1] == str(empty.id)
