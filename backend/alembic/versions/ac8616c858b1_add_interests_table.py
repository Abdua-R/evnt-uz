"""add_interests_table

Revision ID: ac8616c858b1
Revises: e1778e2dd0a0
Create Date: 2026-01-05 21:18:12.666659

"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


# revision identifiers, used by Alembic.
revision: str = 'ac8616c858b1'
down_revision: Union[str, None] = 'e1778e2dd0a0'
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    # Create interests table
    op.create_table(
        'interests',
        sa.Column('id', sa.UUID(), nullable=False),
        sa.Column('name', sa.String(100), nullable=False),
        sa.Column('category', sa.String(50), nullable=True),
        sa.Column('created_at', sa.DateTime(), nullable=False, server_default=sa.text('now()')),
        sa.PrimaryKeyConstraint('id'),
        sa.UniqueConstraint('name')
    )
    op.create_index('ix_interests_name', 'interests', ['name'])
    op.create_index('ix_interests_category', 'interests', ['category'])

    # Insert popular interests
    from sqlalchemy import text
    op.execute(text("""
        INSERT INTO interests (id, name, category) VALUES
        -- Technology
        (gen_random_uuid(), 'Artificial Intelligence', 'Technology'),
        (gen_random_uuid(), 'Machine Learning', 'Technology'),
        (gen_random_uuid(), 'Web Development', 'Technology'),
        (gen_random_uuid(), 'Mobile Development', 'Technology'),
        (gen_random_uuid(), 'Cloud Computing', 'Technology'),
        (gen_random_uuid(), 'Cybersecurity', 'Technology'),
        (gen_random_uuid(), 'Blockchain', 'Technology'),
        (gen_random_uuid(), 'Data Science', 'Technology'),
        (gen_random_uuid(), 'DevOps', 'Technology'),
        (gen_random_uuid(), 'UI/UX Design', 'Technology'),
        (gen_random_uuid(), 'Game Development', 'Technology'),
        (gen_random_uuid(), 'IoT', 'Technology'),
        (gen_random_uuid(), 'Robotics', 'Technology'),
        (gen_random_uuid(), 'Virtual Reality', 'Technology'),
        (gen_random_uuid(), 'Augmented Reality', 'Technology'),

        -- Business
        (gen_random_uuid(), 'Entrepreneurship', 'Business'),
        (gen_random_uuid(), 'Startups', 'Business'),
        (gen_random_uuid(), 'Marketing', 'Business'),
        (gen_random_uuid(), 'Digital Marketing', 'Business'),
        (gen_random_uuid(), 'Sales', 'Business'),
        (gen_random_uuid(), 'Finance', 'Business'),
        (gen_random_uuid(), 'Investing', 'Business'),
        (gen_random_uuid(), 'Product Management', 'Business'),
        (gen_random_uuid(), 'Project Management', 'Business'),
        (gen_random_uuid(), 'Leadership', 'Business'),
        (gen_random_uuid(), 'E-commerce', 'Business'),
        (gen_random_uuid(), 'Business Strategy', 'Business'),

        -- Creative
        (gen_random_uuid(), 'Photography', 'Creative'),
        (gen_random_uuid(), 'Videography', 'Creative'),
        (gen_random_uuid(), 'Graphic Design', 'Creative'),
        (gen_random_uuid(), 'Music', 'Creative'),
        (gen_random_uuid(), 'Writing', 'Creative'),
        (gen_random_uuid(), 'Content Creation', 'Creative'),
        (gen_random_uuid(), 'Animation', 'Creative'),
        (gen_random_uuid(), '3D Modeling', 'Creative'),
        (gen_random_uuid(), 'Fashion Design', 'Creative'),
        (gen_random_uuid(), 'Interior Design', 'Creative'),
        (gen_random_uuid(), 'Architecture', 'Creative'),

        -- Science
        (gen_random_uuid(), 'Physics', 'Science'),
        (gen_random_uuid(), 'Chemistry', 'Science'),
        (gen_random_uuid(), 'Biology', 'Science'),
        (gen_random_uuid(), 'Astronomy', 'Science'),
        (gen_random_uuid(), 'Mathematics', 'Science'),
        (gen_random_uuid(), 'Environmental Science', 'Science'),
        (gen_random_uuid(), 'Neuroscience', 'Science'),
        (gen_random_uuid(), 'Genetics', 'Science'),

        -- Health & Fitness
        (gen_random_uuid(), 'Fitness', 'Health & Fitness'),
        (gen_random_uuid(), 'Yoga', 'Health & Fitness'),
        (gen_random_uuid(), 'Meditation', 'Health & Fitness'),
        (gen_random_uuid(), 'Nutrition', 'Health & Fitness'),
        (gen_random_uuid(), 'Mental Health', 'Health & Fitness'),
        (gen_random_uuid(), 'Wellness', 'Health & Fitness'),
        (gen_random_uuid(), 'Sports', 'Health & Fitness'),
        (gen_random_uuid(), 'Running', 'Health & Fitness'),
        (gen_random_uuid(), 'Cycling', 'Health & Fitness'),
        (gen_random_uuid(), 'Swimming', 'Health & Fitness'),

        -- Arts & Culture
        (gen_random_uuid(), 'Art', 'Arts & Culture'),
        (gen_random_uuid(), 'Theater', 'Arts & Culture'),
        (gen_random_uuid(), 'Dance', 'Arts & Culture'),
        (gen_random_uuid(), 'Film', 'Arts & Culture'),
        (gen_random_uuid(), 'Literature', 'Arts & Culture'),
        (gen_random_uuid(), 'Poetry', 'Arts & Culture'),
        (gen_random_uuid(), 'History', 'Arts & Culture'),
        (gen_random_uuid(), 'Philosophy', 'Arts & Culture'),
        (gen_random_uuid(), 'Museums', 'Arts & Culture'),

        -- Social Impact
        (gen_random_uuid(), 'Social Good', 'Social Impact'),
        (gen_random_uuid(), 'Sustainability', 'Social Impact'),
        (gen_random_uuid(), 'Climate Change', 'Social Impact'),
        (gen_random_uuid(), 'Volunteering', 'Social Impact'),
        (gen_random_uuid(), 'Non-Profit', 'Social Impact'),
        (gen_random_uuid(), 'Education', 'Social Impact'),
        (gen_random_uuid(), 'Community Building', 'Social Impact'),
        (gen_random_uuid(), 'Diversity & Inclusion', 'Social Impact'),

        -- Food & Travel
        (gen_random_uuid(), 'Cooking', 'Food & Travel'),
        (gen_random_uuid(), 'Baking', 'Food & Travel'),
        (gen_random_uuid(), 'Food & Beverage', 'Food & Travel'),
        (gen_random_uuid(), 'Travel', 'Food & Travel'),
        (gen_random_uuid(), 'Adventure', 'Food & Travel'),
        (gen_random_uuid(), 'Hiking', 'Food & Travel'),
        (gen_random_uuid(), 'Photography Travel', 'Food & Travel'),

        -- Gaming & Entertainment
        (gen_random_uuid(), 'Gaming', 'Gaming & Entertainment'),
        (gen_random_uuid(), 'Esports', 'Gaming & Entertainment'),
        (gen_random_uuid(), 'Board Games', 'Gaming & Entertainment'),
        (gen_random_uuid(), 'Streaming', 'Gaming & Entertainment'),
        (gen_random_uuid(), 'Podcasting', 'Gaming & Entertainment'),

        -- Languages & Communication
        (gen_random_uuid(), 'Language Learning', 'Languages & Communication'),
        (gen_random_uuid(), 'Public Speaking', 'Languages & Communication'),
        (gen_random_uuid(), 'Networking', 'Languages & Communication'),
        (gen_random_uuid(), 'Communication Skills', 'Languages & Communication')
    """))


def downgrade() -> None:
    op.drop_index('ix_interests_category', 'interests')
    op.drop_index('ix_interests_name', 'interests')
    op.drop_table('interests')
