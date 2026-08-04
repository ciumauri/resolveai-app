"""Persistência leve de eventos de webhook PSP."""

from __future__ import annotations

import json
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.webhook_event import WebhookEvent


def log_webhook_event(
    db: Session,
    *,
    provider: str,
    topic: str | None = None,
    external_id: str | None = None,
    status: str = "received",
    detail: str | None = None,
    http_status: int | None = None,
    payload: Any = None,
) -> WebhookEvent:
    preview = None
    if payload is not None:
        try:
            raw = payload if isinstance(payload, str) else json.dumps(payload, ensure_ascii=False, default=str)
            preview = raw[:2000]
        except Exception:
            preview = str(payload)[:2000]
    row = WebhookEvent(
        provider=provider,
        topic=(topic or "")[:120] or None,
        external_id=(str(external_id) if external_id else None),
        status=status,
        detail=(detail or "")[:500] or None,
        http_status=http_status,
        payload_preview=preview,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def list_webhook_events(db: Session, *, skip: int = 0, limit: int = 50) -> tuple[list[dict], int]:
    from sqlalchemy import func

    total = db.scalar(select(func.count()).select_from(WebhookEvent)) or 0
    rows = db.scalars(
        select(WebhookEvent).order_by(WebhookEvent.created_at.desc()).offset(skip).limit(limit)
    ).all()
    items = [
        {
            "id": str(r.id),
            "provider": r.provider,
            "topic": r.topic,
            "external_id": r.external_id,
            "status": r.status,
            "detail": r.detail,
            "http_status": r.http_status,
            "payload_preview": r.payload_preview,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]
    return items, int(total)
