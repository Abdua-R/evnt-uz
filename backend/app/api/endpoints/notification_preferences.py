"""
Notification Preferences endpoints
"""
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.notification_preferences import NotificationPreferences
from app.schemas.notification_preferences import (
    NotificationPreferencesUpdate,
    NotificationPreferencesResponse,
    NotificationPreferencesResponseWrapper
)

router = APIRouter()


def get_or_create_preferences(db: Session, user: User) -> NotificationPreferences:
    """Get user's notification preferences, creating defaults if not exist"""
    prefs = db.query(NotificationPreferences).filter(
        NotificationPreferences.user_id == user.id
    ).first()

    if not prefs:
        # Create with defaults
        prefs = NotificationPreferences(user_id=user.id)
        db.add(prefs)
        db.commit()
        db.refresh(prefs)

    return prefs


@router.get("/notification-preferences", response_model=NotificationPreferencesResponseWrapper)
async def get_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's notification preferences.

    Creates default preferences if user hasn't set any.
    """
    prefs = get_or_create_preferences(db, current_user)

    return NotificationPreferencesResponseWrapper(
        success=True,
        data=NotificationPreferencesResponse.model_validate(prefs)
    )


@router.put("/notification-preferences", response_model=NotificationPreferencesResponseWrapper)
async def update_notification_preferences(
    prefs_data: NotificationPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update current user's notification preferences.

    Only provided fields will be updated. Other fields remain unchanged.
    """
    prefs = get_or_create_preferences(db, current_user)

    # Update only provided fields
    update_data = prefs_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(prefs, field, value)

    db.commit()
    db.refresh(prefs)

    return NotificationPreferencesResponseWrapper(
        success=True,
        data=NotificationPreferencesResponse.model_validate(prefs)
    )


@router.post("/notification-preferences/reset", response_model=NotificationPreferencesResponseWrapper)
async def reset_notification_preferences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reset notification preferences to defaults.
    """
    prefs = db.query(NotificationPreferences).filter(
        NotificationPreferences.user_id == current_user.id
    ).first()

    if prefs:
        db.delete(prefs)
        db.commit()

    # Create new with defaults
    prefs = get_or_create_preferences(db, current_user)

    return NotificationPreferencesResponseWrapper(
        success=True,
        data=NotificationPreferencesResponse.model_validate(prefs)
    )
