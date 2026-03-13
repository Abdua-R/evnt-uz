"""add_category_to_events

Revision ID: 2c08c6841cf0
Revises: 5e11c2d317fa
Create Date: 2025-12-03 17:39:00.000000

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '2c08c6841cf0'
down_revision: Union[str, None] = '5e11c2d317fa'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create EventCategory enum type with UPPERCASE names (to match Python enum constant names)
    # But the VALUES are the mixed-case display names
    op.execute("""
        CREATE TYPE eventcategory AS ENUM (
            'Technology',
            'Business',
            'Gaming',
            'Innovation',
            'Sports',
            'Art',
            'Other'
        )
    """)

    # Add category column to events table with default value
    op.add_column('events', sa.Column('category', sa.Enum('Technology', 'Business', 'Gaming', 'Innovation', 'Sports', 'Art', 'Other', name='eventcategory'), nullable=False, server_default='Technology'))

    # Create index on category
    op.create_index(op.f('ix_events_category'), 'events', ['category'], unique=False)


def downgrade() -> None:
    # Drop index
    op.drop_index(op.f('ix_events_category'), table_name='events')

    # Drop column
    op.drop_column('events', 'category')

    # Drop enum type
    op.execute("DROP TYPE eventcategory")
