"""Push via Native Notify (mesmo provedor do Alvocoin)."""

from __future__ import annotations

import logging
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
