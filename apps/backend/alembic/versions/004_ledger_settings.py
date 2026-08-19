"""Ledger fee percents editable from admin Gateways."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "004_ledger_settings"
down_revision = "003_webhook_events"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.create_table(
        "platform_ledger_settings",
        sa.Column("id", sa.Integer(), nullable=False),
        sa.Column("platform_fee_percent", sa.Numeric(5, 2), nullable=False, server_default="10"),
        sa.Column("referral_fee_percent", sa.Numeric(5, 2), nullable=False, server_default="10"),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.PrimaryKeyConstraint("id"),
    )
    op.execute(
        sa.text(
            "INSERT INTO platform_ledger_settings (id, platform_fee_percent, referral_fee_percent) "
            "VALUES (1, 10, 10)"
        )
    )


def downgrade() -> None:
    op.drop_table("platform_ledger_settings")
