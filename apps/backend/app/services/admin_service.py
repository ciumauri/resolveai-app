"""Serviço de administração (skeleton) — usuários sem cascade de fotos/álbuns."""

from sqlalchemy.orm import Session
from uuid import UUID
from fastapi import HTTPException, status

from app.repositories.user_repository import UserRepository
from app.models.user import User, UserRole
from app.models.withdrawal_request import WithdrawalRequest
from app.models.wallet import Wallet, WalletTransaction
from app.schemas.user import AdminUserUpdate
from sqlalchemy import select, delete


class AdminService:
    def __init__(self, db: Session):
        self.db = db
        self.user_repo = UserRepository(db)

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
