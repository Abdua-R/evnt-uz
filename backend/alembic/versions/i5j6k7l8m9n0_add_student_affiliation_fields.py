"""add_student_affiliation_fields

Revision ID: i5j6k7l8m9n0
Revises: h4i5j6k7l8m9
Create Date: 2026-01-15

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa

# revision identifiers, used by Alembic.
revision: str = 'i5j6k7l8m9n0'
down_revision: Union[str, None] = 'h4i5j6k7l8m9'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add student affiliation fields
    op.add_column('users', sa.Column('university_email', sa.String(255), nullable=True))
    op.add_column('users', sa.Column('affiliation_requested_at', sa.DateTime(), nullable=True))


def downgrade() -> None:
    op.drop_column('users', 'affiliation_requested_at')
    op.drop_column('users', 'university_email')
