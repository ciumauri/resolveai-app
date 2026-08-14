"""Chat do pedido — liberado após pagamento (PAID) e encerrado após DONE/CANCELED.

Uma conversa por par contratante ↔ prestador escolhido no pedido pago.
Histórico permanece legível; envio de novas mensagens é bloqueado ao finalizar.
"""

from __future__ import annotations

import logging
from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, or_, select
from sqlalchemy.orm import Session

from app.models.service_message import ServiceMessage
from app.models.service_order import ServiceOrder, ServiceOrderPaymentStatus
from app.models.service_request import ServiceRequest, ServiceRequestStatus
from app.models.user import User, UserRole

logger = logging.getLogger(__name__)

MAX_BODY = 2000
PROVIDER_ROLES = (UserRole.PRESTADOR, UserRole.GERENTE, UserRole.ADMIN)
CHAT_LOCKED_DETAIL = "O chat é liberado após o pagamento do pedido."
CHAT_CLOSED_DETAIL = "Este serviço foi finalizado. O chat foi encerrado."
CHAT_CLOSED_STATUSES = (
    ServiceRequestStatus.DONE.value,
    ServiceRequestStatus.CANCELED.value,
)


def _request(db: Session, request_id: UUID) -> ServiceRequest:
    req = db.get(ServiceRequest, request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")
    return req


def _order(db: Session, request_id: UUID) -> ServiceOrder | None:
    return db.scalar(
        select(ServiceOrder)
        .where(ServiceOrder.request_id == request_id)
        .order_by(ServiceOrder.created_at.desc())
    )


def _assert_chat_unlocked(order: ServiceOrder | None) -> ServiceOrder:
    """Chat só depois do pagamento confirmado."""
    if not order:
        raise HTTPException(status_code=403, detail=CHAT_LOCKED_DETAIL)
    if order.payment_status != ServiceOrderPaymentStatus.PAID.value:
        raise HTTPException(status_code=403, detail=CHAT_LOCKED_DETAIL)
    return order


def _assert_can_send(req: ServiceRequest) -> None:
    """RN: após DONE/CANCELED não se envia mais mensagem (histórico continua legível)."""
    if req.status in CHAT_CLOSED_STATUSES:
        raise HTTPException(status_code=403, detail=CHAT_CLOSED_DETAIL)


def resolve_thread(
    db: Session,
    request_id: UUID,
    user: User,
    prestador_id: UUID | None = None,
) -> UUID:
    """Prestador da conversa que este usuário pode abrir neste pedido."""
    req = _request(db, request_id)
    order = _assert_chat_unlocked(_order(db, request_id))
    is_contratante = req.contratante_id == user.id

    if is_contratante:
        chosen = prestador_id or order.prestador_id
        if not chosen:
            raise HTTPException(
                status_code=400,
                detail="Escolha o prestador para conversar.",
            )
        if chosen != order.prestador_id:
            raise HTTPException(
                status_code=403,
                detail="Este pedido já foi fechado com outro prestador.",
            )
        return chosen

    if user.role not in PROVIDER_ROLES:
        raise HTTPException(status_code=403, detail="Sem acesso a este chat")

    if prestador_id and prestador_id != user.id and user.role != UserRole.ADMIN:
        raise HTTPException(status_code=403, detail="Sem acesso a este chat")

    thread_owner = prestador_id or user.id
    if order.prestador_id != thread_owner:
        raise HTTPException(
            status_code=403,
            detail="Este pedido já foi fechado com outro prestador.",
        )
    return thread_owner


def list_messages(
    db: Session, request_id: UUID, user: User, prestador_id: UUID | None = None
) -> list[ServiceMessage]:
    """Histórico da conversa; marca como lidas as mensagens recebidas."""
    thread = resolve_thread(db, request_id, user, prestador_id)
    items = list(
        db.scalars(
            select(ServiceMessage)
            .where(
                ServiceMessage.request_id == request_id,
                ServiceMessage.prestador_id == thread,
            )
            .order_by(ServiceMessage.created_at.asc())
        ).all()
    )
    mark_read(db, request_id, user, thread)
    return items


def mark_read(
    db: Session, request_id: UUID, user: User, prestador_id: UUID | None = None
) -> int:
    thread = resolve_thread(db, request_id, user, prestador_id)
    pending = list(
        db.scalars(
            select(ServiceMessage).where(
                ServiceMessage.request_id == request_id,
                ServiceMessage.prestador_id == thread,
                ServiceMessage.sender_id != user.id,
                ServiceMessage.read_at.is_(None),
            )
        ).all()
    )
    if not pending:
        return 0
    now = datetime.now(timezone.utc)
    for m in pending:
        m.read_at = now
    db.commit()
    return len(pending)


def send_message(
    db: Session,
    request_id: UUID,
    user: User,
    body: str,
    prestador_id: UUID | None = None,
) -> ServiceMessage:
    text = (body or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="Escreva uma mensagem.")
    if len(text) > MAX_BODY:
        raise HTTPException(status_code=400, detail="Mensagem muito longa.")

    thread = resolve_thread(db, request_id, user, prestador_id)
    req = _request(db, request_id)
    _assert_can_send(req)

    msg = ServiceMessage(
        request_id=request_id,
        prestador_id=thread,
        sender_id=user.id,
        body=text,
    )
    db.add(msg)

    other_id = thread if user.id == req.contratante_id else req.contratante_id
    request_title = req.title or (req.category.name if req.category else None)
    sender_name = user.full_name or (user.email.split("@")[0] if user.email else None)

    db.commit()
    db.refresh(msg)

    other = db.get(User, other_id)
    if other:
        from app.services import push_service

        try:
            push_service.notify_nova_mensagem(
                db,
                user_id=other.id,
                request_id=str(request_id),
                prestador_id=str(thread),
                sender_name=sender_name,
                preview=text,
                request_title=request_title,
            )
        except Exception:
            logger.exception("Falha ao enviar push de mensagem")
    return msg


def unread_counts(db: Session, user: User) -> tuple[dict[str, int], dict[str, int]]:
    """(por pedido, por conversa) — alimenta os badges do app."""
    own_requests = select(ServiceRequest.id).where(ServiceRequest.contratante_id == user.id)
    rows = db.execute(
        select(ServiceMessage.request_id, ServiceMessage.prestador_id, func.count())
        .where(
            ServiceMessage.sender_id != user.id,
            ServiceMessage.read_at.is_(None),
            or_(
                ServiceMessage.prestador_id == user.id,
                ServiceMessage.request_id.in_(own_requests),
            ),
        )
        .group_by(ServiceMessage.request_id, ServiceMessage.prestador_id)
    ).all()

    by_request: dict[str, int] = {}
    by_thread: dict[str, int] = {}
    for request_id, thread_prestador, count in rows:
        by_request[str(request_id)] = by_request.get(str(request_id), 0) + int(count)
        by_thread[f"{request_id}:{thread_prestador}"] = int(count)
    return by_request, by_thread
