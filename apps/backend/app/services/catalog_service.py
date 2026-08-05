"""Catálogo: cidades e categorias."""

from __future__ import annotations

import re
import uuid

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.time_br import month_bounds
from app.models.city import City
from app.models.service_category import ServiceCategory
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_request import ServiceRequest
from app.models.user import User, UserRole


def _slugify(value: str) -> str:
    s = value.strip().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-") or str(uuid.uuid4())[:8]


def list_active_cities(db: Session) -> list[City]:
    return list(db.scalars(select(City).where(City.active.is_(True)).order_by(City.name)).all())


def list_all_cities(db: Session) -> list[City]:
    return list(db.scalars(select(City).order_by(City.name)).all())


def list_cities_admin(
    db: Session,
    *,
    year: int | None = None,
    month: int | None = None,
) -> list[dict]:
    start, end, y, m = month_bounds(year, month)
    paid_ts = func.coalesce(ServiceOrder.paid_at, ServiceOrder.created_at)
    cities = list_all_cities(db)
    out: list[dict] = []
    for city in cities:
        prestadores = (
            db.scalar(
                select(func.count())
                .select_from(User)
                .where(
                    User.city_id == city.id,
                    User.role.in_([UserRole.PRESTADOR, UserRole.GERENTE]),
                    User.deleted_at.is_(None),
                )
            )
            or 0
        )
        gerentes = (
            db.scalar(
                select(func.count())
                .select_from(User)
                .where(
                    User.city_id == city.id,
                    User.role == UserRole.GERENTE,
                    User.deleted_at.is_(None),
                )
            )
            or 0
        )
        gmv = db.scalar(
            select(func.coalesce(func.sum(ServiceOrder.gross_amount), 0))
            .select_from(ServiceOrder)
            .join(ServiceRequest, ServiceRequest.id == ServiceOrder.request_id)
            .where(
                ServiceRequest.city_id == city.id,
                ServiceOrder.payment_status == ServiceOrderPaymentStatus.PAID.value,
                paid_ts >= start,
                paid_ts < end,
            )
        )
        out.append(
            {
                "id": str(city.id),
                "slug": city.slug,
                "name": city.name,
                "active": city.active,
                "manager_user_id": str(city.manager_user_id) if city.manager_user_id else None,
                "manager_email": (
                    db.get(User, city.manager_user_id).email
                    if city.manager_user_id and db.get(User, city.manager_user_id)
                    else None
                ),
                "prestadores_count": int(prestadores),
                "gerentes_count": int(gerentes),
                "gmv_brl": str(gmv or 0),
                "period_year": y,
                "period_month": m,
            }
        )
    return out


def list_active_categories(db: Session) -> list[ServiceCategory]:
    return list(
        db.scalars(
            select(ServiceCategory).where(ServiceCategory.active.is_(True)).order_by(ServiceCategory.name)
        ).all()
    )


def list_all_categories(db: Session) -> list[ServiceCategory]:
    return list(db.scalars(select(ServiceCategory).order_by(ServiceCategory.name)).all())


def list_categories_admin(db: Session) -> list[dict]:
    from app.models.prestador_category import PrestadorCategory

    cats = list_all_categories(db)
    out: list[dict] = []
    for cat in cats:
        prestadores = (
            db.scalar(
                select(func.count(func.distinct(PrestadorCategory.user_id))).where(
                    PrestadorCategory.category_id == cat.id
                )
            )
            or 0
        )
        out.append(
            {
                "id": str(cat.id),
                "slug": cat.slug,
                "name": cat.name,
                "description": cat.description,
                "active": cat.active,
                "prestadores_count": int(prestadores),
            }
        )
    return out


def get_city(db: Session, city_id) -> City | None:
    return db.get(City, city_id)


def get_category(db: Session, category_id) -> ServiceCategory | None:
    return db.get(ServiceCategory, category_id)


def create_city(db: Session, *, name: str, slug: str | None = None, active: bool = True) -> City:
    slug_final = _slugify(slug or name)
    existing = db.scalar(select(City).where(City.slug == slug_final))
    if existing:
        raise HTTPException(status_code=400, detail="Slug de cidade já existe")
    city = City(name=name.strip(), slug=slug_final, active=active)
    db.add(city)
    db.commit()
    db.refresh(city)
    return city


def patch_city(
    db: Session,
    city_id,
    *,
    name: str | None = None,
    active: bool | None = None,
    manager_user_id=None,
    clear_manager: bool = False,
) -> City:
    city = db.get(City, city_id)
    if not city:
        raise HTTPException(status_code=404, detail="Cidade não encontrada")
    if name is not None:
        city.name = name.strip()
    if active is not None:
        city.active = active
    if clear_manager:
        city.manager_user_id = None
    elif manager_user_id is not None:
        manager = db.get(User, manager_user_id)
        if not manager or manager.role != UserRole.GERENTE or manager.deleted_at:
            raise HTTPException(status_code=400, detail="manager_user_id deve ser um GERENTE ativo")
        # Um gerente por praça: limpa outras cidades com o mesmo manager
        others = db.scalars(
            select(City).where(City.manager_user_id == manager_user_id, City.id != city.id)
        ).all()
        for o in others:
            o.manager_user_id = None
        city.manager_user_id = manager_user_id
        if not manager.city_id:
            manager.city_id = city.id
    db.commit()
    db.refresh(city)
    return city


def create_category(
    db: Session,
    *,
    name: str,
    slug: str | None = None,
    description: str | None = None,
    active: bool = True,
) -> ServiceCategory:
    slug_final = _slugify(slug or name)
    existing = db.scalar(select(ServiceCategory).where(ServiceCategory.slug == slug_final))
    if existing:
        raise HTTPException(status_code=400, detail="Slug de categoria já existe")
    cat = ServiceCategory(
        name=name.strip(),
        slug=slug_final,
        description=(description or "").strip() or None,
        active=active,
    )
    db.add(cat)
    db.commit()
    db.refresh(cat)
    return cat


def patch_category(
    db: Session,
    category_id,
    *,
    name: str | None = None,
    description: str | None = None,
    active: bool | None = None,
) -> ServiceCategory:
    cat = db.get(ServiceCategory, category_id)
    if not cat:
        raise HTTPException(status_code=404, detail="Categoria não encontrada")
    if name is not None:
        cat.name = name.strip()
    if description is not None:
        cat.description = description.strip() or None
    if active is not None:
        cat.active = active
    db.commit()
    db.refresh(cat)
    return cat
