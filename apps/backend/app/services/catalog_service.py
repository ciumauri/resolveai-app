"""Catálogo: cidades e categorias."""

from __future__ import annotations

import re
import uuid

from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.city import City
from app.models.service_category import ServiceCategory


def _slugify(value: str) -> str:
    s = value.strip().lower()
    s = re.sub(r"[^a-z0-9]+", "-", s)
    return s.strip("-") or str(uuid.uuid4())[:8]


def list_active_cities(db: Session) -> list[City]:
    return list(db.scalars(select(City).where(City.active.is_(True)).order_by(City.name)).all())


def list_all_cities(db: Session) -> list[City]:
    return list(db.scalars(select(City).order_by(City.name)).all())


def list_active_categories(db: Session) -> list[ServiceCategory]:
    return list(
        db.scalars(
            select(ServiceCategory).where(ServiceCategory.active.is_(True)).order_by(ServiceCategory.name)
        ).all()
    )


def list_all_categories(db: Session) -> list[ServiceCategory]:
    return list(db.scalars(select(ServiceCategory).order_by(ServiceCategory.name)).all())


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


def patch_city(db: Session, city_id, *, name: str | None = None, active: bool | None = None) -> City:
    city = db.get(City, city_id)
    if not city:
        raise HTTPException(status_code=404, detail="Cidade não encontrada")
    if name is not None:
        city.name = name.strip()
    if active is not None:
        city.active = active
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
