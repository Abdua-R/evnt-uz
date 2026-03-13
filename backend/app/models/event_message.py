"""
Event Message model
For organizers to send updates/messages to registrants
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, ForeignKey, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum
from app.db.base import Base


class MessageTarget(str, enum.Enum):
    """Target audience for the message"""
    ALL = "all"  # All registrants
    REGISTERED = "registered"  # Only confirmed registrants
    PENDING = "pending"  # Only pending approval
    ATTENDED = "attended"  # Only those who checked in


class EventMessage(Base):
    """
    Message sent by event organizer to registrants.
    """

    __tablename__ = "event_messages"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    sender_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Message content
    subject = Column(String(200), nullable=False)
    body = Column(Text, nullable=False)

    # Target audience
    target = Column(Enum(MessageTarget), default=MessageTarget.ALL, nullable=False)

    # Delivery stats
    recipients_count = Column(String(10), default="0", nullable=False)  # Number of recipients

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="messages")
    sender = relationship("User")

    def __repr__(self):
        return f"<EventMessage {self.subject[:30]}...>"
