"""Add host fields to users

Revision ID: a1b2c3d4e5f7
Revises: f1a2b3c4d5e6
Create Date: 2025-01-11

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'a1b2c3d4e5f7'
down_revision: Union[str, None] = 'f1a2b3c4d5e6'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add user_type column with default 'user'
    op.add_column('users', sa.Column('user_type', sa.String(20), nullable=False, server_default='user'))

    # Add host-specific columns
    op.add_column('users', sa.Column('company_name', sa.String(255), nullable=True))
    op.add_column('users', sa.Column('company_logo', sa.Text(), nullable=True))
    op.add_column('users', sa.Column('company_description', sa.Text(), nullable=True))


def downgrade() -> None:
    # Remove host-specific columns
    op.drop_column('users', 'company_description')
    op.drop_column('users', 'company_logo')
    op.drop_column('users', 'company_name')
    op.drop_column('users', 'user_type')
