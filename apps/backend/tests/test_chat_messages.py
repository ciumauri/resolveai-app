"""Chat do pedido: liberado após pagamento, push e não lidas."""

from decimal import Decimal

import pytest

from app.models.user import UserRole
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service, push_service
from app.services.matching_service import set_prestador_categories
from tests.conftest import auth_header, make_user
from tests.helpers_flow import open_request, pay_order, quote_and_accept


@pytest.fixture()
def sent(monkeypatch):
    calls: list[dict] = []

    def fake_send(db=None, *, user_id, title, body, data=None):
        calls.append(
            {"user_id": user_id, "title": title, "message": body, "data": data or {}}
        )
        return 1

    monkeypatch.setattr(push_service, "send_push_to_user", fake_send)
    return calls


@pytest.fixture()
def chat(db, city, category, contratante, prestador):
    """Pedido pago — chat liberado."""
    req, _quote, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    pay_order(db, order)
    return req


def _messages(client, request_id, user, prestador_id=None):
    query = f"?prestador_id={prestador_id}" if prestador_id else ""
    return client.get(
        f"/api/service-requests/{request_id}/messages{query}", headers=auth_header(user)
    )


def _send(client, request_id, user, body, prestador_id=None):
    query = f"?prestador_id={prestador_id}" if prestador_id else ""
    return client.post(
        f"/api/service-requests/{request_id}/messages{query}",
        json={"body": body},
        headers=auth_header(user),
    )


@pytest.mark.integration
def test_mensagem_chega_para_a_outra_ponta(client, chat, contratante, prestador):
    enviado = _send(client, chat.id, contratante, "Consegue vir amanhã de manhã?")
    assert enviado.status_code == 201
    assert enviado.json()["mine"] is True

    recebido = _messages(client, chat.id, prestador)
    assert recebido.status_code == 200
    items = recebido.json()
    assert [m["body"] for m in items] == ["Consegue vir amanhã de manhã?"]
    assert items[0]["mine"] is False


@pytest.mark.integration
def test_resposta_dispara_push_para_o_remetente_original(
    client, chat, contratante, prestador, sent
):
    _send(client, chat.id, contratante, "Bom dia")
    sent.clear()

    _send(client, chat.id, prestador, "Consigo sim, chego às 9h")

    mensagens = [c for c in sent if c["data"].get("type") == "new_message"]
    assert len(mensagens) == 1
    assert mensagens[0]["user_id"] == contratante.id
    assert "chego às 9h" in mensagens[0]["message"]
    assert mensagens[0]["data"]["requestId"] == str(chat.id)
    assert mensagens[0]["data"]["prestadorId"] == str(prestador.id)


@pytest.mark.integration
def test_nao_lidas_zeram_ao_abrir_o_chat(client, chat, contratante, prestador):
    _send(client, chat.id, contratante, "Oi")

    antes = client.get("/api/me/unread-messages", headers=auth_header(prestador)).json()
    assert antes["total"] == 1
    assert antes["by_request"][str(chat.id)] == 1
    assert antes["by_thread"][f"{chat.id}:{prestador.id}"] == 1

    proprio = client.get("/api/me/unread-messages", headers=auth_header(contratante)).json()
    assert proprio["total"] == 0

    _messages(client, chat.id, prestador)

    depois = client.get("/api/me/unread-messages", headers=auth_header(prestador)).json()
    assert depois["total"] == 0


@pytest.mark.integration
def test_chat_bloqueado_antes_do_pagamento(
    client, db, city, category, contratante, prestador
):
    req, _quote, order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
    assert order.payment_status != "PAID"

    r = _send(client, req.id, prestador, "Posso falar antes?")
    assert r.status_code == 403
    assert "pagamento" in r.json()["detail"].lower()

    assert _messages(client, req.id, contratante, prestador_id=prestador.id).status_code == 403

    pay_order(db, order)
    ok = _send(client, req.id, prestador, "Agora sim")
    assert ok.status_code == 201


@pytest.mark.integration
def test_chat_bloqueado_sem_pedido_aceito(
    client, db, city, category, contratante, prestador
):
    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)
    r = _send(client, req.id, prestador, "Posso ver as fotos?")
    assert r.status_code == 403


@pytest.mark.integration
def test_prestador_recusado_perde_o_acesso(
    client, db, city, category, contratante, prestador
):
    set_prestador_categories(db, prestador, [category.id])
    perdedor = make_user(
        db,
        email="perdedor@example.com",
        role=UserRole.PRESTADOR,
        city_id=city.id,
        referred_by_user_id=prestador.referred_by_user_id,
    )
    set_prestador_categories(db, perdedor, [category.id])

    req = open_request(db, contratante, city, category)
    escolhido = marketplace_service.create_quote(
        db, prestador, req.id, ServiceQuoteCreate(amount=Decimal("200.00"), message="ok")
    )
    marketplace_service.create_quote(
        db, perdedor, req.id, ServiceQuoteCreate(amount=Decimal("300.00"), message="ok")
    )
    order = marketplace_service.accept_quote(db, contratante, req.id, escolhido.id)
    pay_order(db, order)

    assert _messages(client, req.id, perdedor).status_code == 403
    assert _messages(client, req.id, prestador).status_code == 200


@pytest.mark.integration
def test_estranho_nao_acessa_o_chat(client, db, chat, city):
    outro_cliente = make_user(
        db, email="curioso@example.com", role=UserRole.CONTRATANTE, city_id=city.id
    )
    r = _messages(client, chat.id, outro_cliente)
    assert r.status_code == 403


@pytest.mark.integration
def test_mensagem_vazia_recusada(client, chat, contratante):
    assert _send(client, chat.id, contratante, "   ").status_code == 400


@pytest.mark.integration
def test_chat_encerrado_apos_servico_finalizado(client, db, chat, contratante, prestador):
    """RN: após DONE não envia; histórico permanece legível."""
    from tests.helpers_flow import confirm_complete

    ok = _send(client, chat.id, contratante, "Combinado, até logo")
    assert ok.status_code == 201

    confirm_complete(db, contratante, chat.id)

    blocked = _send(client, chat.id, contratante, "Ainda dá pra falar?")
    assert blocked.status_code == 403
    assert "finalizado" in blocked.json()["detail"].lower()

    blocked_p = _send(client, chat.id, prestador, "Prestador também não")
    assert blocked_p.status_code == 403

    hist = _messages(client, chat.id, prestador)
    assert hist.status_code == 200
    assert any(m["body"] == "Combinado, até logo" for m in hist.json())
