"""Move premature wallet credits into escrow for unpaid-complete jobs."""

from __future__ import annotations

import sqlalchemy as sa
from alembic import op

revision = "006_escrow_hold_repair"
down_revision = "005_must_change_password"
branch_labels = None
depends_on = None


def upgrade() -> None:
    """
    Pedidos PAID cujo request ainda não é DONE, mas que receberam
    PROVIDER_EARNING / REFERRAL_COMMISSION direto em available (ledger antigo),
    voltam o valor para balance_pending e renomeiam a razão para *_HOLD.
    """
    conn = op.get_bind()

    rows = conn.execute(
        sa.text(
            """
            SELECT so.id AS order_id,
                   so.prestador_id,
                   so.referred_by_user_id,
                   so.provider_net,
                   so.referral_fee,
                   sr.status AS req_status
            FROM service_orders so
            JOIN service_requests sr ON sr.id = so.request_id
            WHERE so.payment_status = 'PAID'
              AND sr.status <> 'DONE'
            """
        )
    ).mappings().all()

    for row in rows:
        order_id = row["order_id"]
        # Already on new hold model?
        hold = conn.execute(
            sa.text(
                """
                SELECT 1 FROM wallet_transactions
                WHERE service_order_id = :oid AND reason = 'PROVIDER_EARNING_HOLD'
                LIMIT 1
                """
            ),
            {"oid": order_id},
        ).first()
        if hold:
            continue

        earning = conn.execute(
            sa.text(
                """
                SELECT id, wallet_id, amount FROM wallet_transactions
                WHERE service_order_id = :oid AND reason = 'PROVIDER_EARNING'
                LIMIT 1
                """
            ),
            {"oid": order_id},
        ).mappings().first()
        if not earning:
            continue

        amount = earning["amount"]
        wallet_id = earning["wallet_id"]
        conn.execute(
            sa.text(
                """
                UPDATE wallets
                SET balance_available = GREATEST(0, balance_available - :amt),
                    balance_pending = balance_pending + :amt
                WHERE id = :wid
                """
            ),
            {"amt": amount, "wid": wallet_id},
        )
        conn.execute(
            sa.text(
                """
                UPDATE wallet_transactions
                SET reason = 'PROVIDER_EARNING_HOLD'
                WHERE id = :tid
                """
            ),
            {"tid": earning["id"]},
        )

        ref = conn.execute(
            sa.text(
                """
                SELECT id, wallet_id, amount FROM wallet_transactions
                WHERE service_order_id = :oid AND reason = 'REFERRAL_COMMISSION'
                LIMIT 1
                """
            ),
            {"oid": order_id},
        ).mappings().first()
        if ref:
            conn.execute(
                sa.text(
                    """
                    UPDATE wallets
                    SET balance_available = GREATEST(0, balance_available - :amt),
                        balance_pending = balance_pending + :amt
                    WHERE id = :wid
                    """
                ),
                {"amt": ref["amount"], "wid": ref["wallet_id"]},
            )
            conn.execute(
                sa.text(
                    """
                    UPDATE wallet_transactions
                    SET reason = 'REFERRAL_COMMISSION_HOLD'
                    WHERE id = :tid
                    """
                ),
                {"tid": ref["id"]},
            )


def downgrade() -> None:
    # Irreversível com segurança — saldos já refletiam o modelo antigo.
    pass
