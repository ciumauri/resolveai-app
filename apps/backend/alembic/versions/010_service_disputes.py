"""Chamados: problemas abertos pelo cliente sobre pedidos pagos."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "010_service_disputes"
down_revision = "009_referrer_fee_percent"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_disputes",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("service_order_id", sa.UUID(), nullable=False),
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("opened_by_user_id", sa.UUID(), nullable=False),
        sa.Column("reason", sa.String(length=120), nullable=False),
        sa.Column("client_message", sa.Text(), nullable=True),
        sa.Column("provider_message", sa.Text(), nullable=True),
        sa.Column("held_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("status", sa.String(length=32), nullable=False),
        sa.Column("resolution", sa.String(length=32), nullable=True),
        sa.Column("admin_notes", sa.Text(), nullable=True),
        sa.Column("deadline_at", sa.DateTime(timezone=True), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("resolved_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["service_order_id"], ["service_orders.id"]),
        sa.ForeignKeyConstraint(["request_id"], ["service_requests.id"]),
        sa.ForeignKeyConstraint(["opened_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_service_disputes_service_order_id", "service_disputes", ["service_order_id"])
    op.create_index("ix_service_disputes_request_id", "service_disputes", ["request_id"])
    op.create_index("ix_service_disputes_status", "service_disputes", ["status"])


def downgrade() -> None:
    op.drop_index("ix_service_disputes_status", table_name="service_disputes")
    op.drop_index("ix_service_disputes_request_id", table_name="service_disputes")
    op.drop_index("ix_service_disputes_service_order_id", table_name="service_disputes")
    op.drop_table("service_disputes")
