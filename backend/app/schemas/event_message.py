"""
Event Message schemas
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field
from enum import Enum


class MessageTarget(str, Enum):
    """Target audience for the message"""
    ALL = "all"
    REGISTERED = "registered"
    PENDING = "pending"
    ATTENDED = "attended"


class EventMessageCreate(BaseModel):
    """Schema for creating a message to registrants"""
    subject: str = Field(..., min_length=1, max_length=200)
    body: str = Field(..., min_length=1)
    target: MessageTarget = MessageTarget.ALL


class SenderBrief(BaseModel):
    """Brief sender info"""
    id: UUID
    name: str
    email: str

    class Config:
        from_attributes = True


class EventMessageResponse(BaseModel):
    """Schema for message response"""
    id: UUID
    event_id: UUID
    sender: Optional[SenderBrief] = None
    subject: str
    body: str
    target: str
    recipients_count: str
    created_at: datetime

    class Config:
        from_attributes = True


class EventMessageListResponse(BaseModel):
    """Schema for list of messages"""
    success: bool = True
    event_id: UUID
    messages: List[EventMessageResponse]
    count: int


class EventMessageResponseWrapper(BaseModel):
    """Wrapper for single message response"""
    success: bool = True
    data: EventMessageResponse
    recipients_count: int = 0
