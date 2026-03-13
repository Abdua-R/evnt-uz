"""add location to user_sessions

Revision ID: 4ef67960c827
Revises: de2c6b5128c3
Create Date: 2026-02-16 19:08:01.906916

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '4ef67960c827'
down_revision: Union[str, None] = 'de2c6b5128c3'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('user_sessions', sa.Column('location', sa.String(length=255), nullable=True))


def downgrade() -> None:
    op.drop_column('user_sessions', 'location')
