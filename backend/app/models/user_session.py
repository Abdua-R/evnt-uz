"""
User session model for tracking logged-in devices
"""
import uuid
from datetime import datetime, timezone
from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from app.db.base import Base


class UserSession(Base):
    """Tracks active login sessions / devices for a user"""

    __tablename__ = "user_sessions"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id = Column(
        UUID(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )

    # Device info (parsed from User-Agent)
    device_name = Column(String(255), nullable=True)   # e.g. "Windows PC", "iPhone"
    device_type = Column(String(50), nullable=True)     # "desktop", "mobile", "tablet"
    browser = Column(String(100), nullable=True)        # e.g. "Chrome", "Safari"
    os = Column(String(100), nullable=True)             # e.g. "Windows", "iOS"
    ip_address = Column(String(45), nullable=True)      # IPv4 or IPv6
    location = Column(String(255), nullable=True)       # e.g. "Tashkent, Uzbekistan"
    user_agent = Column(Text, nullable=True)            # Raw User-Agent string

    # Session state
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)
    last_active = Column(DateTime, default=lambda: datetime.now(timezone.utc), nullable=False)

    def __repr__(self):
        return f"<UserSession {self.id} user={self.user_id} device={self.device_name}>"
