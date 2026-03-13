"""
Comment schemas for request/response validation
"""
from datetime import datetime
from typing import Union
from uuid import UUID
from pydantic import BaseModel, Field, model_validator


# === Response Schemas ===

class CommentAuthorResponse(BaseModel):
    """Comment author minimal info"""
    id: Union[UUID, str]
    name: str
    email: str
    profile_picture: str | None = None

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings"""
        if isinstance(data, dict):
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
        elif hasattr(data, 'id') and isinstance(data.id, UUID):
            if not isinstance(data, dict):
                data = {
                    'id': str(data.id),
                    'name': data.name,
                    'email': data.email,
                    'profile_picture': getattr(data, 'profile_picture', None)
                }
        return data

    class Config:
        from_attributes = True


class CommentResponse(BaseModel):
    """Comment data response"""
    id: Union[UUID, str]
    event_id: Union[UUID, str]
    content: str
    author: CommentAuthorResponse
    created_at: datetime
    updated_at: datetime

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings"""
        if isinstance(data, dict):
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
            if 'event_id' in data and isinstance(data['event_id'], UUID):
                data['event_id'] = str(data['event_id'])
        elif hasattr(data, 'id') and isinstance(data.id, UUID):
            if not isinstance(data, dict):
                result = {
                    'id': str(data.id),
                    'event_id': str(data.event_id),
                    'content': data.content,
                    'created_at': data.created_at,
                    'updated_at': data.updated_at,
                }
                # Add author if loaded
                if hasattr(data, 'user') and data.user is not None:
                    result['author'] = data.user
                return result
        return data

    class Config:
        from_attributes = True


class CommentListResponse(BaseModel):
    """Response for list of comments"""
    success: bool = True
    data: list[CommentResponse]


class CommentDetailResponse(BaseModel):
    """Response for single comment"""
    success: bool = True
    data: CommentResponse


# === Request Schemas ===

class CommentCreate(BaseModel):
    """Comment creation request"""
    content: str = Field(..., min_length=1, max_length=2000)
