"""
Connection schemas for request/response validation
"""
from datetime import datetime
from typing import Union
from uuid import UUID
from pydantic import BaseModel, model_validator

from app.models.connection import ConnectionStatus


# === Response Schemas ===

class ConnectionUserResponse(BaseModel):
    """User info in connection response"""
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
                    'profile_picture': data.profile_picture if hasattr(data, 'profile_picture') else None
                }
        return data

    class Config:
        from_attributes = True


class ConnectionResponse(BaseModel):
    """Connection data response"""
    id: Union[UUID, str]
    sender_id: Union[UUID, str]
    receiver_id: Union[UUID, str]
    status: ConnectionStatus
    created_at: datetime
    updated_at: datetime

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings"""
        if isinstance(data, dict):
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
            if 'sender_id' in data and isinstance(data['sender_id'], UUID):
                data['sender_id'] = str(data['sender_id'])
            if 'receiver_id' in data and isinstance(data['receiver_id'], UUID):
                data['receiver_id'] = str(data['receiver_id'])
        elif hasattr(data, 'id') and isinstance(data.id, UUID):
            if not isinstance(data, dict):
                data = {
                    'id': str(data.id),
                    'sender_id': str(data.sender_id),
                    'receiver_id': str(data.receiver_id),
                    'status': data.status,
                    'created_at': data.created_at,
                    'updated_at': data.updated_at
                }
        return data

    class Config:
        from_attributes = True


class ConnectionRequestResponse(BaseModel):
    """Connection request with sender info (for received requests)"""
    id: Union[UUID, str]
    sender: ConnectionUserResponse
    status: ConnectionStatus
    created_at: datetime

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
                    'sender': data.sender,
                    'status': data.status,
                    'created_at': data.created_at
                }
        return data

    class Config:
        from_attributes = True


class SentConnectionRequestResponse(BaseModel):
    """Connection request with receiver info (for sent requests)"""
    id: Union[UUID, str]
    receiver: ConnectionUserResponse
    status: ConnectionStatus
    created_at: datetime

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
                    'receiver': data.receiver,
                    'status': data.status,
                    'created_at': data.created_at
                }
        return data

    class Config:
        from_attributes = True


class ConnectionStatusResponse(BaseModel):
    """Connection status between two users"""
    status: str | None  # 'connected', 'pending_sent', 'pending_received', or None


class ConnectionListResponse(BaseModel):
    """Response for list of connections"""
    success: bool = True
    data: list[ConnectionUserResponse]
    meta: dict = {}


class ConnectionRequestListResponse(BaseModel):
    """Response for list of connection requests (received)"""
    success: bool = True
    data: list[ConnectionRequestResponse]
    meta: dict = {}


class SentConnectionRequestListResponse(BaseModel):
    """Response for list of sent connection requests"""
    success: bool = True
    data: list[SentConnectionRequestResponse]
    meta: dict = {}


class ConnectionDetailResponse(BaseModel):
    """Response for single connection"""
    success: bool = True
    data: ConnectionResponse
