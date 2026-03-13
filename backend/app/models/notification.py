"""
Notification model
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, DateTime, String, Text, Boolean, Enum, ForeignKey
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
import enum
from app.db.base import Base


class NotificationType(str, enum.Enum):
    """Notification type enum"""
    CONNECTION_REQUEST = "connection_request"
    CONNECTION_ACCEPTED = "connection_accepted"
    NEW_EVENT = "new_event"
    EVENT_REMINDER = "event_reminder"
    EVENT_UPDATED = "event_updated"
    EVENT_CANCELLED = "event_cancelled"
    NEW_COMMENT = "new_comment"
    FEEDBACK_REQUEST = "feedback_request"
    EVENT_MILESTONE_LIKES = "event_milestone_likes"
    EVENT_MILESTONE_REGISTRATIONS = "event_milestone_registrations"
    HOST_APPROVED = "host_approved"
    HOST_REJECTED = "host_rejected"
    STUDENT_VERIFIED = "student_verified"
    REGISTRATION_APPROVED = "registration_approved"
    REGISTRATION_REJECTED = "registration_rejected"
    REGISTRATION_PENDING = "registration_pending"
    BADGE_AWARDED = "badge_awarded"
    COMPETITION_RESULT = "competition_result"
    REPORT_RECEIVED = "report_received"
    NEW_REPORT = "new_report"
    CONTACT_MESSAGE = "contact_message"


class Notification(Base):
    """Notification model - stores user notifications"""

    __tablename__ = "notifications"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Notification content
    type = Column(Enum(NotificationType), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)

    # Related entities (optional - for navigation)
    related_user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="SET NULL"), nullable=True)
    related_event_id = Column(UUID(as_uuid=True), ForeignKey("events.id", ondelete="SET NULL"), nullable=True)
    related_comment_id = Column(UUID(as_uuid=True), ForeignKey("comments.id", ondelete="CASCADE"), nullable=True, index=True)
    related_connection_id = Column(UUID(as_uuid=True), ForeignKey("connections.id", ondelete="CASCADE"), nullable=True, index=True)

    # Status
    is_read = Column(Boolean, default=False, nullable=False, index=True)
    read_at = Column(DateTime, nullable=True)

    # Timestamps
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False, index=True)

    # Relationships
    user = relationship("User", foreign_keys=[user_id], back_populates="notifications")
    related_user = relationship("User", foreign_keys=[related_user_id])
    related_event = relationship("Event")
    comment = relationship("Comment", foreign_keys=[related_comment_id])
    connection = relationship("Connection", foreign_keys=[related_connection_id])

    def __repr__(self):
        return f"<Notification {self.type} for user={self.user_id}>"
