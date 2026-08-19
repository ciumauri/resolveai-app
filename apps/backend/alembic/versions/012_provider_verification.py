"""KYC prestador — verification_status e dados de verificação."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "012_provider_verification"
down_revision = "011_service_media"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "verification_status",
            sa.String(length=32),
            nullable=False,
            server_default="APPROVED",
        ),
    )
    op.add_column("users", sa.Column("full_name", sa.String(length=200), nullable=True))
    op.add_column("users", sa.Column("cpf", sa.String(length=11), nullable=True))
    op.add_column("users", sa.Column("birth_date", sa.String(length=32), nullable=True))
    op.add_column(
        "users",
        sa.Column("verification_doc_front", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.add_column(
        "users",
        sa.Column("verification_doc_back", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.add_column(
        "users",
        sa.Column("verification_selfie", sa.Boolean(), nullable=False, server_default=sa.text("false")),
    )
    op.add_column("users", sa.Column("verification_submitted_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("verification_reviewed_at", sa.DateTime(timezone=True), nullable=True))
    op.add_column("users", sa.Column("verification_admin_notes", sa.String(length=2000), nullable=True))
    op.add_column("users", sa.Column("verification_reject_reason", sa.String(length=500), nullable=True))
    op.create_index("ix_users_verification_status", "users", ["verification_status"])
    op.create_index("ix_users_cpf", "users", ["cpf"])


def downgrade() -> None:
    op.drop_index("ix_users_cpf", table_name="users")
    op.drop_index("ix_users_verification_status", table_name="users")
    op.drop_column("users", "verification_reject_reason")
    op.drop_column("users", "verification_admin_notes")
    op.drop_column("users", "verification_reviewed_at")
    op.drop_column("users", "verification_submitted_at")
    op.drop_column("users", "verification_selfie")
    op.drop_column("users", "verification_doc_back")
    op.drop_column("users", "verification_doc_front")
    op.drop_column("users", "birth_date")
    op.drop_column("users", "cpf")
    op.drop_column("users", "full_name")
    op.drop_column("users", "verification_status")
