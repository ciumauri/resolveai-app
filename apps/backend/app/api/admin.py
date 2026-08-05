"""
API de administração (skeleton Fase 1): usuários + gateways de pagamento.
Álbuns/fotos removidos. Domínio de serviços na Fase 2.
"""

from fastapi import APIRouter, Depends, Query, HTTPException, status
from sqlalchemy.orm import Session
from uuid import UUID
from pydantic import BaseModel, Field

from app.core.database import get_db
from app.api.dependencies import require_role
from app.models.user import User
from app.services.admin_service import AdminService
from app.services.stripe_settings_service import StripeSettingsService
from app.services.mercado_pago_settings_service import MercadoPagoSettingsService
from app.services.payment_routing_service import PaymentRoutingService
from app.services import catalog_service
from app.schemas.user import AdminCreateGerente, AdminResetPassword, AdminUserResponse, AdminUserUpdate
from app.schemas.admin_stripe import AdminStripeSettingsResponse, AdminStripeSettingsUpdate
from app.schemas.admin_mercado_pago import (
    AdminMercadoPagoSettingsResponse,
    AdminMercadoPagoSettingsUpdate,
)
from app.schemas.payment_routing import AdminPaymentRoutingResponse, AdminPaymentRoutingUpdate
from app.schemas.services import AdminCategoryOut, AdminCityOut, CityOut, ServiceCategoryOut
from app.services.ledger_settings_service import (
    LedgerSettingsResponse,
    LedgerSettingsService,
    LedgerSettingsUpdate,
)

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
        "items": [service.to_admin_response(u) for u in users],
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
    return service.to_admin_response(user)


@router.patch("/users/{user_id}", response_model=AdminUserResponse, summary="Bloquear/desbloquear usuário")
def update_user_block(
    user_id: UUID,
    data: AdminUserUpdate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.update_user_block(user_id, data, current_user.id)
    return service.to_admin_response(user)


@router.post("/gerentes", response_model=AdminUserResponse, status_code=201, summary="Criar gerente")
def create_gerente(
    data: AdminCreateGerente,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.create_gerente(data)
    return service.to_admin_response(user)


@router.post(
    "/users/{user_id}/promote-gerente",
    response_model=AdminUserResponse,
    summary="Promover CONTRATANTE a gerente",
)
def promote_gerente(
    user_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.promote_to_gerente(user_id, current_user.id)
    return service.to_admin_response(user)


@router.post(
    "/users/{user_id}/regenerate-referral-code",
    response_model=AdminUserResponse,
    summary="Regenerar código de indicação do gerente",
)
def regenerate_referral_code(
    user_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.regenerate_user_referral_code(user_id)
    return service.to_admin_response(user)


@router.post(
    "/users/{user_id}/reset-password",
    response_model=dict,
    summary="Redefinir senha de um usuário",
)
def reset_user_password(
    user_id: UUID,
    data: AdminResetPassword = AdminResetPassword(),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    service = AdminService(db)
    user = service.reset_user_password(user_id, data.new_password, current_user.id)
    return {
        "message": "Senha redefinida. Usuário deve trocar no próximo acesso.",
        "email": user.email,
        "temporary_password": data.new_password,
        "must_change_password": True,
    }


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
    return StripeSettingsService(db).get_public_response()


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
    return MercadoPagoSettingsService(db).get_public_response()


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


@router.get("/ledger-settings", response_model=LedgerSettingsResponse)
def get_ledger_settings(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return LedgerSettingsService(db).get_response()


@router.put("/ledger-settings", response_model=LedgerSettingsResponse)
def update_ledger_settings(
    data: LedgerSettingsUpdate,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return LedgerSettingsService(db).update(data)


# --- Catálogo (cidades / categorias) ---


class CityCreateBody(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str | None = Field(None, max_length=80)
    active: bool = True


class CityPatchBody(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=120)
    active: bool | None = None
    manager_user_id: UUID | None = None
    clear_manager: bool = False


class CategoryCreateBody(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    slug: str | None = Field(None, max_length=80)
    description: str | None = None
    active: bool = True


class CategoryPatchBody(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=120)
    description: str | None = None
    active: bool | None = None


@router.get("/cities", response_model=list[AdminCityOut])
def admin_list_cities(
    year: int | None = Query(None, ge=2000, le=2100),
    month: int | None = Query(None, ge=1, le=12),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    try:
        return catalog_service.list_cities_admin(db, year=year, month=month)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e)) from e


@router.post("/cities", response_model=CityOut, status_code=201)
def admin_create_city(
    data: CityCreateBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return catalog_service.create_city(db, name=data.name, slug=data.slug, active=data.active)


@router.patch("/cities/{city_id}", response_model=CityOut)
def admin_patch_city(
    city_id: UUID,
    data: CityPatchBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return catalog_service.patch_city(
        db,
        city_id,
        name=data.name,
        active=data.active,
        manager_user_id=data.manager_user_id,
        clear_manager=data.clear_manager,
    )


@router.get("/categories", response_model=list[AdminCategoryOut])
def admin_list_categories(
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return catalog_service.list_categories_admin(db)


@router.post("/categories", response_model=ServiceCategoryOut, status_code=201)
def admin_create_category(
    data: CategoryCreateBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return catalog_service.create_category(
        db,
        name=data.name,
        slug=data.slug,
        description=data.description,
        active=data.active,
    )


@router.patch("/categories/{category_id}", response_model=ServiceCategoryOut)
def admin_patch_category(
    category_id: UUID,
    data: CategoryPatchBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    return catalog_service.patch_category(
        db,
        category_id,
        name=data.name,
        description=data.description,
        active=data.active,
    )


# --- Prestador ↔ categorias + webhooks ---


class PrestadorCategoriesBody(BaseModel):
    category_ids: list[UUID] = Field(default_factory=list)


@router.get("/users/{user_id}/categories", response_model=list[UUID], summary="Categorias de quem presta")
def admin_get_prestador_categories(
    user_id: UUID,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import matching_service

    user = db.get(User, user_id)
    from app.services.role_capabilities import can_provide

    if not user or not can_provide(user):
        raise HTTPException(status_code=404, detail="Usuário que presta não encontrado")
    return matching_service.list_prestador_category_ids(db, user_id)


@router.put("/users/{user_id}/categories", response_model=list[UUID], summary="Vincular categorias ao prestador/gerente")
def admin_put_prestador_categories(
    user_id: UUID,
    data: PrestadorCategoriesBody,
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import matching_service
    from app.services.role_capabilities import can_provide

    user = db.get(User, user_id)
    if not user or not can_provide(user):
        raise HTTPException(status_code=404, detail="Usuário que presta não encontrado")
    return matching_service.set_prestador_categories(db, user, data.category_ids)


@router.get("/webhooks", response_model=dict, summary="Log de webhooks PSP")
def admin_list_webhooks(
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(require_role(["ADMIN"])),
    db: Session = Depends(get_db),
):
    from app.services import webhook_log_service

    items, total = webhook_log_service.list_webhook_events(db, skip=skip, limit=limit)
    return {"items": items, "total": total, "skip": skip, "limit": limit}
