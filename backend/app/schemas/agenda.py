"""
Event Agenda/Schedule schemas
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field


class AgendaItemBase(BaseModel):
    """Base schema for agenda item"""
    title: str = Field(..., min_length=1, max_length=200)
    description: Optional[str] = None
    start_time: datetime
    end_time: Optional[datetime] = None  # Made optional - will default to start_time + 1 hour if not provided
    speaker_id: Optional[UUID] = None
    speaker_name: Optional[str] = Field(None, max_length=200)
    location: Optional[str] = Field(None, max_length=300)
    order: int = 0
    session_type: str = Field("session", max_length=50)  # session, break, networking, workshop, keynote
    allow_separate_registration: bool = False
    capacity: Optional[int] = None


class AgendaItemCreate(AgendaItemBase):
    """Schema for creating an agenda item"""
    pass


class AgendaItemUpdate(BaseModel):
    """Schema for updating an agenda item"""
    title: Optional[str] = Field(None, min_length=1, max_length=200)
    description: Optional[str] = None
    start_time: Optional[datetime] = None
    end_time: Optional[datetime] = None
    speaker_id: Optional[UUID] = None
    speaker_name: Optional[str] = Field(None, max_length=200)
    location: Optional[str] = Field(None, max_length=300)
    order: Optional[int] = None
    session_type: Optional[str] = Field(None, max_length=50)
    allow_separate_registration: Optional[bool] = None
    capacity: Optional[int] = None


class SpeakerBrief(BaseModel):
    """Brief speaker info for agenda display"""
    id: UUID
    name: str
    title: Optional[str] = None
    company: Optional[str] = None
    photo_url: Optional[str] = None

    class Config:
        from_attributes = True


class AgendaItemResponse(AgendaItemBase):
    """Schema for agenda item response"""
    id: UUID
    event_id: UUID
    speaker: Optional[SpeakerBrief] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class AgendaItemListResponse(BaseModel):
    """Schema for list of agenda items"""
    success: bool = True
    event_id: UUID
    items: List[AgendaItemResponse]
    count: int


class AgendaItemResponseWrapper(BaseModel):
    """Wrapper for single agenda item response"""
    success: bool = True
    data: AgendaItemResponse
