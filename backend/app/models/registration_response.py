"""
Registration Response model - stores answers to event questions
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, Text, DateTime, ForeignKey, ARRAY, String
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class RegistrationResponse(Base):
    """Registration response model - stores answers to custom questions"""

    __tablename__ = "registration_responses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    registration_id = Column(UUID(as_uuid=True), ForeignKey("event_registrations.id", ondelete="CASCADE"), nullable=False, index=True)
    question_id = Column(UUID(as_uuid=True), ForeignKey("event_questions.id", ondelete="CASCADE"), nullable=False, index=True)

    # Response data
    text_response = Column(Text, nullable=True)  # For short_text and long_text
    selected_options = Column(ARRAY(String), nullable=True)  # For multiple_choice and multiple_select

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    registration = relationship("EventRegistration", back_populates="responses")
    question = relationship("EventQuestion", back_populates="responses")

    def __repr__(self):
        return f"<RegistrationResponse question={self.question_id} registration={self.registration_id}>"
