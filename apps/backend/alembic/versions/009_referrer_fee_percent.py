"""Add referrer_fee_percent (prestador indicador) to ledger settings."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "009_referrer_fee_percent"
down_revision = "008_city_manager_referral_split"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "platform_ledger_settings",
        sa.Column(
            "referrer_fee_percent",
            sa.Numeric(5, 2),
            nullable=False,
            server_default="5.00",
        ),
    )


def downgrade() -> None:
    op.drop_column("platform_ledger_settings", "referrer_fee_percent")
