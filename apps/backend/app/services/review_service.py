"""Avaliações mútuas pós-conclusão."""

from __future__ import annotations

from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_request import ServiceRequest, ServiceRequestStatus
from app.models.service_review import ServiceReview
from app.models.user import User, UserRole


def average_rating_for_user(db: Session, user_id: UUID) -> tuple[float, int]:
    row = db.execute(
        select(func.avg(ServiceReview.rating), func.count(ServiceReview.id)).where(
            ServiceReview.reviewed_user_id == user_id
        )
    ).one()
    count = int(row[1] or 0)
    if count == 0:
        return 0.0, 0
    return round(float(row[0]), 1), count


def get_my_review_for_order(db: Session, order_id: UUID, reviewer_id: UUID) -> ServiceReview | None:
    return db.scalar(
        select(ServiceReview).where(
            ServiceReview.service_order_id == order_id,
            ServiceReview.reviewer_id == reviewer_id,
        )
    )


def list_reviews_for_order(db: Session, order_id: UUID) -> list[ServiceReview]:
    return list(
        db.scalars(
            select(ServiceReview)
            .where(ServiceReview.service_order_id == order_id)
            .order_by(ServiceReview.created_at.asc())
        ).all()
    )


def create_review(
    db: Session,
    *,
    order: ServiceOrder,
    reviewer: User,
    rating: int,
    comment: str | None = None,
) -> ServiceReview:
    if rating < 1 or rating > 5:
        raise HTTPException(status_code=400, detail="A nota deve ser de 1 a 5")

    if order.payment_status != ServiceOrderPaymentStatus.PAID.value:
        raise HTTPException(status_code=400, detail="Só é possível avaliar após o pagamento")

    req = db.get(ServiceRequest, order.request_id)
    if not req or req.status != ServiceRequestStatus.DONE.value:
        raise HTTPException(
            status_code=400,
            detail="Só é possível avaliar depois que o serviço foi confirmado como concluído",
        )

    if reviewer.id == order.contratante_id:
        reviewed_id = order.prestador_id
    elif reviewer.id == order.prestador_id:
        reviewed_id = order.contratante_id
    elif reviewer.role == UserRole.ADMIN:
        raise HTTPException(status_code=400, detail="Admin não avalia pedidos neste fluxo")
    else:
        raise HTTPException(status_code=403, detail="Você não participa deste pedido")

    existing = get_my_review_for_order(db, order.id, reviewer.id)
    if existing:
        raise HTTPException(status_code=400, detail="Você já enviou sua avaliação neste pedido")

    review = ServiceReview(
        service_order_id=order.id,
        request_id=order.request_id,
        reviewer_id=reviewer.id,
        reviewed_user_id=reviewed_id,
        rating=rating,
        comment=(comment or "").strip() or None,
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return review
