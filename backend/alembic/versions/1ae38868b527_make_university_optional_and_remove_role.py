"""make_university_optional_and_remove_role

Revision ID: 1ae38868b527
Revises: 6c39f9547c9f
Create Date: 2025-11-13 22:55:10.421879

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '1ae38868b527'
down_revision: Union[str, None] = '6c39f9547c9f'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Make university_id nullable
    op.alter_column('users', 'university_id',
                    existing_type=sa.UUID(),
                    nullable=True)

    # Drop the role column
    op.drop_column('users', 'role')

    # Drop the UserRole enum type
    op.execute('DROP TYPE IF EXISTS userrole')

    # Add unique constraint on email
    op.create_unique_constraint('unique_user_email', 'users', ['email'])


def downgrade() -> None:
    # Drop unique constraint on email
    op.drop_constraint('unique_user_email', 'users', type_='unique')

    # Recreate the UserRole enum type
    op.execute("CREATE TYPE userrole AS ENUM ('STUDENT', 'PROFESSOR', 'STAFF', 'ORGANIZER')")

    # Add role column back (with default value for existing records)
    op.add_column('users', sa.Column('role',
                                      sa.Enum('STUDENT', 'PROFESSOR', 'STAFF', 'ORGANIZER', name='userrole'),
                                      nullable=False,
                                      server_default='STUDENT'))

    # Make university_id not nullable (requires all users to have a university)
    # Note: This will fail if there are users without university_id
    op.alter_column('users', 'university_id',
                    existing_type=sa.UUID(),
                    nullable=False)
