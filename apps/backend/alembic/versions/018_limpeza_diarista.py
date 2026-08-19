"""Categoria Diarista / limpeza no catálogo.

Revision ID: 018_limpeza_diarista
Revises: 017_kyc_doc_urls
Create Date: 2026-08-18
"""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "018_limpeza_diarista"
down_revision = "017_kyc_doc_urls"
branch_labels = None
depends_on = None

LIMPEZA_ID = "22222222-2222-2222-2222-222222222207"


def upgrade() -> None:
    op.execute(
        sa.text(
            "INSERT INTO service_categories (id, slug, name, description, active) "
            "VALUES (:id, :slug, :name, :description, true) ON CONFLICT DO NOTHING"
        ).bindparams(
            id=LIMPEZA_ID,
            slug="limpeza",
            name="Diarista / limpeza",
            description="Faxina residencial e comercial, diarista",
        )
    )


def downgrade() -> None:
    op.execute(
        sa.text("DELETE FROM service_categories WHERE id = :id").bindparams(id=LIMPEZA_ID)
    )
