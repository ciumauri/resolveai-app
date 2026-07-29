"""
API de administração (skeleton Fase 1): usuários + gateways de pagamento.
Álbuns/fotos removidos. Domínio de serviços na Fase 2.
"""

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID

from app.core.database import get_db
from app.api.dependencies import require_role
from app.models.user import User
from app.services.admin_service import AdminService
from app.services.stripe_settings_service import StripeSettingsService
from app.services.mercado_pago_settings_service import MercadoPagoSettingsService
from app.services.payment_routing_service import PaymentRoutingService
from app.schemas.user import AdminUserResponse, AdminUserUpdate
from app.schemas.admin_stripe import AdminStripeSettingsResponse, AdminStripeSettingsUpdate
from app.schemas.admin_mercado_pago import (
    AdminMercadoPagoSettingsResponse,
    AdminMercadoPagoSettingsUpdate,
)
from app.schemas.payment_routing import AdminPaymentRoutingResponse, AdminPaymentRoutingUpdate

router = APIRouter(prefix="/api/admin", tags=["admin"])


@router.get("/users", response_model=dict, summary="Listar usuários")
def list_users(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    role: str | None = Query(None, description="CONTRATANTE, PRESTADOR, GERENTE ou ADMIN"),
    search_email: str | None = Query(None),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    users, total = service.list_users(skip=skip, limit=limit, role=role, search_email=search_email)
    return {
        "items": [AdminUserResponse.model_validate(u) for u in users],
        "total": total,
        "skip": skip,
        "limit": limit,
    }


@router.get("/users/{user_id}", response_model=AdminUserResponse, summary="Obter usuário por ID")
def get_user(
    user_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.get_user(user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Usuário não encontrado")
    return AdminUserResponse.model_validate(user)


@router.patch("/users/{user_id}", response_model=AdminUserResponse, summary="Bloquear/desbloquear usuário")
def update_user_block(
    user_id: UUID,
    data: AdminUserUpdate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.update_user_block(user_id, data, current_user.id)
    return AdminUserResponse.model_validate(user)


@router.delete("/users/{user_id}", status_code=204, summary="Excluir usuário")
def delete_user(
    user_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    service.delete_user(user_id, current_user.id)
    return None


@router.get("/storage/stats", response_model=dict, summary="Estatísticas de storage (placeholder)")
def storage_stats(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return {"status": "ok", "message": "Storage stats serão recalculados na Fase 2", "product": "resolveai-app"}


@router.get("/stripe/settings", response_model=AdminStripeSettingsResponse)
def get_stripe_settings(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return StripeSettingsService(db).get_admin_response()


@router.put("/stripe/settings", response_model=AdminStripeSettingsResponse)
def update_stripe_settings(
    data: AdminStripeSettingsUpdate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return StripeSettingsService(db).update(data)


@router.get("/mercado-pago/settings", response_model=AdminMercadoPagoSettingsResponse)
def get_mp_settings(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return MercadoPagoSettingsService(db).get_admin_response()


@router.put("/mercado-pago/settings", response_model=AdminMercadoPagoSettingsResponse)
def update_mp_settings(
    data: AdminMercadoPagoSettingsUpdate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return MercadoPagoSettingsService(db).update(data)


@router.get("/payment-routing", response_model=AdminPaymentRoutingResponse)
def get_payment_routing(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return PaymentRoutingService(db).get_admin_response()


@router.put("/payment-routing", response_model=AdminPaymentRoutingResponse)
def update_payment_routing(
    data: AdminPaymentRoutingUpdate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return PaymentRoutingService(db).update(data)
