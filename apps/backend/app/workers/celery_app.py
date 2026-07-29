"""Celery app — skeleton. Filas de serviço/anexos na Fase 2."""

from celery import Celery

from app.core.config import settings

celery_app = Celery("resolveai")

if settings.celery_configured:
    celery_app.conf.update(
        broker_url=settings.celery_broker_url.strip(),
        result_backend=(settings.celery_result_backend or settings.celery_broker_url).strip(),
        task_default_queue="resolveai",
        timezone="America/Sao_Paulo",
    )
