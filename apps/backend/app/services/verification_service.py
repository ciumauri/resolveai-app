"""KYC prestador — submissão, fila D6 e gate de orçamento."""

from __future__ import annotations

from datetime import datetime, timezone
from uuid import UUID

from fastapi import HTTPException
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.user import User, UserRole, VerificationStatus
from app.schemas.verification import VerificationSubmit


def status_of(user: User) -> str:
    return getattr(user, "verification_status", None) or VerificationStatus.APPROVED.value


def assert_can_quote(user: User) -> None:
    """Prestador só orça com verificação APPROVED. GERENTE/ADMIN passam."""
    if user.role != UserRole.PRESTADOR:
        return
    if status_of(user) != VerificationStatus.APPROVED.value:
        raise HTTPException(
            status_code=403,
            detail="Cadastro em análise: você só pode orçar após a verificação ser aprovada.",
        )


def submit_verification(db: Session, user: User, data: VerificationSubmit) -> User:
    if user.role != UserRole.PRESTADOR:
        raise HTTPException(status_code=403, detail="Só prestadores enviam verificação")

    current = status_of(user)
    # Já na fila — idempotente (mobile pode reenviar o B9)
    if current == VerificationStatus.PENDING.value:
        return user

    # Aprovado de verdade (já passou por D6 com docs) — não reabre
    if current == VerificationStatus.APPROVED.value:
        had_real_kyc = bool(getattr(user, "verification_submitted_at", None) and getattr(user, "cpf", None))
        if had_real_kyc:
            raise HTTPException(status_code=400, detail="Verificação já aprovada")
        # Legado com default APPROVED sem docs: entra na fila D6

    if not (data.doc_front and data.doc_back and data.selfie):
        raise HTTPException(
            status_code=400,
            detail="Envie frente, verso do documento e selfie",
        )

    # CPF único entre prestadores (exceto o próprio)
    other = db.scalar(
        select(User).where(
            User.cpf == data.cpf,
            User.id != user.id,
            User.deleted_at.is_(None),
        )
    )
    if other:
        raise HTTPException(status_code=400, detail="CPF já cadastrado em outra conta")

    user.full_name = data.full_name
    user.cpf = data.cpf
    user.birth_date = (data.birth_date or "").strip() or None
    user.verification_doc_front = True
    user.verification_doc_back = True
    user.verification_selfie = True
    user.verification_status = VerificationStatus.PENDING.value
    user.verification_submitted_at = datetime.now(timezone.utc)
    user.verification_reject_reason = None
    user.verification_admin_notes = None
    user.verification_reviewed_at = None

    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def list_verifications(
    db: Session,
    *,
    status_filter: str | None = None,
    skip: int = 0,
    limit: int = 50,
) -> tuple[list[User], int, int]:
    base = select(User).where(
        User.role == UserRole.PRESTADOR,
        User.deleted_at.is_(None),
    )
    if status_filter:
        base = base.where(User.verification_status == status_filter)
    else:
        # Fila padrão: pendentes e rejeitados (reenvio)
        base = base.where(
            User.verification_status.in_(
                [VerificationStatus.PENDING.value, VerificationStatus.REJECTED.value]
            )
        )

    total = db.scalar(select(func.count()).select_from(base.subquery())) or 0
    pending_count = (
        db.scalar(
            select(func.count())
            .select_from(User)
            .where(
                User.role == UserRole.PRESTADOR,
                User.deleted_at.is_(None),
                User.verification_status == VerificationStatus.PENDING.value,
            )
        )
        or 0
    )

    rows = list(
        db.scalars(
            base.order_by(User.verification_submitted_at.desc().nullslast(), User.created_at.desc())
            .offset(skip)
            .limit(limit)
        ).all()
    )
    return rows, int(total), int(pending_count)


def approve_verification(
    db: Session,
    *,
    user_id: UUID,
    admin_notes: str | None = None,
) -> User:
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    if user.role != UserRole.PRESTADOR:
        raise HTTPException(status_code=400, detail="Só prestadores entram na fila KYC")
    if status_of(user) not in (
        VerificationStatus.PENDING.value,
        VerificationStatus.REJECTED.value,
        VerificationStatus.UNVERIFIED.value,
    ):
        raise HTTPException(status_code=400, detail="Nada a aprovar neste status")

    user.verification_status = VerificationStatus.APPROVED.value
    user.verification_reviewed_at = datetime.now(timezone.utc)
    user.verification_reject_reason = None
    if admin_notes is not None:
        user.verification_admin_notes = admin_notes.strip() or None
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def reject_verification(
    db: Session,
    *,
    user_id: UUID,
    reason: str,
    admin_notes: str | None = None,
) -> User:
    user = db.get(User, user_id)
    if not user or user.deleted_at is not None:
        raise HTTPException(status_code=404, detail="Usuário não encontrado")
    if user.role != UserRole.PRESTADOR:
        raise HTTPException(status_code=400, detail="Só prestadores entram na fila KYC")
    if status_of(user) not in (
        VerificationStatus.PENDING.value,
        VerificationStatus.UNVERIFIED.value,
    ):
        raise HTTPException(status_code=400, detail="Só é possível rejeitar pendentes")

    reason_clean = (reason or "").strip()
    if len(reason_clean) < 3:
        raise HTTPException(status_code=400, detail="Informe o motivo da rejeição")

    user.verification_status = VerificationStatus.REJECTED.value
    user.verification_reviewed_at = datetime.now(timezone.utc)
    user.verification_reject_reason = reason_clean
    if admin_notes is not None:
        user.verification_admin_notes = admin_notes.strip() or None
    db.add(user)
    db.commit()
    db.refresh(user)
    return user
