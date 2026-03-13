"""Add report_received and new_report to notificationtype enum

Revision ID: a1b2c3d4e5f6
Revises: f3a1b2c3d4e5
Create Date: 2026-03-03

"""
from alembic import op

# revision identifiers
revision = "a1b2c3d4e5f6"
down_revision = "f3a1b2c3d4e5"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.execute("ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'report_received'")
    op.execute("ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'new_report'")
    op.execute("ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'REPORT_RECEIVED'")
    op.execute("ALTER TYPE notificationtype ADD VALUE IF NOT EXISTS 'NEW_REPORT'")


def downgrade() -> None:
    # PostgreSQL does not support removing enum values
    pass
