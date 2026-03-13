"""
Notification endpoints
"""
from typing import Optional, List
from uuid import UUID
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.schemas.notification import (
    NotificationListResponse,
    NotificationCountResponse,
    NotificationResponse,
    MarkReadRequest
)
from app.schemas.common import MessageResponse
from app.services.notification import NotificationService

router = APIRouter()


@router.get("", response_model=NotificationListResponse)
async def get_notifications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
    limit: int = Query(50, ge=1, le=100),
    skip: int = Query(0, ge=0),
    unread_only: bool = Query(False)
):
    """
    Get notifications for the current user

    Args:
        limit: Maximum number of notifications to return (1-100)
        skip: Number of notifications to skip (pagination)
        unread_only: If true, only return unread notifications

    Returns:
        List of notifications
    """
    # Check for ended events and send feedback request notifications
    NotificationService.send_feedback_requests_for_user(db, current_user.id)

    notifications, total = NotificationService.get_user_notifications(
        db=db,
        user_id=current_user.id,
        limit=limit,
        skip=skip,
        unread_only=unread_only
    )

    return NotificationListResponse(
        success=True,
        data=[NotificationResponse.model_validate(n) for n in notifications],
        meta={
            "total": total,
            "limit": limit,
            "skip": skip
        }
    )


@router.get("/count", response_model=NotificationCountResponse)
async def get_unread_count(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get count of unread notifications

    Returns:
        Object with unread count
    """
    count = NotificationService.get_unread_count(
        db=db,
        user_id=current_user.id
    )

    return NotificationCountResponse(
        success=True,
        data={"unread_count": count}
    )


@router.put("/read", response_model=MessageResponse)
async def mark_notifications_read(
    request: MarkReadRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Mark notifications as read

    Args:
        notification_ids: List of notification IDs to mark as read.
                         If not provided, marks all as read.

    Returns:
        Success message with count of notifications marked
    """
    # Convert string IDs to UUIDs if provided
    notification_ids = None
    if request.notification_ids:
        notification_ids = [UUID(id) for id in request.notification_ids]

    count = NotificationService.mark_as_read(
        db=db,
        user_id=current_user.id,
        notification_ids=notification_ids
    )

    return MessageResponse(
        success=True,
        message=f"Marked {count} notification(s) as read"
    )


@router.delete("/{notification_id}", response_model=MessageResponse)
async def delete_notification(
    notification_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a notification

    Args:
        notification_id: ID of the notification to delete

    Returns:
        Success message
    """
    deleted = NotificationService.delete_notification(
        db=db,
        notification_id=UUID(notification_id),
        user_id=current_user.id
    )

    if not deleted:
        return MessageResponse(
            success=False,
            message="Notification not found"
        )

    return MessageResponse(
        success=True,
        message="Notification deleted"
    )
