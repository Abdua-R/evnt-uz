"""
Notification schemas for request/response validation
"""
from datetime import datetime
from typing import Optional, Dict, Any, Union, List
from uuid import UUID
from pydantic import BaseModel, model_validator


class NotificationResponse(BaseModel):
    """Notification data response"""
    id: Union[UUID, str]
    type: str
    title: str
    message: str
    is_read: bool
    related_user_id: Optional[Union[UUID, str]] = None
    related_event_id: Optional[Union[UUID, str]] = None
    related_user_name: Optional[str] = None
    related_event_title: Optional[str] = None
    created_at: datetime

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings before validation"""
        if hasattr(data, 'id'):
            # Handle SQLAlchemy model objects
            result = {
                'id': str(data.id),
                'type': data.type.value if hasattr(data.type, 'value') else str(data.type),
                'title': data.title,
                'message': data.message,
                'is_read': data.is_read,
                'related_user_id': str(data.related_user_id) if data.related_user_id else None,
                'related_event_id': str(data.related_event_id) if data.related_event_id else None,
                'created_at': data.created_at,
            }
            # Add related user name if available
            if hasattr(data, 'related_user') and data.related_user:
                result['related_user_name'] = data.related_user.name
            # Add related event title if available
            if hasattr(data, 'related_event') and data.related_event:
                result['related_event_title'] = data.related_event.title
            return result
        return data

    class Config:
        from_attributes = True


class NotificationListResponse(BaseModel):
    """Response for list of notifications"""
    success: bool = True
    data: List[NotificationResponse]
    meta: Optional[Dict[str, Any]] = None


class NotificationCountResponse(BaseModel):
    """Response for unread notification count"""
    success: bool = True
    data: Dict[str, int]


class MarkReadRequest(BaseModel):
    """Request to mark notifications as read"""
    notification_ids: Optional[List[str]] = None  # If None, mark all as read
