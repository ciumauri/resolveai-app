from uuid import UUID

from pydantic import BaseModel, Field, field_validator


def _looks_like_expo_token(value: str) -> bool:
    token = value.strip()
    return token.startswith("ExponentPushToken[") or token.startswith("ExpoPushToken[")


class RegisterDeviceIn(BaseModel):
    expo_push_token: str = Field(..., min_length=20, max_length=255)
    device_push_token: str | None = Field(default=None, max_length=512)
    platform: str = Field(..., pattern="^(android|ios)$")
    device_id: str | None = Field(default=None, max_length=128)
    app_version: str | None = Field(default=None, max_length=32)

    @field_validator("expo_push_token")
    @classmethod
    def validate_expo_token(cls, v: str) -> str:
        token = v.strip()
        if not _looks_like_expo_token(token) or not token.endswith("]"):
            raise ValueError("Token Expo Push inválido")
        return token

    @field_validator("device_push_token", "device_id", "app_version")
    @classmethod
    def strip_optional(cls, v: str | None) -> str | None:
        if v is None:
            return None
        text = v.strip()
        return text or None


class UnregisterDeviceIn(BaseModel):
    expo_push_token: str = Field(..., min_length=20, max_length=255)

    @field_validator("expo_push_token")
    @classmethod
    def strip_token(cls, v: str) -> str:
        return v.strip()


class DeviceOut(BaseModel):
    id: UUID
    platform: str
    is_active: bool
