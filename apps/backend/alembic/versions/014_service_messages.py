"""Chat do pedido: mensagens entre contratante e prestador."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "014_service_messages"
down_revision = "013_service_order_scheduled_at"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_messages",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("prestador_id", sa.UUID(), nullable=False),
        sa.Column("sender_id", sa.UUID(), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column("read_at", sa.DateTime(timezone=True), nullable=True),
        sa.ForeignKeyConstraint(["request_id"], ["service_requests.id"]),
        sa.ForeignKeyConstraint(["prestador_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["sender_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        "ix_service_messages_thread", "service_messages", ["request_id", "prestador_id"]
    )
    op.create_index("ix_service_messages_sender_id", "service_messages", ["sender_id"])


def downgrade() -> None:
    op.drop_index("ix_service_messages_sender_id", table_name="service_messages")
    op.drop_index("ix_service_messages_thread", table_name="service_messages")
    op.drop_table("service_messages")
