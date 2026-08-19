"""Fotos anexadas a solicitações / jobs."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "011_service_media"
down_revision = "010_service_disputes"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_media",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("uploaded_by_user_id", sa.UUID(), nullable=False),
        sa.Column("kind", sa.String(length=32), nullable=False),
        sa.Column("url", sa.String(length=1000), nullable=False),
        sa.Column("storage_key", sa.String(length=500), nullable=True),
        sa.Column("content_type", sa.String(length=120), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["request_id"], ["service_requests.id"]),
        sa.ForeignKeyConstraint(["uploaded_by_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index("ix_service_media_request_id", "service_media", ["request_id"])
    op.create_index("ix_service_media_kind", "service_media", ["kind"])


def downgrade() -> None:
    op.drop_index("ix_service_media_kind", table_name="service_media")
    op.drop_index("ix_service_media_request_id", table_name="service_media")
    op.drop_table("service_media")
