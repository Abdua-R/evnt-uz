"""
Notification Preferences schemas
"""
from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel


class NotificationPreferencesBase(BaseModel):
    """Base schema for notification preferences"""
    # Email notifications - events
    email_event_registration: bool = True
    email_event_reminder: bool = True
    email_event_update: bool = True
    email_event_cancelled: bool = True
    email_spot_opened: bool = True

    # Email notifications - social
    email_connection_request: bool = True
    email_connection_accepted: bool = True

    # Email notifications - organizer
    email_new_registration: bool = True
    email_registration_approval: bool = True

    # In-app notifications
    inapp_event_registration: bool = True
    inapp_event_reminder: bool = True
    inapp_event_update: bool = True
    inapp_connection_request: bool = True
    inapp_connection_accepted: bool = True
    inapp_new_registration: bool = True

    # Marketing
    email_newsletter: bool = False
    email_recommendations: bool = True


class NotificationPreferencesUpdate(BaseModel):
    """Schema for updating notification preferences - all fields optional"""
    email_event_registration: Optional[bool] = None
    email_event_reminder: Optional[bool] = None
    email_event_update: Optional[bool] = None
    email_event_cancelled: Optional[bool] = None
    email_spot_opened: Optional[bool] = None

    email_connection_request: Optional[bool] = None
    email_connection_accepted: Optional[bool] = None

    email_new_registration: Optional[bool] = None
    email_registration_approval: Optional[bool] = None

    inapp_event_registration: Optional[bool] = None
    inapp_event_reminder: Optional[bool] = None
    inapp_event_update: Optional[bool] = None
    inapp_connection_request: Optional[bool] = None
    inapp_connection_accepted: Optional[bool] = None
    inapp_new_registration: Optional[bool] = None

    email_newsletter: Optional[bool] = None
    email_recommendations: Optional[bool] = None


class NotificationPreferencesResponse(NotificationPreferencesBase):
    """Schema for notification preferences response"""
    id: UUID
    user_id: UUID
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class NotificationPreferencesResponseWrapper(BaseModel):
    """Wrapper for notification preferences response"""
    success: bool = True
    data: NotificationPreferencesResponse
