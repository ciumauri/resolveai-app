"""Rotas de autenticação e cadastro (skeleton resolveai-app)."""

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.core.database import get_db
from app.core.auth import decode_token
from app.services.auth_service import AuthService
from app.schemas.user import (
    UserCreate,
    UserLogin,
    UserResponse,
    UserUpdateSlug,
    ForgotPasswordRequest,
    ResetPasswordRequest,
    ChangePasswordRequest,
    MessageResponse,
)
from app.schemas.withdrawal import UserPayoutProfileUpdate
from app.schemas.verification import VerificationSubmit
from app.api.dependencies import get_current_user, require_role
from app.models.user import User

router = APIRouter(prefix="/api/auth", tags=["auth"])


@router.post("/register", response_model=UserResponse, status_code=status.HTTP_201_CREATED)
def register(user_data: UserCreate, db: Session = Depends(get_db)):
    """
    Registra um novo usuário.

    Roles: CONTRATANTE (padrão), PRESTADOR (Fase 2 exigirá código de indicação), GERENTE, ADMIN.
    """
    service = AuthService(db)
    try:
        user = service.register_user(user_data)
        return UserResponse.model_validate(user)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erro ao registrar usuário: {str(e)}",
        )


@router.post("/login")
def login(login_data: UserLogin, db: Session = Depends(get_db)):
    service = AuthService(db)
    return service.authenticate_user(login_data)


class RefreshRequest(BaseModel):
    refresh_token: str


@router.post("/refresh")
def refresh_token(body: RefreshRequest, db: Session = Depends(get_db)):
    from app.core.auth import create_access_token, create_refresh_token

    payload = decode_token(body.refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Refresh token inválido")
    user_id = payload.get("sub")
    service = AuthService(db)
    from uuid import UUID

    user = service.get_user_by_id(UUID(user_id))
    if not user:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Usuário não encontrado")
    token_data = {"sub": str(user.id), "email": user.email, "role": user.role.value}
    return {
        "access_token": create_access_token(token_data),
        "refresh_token": create_refresh_token(token_data),
        "token_type": "bearer",
    }


@router.get("/me", response_model=UserResponse)
def me(current_user: User = Depends(get_current_user)):
    return UserResponse.model_validate(current_user)


@router.patch("/me/slug", response_model=UserResponse)
def update_slug(
    data: UserUpdateSlug,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    service = AuthService(db)
    user = service.update_user_slug(current_user.id, data.slug)
    return UserResponse.model_validate(user)


@router.patch("/me/payout", response_model=UserResponse)
def update_payout(
    data: UserPayoutProfileUpdate,
    current_user: User = Depends(require_role(["PRESTADOR", "GERENTE", "ADMIN"])),
    db: Session = Depends(get_db),
):
    if data.payout_pix_key is not None:
        current_user.payout_pix_key = data.payout_pix_key.strip() or None
    if data.payout_pix_key_type is not None:
        current_user.payout_pix_key_type = data.payout_pix_key_type.strip() or None
    if data.payout_account_holder is not None:
        current_user.payout_account_holder = data.payout_account_holder.strip() or None
    db.add(current_user)
    db.commit()
    db.refresh(current_user)
    return UserResponse.model_validate(current_user)


@router.post("/me/verification-docs")
async def upload_verification_doc(
    kind: str = Query(..., description="FRONT, BACK ou SELFIE"),
    file: UploadFile = File(...),
    current_user: User = Depends(require_role(["PRESTADOR"])),
    db: Session = Depends(get_db),
):
    """B7: sobe foto do documento / selfie para a fila D6."""
    from app.services import verification_service

    return await verification_service.upload_kyc_doc(db, current_user, kind=kind, file=file)


@router.post("/me/verification", response_model=UserResponse)
def submit_verification(
    data: VerificationSubmit,
    current_user: User = Depends(require_role(["PRESTADOR"])),
    db: Session = Depends(get_db),
):
    """B7–B10: prestador envia dados KYC → PENDING até D6."""
    from app.services import verification_service

    user = verification_service.submit_verification(db, current_user, data)
    return UserResponse.model_validate(user)


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    return AuthService(db).request_password_reset(data)


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    return AuthService(db).reset_password(data)


@router.post("/change-password", response_model=MessageResponse)
def change_password(
    data: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    return AuthService(db).change_password(current_user, data)


@router.delete("/me", status_code=204)
def delete_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    AuthService(db).delete_account(current_user.id)
    return None
