"""
Work Experience model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class WorkExperience(Base):
    """Work Experience model - stores professional work history for users"""

    __tablename__ = "work_experiences"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    user_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)

    # Job details
    company = Column(String(255), nullable=False)
    position = Column(String(255), nullable=False)

    # Date range
    start_date = Column(String(20), nullable=False)  # Format: YYYY-MM or YYYY
    end_date = Column(String(20), nullable=True)  # Format: YYYY-MM or YYYY, null if current
    is_current = Column(Boolean, default=False, nullable=False)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    user = relationship("User", back_populates="work_experiences")

    def __repr__(self):
        return f"<WorkExperience {self.position} at {self.company}>"
