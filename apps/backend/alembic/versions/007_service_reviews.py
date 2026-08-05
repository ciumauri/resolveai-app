"""Service reviews table."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "007_service_reviews"
down_revision = "006_escrow_hold_repair"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "service_reviews",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("service_order_id", sa.UUID(), nullable=False),
        sa.Column("request_id", sa.UUID(), nullable=False),
        sa.Column("reviewer_id", sa.UUID(), nullable=False),
        sa.Column("reviewed_user_id", sa.UUID(), nullable=False),
        sa.Column("rating", sa.Integer(), nullable=False),
        sa.Column("comment", sa.Text(), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.ForeignKeyConstraint(["service_order_id"], ["service_orders.id"]),
        sa.ForeignKeyConstraint(["request_id"], ["service_requests.id"]),
        sa.ForeignKeyConstraint(["reviewer_id"], ["users.id"]),
        sa.ForeignKeyConstraint(["reviewed_user_id"], ["users.id"]),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("service_order_id", "reviewer_id", name="uq_service_review_order_reviewer"),
    )
    op.create_index("ix_service_reviews_service_order_id", "service_reviews", ["service_order_id"])
    op.create_index("ix_service_reviews_request_id", "service_reviews", ["request_id"])
    op.create_index("ix_service_reviews_reviewer_id", "service_reviews", ["reviewer_id"])
    op.create_index("ix_service_reviews_reviewed_user_id", "service_reviews", ["reviewed_user_id"])


def downgrade() -> None:
    op.drop_index("ix_service_reviews_reviewed_user_id", table_name="service_reviews")
    op.drop_index("ix_service_reviews_reviewer_id", table_name="service_reviews")
    op.drop_index("ix_service_reviews_request_id", table_name="service_reviews")
    op.drop_index("ix_service_reviews_service_order_id", table_name="service_reviews")
    op.drop_table("service_reviews")
