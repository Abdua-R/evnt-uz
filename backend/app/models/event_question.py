"""
Event Question model - custom questions for event registration
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Integer, Boolean, Enum, ForeignKey, ARRAY
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class QuestionType(str, enum.Enum):
    """Question type enum"""
    SHORT_TEXT = "short_text"
    LONG_TEXT = "long_text"
    MULTIPLE_CHOICE = "multiple_choice"
    MULTIPLE_SELECT = "multiple_select"


class EventQuestion(Base):
    """Event registration question model"""

    __tablename__ = "event_questions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)

    # Question details
    question_text = Column(Text, nullable=False)
    question_type = Column(Enum(QuestionType), nullable=False)
    options = Column(ARRAY(String), nullable=True)  # For multiple_choice and multiple_select
    is_required = Column(Boolean, default=True, nullable=False)
    order = Column(Integer, default=0, nullable=False)  # For ordering questions

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="questions")
    responses = relationship("RegistrationResponse", back_populates="question", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<EventQuestion {self.question_text[:30]}>"
