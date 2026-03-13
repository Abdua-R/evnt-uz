"""
User Block model for blocking other users
"""
from datetime import datetime
from uuid import uuid4

from sqlalchemy import Column, DateTime, ForeignKey, Index
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship

from app.db.base import Base


class UserBlock(Base):
    """
    Represents a user blocking another user.
    When user A blocks user B:
    - User B cannot view user A's profile
    - User B cannot send connection requests to user A
    - User B cannot see user A in search results
    """
    __tablename__ = "user_blocks"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid4, index=True)

    # The user who is blocking
    blocker_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    # The user being blocked
    blocked_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    blocker = relationship("User", foreign_keys=[blocker_id], backref="blocks_given")
    blocked = relationship("User", foreign_keys=[blocked_id], backref="blocks_received")

    # Indexes for efficient lookups
    __table_args__ = (
        Index('ix_user_blocks_blocker_id', 'blocker_id'),
        Index('ix_user_blocks_blocked_id', 'blocked_id'),
        Index('ix_user_blocks_unique', 'blocker_id', 'blocked_id', unique=True),
    )

    def __repr__(self):
        return f"<UserBlock {self.blocker_id} blocked {self.blocked_id}>"
