"""add_student_fields_to_users

Revision ID: g3h4i5j6k7l8
Revises: f2g3h4i5j6k7
Create Date: 2026-01-15

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'g3h4i5j6k7l8'
down_revision: Union[str, None] = 'f2g3h4i5j6k7'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add student-specific columns
    op.add_column('users', sa.Column('year_of_study', sa.String(50), nullable=True))
    op.add_column('users', sa.Column('gpa', sa.String(10), nullable=True))


def downgrade() -> None:
    # Remove student-specific columns
    op.drop_column('users', 'gpa')
    op.drop_column('users', 'year_of_study')
