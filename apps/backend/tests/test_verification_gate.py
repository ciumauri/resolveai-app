"""Gate KYC: prestador UNVERIFIED/PENDING não orça."""

from decimal import Decimal

import pytest
from fastapi import HTTPException

from app.models.user import UserRole, VerificationStatus
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service
from app.services.matching_service import set_prestador_categories
from app.schemas.verification import VerificationSubmit
from app.services import verification_service
from tests.conftest import auth_header, make_user
from tests.helpers_flow import open_request

TINY_JPEG = b"\xff\xd8\xff\xd9" + b"kyc"


def test_create_quote_blocked_until_approved(db, city, category, gerente, contratante):
    prestador = make_user(
        db,
        email="p-kyc@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=gerente.id,
    )
    prestador.verification_status = VerificationStatus.UNVERIFIED.value
    db.add(prestador)
    db.commit()
    db.refresh(prestador)

    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)

    with pytest.raises(HTTPException) as ei:
        marketplace_service.create_quote(
            db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("100.00"), message="oi")
        )
    assert ei.value.status_code == 403

    prestador.verification_status = VerificationStatus.APPROVED.value
    db.add(prestador)
    db.commit()
    db.refresh(prestador)

    quote = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("100.00"), message="ok")
    )
    assert quote.id is not None


@pytest.fixture
def kyc_upload_root(tmp_path, monkeypatch):
    monkeypatch.setattr(
        "app.services.prestador_profile_service.LOCAL_UPLOAD_ROOT",
        tmp_path,
    )
    return tmp_path


def test_submit_verification_requires_uploaded_docs(db, city, gerente):
    prestador = make_user(
        db,
        email="p-nodocs@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=gerente.id,
    )
    prestador.verification_status = VerificationStatus.UNVERIFIED.value
    db.add(prestador)
    db.commit()

    with pytest.raises(HTTPException) as ei:
        verification_service.submit_verification(
            db,
            prestador,
            VerificationSubmit(
                full_name="Maria Silva",
                cpf="52998224725",
                doc_front=True,
                doc_back=True,
                selfie=True,
            ),
        )
    assert ei.value.status_code == 400
    assert "frente" in str(ei.value.detail).lower()


@pytest.mark.integration
def test_upload_kyc_docs_then_submit_and_admin_queue(
    client, db, prestador, admin_user, kyc_upload_root
):
    prestador.verification_status = VerificationStatus.UNVERIFIED.value
    db.add(prestador)
    db.commit()

    headers = auth_header(prestador)
    for kind in ("FRONT", "BACK", "SELFIE"):
        res = client.post(
            f"/api/auth/me/verification-docs?kind={kind}",
            headers=headers,
            files={"file": (f"{kind.lower()}.jpg", TINY_JPEG, "image/jpeg")},
        )
        assert res.status_code == 200, res.text
        body = res.json()
        assert body["kind"] == kind
        assert body["url"].startswith("/uploads/prestador/")

    bad_kind = client.post(
        "/api/auth/me/verification-docs?kind=PASSPORT",
        headers=headers,
        files={"file": ("x.jpg", TINY_JPEG, "image/jpeg")},
    )
    assert bad_kind.status_code == 400

    submitted = client.post(
        "/api/auth/me/verification",
        headers=headers,
        json={
            "full_name": "Maria Silva",
            "cpf": "529.982.247-25",
            "birth_date": "01/01/1990",
            "doc_front": True,
            "doc_back": True,
            "selfie": True,
        },
    )
    assert submitted.status_code == 200, submitted.text
    assert submitted.json()["verification_status"] == VerificationStatus.PENDING.value

    queue = client.get("/api/admin/verifications", headers=auth_header(admin_user))
    assert queue.status_code == 200, queue.text
    item = next(i for i in queue.json()["items"] if i["id"] == str(prestador.id))
    assert item["verification_doc_front_url"]
    assert item["verification_doc_back_url"]
    assert item["verification_selfie_url"]
    assert "/kyc/front/" in item["verification_doc_front_url"]
    assert "/kyc/back/" in item["verification_doc_back_url"]
    assert "/kyc/selfie/" in item["verification_selfie_url"]


@pytest.mark.integration
def test_contratante_cannot_upload_kyc_doc(client, contratante, kyc_upload_root):
    res = client.post(
        "/api/auth/me/verification-docs?kind=FRONT",
        headers=auth_header(contratante),
        files={"file": ("frente.jpg", TINY_JPEG, "image/jpeg")},
    )
    assert res.status_code == 403
