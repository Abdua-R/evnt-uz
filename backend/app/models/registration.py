"""
Event Registration model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, DateTime, Enum, ForeignKey, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum
from app.db.base import Base


class RegistrationStatus(str, enum.Enum):
    """Registration status enum"""
    PENDING = "pending"  # Awaiting organizer approval (for events with requires_approval)
    REGISTERED = "registered"  # Confirmed registration
    CANCELLED = "cancelled"
    REJECTED = "rejected"  # Rejected by organizer
    ATTENDED = "attended"  # User checked in at the event


class EventRegistration(Base):
    """Event registration model - tracks who registered for which event"""

    __tablename__ = "event_registrations"
    __table_args__ = (
        UniqueConstraint("event_id", "user_id", name="unique_event_user_registration"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    status = Column(Enum(RegistrationStatus), default=RegistrationStatus.REGISTERED, nullable=False)
    registered_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    cancelled_at = Column(DateTime, nullable=True)
    attended_at = Column(DateTime, nullable=True)  # When user checked in at the event

    # Relationships
    event = relationship("Event", back_populates="registrations")
    user = relationship("User", back_populates="registrations")
    responses = relationship("RegistrationResponse", back_populates="registration", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<EventRegistration user={self.user_id} event={self.event_id}>"
