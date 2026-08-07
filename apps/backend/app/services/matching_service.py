"""Matching híbrido: broadcast filtrado cidade + categoria."""

from __future__ import annotations

from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.prestador_category import PrestadorCategory
from app.models.service_request import ServiceRequest
from app.models.service_request_notification import ServiceRequestNotification
from app.models.user import User, UserRole


def eligible_prestadores(db: Session, *, city_id, category_id) -> list[User]:
    """Quem pode prestar (PRESTADOR/GERENTE) ativos na cidade; filtra por categorias se houver."""
    base = select(User).where(
        User.role.in_([UserRole.PRESTADOR, UserRole.GERENTE]),
        User.deleted_at.is_(None),
        User.is_blocked.is_(False),
        User.city_id == city_id,
    )
    with_cats = db.scalars(
        select(PrestadorCategory.user_id).where(PrestadorCategory.category_id == category_id).distinct()
    ).all()
    any_cats = db.scalar(select(func.count()).select_from(PrestadorCategory)) or 0

    if any_cats and with_cats:
        # Inclui quem tem a categoria OU quem ainda não configurou categorias (legado)
        users_with_any = set(db.scalars(select(PrestadorCategory.user_id).distinct()).all())
        q = base.where(
            or_(
                User.id.in_(with_cats),
                User.id.notin_(users_with_any),
            )
        )
    else:
        q = base
    return list(db.scalars(q).all())


def notify_eligible(db: Session, req: ServiceRequest) -> int:
    """Cria registros de notificação para elegíveis e dispara push. Retorna contagem."""
    from app.models.service_category import ServiceCategory
    from app.services import push_service

    prestadores = eligible_prestadores(db, city_id=req.city_id, category_id=req.category_id)
    count = 0
    push_emails: list[str] = []
    for p in prestadores:
        existing = db.scalar(
            select(ServiceRequestNotification).where(
                ServiceRequestNotification.request_id == req.id,
                ServiceRequestNotification.prestador_id == p.id,
            )
        )
        if existing:
            continue
        db.add(
            ServiceRequestNotification(
                request_id=req.id,
                prestador_id=p.id,
            )
        )
        count += 1
        if p.email:
            push_emails.append(p.email)

    db.flush()

    if push_emails and push_service.push_configured():
        cat = db.get(ServiceCategory, req.category_id) if req.category_id else None
        try:
            push_service.notify_prestadores_nova_demanda(
                emails=push_emails,
                request_id=str(req.id),
                category_name=cat.name if cat else None,
                neighborhood=req.neighborhood,
            )
        except Exception:
            # Matching não deve falhar por push
            pass

    return count


def notified_count(db: Session, request_id) -> int:
    return (
        db.scalar(
            select(func.count())
            .select_from(ServiceRequestNotification)
            .where(ServiceRequestNotification.request_id == request_id)
        )
        or 0
    )


def set_prestador_categories(db: Session, user: User, category_ids: list) -> list:
    from app.models.service_category import ServiceCategory

    existing = db.scalars(select(PrestadorCategory).where(PrestadorCategory.user_id == user.id)).all()
    for row in existing:
        db.delete(row)
    # Flush deletes before inserts — mesma (user_id, category_id) violaria uq_prestador_category
    db.flush()

    out = []
    seen: set = set()
    for cid in category_ids:
        if cid in seen:
            continue
        seen.add(cid)
        cat = db.get(ServiceCategory, cid)
        if not cat or not cat.active:
            continue
        row = PrestadorCategory(user_id=user.id, category_id=cid)
        db.add(row)
        out.append(cid)
    db.commit()
    return out


def list_prestador_category_ids(db: Session, user_id) -> list:
    return list(
        db.scalars(select(PrestadorCategory.category_id).where(PrestadorCategory.user_id == user_id)).all()
    )
