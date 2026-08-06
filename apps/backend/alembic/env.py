from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

from app.core.config import settings
from app.core.database import Base
from app.models import (  # noqa: F401 — register metadata
    User,
    City,
    ServiceCategory,
    ReferralCode,
    ServiceRequest,
    ServiceQuote,
    ServiceOrder,
    Wallet,
    WalletTransaction,
    PlatformStripeSettings,
    PlatformMercadoPagoSettings,
    PlatformPaymentRouting,
    WithdrawalRequest,
    PrestadorCategory,
    ServiceRequestNotification,
    WebhookEvent,
    ServiceReview,
    ServiceDispute,
    ServiceMedia,
)

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

target_metadata = Base.metadata


def get_url():
    return settings.database_url_normalized


def run_migrations_offline() -> None:
    url = get_url()
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )
    with context.begin_transaction():
        context.run_migrations()


def run_migrations_online() -> None:
    configuration = config.get_section(config.config_ini_section) or {}
    configuration["sqlalchemy.url"] = get_url()
    connectable = engine_from_config(
        configuration,
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,
    )
    with connectable.connect() as connection:
        context.configure(connection=connection, target_metadata=target_metadata)
        with context.begin_transaction():
            context.run_migrations()


if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
