from app.core.ssl_bundle import ensure_default_ca_bundle

ensure_default_ca_bundle()

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.trustedhost import TrustedHostMiddleware

from fastapi.staticfiles import StaticFiles
from pathlib import Path

from app.api import auth, admin, admin_finance, google_oauth, notifications, webhooks, services
from app.core.config import settings
from app.core.rate_limit import RateLimitMiddleware
from app.core.security_headers import SecurityHeadersMiddleware
from app.redoc_wrapper import get_redoc_html_fixed

logger = logging.getLogger(__name__)

_UPLOADS_DIR = Path(__file__).resolve().parents[1] / "uploads"
_UPLOADS_DIR.mkdir(parents=True, exist_ok=True)


@asynccontextmanager
async def lifespan(app: FastAPI):
    from app.core.production_validation import validate_production_startup

    validate_production_startup(settings)

    app.state.rate_limit_redis = None
    if settings.rate_limit_enabled and settings.rate_limit_redis_url.strip():
        try:
            import redis.asyncio as redis_async

            r = redis_async.from_url(
                settings.rate_limit_redis_url.strip(),
                decode_responses=True,
            )
            await r.ping()
            app.state.rate_limit_redis = r
            logger.info("Rate limiting: Redis disponível.")
        except Exception as e:
            logger.warning(
                "Rate limiting: Redis indisponível (%s); a usar limite em memória neste processo.",
                e,
            )

    yield

    r = getattr(app.state, "rate_limit_redis", None)
    if r is not None:
        await r.aclose()


_docs = settings.expose_api_docs

app = FastAPI(
    title="resolveai-app API",
    description="API do marketplace de serviços resolveai-app",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs" if _docs else None,
    openapi_url="/openapi.json" if _docs else None,
    redoc_url=None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(SecurityHeadersMiddleware)
app.add_middleware(RateLimitMiddleware)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=settings.trusted_hosts_list)

app.include_router(auth.router)
app.include_router(services.router)
app.include_router(notifications.router)
app.include_router(admin.router)
app.include_router(admin_finance.router, prefix="/api/admin")
app.include_router(google_oauth.router)
app.include_router(webhooks.router)

app.mount("/uploads", StaticFiles(directory=str(_UPLOADS_DIR)), name="uploads")


if _docs:

    @app.get("/redoc", include_in_schema=False)
    async def redoc():
        return get_redoc_html_fixed()


@app.get("/")
async def root():
    return {"message": "resolveai-app API", "product": "resolveai-app"}


@app.get("/health")
async def health():
    from app.services.email_service import email_service

    return {
        "status": "ok",
        "product": "resolveai-app",
        "email": {
            "configured": email_service.is_configured(),
            "from": email_service.from_email if email_service.is_configured() else None,
        },
    }
