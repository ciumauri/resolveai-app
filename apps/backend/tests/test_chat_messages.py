"""Chat do pedido: conversa por par, acesso, push e contagem de não lidas."""

from decimal import Decimal

import pytest

from app.models.user import UserRole
from app.schemas.services import ServiceQuoteCreate
from app.services import marketplace_service, push_service
from app.services.matching_service import set_prestador_categories
from tests.conftest import auth_header, make_user
from tests.helpers_flow import open_request, quote_and_accept


@pytest.fixture()
def sent(monkeypatch):
    calls: list[dict] = []

    def fake_send(*, sub_id, title, message, push_data=None):
        calls.append(
            {"sub_id": sub_id, "title": title, "message": message, "data": push_data or {}}
        )
        return True

    monkeypatch.setattr(push_service, "push_configured", lambda: True)
    monkeypatch.setattr(push_service, "send_indie_push", fake_send)
    return calls


@pytest.fixture()
def chat(db, city, category, contratante, prestador):
    """Pedido com orçamento aceito — conversa já definida."""
    req, _quote, _order = quote_and_accept(
        db, contratante=contratante, provider=prestador, city=city, category=category
    )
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
    assert mensagens[0]["sub_id"] == contratante.email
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

    # Quem escreveu não conta como não lida para si
    proprio = client.get("/api/me/unread-messages", headers=auth_header(contratante)).json()
    assert proprio["total"] == 0

    _messages(client, chat.id, prestador)

    depois = client.get("/api/me/unread-messages", headers=auth_header(prestador)).json()
    assert depois["total"] == 0


@pytest.mark.integration
def test_prestador_conversa_antes_de_orcar(client, db, city, category, contratante, prestador):
    """Chat com o cliente já na tela de orçamento (B4)."""
    set_prestador_categories(db, prestador, [category.id])
    req = open_request(db, contratante, city, category)

    enviado = _send(client, req.id, prestador, "Posso ver as fotos de perto?")
    assert enviado.status_code == 201

    recebido = _messages(client, req.id, contratante, prestador_id=prestador.id)
    assert [m["body"] for m in recebido.json()] == ["Posso ver as fotos de perto?"]


@pytest.mark.integration
def test_conversas_de_prestadores_diferentes_nao_se_cruzam(
    client, db, city, category, contratante, prestador, gerente
):
    set_prestador_categories(db, prestador, [category.id])
    outro = make_user(
        db, email="outro@example.com", role=UserRole.PRESTADOR, city_id=city.id
    )
    set_prestador_categories(db, outro, [category.id])
    req = open_request(db, contratante, city, category)

    _send(client, req.id, prestador, "Sou o primeiro")
    _send(client, req.id, outro, "Sou o segundo")

    do_primeiro = _messages(client, req.id, prestador).json()
    do_segundo = _messages(client, req.id, outro).json()
    assert [m["body"] for m in do_primeiro] == ["Sou o primeiro"]
    assert [m["body"] for m in do_segundo] == ["Sou o segundo"]

    # O cliente vê cada conversa separadamente
    visao_cliente = _messages(client, req.id, contratante, prestador_id=outro.id).json()
    assert [m["body"] for m in visao_cliente] == ["Sou o segundo"]


@pytest.mark.integration
def test_contratante_precisa_indicar_o_prestador_sem_orcamento_aceito(
    client, db, city, category, contratante
):
    req = open_request(db, contratante, city, category)
    r = _messages(client, req.id, contratante)
    assert r.status_code == 400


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
    marketplace_service.accept_quote(db, contratante, req.id, escolhido.id)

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
