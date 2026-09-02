"""Perfil público do prestador (B13) e raio de atendimento."""

from __future__ import annotations

import json
import math
import uuid
from pathlib import Path

from fastapi import HTTPException, UploadFile
from sqlalchemy.orm import Session

from app.models.user import User
from app.services.role_capabilities import can_provide

MAX_BIO = 500
MAX_PHOTOS = 6
RADIUS_MIN = 2.0
RADIUS_MAX = 20.0
LOCAL_UPLOAD_ROOT = Path(__file__).resolve().parents[2] / "uploads" / "prestador"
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


def portfolio_urls(user: User) -> list[str]:
    raw = getattr(user, "portfolio_urls", None) or ""
    if not raw.strip():
        return []
    try:
        data = json.loads(raw)
        if isinstance(data, list):
            return [str(u) for u in data if u][:MAX_PHOTOS]
    except json.JSONDecodeError:
        pass
    return []


def _set_portfolio(user: User, urls: list[str]) -> None:
    user.portfolio_urls = json.dumps(urls[:MAX_PHOTOS], ensure_ascii=False)


def profile_rank_score(user: User | None) -> int:
    """Pontuação suave do perfil público (A5). Não esconde orçamento — só ordena.

    Nome +1 · bio +2 · ≥1 foto +2 · ≥3 fotos +1 · base GPS + raio +1. Máx. 7.
    """
    if user is None:
        return 0
    score = 0
    if (getattr(user, "full_name", None) or "").strip():
        score += 1
    if (getattr(user, "bio", None) or "").strip():
        score += 2
    photos = portfolio_urls(user)
    if photos:
        score += 2
        if len(photos) >= 3:
            score += 1
    if (
        getattr(user, "base_lat", None) is not None
        and getattr(user, "base_lng", None) is not None
        and getattr(user, "service_radius_km", None)
    ):
        score += 1
    return score


def quote_sort_key(quote, user: User | None) -> tuple:
    """Menor chave = aparece primeiro: perfil → avaliação → jobs pagos → mais recente."""
    created = getattr(quote, "created_at", None)
    ts = created.timestamp() if created else 0.0
    rating = float(getattr(quote, "prestador_rating", None) or 0)
    jobs = int(getattr(quote, "prestador_paid_jobs", None) or 0)
    return (-profile_rank_score(user), -rating, -jobs, -ts)


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = math.radians(lat2 - lat1)
    dlmb = math.radians(lng2 - lng1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dlmb / 2) ** 2
    return 2 * r * math.asin(math.sqrt(min(1.0, a)))


# Centro de Foz usado como fallback no app quando o GPS falha — não deve ativar filtro de raio.
_FOZ_FALLBACK = (-25.5165, -54.5854)


def is_real_request_geo(lat: float | None, lng: float | None) -> bool:
    """False se sem coord ou se for o fallback sintético do app mobile."""
    if lat is None or lng is None:
        return False
    try:
        la, ln = float(lat), float(lng)
    except (TypeError, ValueError):
        return False
    return not (
        abs(la - _FOZ_FALLBACK[0]) < 1e-4 and abs(ln - _FOZ_FALLBACK[1]) < 1e-4
    )


def within_service_radius(prestador: User, *, lat: float | None, lng: float | None) -> bool:
    """Se o prestador configurou base+raio e o pedido tem geo real, exige estar no raio.

    Sem geo real de um dos lados, não exclui (matching continua cidade + categoria).
    """
    if not is_real_request_geo(lat, lng):
        return True
    plat = getattr(prestador, "base_lat", None)
    plng = getattr(prestador, "base_lng", None)
    radius = getattr(prestador, "service_radius_km", None)
    if plat is None or plng is None or not radius:
        return True
    return haversine_km(float(plat), float(plng), float(lat), float(lng)) <= float(radius) + 0.05


def update_profile(
    db: Session,
    user: User,
    *,
    bio: str | None = None,
    service_radius_km: float | None = None,
    base_lat: float | None = None,
    base_lng: float | None = None,
) -> User:
    if not can_provide(user) and user.role.value != "ADMIN":
        raise HTTPException(status_code=403, detail="Apenas quem presta edita este perfil")
    if bio is not None:
        text = bio.strip()
        if len(text) > MAX_BIO:
            raise HTTPException(status_code=400, detail=f"Bio com no máximo {MAX_BIO} caracteres")
        user.bio = text or None
    if service_radius_km is not None:
        r = float(service_radius_km)
        if r < RADIUS_MIN or r > RADIUS_MAX:
            raise HTTPException(
                status_code=400,
                detail=f"Raio deve ficar entre {int(RADIUS_MIN)} e {int(RADIUS_MAX)} km",
            )
        user.service_radius_km = r
    if base_lat is not None:
        user.base_lat = float(base_lat)
    if base_lng is not None:
        user.base_lng = float(base_lng)
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


async def add_portfolio_photo(db: Session, user: User, file: UploadFile) -> list[str]:
    if not can_provide(user):
        raise HTTPException(status_code=403, detail="Apenas quem presta envia fotos do perfil")
    urls = portfolio_urls(user)
    if len(urls) >= MAX_PHOTOS:
        raise HTTPException(status_code=400, detail=f"Limite de {MAX_PHOTOS} fotos")

    content_type = (file.content_type or "image/jpeg").lower().split(";")[0].strip()
    if content_type == "application/octet-stream":
        name = (file.filename or "").lower()
        if name.endswith(".png"):
            content_type = "image/png"
        elif name.endswith(".webp"):
            content_type = "image/webp"
        else:
            content_type = "image/jpeg"
    if content_type not in ALLOWED_CT or content_type == "application/octet-stream":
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
    media_id = uuid.uuid4()
    key = f"prestador/{user.id}/portfolio/{media_id}.{ext}"
    url = _persist(key, raw, content_type)
    urls.append(url)
    _set_portfolio(user, urls)
    db.add(user)
    db.commit()
    db.refresh(user)
    return portfolio_urls(user)


def remove_portfolio_photo(db: Session, user: User, url: str) -> list[str]:
    urls = [u for u in portfolio_urls(user) if u != url]
    _set_portfolio(user, urls)
    db.add(user)
    db.commit()
    db.refresh(user)
    return portfolio_urls(user)


def _persist(key: str, raw: bytes, content_type: str) -> str:
    try:
        from app.services.storage_factory import _r2_configured
        from app.services.storage_service import StorageService

        if _r2_configured():
            storage = StorageService()
            if storage.bucket_name:
                storage._put_object_bytes(key, raw, content_type)
                public = storage.get_public_url(key) or storage.get_presigned_url(key) or ""
                if public:
                    return public
    except Exception:
        pass

    dest = LOCAL_UPLOAD_ROOT / key.replace("prestador/", "", 1)
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_bytes(raw)
    return f"/uploads/prestador/{key.replace('prestador/', '', 1)}"


def persist_user_image(*, user_id, folder: str, ext: str, raw: bytes, content_type: str) -> str:
    media_id = uuid.uuid4()
    key = f"prestador/{user_id}/{folder}/{media_id}.{ext}"
    return _persist(key, raw, content_type)
