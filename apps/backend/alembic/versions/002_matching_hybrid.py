"""matching hybrid fields

Revision ID: 002_matching_hybrid
Revises: 001_initial_resolveai
Create Date: 2026-08-03
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "002_matching_hybrid"
down_revision: Union[str, None] = "001_initial_resolveai"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

UUID = postgresql.UUID(as_uuid=True)


def upgrade() -> None:
    op.add_column("service_requests", sa.Column("title", sa.String(200), nullable=True))
    op.add_column("service_requests", sa.Column("neighborhood", sa.String(120), nullable=True))
    op.add_column(
        "service_requests",
        sa.Column("urgency", sa.String(32), nullable=False, server_default="FLEX"),
    )
    op.add_column("service_requests", sa.Column("lat", sa.Float(), nullable=True))
    op.add_column("service_requests", sa.Column("lng", sa.Float(), nullable=True))
    op.create_index("ix_service_requests_neighborhood", "service_requests", ["neighborhood"])
    op.create_index("ix_service_requests_urgency", "service_requests", ["urgency"])

    op.create_table(
        "prestador_categories",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("user_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("category_id", UUID, sa.ForeignKey("service_categories.id"), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("user_id", "category_id", name="uq_prestador_category"),
    )
    op.create_index("ix_prestador_categories_user_id", "prestador_categories", ["user_id"])
    op.create_index("ix_prestador_categories_category_id", "prestador_categories", ["category_id"])

    op.create_table(
        "service_request_notifications",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("request_id", UUID, sa.ForeignKey("service_requests.id"), nullable=False),
        sa.Column("prestador_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("notified_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.UniqueConstraint("request_id", "prestador_id", name="uq_request_prestador_notify"),
    )
    op.create_index(
        "ix_service_request_notifications_request_id",
        "service_request_notifications",
        ["request_id"],
    )
    op.create_index(
        "ix_service_request_notifications_prestador_id",
        "service_request_notifications",
        ["prestador_id"],
    )


def downgrade() -> None:
    op.drop_table("service_request_notifications")
    op.drop_table("prestador_categories")
    op.drop_index("ix_service_requests_urgency", table_name="service_requests")
    op.drop_index("ix_service_requests_neighborhood", table_name="service_requests")
    op.drop_column("service_requests", "lng")
    op.drop_column("service_requests", "lat")
    op.drop_column("service_requests", "urgency")
    op.drop_column("service_requests", "neighborhood")
    op.drop_column("service_requests", "title")
