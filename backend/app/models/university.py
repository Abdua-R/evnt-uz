"""
University model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, JSON
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class University(Base):
    """University model - multi-tenant isolation"""

    __tablename__ = "universities"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    name = Column(String(255), nullable=False, unique=True)
    domain = Column(String(255), nullable=False, unique=True, index=True)
    settings = Column(JSON, default={})
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    # Relationships
    users = relationship("User", back_populates="university", cascade="all, delete-orphan")
    events = relationship("Event", back_populates="university", cascade="all, delete-orphan")
    departments = relationship("Department", back_populates="university", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<University {self.name}>"
