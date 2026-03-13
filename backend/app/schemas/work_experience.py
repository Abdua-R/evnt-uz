"""
Work Experience schemas
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field, model_validator


class WorkExperienceBase(BaseModel):
    """Base schema for work experience"""
    company: str = Field(..., min_length=1, max_length=255)
    position: str = Field(..., min_length=1, max_length=255)
    start_date: str = Field(..., description="Format: YYYY-MM or YYYY")
    end_date: Optional[str] = Field(None, description="Format: YYYY-MM or YYYY, null if current")
    is_current: bool = False


class WorkExperienceCreate(WorkExperienceBase):
    """Schema for creating work experience"""
    pass


class WorkExperienceUpdate(BaseModel):
    """Schema for updating work experience"""
    company: Optional[str] = Field(None, min_length=1, max_length=255)
    position: Optional[str] = Field(None, min_length=1, max_length=255)
    start_date: Optional[str] = None
    end_date: Optional[str] = None
    is_current: Optional[bool] = None


class WorkExperienceResponse(WorkExperienceBase):
    """Schema for work experience response"""
    id: str
    user_id: str
    created_at: datetime
    updated_at: datetime

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings"""
        if hasattr(data, 'id'):
            return {
                'id': str(data.id),
                'user_id': str(data.user_id),
                'company': data.company,
                'position': data.position,
                'start_date': data.start_date,
                'end_date': data.end_date,
                'is_current': data.is_current,
                'created_at': data.created_at,
                'updated_at': data.updated_at,
            }
        return data

    class Config:
        from_attributes = True


class WorkExperienceListResponse(BaseModel):
    """Response wrapper for list of work experiences"""
    success: bool = True
    data: List[WorkExperienceResponse]


class WorkExperienceResponseWrapper(BaseModel):
    """Response wrapper for single work experience"""
    success: bool = True
    data: WorkExperienceResponse
