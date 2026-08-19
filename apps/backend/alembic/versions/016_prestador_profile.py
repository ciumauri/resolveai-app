"""Bio, raio e portfólio público do prestador (B13) + geo para matching.

Revision ID: 016_prestador_profile
Revises: 015_user_devices
Create Date: 2026-08-17
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "016_prestador_profile"
down_revision = "015_user_devices"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("users", sa.Column("bio", sa.Text(), nullable=True))
    op.add_column("users", sa.Column("service_radius_km", sa.Float(), nullable=True))
    op.add_column("users", sa.Column("base_lat", sa.Float(), nullable=True))
    op.add_column("users", sa.Column("base_lng", sa.Float(), nullable=True))
    op.add_column("users", sa.Column("portfolio_urls", sa.Text(), nullable=True))


def downgrade() -> None:
    op.drop_column("users", "portfolio_urls")
    op.drop_column("users", "base_lng")
    op.drop_column("users", "base_lat")
    op.drop_column("users", "service_radius_km")
    op.drop_column("users", "bio")
