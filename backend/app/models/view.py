"""
Event View model - tracks unique views per user
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class EventView(Base):
    """Event view model - tracks who viewed which event (unique per user)"""

    __tablename__ = "event_views"
    __table_args__ = (
        UniqueConstraint("event_id", "user_id", name="unique_event_user_view"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="views_list")
    user = relationship("User", back_populates="views")

    def __repr__(self):
        return f"<EventView user={self.user_id} event={self.event_id}>"
