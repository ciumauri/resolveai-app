"""Catálogo: cidades e categorias."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.city import City
from app.models.service_category import ServiceCategory


def list_active_cities(db: Session) -> list[City]:
    return list(db.scalars(select(City).where(City.active.is_(True)).order_by(City.name)).all())


def list_active_categories(db: Session) -> list[ServiceCategory]:
    return list(
        db.scalars(
            select(ServiceCategory).where(ServiceCategory.active.is_(True)).order_by(ServiceCategory.name)
        ).all()
    )


def get_city(db: Session, city_id) -> City | None:
    return db.get(City, city_id)


def get_category(db: Session, category_id) -> ServiceCategory | None:
    return db.get(ServiceCategory, category_id)
