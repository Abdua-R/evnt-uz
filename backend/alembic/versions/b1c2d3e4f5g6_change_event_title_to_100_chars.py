"""change_event_title_to_100_chars

Revision ID: b1c2d3e4f5g6
Revises: a9b0c1d2e3f4
Create Date: 2026-01-31 14:00:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'b1c2d3e4f5g6'
down_revision: Union[str, None] = 'a9b0c1d2e3f4'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Change title column from VARCHAR(255) to VARCHAR(100)
    op.alter_column('events', 'title',
               existing_type=sa.VARCHAR(length=255),
               type_=sa.String(length=100),
               existing_nullable=False)


def downgrade() -> None:
    # Revert title column back to VARCHAR(255)
    op.alter_column('events', 'title',
               existing_type=sa.String(length=100),
               type_=sa.VARCHAR(length=255),
               existing_nullable=False)
