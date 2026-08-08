"""Agendamento do job — scheduled_at no pedido pago."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "013_service_order_scheduled_at"
down_revision = "012_provider_verification"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "service_orders",
        sa.Column("scheduled_at", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("service_orders", "scheduled_at")
