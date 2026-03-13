"""
User Notification Preferences model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, Boolean, ForeignKey, DateTime
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class NotificationPreferences(Base):
    """
    User notification preferences - controls what notifications they receive.

    Each user has one row in this table. Default preferences are created
    when user first accesses notification settings.
    """

    __tablename__ = "notification_preferences"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)

    # Email notification preferences
    email_event_registration = Column(Boolean, default=True, nullable=False)  # Confirmation when you register
    email_event_reminder = Column(Boolean, default=True, nullable=False)  # 24h and 1h before event
    email_event_update = Column(Boolean, default=True, nullable=False)  # When event details change
    email_event_cancelled = Column(Boolean, default=True, nullable=False)  # When event is cancelled
    email_spot_opened = Column(Boolean, default=True, nullable=False)  # When spots open up for subscribed events

    # Social/Connection emails
    email_connection_request = Column(Boolean, default=True, nullable=False)  # Someone sent you connection request
    email_connection_accepted = Column(Boolean, default=True, nullable=False)  # Your request was accepted

    # Organizer-specific emails
    email_new_registration = Column(Boolean, default=True, nullable=False)  # Someone registered for your event
    email_registration_approval = Column(Boolean, default=True, nullable=False)  # Registration approved/rejected

    # In-app notification preferences
    inapp_event_registration = Column(Boolean, default=True, nullable=False)
    inapp_event_reminder = Column(Boolean, default=True, nullable=False)
    inapp_event_update = Column(Boolean, default=True, nullable=False)
    inapp_connection_request = Column(Boolean, default=True, nullable=False)
    inapp_connection_accepted = Column(Boolean, default=True, nullable=False)
    inapp_new_registration = Column(Boolean, default=True, nullable=False)

    # Marketing preferences
    email_newsletter = Column(Boolean, default=False, nullable=False)  # Weekly newsletter
    email_recommendations = Column(Boolean, default=True, nullable=False)  # Event recommendations

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="notification_preferences")

    def __repr__(self):
        return f"<NotificationPreferences user_id={self.user_id}>"
