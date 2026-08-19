"""Registro de dispositivos para push (Expo Notifications)."""

from fastapi import APIRouter, Depends, status
from sqlalchemy.orm import Session

from app.api.dependencies import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.notifications import DeviceOut, RegisterDeviceIn, UnregisterDeviceIn
from app.services import device_service

router = APIRouter(prefix="/api/notifications", tags=["notifications"])


@router.post("/register-device", response_model=DeviceOut)
def register_device(
    body: RegisterDeviceIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    row = device_service.register_device(db, user, body)
    return DeviceOut(id=row.id, platform=row.platform, is_active=row.is_active)


@router.post("/unregister-device", status_code=status.HTTP_204_NO_CONTENT)
def unregister_device(
    body: UnregisterDeviceIn,
    db: Session = Depends(get_db),
    user: User = Depends(get_current_user),
):
    device_service.unregister_device(db, user, body.expo_push_token)
    return None
