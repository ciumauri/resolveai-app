"""Matching — elegíveis incluem PRESTADOR e GERENTE."""

import pytest

from app.models.prestador_category import PrestadorCategory
from app.models.user import UserRole
from app.services.matching_service import eligible_prestadores, set_prestador_categories
from tests.conftest import make_user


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
def test_set_categories_flush_allows_replace(db, prestador, category):
    set_prestador_categories(db, prestador, [category.id])
    set_prestador_categories(db, prestador, [category.id])  # replace same — no UniqueViolation
    rows = db.query(PrestadorCategory).filter(PrestadorCategory.user_id == prestador.id).all()
    assert len(rows) == 1
