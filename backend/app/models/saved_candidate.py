"""
SavedCandidate model for recruiter pipeline/ATS
"""
import uuid
import enum
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum, UniqueConstraint
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class PipelineStage(str, enum.Enum):
    sourced = "sourced"
    contacted = "contacted"
    screening = "screening"
    interview = "interview"
    offer = "offer"
    hired = "hired"
    rejected = "rejected"
    on_hold = "on_hold"


class SavedCandidate(Base):
    """Candidate saved to a recruiter's pipeline"""

    __tablename__ = "saved_candidates"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    recruiter_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    candidate_id = Column(UUID(as_uuid=True), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    pipeline_stage = Column(Enum(PipelineStage), default=PipelineStage.sourced, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    __table_args__ = (
        UniqueConstraint('recruiter_id', 'candidate_id', name='uq_recruiter_candidate'),
    )

    # Relationships
    recruiter = relationship("User", foreign_keys=[recruiter_id])
    candidate = relationship("User", foreign_keys=[candidate_id])

    def __repr__(self):
        return f"<SavedCandidate recruiter={self.recruiter_id} candidate={self.candidate_id}>"
