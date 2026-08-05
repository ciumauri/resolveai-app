"""City manager + dual referral fees (10% or 5%+5%)."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "008_city_manager_referral_split"
down_revision = "007_service_reviews"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column(
        "cities",
        sa.Column("manager_user_id", sa.UUID(), nullable=True),
    )
    op.create_foreign_key(
        "fk_cities_manager_user_id",
        "cities",
        "users",
        ["manager_user_id"],
        ["id"],
    )
    op.create_index("ix_cities_manager_user_id", "cities", ["manager_user_id"])

    op.add_column(
        "service_orders",
        sa.Column("city_manager_user_id", sa.UUID(), nullable=True),
    )
    op.add_column(
        "service_orders",
        sa.Column("manager_fee", sa.Numeric(12, 2), nullable=False, server_default="0"),
    )
    op.add_column(
        "service_orders",
        sa.Column("referrer_fee", sa.Numeric(12, 2), nullable=False, server_default="0"),
    )
    op.create_foreign_key(
        "fk_service_orders_city_manager_user_id",
        "service_orders",
        "users",
        ["city_manager_user_id"],
        ["id"],
    )
    op.create_index("ix_service_orders_city_manager_user_id", "service_orders", ["city_manager_user_id"])

    # Backfill: legado com referred_by → manager_fee = referral_fee (tudo para o indicador)
    op.execute(
        """
        UPDATE service_orders
        SET manager_fee = referral_fee,
            referrer_fee = 0,
            city_manager_user_id = referred_by_user_id
        WHERE referred_by_user_id IS NOT NULL
        """
    )


def downgrade() -> None:
    op.drop_index("ix_service_orders_city_manager_user_id", table_name="service_orders")
    op.drop_constraint("fk_service_orders_city_manager_user_id", "service_orders", type_="foreignkey")
    op.drop_column("service_orders", "referrer_fee")
    op.drop_column("service_orders", "manager_fee")
    op.drop_column("service_orders", "city_manager_user_id")

    op.drop_index("ix_cities_manager_user_id", table_name="cities")
    op.drop_constraint("fk_cities_manager_user_id", "cities", type_="foreignkey")
    op.drop_column("cities", "manager_user_id")
