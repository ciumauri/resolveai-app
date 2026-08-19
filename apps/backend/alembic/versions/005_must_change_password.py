"""Force password change after admin temp reset."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "005_must_change_password"
down_revision = "004_ledger_settings"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "users",
        sa.Column(
            "must_change_password",
            sa.Boolean(),
            nullable=False,
            server_default=sa.text("false"),
        ),
    )


def downgrade() -> None:
    op.drop_column("users", "must_change_password")
