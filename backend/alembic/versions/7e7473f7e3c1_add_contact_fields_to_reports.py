"""add contact fields to reports

Revision ID: 7e7473f7e3c1
Revises: a1b2c3d4e5f6
Create Date: 2026-03-07 23:37:40.995060

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '7e7473f7e3c1'
down_revision: Union[str, None] = 'a1b2c3d4e5f6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column('reports', sa.Column('subject', sa.String(length=200), nullable=True))
    op.add_column('reports', sa.Column('contact_name', sa.String(length=100), nullable=True))
    op.add_column('reports', sa.Column('contact_email', sa.String(length=200), nullable=True))
    op.alter_column('reports', 'reporter_id',
               existing_type=sa.UUID(),
               nullable=True)


def downgrade() -> None:
    op.alter_column('reports', 'reporter_id',
               existing_type=sa.UUID(),
               nullable=False)
    op.drop_column('reports', 'contact_email')
    op.drop_column('reports', 'contact_name')
    op.drop_column('reports', 'subject')
