"""Push remoto via Expo Push Service (FCM/APNs). Sem Native Notify."""

from __future__ import annotations

import logging
from decimal import Decimal, InvalidOperation
from typing import Any
from uuid import UUID

import httpx
from sqlalchemy.orm import Session

from app.core.config import settings
from app.services import device_service

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"
EXPO_BATCH = 100


def push_configured() -> bool:
    """Push está sempre disponível: só envia se o usuário tiver device ativo."""
    return True


def _headers() -> dict[str, str]:
    headers = {
        "Accept": "application/json",
        "Accept-Encoding": "gzip, deflate",
        "Content-Type": "application/json",
    }
    token = (settings.expo_access_token or "").strip()
    if token:
        headers["Authorization"] = f"Bearer {token}"
    return headers


def _expo_message(*, to: str, title: str, body: str, data: dict[str, Any] | None) -> dict[str, Any]:
    return {
        "to": to,
        "title": (title or "")[:120],
        "body": (body or "")[:240],
        "data": data or {},
        "sound": "default",
        "channelId": "default",
        "priority": "high",
    }


def _ticket_unregistered(ticket: Any) -> bool:
    if not isinstance(ticket, dict):
        return False
    if ticket.get("status") != "error":
        return False
    details = ticket.get("details") or {}
    err = details.get("error") if isinstance(details, dict) else None
    return err == "DeviceNotRegistered"


def _post_expo(db: Session, messages: list[dict[str, Any]]) -> int:
    if not messages:
        return 0
    sent = 0
    stale: list[str] = []
    try:
        with httpx.Client(timeout=15.0) as client:
            for i in range(0, len(messages), EXPO_BATCH):
                batch = messages[i : i + EXPO_BATCH]
                response = client.post(EXPO_PUSH_URL, json=batch, headers=_headers())
                if response.status_code >= 400:
                    logger.warning("Expo Push %s: %s", response.status_code, response.text[:300])
                    continue
                payload = response.json()
                tickets = payload.get("data") if isinstance(payload, dict) else payload
                if isinstance(tickets, dict):
                    tickets = [tickets]
                if not isinstance(tickets, list):
                    sent += len(batch)
                    continue
                for msg, ticket in zip(batch, tickets):
                    if _ticket_unregistered(ticket):
                        token = msg.get("to")
                        if isinstance(token, str):
                            stale.append(token)
                        continue
                    if isinstance(ticket, dict) and ticket.get("status") == "error":
                        logger.warning("Expo ticket error: %s", ticket)
                        continue
                    sent += 1
    except Exception:
        logger.exception("Falha ao enviar push Expo")
        return sent

    if stale:
        try:
            device_service.deactivate_tokens(db, stale)
        except Exception:
            logger.exception("Falha ao desativar tokens Expo inválidos")
    return sent


def send_push_to_users(
    db: Session,
    *,
    user_ids: list[UUID | str],
    title: str,
    body: str,
    data: dict[str, Any] | None = None,
) -> int:
    devices = device_service.active_devices_for_users(db, user_ids)
    if not devices:
        return 0
    messages = [
        _expo_message(to=d.expo_push_token, title=title, body=body, data=data) for d in devices
    ]
    return _post_expo(db, messages)


def send_push_to_user(
    db: Session,
    *,
    user_id: UUID | str,
    title: str,
    body: str,
    data: dict[str, Any] | None = None,
) -> int:
    return send_push_to_users(db, user_ids=[user_id], title=title, body=body, data=data)


def brl(value: Any) -> str:
    """Formata valor em real brasileiro; string vazia se não for numérico."""
    try:
        n = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return ""
    inteiro, _, centavos = f"{n:,.2f}".partition(".")
    return f"R$ {inteiro.replace(',', '.')},{centavos}"


def notify_prestadores_nova_demanda(
    db: Session,
    *,
    user_ids: list,
    request_id: str,
    category_name: str | None = None,
    neighborhood: str | None = None,
) -> int:
    title = "Nova demanda na sua área"
    where = neighborhood or "sua cidade"
    cat = category_name or "serviço"
    message = f"{cat} · {where}. Abra o app para orçar."
    return send_push_to_users(
        db,
        user_ids=user_ids,
        title=title,
        body=message,
        data={"type": "new_request", "requestId": str(request_id)},
    )


def notify_contratante_novo_orcamento(
    db: Session,
    *,
    user_id,
    request_id: str,
    amount: Any = None,
    prestador_name: str | None = None,
    request_title: str | None = None,
    quote_id: str | None = None,
) -> int:
    who = prestador_name or "Um prestador"
    what = request_title or "seu pedido"
    valor = brl(amount) if amount is not None else ""
    message = f"{who} orçou {what}" + (f" em {valor}." if valor else ".")
    data: dict[str, Any] = {"type": "new_quote", "requestId": str(request_id)}
    if quote_id:
        data["quoteId"] = str(quote_id)
    return send_push_to_user(db, user_id=user_id, title="Novo orçamento recebido", body=message, data=data)


def notify_contratante_orcamento_atualizado(
    db: Session,
    *,
    user_id,
    request_id: str,
    amount: Any = None,
    prestador_name: str | None = None,
    request_title: str | None = None,
    quote_id: str | None = None,
) -> int:
    who = prestador_name or "Um prestador"
    what = request_title or "seu pedido"
    valor = brl(amount) if amount is not None else ""
    message = f"{who} atualizou o orçamento de {what}" + (f" para {valor}." if valor else ".")
    data: dict[str, Any] = {"type": "quote_updated", "requestId": str(request_id)}
    if quote_id:
        data["quoteId"] = str(quote_id)
    return send_push_to_user(db, user_id=user_id, title="Orçamento atualizado", body=message, data=data)


def notify_nova_mensagem(
    db: Session,
    *,
    user_id,
    request_id: str,
    prestador_id: str | None = None,
    sender_name: str | None = None,
    preview: str | None = None,
    request_title: str | None = None,
) -> int:
    who = (sender_name or "Nova mensagem").strip()
    texto = (preview or "").strip().replace("\n", " ")
    if len(texto) > 120:
        texto = texto[:117] + "…"
    message = texto or f"Você recebeu uma mensagem sobre {request_title or 'o pedido'}."
    data: dict[str, Any] = {"type": "new_message", "requestId": str(request_id)}
    if prestador_id:
        data["prestadorId"] = str(prestador_id)
    return send_push_to_user(db, user_id=user_id, title=who, body=message, data=data)


def notify_prestador_orcamento_respondido(
    db: Session,
    *,
    user_id,
    request_id: str,
    accepted: bool,
    request_title: str | None = None,
    amount: Any = None,
) -> int:
    what = request_title or "o pedido"
    if accepted:
        valor = brl(amount) if amount is not None else ""
        title = "Orçamento aceito"
        message = (
            f"Seu orçamento para {what} foi aceito"
            + (f" ({valor})." if valor else ".")
            + " Aguarde a confirmação do pagamento."
        )
        kind = "quote_accepted"
    else:
        title = "Orçamento não escolhido"
        message = f"O cliente escolheu outro orçamento para {what}."
        kind = "quote_rejected"
    return send_push_to_user(
        db,
        user_id=user_id,
        title=title,
        body=message,
        data={"type": kind, "requestId": str(request_id)},
    )
