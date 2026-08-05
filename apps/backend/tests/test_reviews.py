"""Avaliações mútuas pós-conclusão."""

from decimal import Decimal

import pytest
from fastapi import HTTPException

from app.services import review_service
from tests.helpers_flow import pay_and_release, quote_and_accept
from tests.conftest import auth_header


@pytest.mark.integration
def test_mutual_reviews_once_each(client, db, city, category, contratante, prestador):
    req, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category, amount="100.00"
    )
    pay_and_release(db, order, contratante, req.id)

    # contratante avalia prestador
    r1 = client.post(
        f"/api/service-orders/{order.id}/reviews",
        headers=auth_header(contratante),
        json={"rating": 5, "comment": "ótimo"},
    )
    assert r1.status_code == 201, r1.text
    assert r1.json()["reviewed_user_id"] == str(prestador.id)

    # não pode de novo
    r1b = client.post(
        f"/api/service-orders/{order.id}/reviews",
        headers=auth_header(contratante),
        json={"rating": 4},
    )
    assert r1b.status_code == 400

    # prestador avalia contratante
    r2 = client.post(
        f"/api/service-orders/{order.id}/reviews",
        headers=auth_header(prestador),
        json={"rating": 4},
    )
    assert r2.status_code == 201, r2.text
    assert r2.json()["reviewed_user_id"] == str(contratante.id)

    mine = client.get(
        f"/api/service-orders/{order.id}/my-review",
        headers=auth_header(contratante),
    )
    assert mine.status_code == 200
    assert mine.json()["review"]["rating"] == 5

    profile = client.get(f"/api/prestadores/{prestador.id}/profile")
    assert profile.status_code == 200
    assert profile.json()["rating"] == 5.0
    assert profile.json()["rating_count"] == 1


@pytest.mark.integration
def test_cannot_review_before_done(db, city, category, contratante, prestador):
    _, _, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    with pytest.raises(HTTPException) as exc:
        review_service.create_review(db, order=order, reviewer=contratante, rating=5)
    assert exc.value.status_code == 400
