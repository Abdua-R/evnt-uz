"""add_pricing_fields_to_events

Revision ID: f1a2b3c4d5e6
Revises: ac8616c858b1
Create Date: 2026-01-08 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'f1a2b3c4d5e6'
down_revision: Union[str, None] = 'ac8616c858b1'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Prize Pool fields
    op.add_column('events', sa.Column('prize_pool_type', sa.String(10), nullable=False, server_default='free'))
    op.add_column('events', sa.Column('prize_pool_amount', sa.Numeric(precision=15, scale=2), nullable=True))
    op.add_column('events', sa.Column('prize_pool_currency', sa.String(10), nullable=True, server_default='$'))

    # Entry Fee / Ticket Pricing fields
    op.add_column('events', sa.Column('entry_type', sa.String(10), nullable=False, server_default='free'))
    op.add_column('events', sa.Column('ticket_pricing', sa.String(10), nullable=True, server_default='fixed'))
    op.add_column('events', sa.Column('entry_price', sa.Numeric(precision=15, scale=2), nullable=True))
    op.add_column('events', sa.Column('entry_currency', sa.String(10), nullable=True, server_default='$'))

    # Tiered ticket pricing as JSON
    op.add_column('events', sa.Column('ticket_tiers', postgresql.JSON(astext_type=sa.Text()), nullable=True))


def downgrade() -> None:
    # Remove ticket tiers JSON
    op.drop_column('events', 'ticket_tiers')

    # Remove Entry Fee fields
    op.drop_column('events', 'entry_currency')
    op.drop_column('events', 'entry_price')
    op.drop_column('events', 'ticket_pricing')
    op.drop_column('events', 'entry_type')

    # Remove Prize Pool fields
    op.drop_column('events', 'prize_pool_currency')
    op.drop_column('events', 'prize_pool_amount')
    op.drop_column('events', 'prize_pool_type')
