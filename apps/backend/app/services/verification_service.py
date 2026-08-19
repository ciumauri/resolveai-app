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

    if not (
        getattr(user, "verification_doc_front_url", None)
        and getattr(user, "verification_doc_back_url", None)
        and getattr(user, "verification_selfie_url", None)
    ):
        raise HTTPException(
            status_code=400,
            detail="Envie frente, verso do documento e selfie antes de continuar",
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
    oldest_first: bool = True,
) -> tuple[list[User], int, int, datetime | None]:
    base = select(User).where(
        User.role == UserRole.PRESTADOR,
        User.deleted_at.is_(None),
    )
    if status_filter:
        base = base.where(User.verification_status == status_filter)
    else:
        # Fila padrão: pendentes (hi-fi D6)
        base = base.where(User.verification_status == VerificationStatus.PENDING.value)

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

    oldest_pending_at = db.scalar(
        select(func.min(User.verification_submitted_at)).where(
            User.role == UserRole.PRESTADOR,
            User.deleted_at.is_(None),
            User.verification_status == VerificationStatus.PENDING.value,
        )
    )

    order = (
        User.verification_submitted_at.asc().nullslast()
        if oldest_first
        else User.verification_submitted_at.desc().nullslast()
    )
    rows = list(
        db.scalars(base.order_by(order, User.created_at.asc()).offset(skip).limit(limit)).all()
    )
    return rows, int(total), int(pending_count), oldest_pending_at


def to_queue_item(db: Session, user: User):
    from app.schemas.verification import VerificationQueueItem
    from app.services import referral_service

    city_name = None
    if user.city_id:
        from app.services.catalog_service import get_city

        city = get_city(db, user.city_id)
        city_name = city.name if city else None

    referred_by_email = None
    referred_by_name = None
    referral_code = None
    if user.referred_by_user_id:
        ref = db.get(User, user.referred_by_user_id)
        if ref:
            referred_by_email = ref.email
            referred_by_name = getattr(ref, "full_name", None) or ref.email.split("@")[0]
            referral_code = referral_service.get_referral_code_value(db, ref.id)

    return VerificationQueueItem(
        id=user.id,
        email=user.email,
        full_name=user.full_name,
        cpf=user.cpf,
        birth_date=user.birth_date,
        verification_status=status_of(user),
        verification_doc_front=bool(user.verification_doc_front),
        verification_doc_back=bool(user.verification_doc_back),
        verification_selfie=bool(user.verification_selfie),
        verification_doc_front_url=getattr(user, "verification_doc_front_url", None),
        verification_doc_back_url=getattr(user, "verification_doc_back_url", None),
        verification_selfie_url=getattr(user, "verification_selfie_url", None),
        verification_submitted_at=user.verification_submitted_at,
        verification_reviewed_at=user.verification_reviewed_at,
        verification_admin_notes=user.verification_admin_notes,
        verification_reject_reason=user.verification_reject_reason,
        city_id=user.city_id,
        city_name=city_name,
        created_at=user.created_at,
        payout_pix_key=user.payout_pix_key,
        payout_pix_key_type=user.payout_pix_key_type,
        payout_account_holder=user.payout_account_holder,
        referred_by_email=referred_by_email,
        referred_by_name=referred_by_name,
        referral_code=referral_code,
    )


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


KYC_KINDS = {
    "FRONT": ("verification_doc_front", "verification_doc_front_url"),
    "BACK": ("verification_doc_back", "verification_doc_back_url"),
    "SELFIE": ("verification_selfie", "verification_selfie_url"),
}


async def upload_kyc_doc(db: Session, user: User, *, kind: str, file) -> dict:
    """Salva frente/verso/selfie do documento e marca a flag correspondente."""
    from app.services import prestador_profile_service as profile

    if user.role != UserRole.PRESTADOR:
        raise HTTPException(status_code=403, detail="Só prestadores enviam documentos")
    kind_u = (kind or "").strip().upper()
    if kind_u not in KYC_KINDS:
        raise HTTPException(status_code=400, detail="Tipo inválido. Use FRONT, BACK ou SELFIE.")

    if file is None:
        raise HTTPException(status_code=400, detail="Arquivo obrigatório")

    content_type = (file.content_type or "image/jpeg").lower().split(";")[0].strip()
    if content_type == "application/octet-stream":
        name = (file.filename or "").lower()
        if name.endswith(".png"):
            content_type = "image/png"
        elif name.endswith(".webp"):
            content_type = "image/webp"
        else:
            content_type = "image/jpeg"
    if content_type not in profile.ALLOWED_CT or content_type == "application/octet-stream":
        raise HTTPException(status_code=400, detail="Envie JPEG, PNG ou WebP")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Arquivo vazio")
    if len(raw) > 8 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="Arquivo maior que 8 MB")

    ext = "jpg"
    if "png" in content_type:
        ext = "png"
    elif "webp" in content_type:
        ext = "webp"

    url = profile.persist_user_image(
        user_id=user.id, folder=f"kyc/{kind_u.lower()}", ext=ext, raw=raw, content_type=content_type
    )
    flag_attr, url_attr = KYC_KINDS[kind_u]
    setattr(user, flag_attr, True)
    setattr(user, url_attr, url)
    db.add(user)
    db.commit()
    db.refresh(user)
    return {"kind": kind_u, "url": url}
