"""Disparo de push nos eventos do fluxo: demanda, orçamento e resposta do orçamento."""

from decimal import Decimal

import pytest

from app.models.user import UserRole
from app.models.user_device import UserDevice
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service, push_service
from app.services.matching_service import set_prestador_categories
from tests.conftest import make_user
from tests.helpers_flow import open_request


@pytest.fixture()
def sent(monkeypatch):
    """Captura as chamadas de push sem bater na rede."""
    calls: list[dict] = []

    def fake_send(db=None, *, user_id, title, body, data=None):
        calls.append(
            {"user_id": user_id, "title": title, "message": body, "data": data or {}}
        )
        return 1

    monkeypatch.setattr(push_service, "send_push_to_user", fake_send)
    monkeypatch.setattr(push_service, "send_push_to_users", lambda db, *, user_ids, title, body, data=None: (
        calls.extend(
            {"user_id": uid, "title": title, "message": body, "data": data or {}}
            for uid in user_ids
        )
        or len(user_ids)
    ))
    return calls


def _of_type(calls: list[dict], kind: str) -> list[dict]:
    return [c for c in calls if c["data"].get("type") == kind]


@pytest.mark.integration
def test_pedido_criado_notifica_prestadores(
    db, city, category, contratante, prestador, sent
):
    set_prestador_categories(db, prestador, [category.id])

    class Data:
        city_id = city.id
        category_id = category.id
        address_text = "Rua Teste 100"
        description = "Vazamento na pia da cozinha"
        urgency = "TODAY"
        title = "Vazamento na pia"
        neighborhood = "Centro"

    marketplace_service.create_request(db, contratante, Data())

    novos = _of_type(sent, "new_request")
    # Gerente da cidade também presta, então entra no broadcast
    assert prestador.id in {c["user_id"] for c in novos}
    assert "Hidráulica" in novos[0]["message"]
    assert novos[0]["data"]["requestId"]


@pytest.mark.integration
def test_orcamento_criado_notifica_contratante(
    db, city, category, contratante, prestador, sent
):
    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)
    sent.clear()

    marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("180.00"), message="posso")
    )

    novos = _of_type(sent, "new_quote")
    assert len(novos) == 1
    assert novos[0]["user_id"] == contratante.id
    assert "180,00" in novos[0]["message"]


@pytest.mark.integration
def test_aceite_notifica_escolhido_e_recusados(
    db, city, category, contratante, prestador, gerente, sent
):
    set_prestador_categories(db, prestador, [category.id])
    outro = make_user(
        db,
        email="outro@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=gerente.id,
    )
    set_prestador_categories(db, outro, [category.id])

    req = open_request(db, contratante, city, category)
    escolhido = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("200.00"), message="ok")
    )
    marketplace_service.create_quote(
        db, outro, req.id, ServiceQuoteCreate(amount=Decimal("300.00"), message="ok")
    )
    sent.clear()

    marketplace_service.accept_quote(db, contratante, req.id, escolhido.id)

    aceitos = _of_type(sent, "quote_accepted")
    recusados = _of_type(sent, "quote_rejected")
    assert [c["user_id"] for c in aceitos] == [prestador.id]
    assert [c["user_id"] for c in recusados] == [outro.id]


@pytest.mark.integration
def test_falha_de_push_nao_quebra_orcamento(
    db, city, category, contratante, prestador, monkeypatch
):
    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)

    def boom(**_kwargs):
        raise RuntimeError("provedor fora do ar")

    monkeypatch.setattr(push_service, "notify_contratante_novo_orcamento", boom)

    quote = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("150.00"), message="ok")
    )
    assert quote.id is not None


def test_brl_formata_em_reais():
    assert push_service.brl("1234.5") == "R$ 1.234,50"
    assert push_service.brl(Decimal("180")) == "R$ 180,00"
    assert push_service.brl("abc") == ""


def test_device_not_registered_desativa_token(db, contratante, monkeypatch):
    device = UserDevice(
        user_id=contratante.id,
        expo_push_token="ExponentPushToken[stale-token-xyz]",
        platform="android",
        is_active=True,
    )
    db.add(device)
    db.commit()

    class FakeResp:
        status_code = 200

        def json(self):
            return {
                "data": [
                    {"status": "error", "details": {"error": "DeviceNotRegistered"}}
                ]
            }

    class FakeClient:
        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def post(self, *args, **kwargs):
            return FakeResp()

    monkeypatch.setattr(push_service.httpx, "Client", lambda **kwargs: FakeClient())
    sent = push_service.send_push_to_user(
        db, user_id=contratante.id, title="Oi", body="Teste"
    )
    assert sent == 0
    db.refresh(device)
    assert device.is_active is False
