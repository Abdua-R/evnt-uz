"""
Event Like model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class EventLike(Base):
    """Event like model - tracks who liked which event"""

    __tablename__ = "event_likes"
    __table_args__ = (
        UniqueConstraint("event_id", "user_id", name="unique_event_user_like"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="likes")
    user = relationship("User", back_populates="likes")

    def __repr__(self):
        return f"<EventLike user={self.user_id} event={self.event_id}>"
