"""Fotos de solicitação/job — R2 quando configurado, senão disco local."""

from __future__ import annotations

import uuid
from pathlib import Path
from uuid import UUID

from fastapi import HTTPException, UploadFile
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.service_media import ServiceMedia, ServiceMediaKind
from app.models.service_request import ServiceRequest
from app.models.user import User, UserRole

LOCAL_UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads" / "service_media"
ALLOWED_KINDS = {k.value for k in ServiceMediaKind}
MAX_BYTES = 8 * 1024 * 1024
ALLOWED_CT = {
    "image/jpeg",
    "image/jpg",
    "image/png",
    "image/webp",
    "image/gif",
    "image/heic",
    "image/heif",
    "application/octet-stream",
}


def list_media(db: Session, request_id: UUID) -> list[ServiceMedia]:
    return list(
        db.scalars(
            select(ServiceMedia)
            .where(ServiceMedia.request_id == request_id)
            .order_by(ServiceMedia.created_at.asc())
        ).all()
    )


def media_dicts(db: Session, request_id: UUID) -> list[dict]:
    return [
        {
            "id": str(m.id),
            "kind": m.kind,
            "url": m.url,
            "content_type": m.content_type,
            "created_at": m.created_at.isoformat() if m.created_at else None,
        }
        for m in list_media(db, request_id)
    ]


async def upload_media(
    db: Session,
    *,
    user: User,
    request_id: UUID,
    kind: str,
    file: UploadFile,
) -> ServiceMedia:
    req = db.get(ServiceRequest, request_id)
    if not req:
        raise HTTPException(status_code=404, detail="Solicitação não encontrada")

    kind_u = (kind or ServiceMediaKind.REQUEST.value).strip().upper()
    if kind_u not in ALLOWED_KINDS:
        raise HTTPException(status_code=400, detail="Tipo de foto inválido")

    if kind_u == ServiceMediaKind.REQUEST.value:
        if user.role != UserRole.ADMIN and req.contratante_id != user.id:
            raise HTTPException(status_code=403, detail="Só o contratante envia fotos do pedido")
    else:
        # BEFORE/AFTER: prestador do pedido aceito ou admin
        from app.models.service_order import ServiceOrder

        order = db.scalar(
            select(ServiceOrder)
            .where(ServiceOrder.request_id == request_id)
            .order_by(ServiceOrder.created_at.desc())
        )
        if user.role != UserRole.ADMIN:
            if not order or order.prestador_id != user.id:
                raise HTTPException(status_code=403, detail="Só o prestador do job envia fotos")

    existing_count = len([m for m in list_media(db, request_id) if m.kind == kind_u])
    if existing_count >= 6:
        raise HTTPException(status_code=400, detail="Limite de 6 fotos por tipo")

    content_type = (file.content_type or "image/jpeg").lower().split(";")[0].strip()
    if content_type == "application/octet-stream":
        # Android às vezes manda octet-stream; inferir pela extensão
        name = (file.filename or "").lower()
        if name.endswith(".png"):
            content_type = "image/png"
        elif name.endswith(".webp"):
            content_type = "image/webp"
        elif name.endswith(".gif"):
            content_type = "image/gif"
        else:
            content_type = "image/jpeg"
    if content_type not in ALLOWED_CT or content_type == "application/octet-stream":
        raise HTTPException(status_code=400, detail="Envie JPEG, PNG ou WebP")

    raw = await file.read()
    if not raw:
        raise HTTPException(status_code=400, detail="Arquivo vazio")
    if len(raw) > MAX_BYTES:
        raise HTTPException(status_code=400, detail="Arquivo maior que 8 MB")

    ext = _ext_for(content_type, file.filename or "photo.jpg")
    media_id = uuid.uuid4()
    url, storage_key = _persist(request_id, media_id, kind_u, ext, raw, content_type)

    row = ServiceMedia(
        id=media_id,
        request_id=request_id,
        uploaded_by_user_id=user.id,
        kind=kind_u,
        url=url,
        storage_key=storage_key,
        content_type=content_type,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def _ext_for(content_type: str, filename: str) -> str:
    if "png" in content_type:
        return "png"
    if "webp" in content_type:
        return "webp"
    if "gif" in content_type:
        return "gif"
    if "." in filename:
        return filename.rsplit(".", 1)[-1].lower()[:8] or "jpg"
    return "jpg"


def _persist(
    request_id: UUID,
    media_id: uuid.UUID,
    kind: str,
    ext: str,
    raw: bytes,
    content_type: str,
) -> tuple[str, str]:
    key = f"service_media/{request_id}/{kind.lower()}/{media_id}.{ext}"
    try:
        from app.services.storage_factory import _r2_configured
        from app.services.storage_service import StorageService

        if _r2_configured():
            storage = StorageService()
            if storage.bucket_name:
                storage._put_object_bytes(key, raw, content_type)
                url = storage.get_public_url(key) or storage.get_presigned_url(key) or ""
                if url:
                    return url, key
    except Exception:
        pass

    LOCAL_UPLOAD_ROOT.mkdir(parents=True, exist_ok=True)
    dest_dir = LOCAL_UPLOAD_ROOT / str(request_id) / kind.lower()
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / f"{media_id}.{ext}"
    dest.write_bytes(raw)
    rel = f"/uploads/service_media/{request_id}/{kind.lower()}/{media_id}.{ext}"
    return rel, str(dest)
