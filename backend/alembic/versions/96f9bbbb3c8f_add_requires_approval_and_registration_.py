"""add_requires_approval_and_registration_statuses

Revision ID: 96f9bbbb3c8f
Revises: b1c2d3e4f5g6
Create Date: 2026-01-31 19:17:45.862717

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = '96f9bbbb3c8f'
down_revision: Union[str, None] = 'b1c2d3e4f5g6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add requires_approval column to events
    op.add_column('events', sa.Column('requires_approval', sa.Boolean(), nullable=False, server_default='false'))

    # Add PENDING and REJECTED to registrationstatus enum
    op.execute("ALTER TYPE registrationstatus ADD VALUE IF NOT EXISTS 'PENDING'")
    op.execute("ALTER TYPE registrationstatus ADD VALUE IF NOT EXISTS 'REJECTED'")


def downgrade() -> None:
    # Remove requires_approval column
    op.drop_column('events', 'requires_approval')
    # Note: PostgreSQL doesn't support removing enum values easily
