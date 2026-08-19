"""Agendamento do job: POST /api/service-orders/{id}/schedule."""

from datetime import datetime, timedelta, timezone

import pytest

from app.models.user import UserRole
from tests.conftest import auth_header, make_user
from tests.helpers_flow import pay_order, quote_and_accept


def _future(hours: int = 24) -> str:
    return (datetime.now(timezone.utc) + timedelta(hours=hours)).isoformat()


@pytest.mark.integration
def test_prestador_agenda_job_pago(client, db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    pay_order(db, order)
    when = _future()

    res = client.post(
        f"/api/service-orders/{order.id}/schedule",
        headers=auth_header(prestador),
        json={"scheduled_at": when},
    )
    assert res.status_code == 200, res.text
    assert res.json()["scheduled_at"] is not None

    got = client.get(f"/api/service-orders/{order.id}", headers=auth_header(contratante))
    assert got.json()["scheduled_at"] is not None


@pytest.mark.integration
def test_contratante_pode_remover_agendamento(
    client, db, city, category, contratante, prestador
):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    pay_order(db, order)
    client.post(
        f"/api/service-orders/{order.id}/schedule",
        headers=auth_header(prestador),
        json={"scheduled_at": _future()},
    )

    res = client.post(
        f"/api/service-orders/{order.id}/schedule",
        headers=auth_header(contratante),
        json={"scheduled_at": None},
    )
    assert res.status_code == 200, res.text
    assert res.json()["scheduled_at"] is None


@pytest.mark.integration
def test_nao_agenda_pedido_nao_pago(client, db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )

    res = client.post(
        f"/api/service-orders/{order.id}/schedule",
        headers=auth_header(prestador),
        json={"scheduled_at": _future()},
    )
    assert res.status_code == 400


@pytest.mark.integration
def test_nao_agenda_no_passado(client, db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    pay_order(db, order)

    res = client.post(
        f"/api/service-orders/{order.id}/schedule",
        headers=auth_header(prestador),
        json={"scheduled_at": _future(-48)},
    )
    assert res.status_code == 400


@pytest.mark.integration
def test_terceiro_nao_agenda(client, db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    pay_order(db, order)
    intruso = make_user(db, email="intruso@example.com", role=UserRole.PRESTADOR)

    res = client.post(
        f"/api/service-orders/{order.id}/schedule",
        headers=auth_header(intruso),
        json={"scheduled_at": _future()},
    )
    assert res.status_code == 403
