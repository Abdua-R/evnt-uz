"""Add terms acceptance fields to users

Revision ID: j6k7l8m9n0o1
Revises: 5d93ef54907c
Create Date: 2026-01-22 12:00:00.000000

"""
from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision = 'j6k7l8m9n0o1'
down_revision = '5d93ef54907c'
branch_labels = None
depends_on = None


def upgrade() -> None:
    # Add terms acceptance timestamps to users table
    op.add_column('users', sa.Column('terms_accepted_at', sa.DateTime(), nullable=True))
    op.add_column('users', sa.Column('privacy_accepted_at', sa.DateTime(), nullable=True))


def downgrade() -> None:
    # Remove terms acceptance columns
    op.drop_column('users', 'privacy_accepted_at')
    op.drop_column('users', 'terms_accepted_at')
