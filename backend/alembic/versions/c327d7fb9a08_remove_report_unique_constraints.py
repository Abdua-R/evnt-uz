"""remove_report_unique_constraints

Revision ID: c327d7fb9a08
Revises: dfbce783135d
Create Date: 2026-02-16 00:49:41.665607

"""
from typing import Sequence, Union

from alembic import op


# revision identifiers, used by Alembic.
revision: str = 'c327d7fb9a08'
down_revision: Union[str, None] = 'dfbce783135d'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.drop_constraint('uq_report_event', 'reports', type_='unique')
    op.drop_constraint('uq_report_user', 'reports', type_='unique')


def downgrade() -> None:
    op.create_unique_constraint('uq_report_user', 'reports', ['reporter_id', 'report_type', 'reported_user_id'])
    op.create_unique_constraint('uq_report_event', 'reports', ['reporter_id', 'report_type', 'reported_event_id'])
