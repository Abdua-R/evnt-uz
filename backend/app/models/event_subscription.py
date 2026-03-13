"""
Event Subscription model
Allows users to subscribe to event notifications without registering
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, UniqueConstraint, Boolean, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum
from app.db.base import Base


class SubscriptionType(str, enum.Enum):
    """Types of event subscriptions"""
    SPOT_OPEN = "spot_open"  # Notify when spots open up
    EVENT_START = "event_start"  # Notify before event starts
    EVENT_UPDATE = "event_update"  # Notify on event updates


class EventSubscription(Base):
    """
    Event subscription model - tracks users who want notifications about an event
    without being registered for it.
    """

    __tablename__ = "event_subscriptions"
    __table_args__ = (
        UniqueConstraint("event_id", "user_id", name="unique_event_user_subscription"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Subscription preferences
    notify_spot_open = Column(Boolean, default=True, nullable=False)  # Notify when spots become available
    notify_event_start = Column(Boolean, default=True, nullable=False)  # Reminder before event starts
    notify_event_update = Column(Boolean, default=True, nullable=False)  # Notify on event changes

    # Timestamps
    subscribed_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    unsubscribed_at = Column(DateTime, nullable=True)

    # Relationships
    event = relationship("Event", back_populates="subscriptions")
    user = relationship("User", back_populates="event_subscriptions")

    def __repr__(self):
        return f"<EventSubscription user={self.user_id} event={self.event_id}>"
