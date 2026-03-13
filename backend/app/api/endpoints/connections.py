"""
Connection endpoints
"""
from uuid import UUID

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.connection import (
    ConnectionDetailResponse,
    ConnectionListResponse,
    ConnectionRequestListResponse,
    ConnectionStatusResponse,
    ConnectionUserResponse,
    ConnectionRequestResponse,
    SentConnectionRequestListResponse,
    SentConnectionRequestResponse
)
from app.schemas.common import MessageResponse
from app.services.connection import ConnectionService
from app.services.notification import NotificationService
from app.services.email import EmailService

router = APIRouter()


@router.post("/users/{user_id}/connect", response_model=ConnectionDetailResponse)
async def send_connection_request(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Send a connection request to another user

    **Path Parameters:**
    - **user_id**: UUID of the user to connect with

    **Returns:**
    - Created connection request

    **Errors:**
    - 400: Cannot connect to yourself, or connection already exists
    - 401: Not authenticated
    - 404: User not found
    """
    connection = ConnectionService.send_connection_request(
        db=db,
        sender_id=current_user.id,
        receiver_id=user_id
    )

    # Create notification for the receiver
    NotificationService.notify_connection_request(
        db=db,
        receiver_id=user_id,
        sender=current_user,
        connection_id=connection.id
    )

    # Send email notification to receiver
    try:
        receiver = db.query(User).filter(User.id == user_id).first()
        if receiver:
            receiver_name = receiver.first_name or receiver.name or "User"
            sender_name = current_user.first_name or current_user.name or "Someone"
            EmailService.send_connection_request_email(
                to_email=receiver.email,
                receiver_name=receiver_name,
                sender_name=sender_name,
                sender_profile_url=str(current_user.id)
            )
    except Exception:
        pass  # Don't fail request if email fails

    return ConnectionDetailResponse(
        success=True,
        data=connection
    )


@router.get("/connections", response_model=ConnectionListResponse)
async def get_my_connections(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all my accepted connections

    **Returns:**
    - List of connected users

    **Errors:**
    - 401: Not authenticated
    """
    connections = ConnectionService.get_my_connections(
        db=db,
        user_id=current_user.id
    )

    # Convert to response models
    connection_responses = [ConnectionUserResponse.model_validate(user) for user in connections]

    return ConnectionListResponse(
        success=True,
        data=connection_responses,
        meta={"total": len(connection_responses)}
    )


@router.get("/connections/requests", response_model=ConnectionRequestListResponse)
async def get_pending_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all pending connection requests I received

    **Returns:**
    - List of pending connection requests with sender info

    **Errors:**
    - 401: Not authenticated
    """
    requests = ConnectionService.get_pending_requests(
        db=db,
        user_id=current_user.id
    )

    # Convert to response models
    request_responses = [ConnectionRequestResponse.model_validate(req) for req in requests]

    return ConnectionRequestListResponse(
        success=True,
        data=request_responses,
        meta={"total": len(request_responses)}
    )


@router.get("/connections/sent", response_model=SentConnectionRequestListResponse)
async def get_sent_requests(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all pending connection requests I sent

    **Returns:**
    - List of pending connection requests with receiver info

    **Errors:**
    - 401: Not authenticated
    """
    requests = ConnectionService.get_sent_requests(
        db=db,
        user_id=current_user.id
    )

    # Convert to response models
    request_responses = [SentConnectionRequestResponse.model_validate(req) for req in requests]

    return SentConnectionRequestListResponse(
        success=True,
        data=request_responses,
        meta={"total": len(request_responses)}
    )


@router.get("/connections/status/{user_id}", response_model=ConnectionStatusResponse)
async def get_connection_status(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get connection status with another user

    **Path Parameters:**
    - **user_id**: UUID of the other user

    **Returns:**
    - Status: 'connected', 'pending_sent', 'pending_received', or null

    **Errors:**
    - 401: Not authenticated
    """
    status = ConnectionService.get_connection_status(
        db=db,
        user_id=current_user.id,
        other_user_id=user_id
    )

    return ConnectionStatusResponse(status=status)


@router.put("/connections/{connection_id}/accept", response_model=ConnectionDetailResponse)
async def accept_connection_request(
    connection_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Accept a connection request

    **Path Parameters:**
    - **connection_id**: UUID of the connection request

    **Returns:**
    - Updated connection

    **Errors:**
    - 401: Not authenticated
    - 403: Not the receiver of this request
    - 404: Connection request not found
    """
    connection = ConnectionService.accept_connection_request(
        db=db,
        connection_id=connection_id,
        user_id=current_user.id
    )

    # Create notification for the original sender that their request was accepted
    NotificationService.notify_connection_accepted(
        db=db,
        requester_id=connection.sender_id,
        accepter=current_user,
        connection_id=connection.id
    )

    # Send email notification to the original sender
    try:
        sender = db.query(User).filter(User.id == connection.sender_id).first()
        if sender:
            sender_name = sender.first_name or sender.name or "User"
            accepter_name = current_user.first_name or current_user.name or "Someone"
            EmailService.send_connection_accepted_email(
                to_email=sender.email,
                sender_name=sender_name,
                accepter_name=accepter_name,
                accepter_profile_url=str(current_user.id)
            )
    except Exception:
        pass  # Don't fail accept if email fails

    return ConnectionDetailResponse(
        success=True,
        data=connection
    )


@router.delete("/connections/{connection_id}/reject", response_model=MessageResponse)
async def reject_connection_request(
    connection_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Reject a connection request

    **Path Parameters:**
    - **connection_id**: UUID of the connection request

    **Returns:**
    - Success message

    **Errors:**
    - 401: Not authenticated
    - 403: Not the receiver of this request
    - 404: Connection request not found
    """
    ConnectionService.reject_connection_request(
        db=db,
        connection_id=connection_id,
        user_id=current_user.id
    )

    return MessageResponse(
        success=True,
        message="Connection request rejected"
    )


@router.delete("/connections/users/{user_id}", response_model=MessageResponse)
async def remove_connection(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Remove an existing connection

    **Path Parameters:**
    - **user_id**: UUID of the user to disconnect from

    **Returns:**
    - Success message

    **Errors:**
    - 401: Not authenticated
    - 404: Connection not found
    """
    ConnectionService.remove_connection(
        db=db,
        user_id=current_user.id,
        other_user_id=user_id
    )

    return MessageResponse(
        success=True,
        message="Connection removed"
    )
