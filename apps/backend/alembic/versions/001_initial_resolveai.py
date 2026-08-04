"""initial_resolveai_schema

Revision ID: 001_initial_resolveai
Revises:
Create Date: 2026-07-30
"""

from __future__ import annotations

from typing import Sequence, Union

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "001_initial_resolveai"
down_revision: Union[str, None] = None
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None

UUID = postgresql.UUID(as_uuid=True)


def upgrade() -> None:
    op.create_table(
        "cities",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("slug", sa.String(80), nullable=False),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_cities_slug", "cities", ["slug"], unique=True)

    op.create_table(
        "service_categories",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("slug", sa.String(80), nullable=False),
        sa.Column("name", sa.String(120), nullable=False),
        sa.Column("description", sa.Text(), nullable=True),
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_service_categories_slug", "service_categories", ["slug"], unique=True)

    op.execute("DO $$ BEGIN CREATE TYPE userrole AS ENUM ('CONTRATANTE','PRESTADOR','GERENTE','ADMIN'); EXCEPTION WHEN duplicate_object THEN NULL; END $$")
    op.execute("DO $$ BEGIN CREATE TYPE userplan AS ENUM ('FREE','PRO','PRO_PLUS','ENTERPRISE'); EXCEPTION WHEN duplicate_object THEN NULL; END $$")
    op.execute("DO $$ BEGIN CREATE TYPE transactiontype AS ENUM ('CREDIT','DEBIT'); EXCEPTION WHEN duplicate_object THEN NULL; END $$")

    userrole = postgresql.ENUM(
        "CONTRATANTE", "PRESTADOR", "GERENTE", "ADMIN", name="userrole", create_type=False
    )
    userplan = postgresql.ENUM(
        "FREE", "PRO", "PRO_PLUS", "ENTERPRISE", name="userplan", create_type=False
    )
    transactiontype = postgresql.ENUM("CREDIT", "DEBIT", name="transactiontype", create_type=False)

    op.create_table(
        "users",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("email", sa.String(), nullable=False),
        sa.Column("password_hash", sa.String(), nullable=False),
        sa.Column("role", userrole, nullable=False),
        sa.Column("plan", userplan, nullable=False),
        sa.Column("slug", sa.String(), nullable=True),
        sa.Column("is_blocked", sa.Boolean(), nullable=False, server_default=sa.text("false")),
        sa.Column("block_reason", sa.String(500), nullable=True),
        sa.Column("city_id", UUID, sa.ForeignKey("cities.id"), nullable=True),
        sa.Column("referred_by_user_id", UUID, sa.ForeignKey("users.id"), nullable=True),
        sa.Column("google_access_token", sa.String(), nullable=True),
        sa.Column("google_refresh_token", sa.String(), nullable=True),
        sa.Column("google_token_expires_at", sa.DateTime(timezone=True), nullable=True),
        sa.Column("payout_pix_key", sa.String(255), nullable=True),
        sa.Column("payout_pix_key_type", sa.String(32), nullable=True),
        sa.Column("payout_account_holder", sa.String(200), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("deleted_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_users_email", "users", ["email"], unique=True)
    op.create_index("ix_users_slug", "users", ["slug"], unique=True)
    op.create_index("ix_users_city_id", "users", ["city_id"])

    op.create_table(
        "referral_codes",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("user_id", UUID, sa.ForeignKey("users.id"), nullable=False, unique=True),
        sa.Column("code", sa.String(32), nullable=False),
        sa.Column("active", sa.Boolean(), nullable=False, server_default=sa.text("true")),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_referral_codes_code", "referral_codes", ["code"], unique=True)

    op.create_table(
        "service_requests",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("contratante_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("city_id", UUID, sa.ForeignKey("cities.id"), nullable=False),
        sa.Column("category_id", UUID, sa.ForeignKey("service_categories.id"), nullable=False),
        sa.Column("address_text", sa.String(500), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("status", sa.String(32), nullable=False, server_default="OPEN"),
        sa.Column("accepted_quote_id", UUID, nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_service_requests_contratante_id", "service_requests", ["contratante_id"])
    op.create_index("ix_service_requests_city_id", "service_requests", ["city_id"])
    op.create_index("ix_service_requests_category_id", "service_requests", ["category_id"])
    op.create_index("ix_service_requests_status", "service_requests", ["status"])

    op.create_table(
        "service_quotes",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("request_id", UUID, sa.ForeignKey("service_requests.id"), nullable=False),
        sa.Column("prestador_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("message", sa.Text(), nullable=True),
        sa.Column("status", sa.String(32), nullable=False, server_default="PENDING"),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )
    op.create_index("ix_service_quotes_request_id", "service_quotes", ["request_id"])
    op.create_index("ix_service_quotes_prestador_id", "service_quotes", ["prestador_id"])
    op.create_index("ix_service_quotes_status", "service_quotes", ["status"])

    op.create_table(
        "service_orders",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("request_id", UUID, sa.ForeignKey("service_requests.id"), nullable=False),
        sa.Column("quote_id", UUID, sa.ForeignKey("service_quotes.id"), nullable=False),
        sa.Column("contratante_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("prestador_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("referred_by_user_id", UUID, sa.ForeignKey("users.id"), nullable=True),
        sa.Column("gross_amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("platform_fee", sa.Numeric(12, 2), nullable=False),
        sa.Column("referral_fee", sa.Numeric(12, 2), nullable=False),
        sa.Column("provider_net", sa.Numeric(12, 2), nullable=False),
        sa.Column("payment_status", sa.String(32), nullable=False, server_default="PENDING"),
        sa.Column("psp_provider", sa.String(32), nullable=True),
        sa.Column("psp_payment_id", sa.String(128), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("paid_at", sa.DateTime(timezone=True), nullable=True),
    )
    op.create_index("ix_service_orders_request_id", "service_orders", ["request_id"])
    op.create_index("ix_service_orders_contratante_id", "service_orders", ["contratante_id"])
    op.create_index("ix_service_orders_prestador_id", "service_orders", ["prestador_id"])
    op.create_index("ix_service_orders_payment_status", "service_orders", ["payment_status"])
    op.create_index("ix_service_orders_psp_payment_id", "service_orders", ["psp_payment_id"])

    op.create_table(
        "wallets",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("owner_id", UUID, sa.ForeignKey("users.id"), nullable=False, unique=True),
        sa.Column("balance_available", sa.Numeric(12, 2), nullable=False, server_default="0"),
        sa.Column("balance_pending", sa.Numeric(12, 2), nullable=False, server_default="0"),
    )

    op.create_table(
        "wallet_transactions",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("wallet_id", UUID, sa.ForeignKey("wallets.id"), nullable=False),
        sa.Column("amount", sa.Numeric(12, 2), nullable=False),
        sa.Column("type", transactiontype, nullable=False),
        sa.Column("reason", sa.String(64), nullable=True),
        sa.Column("reference_id", UUID, nullable=True),
        sa.Column("service_order_id", UUID, sa.ForeignKey("service_orders.id"), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    op.create_table(
        "withdrawal_requests",
        sa.Column("id", UUID, primary_key=True),
        sa.Column("user_id", UUID, sa.ForeignKey("users.id"), nullable=False),
        sa.Column("amount_brl", sa.Numeric(12, 2), nullable=False),
        sa.Column("pix_key_snapshot", sa.String(255), nullable=False),
        sa.Column("pix_key_type_snapshot", sa.String(32), nullable=True),
        sa.Column("account_holder_snapshot", sa.String(200), nullable=True),
        sa.Column("status", sa.String(20), nullable=False, server_default="PENDING"),
        sa.Column("admin_notes", sa.String(500), nullable=True),
        sa.Column("created_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
        sa.Column("processed_at", sa.DateTime(timezone=True), nullable=True),
    )

    op.create_table(
        "platform_stripe_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("stripe_mode", sa.String(8), nullable=False, server_default="test"),
        sa.Column("stripe_live_publishable_key", sa.Text(), nullable=True),
        sa.Column("stripe_live_secret_encrypted", sa.Text(), nullable=True),
        sa.Column("stripe_live_webhook_secret_encrypted", sa.Text(), nullable=True),
        sa.Column("stripe_test_publishable_key", sa.Text(), nullable=True),
        sa.Column("stripe_test_secret_encrypted", sa.Text(), nullable=True),
        sa.Column("stripe_test_webhook_secret_encrypted", sa.Text(), nullable=True),
        sa.Column("commission_tiers_json", sa.Text(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    op.create_table(
        "platform_mercado_pago_settings",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("mp_mode", sa.String(12), nullable=False, server_default="test"),
        sa.Column("production_public_key", sa.Text(), nullable=True),
        sa.Column("production_access_token_encrypted", sa.Text(), nullable=True),
        sa.Column("production_webhook_secret_encrypted", sa.Text(), nullable=True),
        sa.Column("test_public_key", sa.Text(), nullable=True),
        sa.Column("test_access_token_encrypted", sa.Text(), nullable=True),
        sa.Column("test_webhook_secret_encrypted", sa.Text(), nullable=True),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    op.create_table(
        "platform_payment_routing",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("pix_provider", sa.String(20), nullable=False, server_default="mercado_pago"),
        sa.Column("card_provider", sa.String(20), nullable=False, server_default="stripe"),
        sa.Column("updated_at", sa.DateTime(timezone=True), server_default=sa.text("now()"), nullable=False),
    )

    # Seed Foz + categorias
    op.execute(
        """
        INSERT INTO cities (id, slug, name, active)
        VALUES ('11111111-1111-1111-1111-111111111111', 'foz-do-iguacu', 'Foz do Iguaçu', true)
        ON CONFLICT DO NOTHING
        """
    )
    cats = [
        ("22222222-2222-2222-2222-222222222201", "hidraulica", "Hidráulica", "Encanamento, vazamentos, torneiras"),
        ("22222222-2222-2222-2222-222222222202", "eletrica", "Elétrica", "Instalações e reparos elétricos"),
        ("22222222-2222-2222-2222-222222222203", "pintura", "Pintura", "Pintura residencial e comercial"),
        ("22222222-2222-2222-2222-222222222204", "pedreiro", "Pedreiro", "Alvenaria e reformas"),
        ("22222222-2222-2222-2222-222222222205", "montagem", "Montagem", "Montagem de móveis e equipamentos"),
        ("22222222-2222-2222-2222-222222222206", "climatizacao", "Climatização", "Ar-condicionado e ventilação"),
    ]
    for cid, slug, name, desc in cats:
        op.execute(
            sa.text(
                "INSERT INTO service_categories (id, slug, name, description, active) "
                "VALUES (:id, :slug, :name, :description, true) ON CONFLICT DO NOTHING"
            ).bindparams(id=cid, slug=slug, name=name, description=desc)
        )


def downgrade() -> None:
    for table in (
        "platform_payment_routing",
        "platform_mercado_pago_settings",
        "platform_stripe_settings",
        "withdrawal_requests",
        "wallet_transactions",
        "wallets",
        "service_orders",
        "service_quotes",
        "service_requests",
        "referral_codes",
        "users",
        "service_categories",
        "cities",
    ):
        op.drop_table(table)
    op.execute("DROP TYPE IF EXISTS transactiontype")
    op.execute("DROP TYPE IF EXISTS userplan")
    op.execute("DROP TYPE IF EXISTS userrole")
