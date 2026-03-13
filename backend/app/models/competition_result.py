"""
Competition result model - tracks placements in competition events
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, DateTime, ForeignKey, Enum, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class Placement(str, enum.Enum):
    """Standardized competition placement levels"""
    FIRST = "1st_place"
    SECOND = "2nd_place"
    THIRD = "3rd_place"
    FINALIST = "finalist"
    SEMIFINALIST = "semifinalist"
    QUARTERFINALIST = "quarterfinalist"
    HONORABLE_MENTION = "honorable_mention"
    PARTICIPANT = "participant"


class CompetitionResult(Base):
    """Records a user's placement in a competition event"""

    __tablename__ = "competition_results"
    __table_args__ = (
        UniqueConstraint("event_id", "user_id", name="unique_competition_event_user"),
    )

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    placement = Column(Enum(Placement), nullable=False)
    recorded_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    event = relationship("Event", back_populates="competition_results")
    user = relationship("User", foreign_keys=[user_id])
    recorded_by = relationship("User", foreign_keys=[recorded_by_id])

    def __repr__(self):
        return f"<CompetitionResult event={self.event_id} user={self.user_id} placement={self.placement}>"
