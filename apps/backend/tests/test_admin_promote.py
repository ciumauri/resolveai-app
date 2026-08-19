"""Admin — promover PRESTADOR/CONTRATANTE a GERENTE preservando capacidades."""

import pytest

from app.models.user import UserRole
from app.services.matching_service import list_prestador_category_ids, set_prestador_categories
from app.services.referral_service import get_referral_code_value
from tests.conftest import auth_header


@pytest.mark.integration
def test_promote_prestador_preserves_city_and_categories(
    client, db, city, category, gerente, admin_user, prestador
):
    set_prestador_categories(db, prestador, [category.id])
    before_cats = list_prestador_category_ids(db, prestador.id)
    assert before_cats

    res = client.post(
        f"/api/admin/users/{prestador.id}/promote-gerente",
        headers=auth_header(admin_user),
    )
    assert res.status_code == 200, res.text
    body = res.json()
    assert body["role"] == "GERENTE"
    assert body["city_id"] == str(city.id)
    assert body["referral_code"]

    db.expire_all()
    assert list_prestador_category_ids(db, prestador.id) == before_cats


@pytest.mark.integration
def test_promote_contratante(client, db, admin_user, contratante):
    res = client.post(
        f"/api/admin/users/{contratante.id}/promote-gerente",
        headers=auth_header(admin_user),
    )
    assert res.status_code == 200
    assert res.json()["role"] == "GERENTE"
    assert res.json()["referral_code"]


@pytest.mark.integration
def test_promote_self_forbidden(client, admin_user):
    res = client.post(
        f"/api/admin/users/{admin_user.id}/promote-gerente",
        headers=auth_header(admin_user),
    )
    assert res.status_code == 400


@pytest.mark.integration
def test_admin_put_categories_for_gerente(client, db, admin_user, gerente, category):
    res = client.put(
        f"/api/admin/users/{gerente.id}/categories",
        headers=auth_header(admin_user),
        json={"category_ids": [str(category.id)]},
    )
    assert res.status_code == 200, res.text
    assert str(category.id) in res.json()


@pytest.mark.integration
def test_regenerate_code_for_prestador(client, db, admin_user, prestador):
    old = get_referral_code_value(db, prestador.id)
    res = client.post(
        f"/api/admin/users/{prestador.id}/regenerate-referral-code",
        headers=auth_header(admin_user),
    )
    assert res.status_code == 200, res.text
    assert res.json()["referral_code"] != old
