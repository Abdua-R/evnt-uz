"""
Course model - professor's courses for student enrollment
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class CourseStatus(str, enum.Enum):
    """Course status"""
    ACTIVE = "active"
    COMPLETED = "completed"
    ARCHIVED = "archived"


class Course(Base):
    """Course model - represents a professor's course with enrolled students"""

    __tablename__ = "courses"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    professor_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    department_id = Column(UUID(as_uuid=True), ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)
    university_id = Column(UUID(as_uuid=True), ForeignKey("universities.id", ondelete="CASCADE"), nullable=False, index=True)

    name = Column(String(255), nullable=False)
    code = Column(String(50), nullable=True)  # e.g., "CS101"
    description = Column(Text, nullable=True)
    semester = Column(String(50), nullable=True)  # e.g., "Fall 2026", "Spring 2026"
    status = Column(Enum(CourseStatus), default=CourseStatus.ACTIVE, nullable=False)

    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    professor = relationship("User", foreign_keys=[professor_id])
    department = relationship("Department")
    university = relationship("University")
    enrollments = relationship("CourseEnrollment", back_populates="course", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Course {self.code or self.name}>"
