"""KYC document URLs on users.

Revision ID: 017_kyc_doc_urls
Revises: 016_prestador_profile
Create Date: 2026-08-18
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "017_kyc_doc_urls"
down_revision = "016_prestador_profile"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("verification_doc_front_url", sa.String(length=1000), nullable=True))
    op.add_column("users", sa.Column("verification_doc_back_url", sa.String(length=1000), nullable=True))
    op.add_column("users", sa.Column("verification_selfie_url", sa.String(length=1000), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "verification_selfie_url")
    op.drop_column("users", "verification_doc_back_url")
    op.drop_column("users", "verification_doc_front_url")
