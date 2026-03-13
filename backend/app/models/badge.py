"""
Badge model - achievements and awards for users
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum, Integer
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class BadgeType(str, enum.Enum):
    """Badge type"""
    BEST_STUDENT = "best_student"
    COMPETITION = "competition"
    ACHIEVEMENT = "achievement"


class Badge(Base):
    """Badge/achievement awarded to a user from a course or competition event"""

    __tablename__ = "badges"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)

    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    type = Column(Enum(BadgeType), nullable=False, index=True)
    weight = Column(Integer, default=1, nullable=False)  # Prestige level 1-10

    # Who awarded and who received
    awarded_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    awarded_to_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Context: from a course or event (or neither for general achievement)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="SET NULL"), nullable=True, index=True)
    course_id = Column(UUID(as_uuid=True), ForeignKey("courses.id", ondelete="SET NULL"), nullable=True, index=True)

    awarded_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    awarded_by = relationship("User", foreign_keys=[awarded_by_id])
    awarded_to = relationship("User", foreign_keys=[awarded_to_id])
    event = relationship("Event")
    course = relationship("Course")

    def __repr__(self):
        return f"<Badge {self.name} -> user={self.awarded_to_id}>"
