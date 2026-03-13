"""
Event Agenda/Schedule model
Sessions within an event
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Integer, ForeignKey, Boolean
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class EventAgendaItem(Base):
    """
    Individual session/agenda item within an event.

    Allows events to have multiple sessions with different times,
    speakers, and locations (for breakout sessions).
    """

    __tablename__ = "event_agenda_items"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)

    # Session details
    title = Column(String(200), nullable=False)
    description = Column(Text, nullable=True)

    # Timing
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=False)

    # Optional speaker (from speakers table or just a name)
    speaker_id = Column(UUID(as_uuid=True), ForeignKey("speakers.id", ondelete="SET NULL"), nullable=True)
    speaker_name = Column(String(200), nullable=True)  # For external/one-off speakers

    # Optional different location for breakout sessions
    location = Column(String(300), nullable=True)

    # Ordering for display
    order = Column(Integer, default=0, nullable=False)

    # Session type (for filtering)
    session_type = Column(String(50), default="session", nullable=False)  # session, break, networking, workshop, keynote

    # Allow separate registration for this session
    allow_separate_registration = Column(Boolean, default=False, nullable=False)
    capacity = Column(Integer, nullable=True)  # NULL = inherit from event or unlimited

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="agenda_items")
    speaker = relationship("Speaker", back_populates="agenda_items")

    def __repr__(self):
        return f"<EventAgendaItem {self.title} ({self.start_time})>"
