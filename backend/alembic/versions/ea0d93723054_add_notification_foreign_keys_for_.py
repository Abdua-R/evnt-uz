"""add_notification_foreign_keys_for_comments_and_connections

Revision ID: ea0d93723054
Revises: 4ef67960c827
Create Date: 2026-02-23 15:38:42.362185

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa
from sqlalchemy.dialects import postgresql


# revision identifiers, used by Alembic.
revision: str = 'ea0d93723054'
down_revision: Union[str, None] = '4ef67960c827'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Add related_comment_id column
    op.add_column('notifications',
        sa.Column('related_comment_id', postgresql.UUID(as_uuid=True), nullable=True)
    )

    # Add related_connection_id column
    op.add_column('notifications',
        sa.Column('related_connection_id', postgresql.UUID(as_uuid=True), nullable=True)
    )

    # Create indexes for better query performance
    op.create_index(
        'ix_notifications_related_comment_id',
        'notifications',
        ['related_comment_id'],
        unique=False
    )
    op.create_index(
        'ix_notifications_related_connection_id',
        'notifications',
        ['related_connection_id'],
        unique=False
    )

    # Add foreign key constraints with CASCADE delete
    op.create_foreign_key(
        'fk_notifications_related_comment_id',
        'notifications',
        'comments',
        ['related_comment_id'],
        ['id'],
        ondelete='CASCADE'
    )
    op.create_foreign_key(
        'fk_notifications_related_connection_id',
        'notifications',
        'connections',
        ['related_connection_id'],
        ['id'],
        ondelete='CASCADE'
    )


def downgrade() -> None:
    # Drop foreign key constraints
    op.drop_constraint('fk_notifications_related_connection_id', 'notifications', type_='foreignkey')
    op.drop_constraint('fk_notifications_related_comment_id', 'notifications', type_='foreignkey')

    # Drop indexes
    op.drop_index('ix_notifications_related_connection_id', table_name='notifications')
    op.drop_index('ix_notifications_related_comment_id', table_name='notifications')

    # Drop columns
    op.drop_column('notifications', 'related_connection_id')
    op.drop_column('notifications', 'related_comment_id')
