"""Push via Native Notify (mesmo provedor do Alvocoin)."""

from __future__ import annotations

import logging
from decimal import Decimal, InvalidOperation
from typing import Any

import httpx

from app.core.config import settings

logger = logging.getLogger(__name__)

NN_INDIE_URL = "https://app.nativenotify.com/api/indie/notification"


def push_configured() -> bool:
    return bool(settings.nn_app_id and settings.nn_app_token)


def send_indie_push(
    *,
    sub_id: str,
    title: str,
    message: str,
    push_data: dict[str, Any] | None = None,
) -> bool:
    """
    Envia push individual. sub_id deve ser o mesmo do registerIndieID no app
    (e-mail em minúsculas).
    Retorna True se enviado; False se desabilitado ou falhou (não levanta).
    """
    if not push_configured():
        return False
    email = (sub_id or "").strip().lower()
    if not email:
        return False
    payload: dict[str, Any] = {
        "subID": email,
        "appId": int(settings.nn_app_id),
        "appToken": settings.nn_app_token,
        "title": title[:120],
        "message": message[:240],
    }
    if push_data:
        payload["pushData"] = push_data
    try:
        with httpx.Client(timeout=15.0) as client:
            r = client.post(NN_INDIE_URL, json=payload)
            if r.status_code >= 400:
                logger.warning("Native Notify %s: %s", r.status_code, r.text[:300])
                return False
            return True
    except Exception:
        logger.exception("Falha ao enviar push Native Notify para %s", email)
        return False


def brl(value: Any) -> str:
    """Formata valor em real brasileiro; string vazia se não for numérico."""
    try:
        n = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        return ""
    inteiro, _, centavos = f"{n:,.2f}".partition(".")
    return f"R$ {inteiro.replace(',', '.')},{centavos}"


def notify_prestadores_nova_demanda(
    *,
    emails: list[str],
    request_id: str,
    category_name: str | None = None,
    neighborhood: str | None = None,
) -> int:
    title = "Nova demanda na sua área"
    where = neighborhood or "sua cidade"
    cat = category_name or "serviço"
    message = f"{cat} · {where}. Abra o app para orçar."
    sent = 0
    for email in emails:
        ok = send_indie_push(
            sub_id=email,
            title=title,
            message=message,
            push_data={"type": "new_request", "requestId": str(request_id)},
        )
        if ok:
            sent += 1
    return sent


def notify_contratante_novo_orcamento(
    *,
    email: str,
    request_id: str,
    amount: Any = None,
    prestador_name: str | None = None,
    request_title: str | None = None,
) -> bool:
    """Contratante recebeu um orçamento novo."""
    who = prestador_name or "Um prestador"
    what = request_title or "seu pedido"
    valor = brl(amount) if amount is not None else ""
    message = f"{who} orçou {what}" + (f" em {valor}." if valor else ".")
    return send_indie_push(
        sub_id=email,
        title="Novo orçamento recebido",
        message=message,
        push_data={"type": "new_quote", "requestId": str(request_id)},
    )


def notify_contratante_orcamento_atualizado(
    *,
    email: str,
    request_id: str,
    amount: Any = None,
    prestador_name: str | None = None,
    request_title: str | None = None,
) -> bool:
    """Contratante: prestador alterou orçamento ainda pendente."""
    who = prestador_name or "Um prestador"
    what = request_title or "seu pedido"
    valor = brl(amount) if amount is not None else ""
    message = f"{who} atualizou o orçamento de {what}" + (f" para {valor}." if valor else ".")
    return send_indie_push(
        sub_id=email,
        title="Orçamento atualizado",
        message=message,
        push_data={"type": "quote_updated", "requestId": str(request_id)},
    )


def notify_nova_mensagem(
    *,
    email: str,
    request_id: str,
    prestador_id: str | None = None,
    sender_name: str | None = None,
    preview: str | None = None,
    request_title: str | None = None,
) -> bool:
    """Chat: a outra ponta respondeu."""
    who = (sender_name or "Nova mensagem").strip()
    texto = (preview or "").strip().replace("\n", " ")
    if len(texto) > 120:
        texto = texto[:117] + "…"
    message = texto or f"Você recebeu uma mensagem sobre {request_title or 'o pedido'}."
    data: dict[str, Any] = {"type": "new_message", "requestId": str(request_id)}
    if prestador_id:
        data["prestadorId"] = str(prestador_id)
    return send_indie_push(sub_id=email, title=who, message=message, push_data=data)


def notify_prestador_orcamento_respondido(
    *,
    email: str,
    request_id: str,
    accepted: bool,
    request_title: str | None = None,
    amount: Any = None,
) -> bool:
    """Prestador soube se o orçamento foi aceito ou não."""
    what = request_title or "o pedido"
    if accepted:
        valor = brl(amount) if amount is not None else ""
        title = "Orçamento aceito"
        message = (
            f"Seu orçamento para {what} foi aceito"
            + (f" ({valor})." if valor else ".")
            + " Aguarde a confirmação do pagamento."
        )
    else:
        title = "Orçamento não escolhido"
        message = f"O cliente escolheu outro orçamento para {what}."
    return send_indie_push(
        sub_id=email,
        title=title,
        message=message,
        push_data={
            "type": "quote_accepted" if accepted else "quote_rejected",
            "requestId": str(request_id),
        },
    )
