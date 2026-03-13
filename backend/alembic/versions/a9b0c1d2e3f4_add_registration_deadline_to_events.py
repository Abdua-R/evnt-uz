"""add_registration_deadline_to_events

Revision ID: a9b0c1d2e3f4
Revises: 8562c06d6d53
Create Date: 2026-01-31 12:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a9b0c1d2e3f4'
down_revision: Union[str, None] = '8562c06d6d53'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add registration_deadline column (nullable, so existing events don't require it)
    op.add_column('events', sa.Column('registration_deadline', sa.DateTime(), nullable=True))
    # Create index for faster queries
    op.create_index(op.f('ix_events_registration_deadline'), 'events', ['registration_deadline'], unique=False)


def downgrade() -> None:
    op.drop_index(op.f('ix_events_registration_deadline'), table_name='events')
    op.drop_column('events', 'registration_deadline')
