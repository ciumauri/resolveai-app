"""Create request, listagem aberta e login."""

import pytest

from app.schemas.services import ServiceRequestCreate
from app.services import marketplace_service
from app.services.matching_service import set_prestador_categories
from tests.conftest import auth_header
from tests.helpers_flow import open_request


@pytest.mark.integration
def test_login_ok_and_bad_password(client, contratante):
    ok = client.post(
        "/api/auth/login",
        json={"email": contratante.email, "password": "senha123"},
    )
    assert ok.status_code == 200
    assert "access_token" in ok.json()

    bad = client.post(
        "/api/auth/login",
        json={"email": contratante.email, "password": "errada"},
    )
    assert bad.status_code in (401, 400)


@pytest.mark.integration
def test_create_request_via_service_and_api(
    client, db, city, category, contratante, prestador
):
    set_prestador_categories(db, prestador, [category.id])
    data = ServiceRequestCreate(
        city_id=city.id,
        category_id=category.id,
        address_text="Av Brasil 500",
        description="Preciso de um encanador urgente",
        neighborhood="Centro",
        urgency="TODAY",
        title="Vazamento",
    )
    req = marketplace_service.create_request(db, contratante, data)
    assert req.status == "OPEN"
    assert req.urgency == "TODAY"

    open_list = marketplace_service.list_open_for_prestador(db, prestador)
    assert any(r.id == req.id for r in open_list)

    res = client.post(
        "/api/service-requests",
        headers=auth_header(contratante),
        json={
            "city_id": str(city.id),
            "category_id": str(category.id),
            "address_text": "Rua das Flores 10",
            "description": "Torneira pingando há dias",
            "urgency": "FLEX",
        },
    )
    assert res.status_code == 201, res.text

    mine = client.get(
        "/api/service-requests/mine", headers=auth_header(contratante)
    )
    assert mine.status_code == 200
    assert len(mine.json()) >= 2


@pytest.mark.integration
def test_prestador_cannot_create_request(db, city, category, prestador):
    data = ServiceRequestCreate(
        city_id=city.id,
        category_id=category.id,
        address_text="Av Brasil 500",
        description="Tentativa inválida de solicitação",
    )
    with pytest.raises(Exception) as exc:
        marketplace_service.create_request(db, prestador, data)
    assert exc.value.status_code == 403


@pytest.mark.integration
def test_contratante_cannot_list_open(db, contratante):
    with pytest.raises(Exception) as exc:
        marketplace_service.list_open_for_prestador(db, contratante)
    assert exc.value.status_code == 403


@pytest.mark.integration
def test_list_open_filters_urgency(db, city, category, contratante, prestador):
    set_prestador_categories(db, prestador, [category.id])
    r1 = open_request(db, contratante, city, category)
    r1.urgency = "TODAY"
    r2 = open_request(db, contratante, city, category)
    r2.urgency = "FLEX"
    db.commit()

    today = marketplace_service.list_open_for_prestador(db, prestador, urgency="TODAY")
    assert all(r.urgency == "TODAY" for r in today)
    assert any(r.id == r1.id for r in today)
