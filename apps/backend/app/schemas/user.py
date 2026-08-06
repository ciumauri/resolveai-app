from pydantic import BaseModel, ConfigDict, EmailStr, field_validator
from datetime import datetime
from uuid import UUID

from app.models.user import UserRole, UserPlan, VerificationStatus


class UserBase(BaseModel):
    email: EmailStr
    role: UserRole = UserRole.CONTRATANTE
    plan: UserPlan = UserPlan.FREE


class UserCreate(UserBase):
    password: str
    full_name: str | None = None
    referral_code: str | None = None  # obrigatório se PRESTADOR
    city_id: UUID | None = None  # cidade de atuação do prestador

    @field_validator('password')
    @classmethod
    def validate_password_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("A senha deve ter pelo menos 6 caracteres")
        return v

    @field_validator("full_name")
    @classmethod
    def validate_full_name(cls, v: str | None) -> str | None:
        if v is None:
            return None
        name = v.strip()
        if not name:
            return None
        if len(name) < 2:
            raise ValueError("Informe o nome completo")
        return name[:200]


class UserResponse(UserBase):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    slug: str | None = None
    plan: UserPlan = UserPlan.FREE
    referred_by_user_id: UUID | None = None
    city_id: UUID | None = None
    created_at: datetime
    payout_pix_key: str | None = None
    payout_pix_key_type: str | None = None
    payout_account_holder: str | None = None
    must_change_password: bool = False
    verification_status: str = VerificationStatus.APPROVED.value
    full_name: str | None = None
    verification_reject_reason: str | None = None


class UserUpdateSlug(BaseModel):
    """Atualização do slug (nick) do usuário para a página pública."""
    slug: str

    @field_validator("slug")
    @classmethod
    def validate_slug(cls, v: str) -> str:
        v = v.strip().lower()
        if len(v) < 2:
            raise ValueError("O nick deve ter pelo menos 2 caracteres")
        if len(v) > 30:
            raise ValueError("O nick deve ter no máximo 30 caracteres")
        import re
        if not re.match(r"^[a-z0-9][a-z0-9_-]*$", v):
            raise ValueError("Use apenas letras minúsculas, números e hífen (ex: meu-nick)")
        return v


class UserLogin(BaseModel):
    email: EmailStr
    password: str


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("A senha deve ter pelo menos 6 caracteres")
        return v


class ChangePasswordRequest(BaseModel):
    """Troca de senha autenticada (obrigatória após reset temporário)."""

    current_password: str
    new_password: str

    @field_validator("new_password")
    @classmethod
    def validate_password_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("A senha deve ter pelo menos 6 caracteres")
        return v


class MessageResponse(BaseModel):
    message: str


class AdminUserResponse(BaseModel):
    """Resposta de usuário para painel admin (inclui bloqueio e plano)."""

    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str
    role: UserRole
    plan: UserPlan = UserPlan.FREE
    slug: str | None = None
    is_blocked: bool = False
    block_reason: str | None = None
    created_at: datetime
    referral_code: str | None = None
    city_id: UUID | None = None
    must_change_password: bool = False
    verification_status: str = VerificationStatus.APPROVED.value
    full_name: str | None = None


class AdminCreateGerente(BaseModel):
    email: EmailStr
    password: str
    city_id: UUID | None = None

    @field_validator("password")
    @classmethod
    def validate_password_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("A senha deve ter pelo menos 6 caracteres")
        return v


DEFAULT_TEMP_PASSWORD = "123456"


class AdminResetPassword(BaseModel):
    """Admin redefine senha. Padrão 123456 — usuário deve trocar no próximo login."""

    new_password: str = DEFAULT_TEMP_PASSWORD

    @field_validator("new_password")
    @classmethod
    def validate_password_length(cls, v: str) -> str:
        if len(v) < 6:
            raise ValueError("A senha deve ter pelo menos 6 caracteres")
        return v


class AdminUserUpdate(BaseModel):
    """Atualização de usuário pelo admin (bloquear/desbloquear, alterar plano)."""
    is_blocked: bool | None = None
    block_reason: str | None = None
    plan: UserPlan | None = None
