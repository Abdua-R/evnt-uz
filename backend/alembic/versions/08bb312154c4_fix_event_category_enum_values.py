"""fix_event_category_enum_values

Revision ID: 08bb312154c4
Revises: 2c08c6841cf0
Create Date: 2025-12-03 23:32:52.822918

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = '08bb312154c4'
down_revision: Union[str, None] = '2c08c6841cf0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Step 1: Add a temporary text column
    op.add_column('events', sa.Column('category_temp', sa.String(), nullable=True))

    # Step 2: Copy and convert existing category values to uppercase
    op.execute("""
        UPDATE events
        SET category_temp = UPPER(category::text)
    """)

    # Step 3: Drop the old category column
    op.drop_index('ix_events_category', table_name='events')
    op.drop_column('events', 'category')

    # Step 4: Drop and recreate the enum type with uppercase values
    op.execute("DROP TYPE eventcategory")
    op.execute("""
        CREATE TYPE eventcategory AS ENUM (
            'TECHNOLOGY',
            'BUSINESS',
            'GAMING',
            'INNOVATION',
            'SPORTS',
            'ART',
            'OTHER'
        )
    """)

    # Step 5: Add category column back with new enum type
    op.add_column('events', sa.Column('category', sa.Enum('TECHNOLOGY', 'BUSINESS', 'GAMING', 'INNOVATION', 'SPORTS', 'ART', 'OTHER', name='eventcategory'), nullable=True))

    # Step 6: Copy data from temp column to new category column
    op.execute("""
        UPDATE events
        SET category = category_temp::eventcategory
    """)

    # Step 7: Make category NOT NULL and set default
    op.alter_column('events', 'category', nullable=False, server_default='TECHNOLOGY')

    # Step 8: Drop temp column
    op.drop_column('events', 'category_temp')

    # Step 9: Recreate index
    op.create_index(op.f('ix_events_category'), 'events', ['category'], unique=False)


def downgrade() -> None:
    # Reverse the process
    op.add_column('events', sa.Column('category_temp', sa.String(), nullable=True))

    # Convert uppercase back to mixed case
    op.execute("""
        UPDATE events
        SET category_temp = CASE category::text
            WHEN 'TECHNOLOGY' THEN 'Technology'
            WHEN 'BUSINESS' THEN 'Business'
            WHEN 'GAMING' THEN 'Gaming'
            WHEN 'INNOVATION' THEN 'Innovation'
            WHEN 'SPORTS' THEN 'Sports'
            WHEN 'ART' THEN 'Art'
            WHEN 'OTHER' THEN 'Other'
        END
    """)

    op.drop_index('ix_events_category', table_name='events')
    op.drop_column('events', 'category')

    op.execute("DROP TYPE eventcategory")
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

    op.add_column('events', sa.Column('category', sa.Enum('Technology', 'Business', 'Gaming', 'Innovation', 'Sports', 'Art', 'Other', name='eventcategory'), nullable=True))

    op.execute("""
        UPDATE events
        SET category = category_temp::eventcategory
    """)

    op.alter_column('events', 'category', nullable=False, server_default='Technology')
    op.drop_column('events', 'category_temp')
    op.create_index(op.f('ix_events_category'), 'events', ['category'], unique=False)
