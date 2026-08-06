"""Serviço de administração — usuários, gerentes e códigos de indicação."""

from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.core.auth import get_password_hash
from app.models.user import User, UserPlan, UserRole, VerificationStatus
from app.models.wallet import Wallet, WalletTransaction
from app.models.withdrawal_request import WithdrawalRequest
from app.repositories.user_repository import UserRepository
from app.schemas.user import AdminCreateGerente, AdminUserResponse, AdminUserUpdate
from app.services import referral_service


class AdminService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)

    def to_admin_response(self, user: User) -> AdminUserResponse:
        code = None
        from app.services.role_capabilities import can_refer

        if can_refer(user):
            code = referral_service.get_referral_code_value(self.db, user.id)
        return AdminUserResponse(
            id=user.id,
            email=user.email,
            role=user.role,
            plan=user.plan or UserPlan.FREE,
            slug=user.slug,
            is_blocked=bool(user.is_blocked),
            block_reason=user.block_reason,
            created_at=user.created_at,
            referral_code=code,
            city_id=user.city_id,
            must_change_password=bool(getattr(user, "must_change_password", False)),
            verification_status=getattr(
                user, "verification_status", VerificationStatus.APPROVED.value
            ),
            full_name=getattr(user, "full_name", None),
        )

    def list_users(
        self,
        skip: int = 0,
        limit: int = 50,
        role: str | None = None,
        search_email: str | None = None,
    ) -> tuple[list[User], int]:
        return self.user_repo.list_all(skip=skip, limit=limit, role=role, search_email=search_email)

    def get_user(self, user_id: UUID) -> User | None:
        return self.user_repo.get_by_id(user_id)

    def create_gerente(self, data: AdminCreateGerente) -> User:
        existing = self.user_repo.get_by_email(str(data.email).strip().lower())
        if existing:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email já cadastrado")

        if data.city_id is not None:
            from app.services.catalog_service import get_city

            city = get_city(self.db, data.city_id)
            if not city or not city.active:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Cidade inválida ou inativa",
                )

        email = str(data.email).strip().lower()
        user = User(
            email=email,
            password_hash=get_password_hash(data.password),
            role=UserRole.GERENTE,
            plan=UserPlan.FREE,
            slug=self.user_repo.generate_unique_slug(email),
            city_id=data.city_id,
        )
        created = self.user_repo.create(user)
        referral_service.ensure_referral_code(self.db, created)
        if data.city_id is not None:
            from app.services.catalog_service import patch_city

            patch_city(self.db, data.city_id, manager_user_id=created.id)
        return created

    def promote_to_gerente(self, user_id: UUID, admin_id: UUID) -> User:
        if user_id == admin_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Você não pode promover a si mesmo.",
            )
        user = self.user_repo.get_by_id(user_id)
        if not user or user.deleted_at is not None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
        if user.role == UserRole.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é permitido alterar papel de administrador.",
            )
        if user.role == UserRole.GERENTE:
            referral_service.ensure_referral_code(self.db, user)
            return user
        if user.role not in (UserRole.CONTRATANTE, UserRole.PRESTADOR):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Só é possível promover CONTRATANTE ou PRESTADOR a gerente.",
            )
        # Elevação: preserva city_id, categorias e histórico; libera painel /gerente
        user.role = UserRole.GERENTE
        updated = self.user_repo.update(user)
        referral_service.ensure_referral_code(self.db, updated)
        return updated

    def regenerate_user_referral_code(self, user_id: UUID) -> User:
        user = self.user_repo.get_by_id(user_id)
        if not user or user.deleted_at is not None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
        from app.services.role_capabilities import can_refer

        if not can_refer(user):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Só prestadores e gerentes têm código de indicação regenerável.",
            )
        referral_service.regenerate_referral_code(self.db, user)
        return user

    def reset_user_password(self, user_id: UUID, new_password: str, admin_id: UUID) -> User:
        user = self.user_repo.get_by_id(user_id)
        if not user or user.deleted_at is not None:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
        if user.role == UserRole.ADMIN and user_id != admin_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é permitido redefinir a senha de outro administrador.",
            )
        user.password_hash = get_password_hash(new_password)
        user.must_change_password = True
        return self.user_repo.update(user)

    def update_user_block(self, user_id: UUID, data: AdminUserUpdate, admin_id: UUID) -> User:
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
        if user_id == admin_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Você não pode bloquear ou desbloquear a si mesmo.",
            )
        if user.role == UserRole.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é permitido alterar bloqueio de outro administrador.",
            )
        if data.is_blocked is not None:
            user.is_blocked = data.is_blocked
        if data.block_reason is not None:
            user.block_reason = data.block_reason.strip() or None
        if data.plan is not None:
            user.plan = data.plan
        return self.user_repo.update(user)

    def delete_user(self, user_id: UUID, admin_id: UUID) -> None:
        if user_id == admin_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Você não pode excluir a si mesmo.",
            )
        user = self.user_repo.get_by_id(user_id)
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
        if user.role == UserRole.ADMIN:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é permitido excluir outro administrador.",
            )

        self.db.execute(delete(WithdrawalRequest).where(WithdrawalRequest.user_id == user_id))
        wallet = self.db.scalar(select(Wallet).where(Wallet.owner_id == user_id))
        if wallet:
            self.db.execute(delete(WalletTransaction).where(WalletTransaction.wallet_id == wallet.id))
            self.db.execute(delete(Wallet).where(Wallet.id == wallet.id))

        self.user_repo.soft_delete(user)

    def get_storage_stats(self) -> dict:
        return {
            "status": "ok",
            "message": "Estatísticas de domínio de serviços na Fase 2",
            "product": "resolveai-app",
        }
