"""
Speaker model for event guests/speakers
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, Text, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class InvitationStatus(str, enum.Enum):
    """Status of speaker invitation to an event"""
    PENDING = "pending"
    ACCEPTED = "accepted"
    DECLINED = "declined"


class Speaker(Base):
    """
    Speaker model - represents a guest/speaker who can be invited to events.
    Speakers can be external (not platform users) or linked to existing users.
    """
    __tablename__ = "speakers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)

    # Optional link to platform user (if speaker has an account)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    # Speaker info
    name = Column(String(255), nullable=False)
    email = Column(String(255), nullable=False, index=True)
    title = Column(String(255), nullable=True)  # e.g., "CEO", "Professor", "Software Engineer"
    company = Column(String(255), nullable=True)  # e.g., "Google", "MIT", "Startup Inc"
    bio = Column(Text, nullable=True)
    photo_url = Column(Text, nullable=True)

    # Social links (optional)
    linkedin_url = Column(String(500), nullable=True)
    twitter_url = Column(String(500), nullable=True)
    website_url = Column(String(500), nullable=True)

    # Status
    is_active = Column(Boolean, default=True, nullable=False)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", foreign_keys=[user_id])
    event_assignments = relationship("EventSpeaker", back_populates="speaker", cascade="all, delete-orphan")
    agenda_items = relationship("EventAgendaItem", back_populates="speaker")

    def __repr__(self):
        return f"<Speaker {self.name} ({self.email})>"


class EventSpeaker(Base):
    """
    Junction table linking speakers to events with invitation tracking.
    """
    __tablename__ = "event_speakers"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    speaker_id = Column(UUID(as_uuid=True), ForeignKey("speakers.id", ondelete="CASCADE"), nullable=False, index=True)

    # Invitation tracking
    invitation_status = Column(Enum(InvitationStatus), default=InvitationStatus.PENDING, nullable=False)
    invitation_message = Column(Text, nullable=True)  # Custom message from organizer
    invited_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    responded_at = Column(DateTime, nullable=True)

    # Speaker role/topic for this specific event
    role = Column(String(100), nullable=True)  # e.g., "Keynote Speaker", "Panelist", "Workshop Leader"
    topic = Column(String(500), nullable=True)  # What they'll be speaking about

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="speakers")
    speaker = relationship("Speaker", back_populates="event_assignments")

    def __repr__(self):
        return f"<EventSpeaker event={self.event_id} speaker={self.speaker_id}>"
