"""add_verification_status_to_users

Revision ID: f2g3h4i5j6k7
Revises: e61339fd15a9
Create Date: 2026-01-14

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects.postgresql import UUID

# revision identifiers, used by Alembic.
revision: str = 'f2g3h4i5j6k7'
down_revision: Union[str, None] = 'e61339fd15a9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add verification_status column with default 'verified' for existing users
    op.add_column('users', sa.Column('verification_status', sa.String(20), nullable=False, server_default='verified'))

    # Add verified_by_id foreign key (nullable)
    op.add_column('users', sa.Column('verified_by_id', UUID(as_uuid=True), nullable=True))
    op.create_foreign_key(
        'fk_users_verified_by',
        'users', 'users',
        ['verified_by_id'], ['id'],
        ondelete='SET NULL'
    )

    # Add verified_at timestamp (nullable)
    op.add_column('users', sa.Column('verified_at', sa.DateTime(), nullable=True))


def downgrade() -> None:
    # Remove foreign key constraint first
    op.drop_constraint('fk_users_verified_by', 'users', type_='foreignkey')

    # Remove columns
    op.drop_column('users', 'verified_at')
    op.drop_column('users', 'verified_by_id')
    op.drop_column('users', 'verification_status')
