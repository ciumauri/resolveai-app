"""Registro e desativação de dispositivos (tokens Expo Push)."""

from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import User
from app.models.user_device import UserDevice
from app.schemas.notifications import RegisterDeviceIn


def _now():
    return datetime.now(timezone.utc)


def register_device(db: Session, user: User, data: RegisterDeviceIn) -> UserDevice:
    """Associa o token ao usuário. Se o token já existia em outra conta, reatribui."""
    existing = db.scalar(
        select(UserDevice).where(UserDevice.expo_push_token == data.expo_push_token)
    )
    if existing:
        existing.user_id = user.id
        existing.device_push_token = data.device_push_token
        existing.platform = data.platform
        existing.device_id = data.device_id
        existing.app_version = data.app_version
        existing.is_active = True
        existing.updated_at = _now()
        db.commit()
        db.refresh(existing)
        return existing

    if data.device_id:
        same_phone = db.scalar(
            select(UserDevice).where(
                UserDevice.user_id == user.id,
                UserDevice.device_id == data.device_id,
            )
        )
        if same_phone:
            same_phone.expo_push_token = data.expo_push_token
            same_phone.device_push_token = data.device_push_token
            same_phone.platform = data.platform
            same_phone.app_version = data.app_version
            same_phone.is_active = True
            same_phone.updated_at = _now()
            db.commit()
            db.refresh(same_phone)
            return same_phone

    row = UserDevice(
        user_id=user.id,
        expo_push_token=data.expo_push_token,
        device_push_token=data.device_push_token,
        platform=data.platform,
        device_id=data.device_id,
        app_version=data.app_version,
        is_active=True,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def unregister_device(db: Session, user: User, expo_push_token: str) -> bool:
    row = db.scalar(
        select(UserDevice).where(
            UserDevice.expo_push_token == expo_push_token.strip(),
            UserDevice.user_id == user.id,
        )
    )
    if not row:
        return False
    row.is_active = False
    row.updated_at = _now()
    db.commit()
    return True


def active_devices_for_users(db: Session, user_ids: list) -> list[UserDevice]:
    ids = [uid for uid in user_ids if uid is not None]
    if not ids:
        return []
    return list(
        db.scalars(
            select(UserDevice).where(
                UserDevice.user_id.in_(ids),
                UserDevice.is_active.is_(True),
            )
        ).all()
    )


def deactivate_tokens(db: Session, tokens: list[str]) -> int:
    if not tokens:
        return 0
    rows = list(
        db.scalars(select(UserDevice).where(UserDevice.expo_push_token.in_(tokens))).all()
    )
    now = _now()
    for row in rows:
        row.is_active = False
        row.updated_at = now
    if rows:
        db.commit()
    return len(rows)
