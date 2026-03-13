"""
Report model
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, DateTime, String, Text, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class ReportType(str, enum.Enum):
    """Report type enum"""
    EVENT = "event"
    USER = "user"
    CONTACT = "contact"


class Report(Base):
    """Report model - stores reports on events and user profiles"""

    __tablename__ = "reports"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    reporter_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    report_type = Column(Enum(ReportType), nullable=False)
    reported_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=True, index=True)
    reported_event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="CASCADE"), nullable=True, index=True)
    reason = Column(Text, nullable=False)
    subject = Column(String(200), nullable=True)  # For contact messages
    contact_name = Column(String(100), nullable=True)  # For contact messages (may not be logged in)
    contact_email = Column(String(200), nullable=True)  # For contact messages (may not be logged in)
    status = Column(String(20), default="pending", nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    reporter = relationship("User", foreign_keys=[reporter_id])
    reported_user = relationship("User", foreign_keys=[reported_user_id])
    reported_event = relationship("Event")

    def __repr__(self):
        return f"<Report {self.report_type} by={self.reporter_id}>"
