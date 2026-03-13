"""
Event endpoints
"""
from datetime import datetime, timezone, timedelta
from typing import Optional
from uuid import UUID

from fastapi import APIRouter, Depends, Query, UploadFile, File
from sqlalchemy.orm import Session

# Tashkent timezone (UTC+5)
TASHKENT_TZ = timezone(timedelta(hours=5))

from app.db.base import get_db
from app.api.deps import get_current_user, get_optional_current_user
from app.models.user import User
from app.models.event import Event
from app.models.registration import RegistrationStatus
from app.models.event_question import EventQuestion
from fastapi import HTTPException
from app.schemas.event import EventListResponse, EventDetailResponse, EventResponse, EventCreate, EventUpdate
from app.schemas.comment import CommentCreate, CommentResponse, CommentListResponse, CommentDetailResponse
from app.schemas.common import MessageResponse
from app.schemas.user import UserResponse, UserListResponse
from app.services.event import EventService
from app.services.comment import CommentService
from app.services.upload import UploadService
from app.services.event_question import EventQuestionService
from app.services.notification import NotificationService
from app.models.notification import NotificationType
from app.schemas.event_question import (
    QuestionCreate, QuestionResponse, QuestionDetailResponse,
    EventQuestionsResponse, ResponseCreate, RegistrationsWithResponsesResponse
)
from typing import List

router = APIRouter()


@router.post("/upload-image")
async def upload_event_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user)
):
    """
    Upload an event cover image (host/organizer only)

    **Form Data:**
    - **file**: Image file (jpg, jpeg, png, gif, webp) - max 5MB

    **Returns:**
    - Success message with image URL

    **Errors:**
    - 400: Invalid file type or file too large
    - 401: Not authenticated
    - 403: Only hosts can upload event images
    - 500: Failed to save file
    """
    # Only hosts and unihosts can upload event images
    if current_user.user_type not in ['host', 'unihost']:
        raise HTTPException(
            status_code=403,
            detail="Only hosts can upload event images."
        )

    # Unihosts must be verified/approved to upload event images
    if current_user.user_type == 'unihost' and current_user.verification_status != 'verified':
        raise HTTPException(
            status_code=403,
            detail="Your host account is pending approval. You cannot upload event images until approved."
        )

    image_url = await UploadService.save_event_image(file)

    return {
        "success": True,
        "message": "Image uploaded successfully",
        "image_url": image_url
    }


@router.get("/", response_model=EventListResponse)
async def get_events(
    db: Session = Depends(get_db),
    skip: int = Query(0, ge=0, description="Number of records to skip"),
    limit: int = Query(20, ge=1, le=100, description="Maximum number of records to return"),
    search: Optional[str] = Query(None, description="Search in title, description, and location"),
    date_from: Optional[datetime] = Query(None, description="Filter events from this date"),
    date_to: Optional[datetime] = Query(None, description="Filter events until this date"),
    upcoming_only: bool = Query(False, description="Show only upcoming events"),
    creator_id: Optional[UUID] = Query(None, description="Filter events by creator user ID"),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Get all accessible events with optional filters

    **Query Parameters:**
    - **skip**: Number of records to skip (for pagination, default: 0)
    - **limit**: Maximum records to return (default: 20, max: 100)
    - **search**: Search query (searches in title, description, location)
    - **date_from**: Filter events from this date (ISO format)
    - **date_to**: Filter events until this date (ISO format)
    - **upcoming_only**: If true, only show upcoming events (default: false)
    - **creator_id**: Filter events by creator user ID

    **Returns:**
    - List of events with pagination metadata
    - Each event includes creator information

    **Visibility:**
    - Public events: Visible to everyone
    - Private university events: Only visible to verified members of that university
    """
    events, total = EventService.get_public_events(
        db=db,
        skip=skip,
        limit=limit,
        search=search,
        date_from=date_from,
        date_to=date_to,
        upcoming_only=upcoming_only,
        current_user=current_user,
        creator_id=creator_id
    )

    # Convert to response models with stats
    event_responses = []
    for event in events:
        event_data = EventResponse.model_validate(event).model_dump()
        # Add engagement stats
        event_data['like_count'] = EventService.get_like_count(db=db, event_id=event.id)
        event_data['comments_count'] = EventService.get_comments_count(db=db, event_id=event.id)
        event_data['registration_count'] = EventService.get_registration_count(db=db, event_id=event.id)
        event_data['wishlist_count'] = EventService.get_wishlist_count(db=db, event_id=event.id)
        event_data['view_count'] = event.view_count or 0
        # Add tags
        event_data['tags'] = [tag.name for tag in event.tags_rel] if event.tags_rel else []
        event_responses.append(EventResponse(**event_data))

    return EventListResponse(
        success=True,
        data=event_responses,
        meta={
            "total": total,
            "skip": skip,
            "limit": limit,
            "returned": len(event_responses)
        }
    )


@router.get("/{event_id}")
async def get_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Get event details by ID

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - Event details including creator information, like count, and user like status

    **Access:**
    - Public events: Accessible to everyone
    - Private events: Requires authentication (for future implementation)

    **Errors:**
    - 404: Event not found
    - 401: Authentication required for private events
    - 403: Not authorized to view private event
    """
    event = EventService.get_event_by_id(db=db, event_id=event_id, user=current_user)

    # Get like count and user like status
    like_count = EventService.get_like_count(db=db, event_id=event_id)
    registration_count = EventService.get_registration_count(db=db, event_id=event_id)
    user_has_liked = False
    user_has_wishlisted = False
    user_is_registered = None

    if current_user:
        user_has_liked = EventService.get_like_status(
            db=db,
            event_id=event_id,
            user_id=current_user.id
        )
        user_has_wishlisted = EventService.get_wishlist_status(
            db=db,
            event_id=event_id,
            user_id=current_user.id
        )
        user_is_registered = EventService.get_registration_status(
            db=db,
            event_id=event_id,
            user_id=current_user.id
        )

    # Convert event to dict and add like/wishlist/registration info
    event_data = EventResponse.model_validate(event).model_dump()
    event_data['like_count'] = like_count
    event_data['registration_count'] = registration_count
    event_data['user_has_liked'] = user_has_liked
    event_data['user_has_wishlisted'] = user_has_wishlisted
    event_data['user_is_registered'] = user_is_registered is not None
    event_data['user_registration_status'] = user_is_registered
    # Add tags
    event_data['tags'] = [tag.name for tag in event.tags_rel] if event.tags_rel else []

    return {"success": True, "data": event_data}


@router.post("/", response_model=EventDetailResponse)
async def create_event(
    event_data: EventCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new event (host/organizer only)

    **Request Body:**
    - **title**: Event title (1-255 characters)
    - **description**: Event description (required)
    - **location**: Event location (1-500 characters)
    - **date_time**: Event date and time (ISO format)
    - **image_url**: Optional image URL (max 1000 characters)
    - **capacity**: Optional capacity limit (minimum 1)
    - **is_public**: Whether event is public (default: true)

    **Returns:**
    - Created event with all details

    **Errors:**
    - 401: Not authenticated
    - 403: Only hosts can create events
    - 404: Creator not found
    """
    # Only hosts, unihosts, and professors can create events
    if current_user.user_type not in ['host', 'unihost', 'professor']:
        raise HTTPException(
            status_code=403,
            detail="Only hosts can create events. Please upgrade to a host account."
        )

    # Hosts, unihosts, and professors must be verified to create events
    if current_user.user_type in ['host', 'unihost', 'professor'] and current_user.verification_status != 'verified':
        raise HTTPException(
            status_code=403,
            detail="Your host account is pending approval. You'll be notified once approved and can then create events."
        )

    # Validate event date/time is not in the past (using Tashkent timezone)
    now_tashkent = datetime.now(TASHKENT_TZ)
    event_datetime = event_data.date_time
    # Make event_datetime timezone-aware if it isn't
    if event_datetime.tzinfo is None:
        event_datetime = event_datetime.replace(tzinfo=TASHKENT_TZ)
    else:
        event_datetime = event_datetime.astimezone(TASHKENT_TZ)

    if event_datetime < now_tashkent:
        raise HTTPException(
            status_code=400,
            detail="Event date and time cannot be in the past."
        )

    # Validate registration deadline (required field)
    deadline = event_data.registration_deadline
    if deadline.tzinfo is None:
        deadline = deadline.replace(tzinfo=TASHKENT_TZ)
    else:
        deadline = deadline.astimezone(TASHKENT_TZ)

    if deadline < now_tashkent:
        raise HTTPException(
            status_code=400,
            detail="Registration deadline cannot be in the past."
        )
    if deadline >= event_datetime:
        raise HTTPException(
            status_code=400,
            detail="Registration deadline must be before the event start time."
        )

    try:
        event = EventService.create_event(
            db=db,
            event_data=event_data,
            creator_id=current_user.id
        )
    except Exception as e:
        db.rollback()  # Explicitly rollback on any error
        raise HTTPException(
            status_code=500,
            detail=f"Failed to create event: {str(e)}"
        )

    return EventDetailResponse(
        success=True,
        data=EventResponse.model_validate(event)
    )


@router.put("/{event_id}", response_model=EventDetailResponse)
async def update_event(
    event_id: UUID,
    event_data: EventUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update an event (owner only)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Request Body:**
    - Any fields from EventCreate (all optional for updates)

    **Returns:**
    - Updated event with all details

    **Errors:**
    - 401: Not authenticated
    - 403: Not the event owner
    - 404: Event not found
    """
    now_tashkent = datetime.now(TASHKENT_TZ)

    # Validate event date/time if being updated
    if event_data.date_time:
        event_datetime = event_data.date_time
        if event_datetime.tzinfo is None:
            event_datetime = event_datetime.replace(tzinfo=TASHKENT_TZ)
        else:
            event_datetime = event_datetime.astimezone(TASHKENT_TZ)

        if event_datetime < now_tashkent:
            raise HTTPException(
                status_code=400,
                detail="Event date and time cannot be in the past."
            )

    # Validate registration deadline if being updated
    if event_data.registration_deadline:
        deadline = event_data.registration_deadline
        if deadline.tzinfo is None:
            deadline = deadline.replace(tzinfo=TASHKENT_TZ)
        else:
            deadline = deadline.astimezone(TASHKENT_TZ)

        if deadline < now_tashkent:
            raise HTTPException(
                status_code=400,
                detail="Registration deadline cannot be in the past."
            )

        # Deadline must be before event start time
        # Use new date_time if provided, otherwise we'll check in service layer
        if event_data.date_time:
            evt_dt = event_data.date_time
            if evt_dt.tzinfo is None:
                evt_dt = evt_dt.replace(tzinfo=TASHKENT_TZ)
            else:
                evt_dt = evt_dt.astimezone(TASHKENT_TZ)
            if deadline >= evt_dt:
                raise HTTPException(
                    status_code=400,
                    detail="Registration deadline must be before the event start time."
                )

    event = EventService.update_event(
        db=db,
        event_id=event_id,
        event_data=event_data,
        user_id=current_user.id
    )

    return EventDetailResponse(
        success=True,
        data=EventResponse.model_validate(event)
    )


@router.delete("/{event_id}", response_model=MessageResponse)
async def delete_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete an event (owner only)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - Success message

    **Errors:**
    - 401: Not authenticated
    - 403: Not the event owner
    - 404: Event not found
    """
    EventService.delete_event(
        db=db,
        event_id=event_id,
        user_id=current_user.id
    )

    return MessageResponse(
        success=True,
        message="Event deleted successfully"
    )


@router.post("/{event_id}/deactivate", response_model=MessageResponse)
async def deactivate_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Deactivate an event (hide from public but preserve data)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - Success message

    **Errors:**
    - 401: Not authenticated
    - 403: Not the event owner
    - 404: Event not found
    """
    from app.models.event import EventStatus

    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    if event.creator_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the event owner can deactivate this event")

    event.status = EventStatus.INACTIVE
    db.commit()

    return MessageResponse(
        success=True,
        message="Event deactivated successfully"
    )


# Event interactions
@router.post("/{event_id}/register", response_model=MessageResponse)
async def register_for_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Register for an event (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - Success message

    **Errors:**
    - 404: Event not found
    - 400: Already registered or event at capacity
    - 401: Not authenticated
    - 403: Not authorized to register for private event
    """
    # Get the event first
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    registration = EventService.register_for_event(db=db, event_id=event_id, user_id=current_user.id, user=current_user)

    # Check for milestone notifications (10, 50, 100 attendees)
    registration_count = EventService.get_registration_count(db=db, event_id=event_id)
    NotificationService.check_and_notify_registration_milestone(
        db=db,
        event=event,
        current_registration_count=registration_count
    )

    # Return different message based on registration status
    if registration.status == RegistrationStatus.PENDING:
        # Notify user that their registration is pending
        NotificationService.create_notification(
            db=db,
            user_id=current_user.id,
            notification_type=NotificationType.REGISTRATION_PENDING,
            title="Registration Pending",
            message=f"Your registration for '{event.title}' is pending organizer approval.",
            related_event_id=event.id
        )
        # Notify event creator about new pending registration
        if event.creator_id != current_user.id:
            NotificationService.create_notification(
                db=db,
                user_id=event.creator_id,
                notification_type=NotificationType.REGISTRATION_PENDING,
                title="New Registration",
                message=f"{current_user.name} registered for your event '{event.title}' and is awaiting approval.",
                related_user_id=current_user.id,
                related_event_id=event.id
            )
        return MessageResponse(
            success=True,
            message="Registration submitted! Waiting for organizer approval.",
            data={"status": "pending", "requires_approval": True}
        )
    else:
        # Notify user of successful registration
        NotificationService.create_notification(
            db=db,
            user_id=current_user.id,
            notification_type=NotificationType.REGISTRATION_APPROVED,
            title="Registration Confirmed",
            message=f"You're registered for '{event.title}'!",
            related_event_id=event.id
        )
        return MessageResponse(
            success=True,
            message="Successfully registered for the event",
            data={"status": "registered", "requires_approval": False}
        )


@router.delete("/{event_id}/register", response_model=MessageResponse)
async def unregister_from_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Unregister from an event (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - Success message

    **Errors:**
    - 404: Event not found
    - 400: Not registered for this event
    - 401: Not authenticated
    """
    EventService.unregister_from_event(db=db, event_id=event_id, user_id=current_user.id)

    return MessageResponse(
        success=True,
        message="Successfully unregistered from the event"
    )


@router.get("/{event_id}/attendees", response_model=UserListResponse)
async def get_attendees(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get event attendees (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - List of users who are registered for the event
    - Each attendee includes: name, email, profile picture, and university (if available)

    **Access:**
    - Authentication required - only logged-in users can see attendees

    **Errors:**
    - 404: Event not found
    - 401: Not authenticated
    """
    attendees = EventService.get_event_attendees(db=db, event_id=event_id)

    # Convert to response models
    attendee_responses = [UserResponse.model_validate(attendee) for attendee in attendees]

    return UserListResponse(
        success=True,
        data=attendee_responses,
        meta={
            "total": len(attendee_responses)
        }
    )


@router.post("/{event_id}/like", response_model=MessageResponse)
async def like_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Like an event (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event to like

    **Returns:**
    - Success message

    **Errors:**
    - 400: Event already liked
    - 404: Event not found
    - 401: Not authenticated
    """
    # Get the event first
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    EventService.like_event(db=db, event_id=event_id, user_id=current_user.id)

    # Check for milestone notifications (10, 50, 100 likes)
    like_count = EventService.get_like_count(db=db, event_id=event_id)
    NotificationService.check_and_notify_like_milestone(
        db=db,
        event=event,
        current_like_count=like_count
    )

    return MessageResponse(
        success=True,
        message="Event liked successfully"
    )


@router.delete("/{event_id}/like", response_model=MessageResponse)
async def unlike_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Unlike an event (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event to unlike

    **Returns:**
    - Success message

    **Errors:**
    - 400: Event not liked
    - 404: Event not found
    - 401: Not authenticated
    """
    EventService.unlike_event(db=db, event_id=event_id, user_id=current_user.id)

    return MessageResponse(
        success=True,
        message="Event unliked successfully"
    )


@router.get("/{event_id}/likes")
async def get_event_likes(
    event_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all users who liked an event with connection status

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - List of users who liked the event, sorted with connections first

    **Notes:**
    - Public endpoint - no authentication required
    """
    likes = EventService.get_event_likes_with_connection_status(
        db=db,
        event_id=event_id,
        current_user_id=None
    )

    return {
        "success": True,
        "data": likes,
        "total": len(likes)
    }


@router.get("/{event_id}/wishlisted")
async def get_event_wishlisted(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all users who wishlisted an event (creator/admin only)
    """
    from app.models.wishlist import EventWishlist
    from sqlalchemy.orm import joinedload

    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    wishlists = db.query(EventWishlist).options(
        joinedload(EventWishlist.user)
    ).filter(
        EventWishlist.event_id == event_id
    ).order_by(EventWishlist.created_at.desc()).all()

    result = []
    for w in wishlists:
        user = w.user
        if not user:
            continue
        user_name = ""
        if user.first_name:
            user_name = user.first_name
        if user.last_name:
            user_name = f"{user_name} {user.last_name}".strip()
        if not user_name:
            user_name = user.name or user.email.split('@')[0]

        result.append({
            "user_id": str(user.id),
            "user_name": user_name,
            "user_avatar": user.profile_picture,
            "created_at": w.created_at.isoformat() if w.created_at else None,
        })

    return {
        "success": True,
        "data": result,
        "total": len(result)
    }


@router.post("/{event_id}/view")
async def record_view(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_current_user)
):
    """
    Record a view for an event (unique per user)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - Success message with current view count

    **Notes:**
    - Authenticated users: view is recorded (1 user = 1 view)
    - Unauthenticated users: returns current count without recording

    **Errors:**
    - 404: Event not found
    """
    user_id = current_user.id if current_user else None
    view_count = EventService.record_view(db=db, event_id=event_id, user_id=user_id)

    return {
        "success": True,
        "message": "View recorded" if current_user else "View count retrieved",
        "view_count": view_count
    }


@router.post("/{event_id}/wishlist", response_model=MessageResponse)
async def add_to_wishlist(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Add event to wishlist (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event to add to wishlist

    **Returns:**
    - Success message

    **Errors:**
    - 400: Event already in wishlist
    - 404: Event not found
    - 401: Not authenticated
    """
    EventService.add_to_wishlist(db=db, event_id=event_id, user_id=current_user.id)

    return MessageResponse(
        success=True,
        message="Event added to wishlist successfully"
    )


@router.delete("/{event_id}/wishlist", response_model=MessageResponse)
async def remove_from_wishlist(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Remove event from wishlist (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event to remove from wishlist

    **Returns:**
    - Success message

    **Errors:**
    - 400: Event not in wishlist
    - 404: Event not found
    - 401: Not authenticated
    """
    EventService.remove_from_wishlist(db=db, event_id=event_id, user_id=current_user.id)

    return MessageResponse(
        success=True,
        message="Event removed from wishlist successfully"
    )


# === Event Subscriptions (Notify Me) ===

@router.post("/{event_id}/subscribe", response_model=MessageResponse)
async def subscribe_to_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Subscribe to event notifications ("Notify Me" feature)

    Users can subscribe to receive notifications about an event without registering:
    - When spots become available (if event was full)
    - Before event starts (reminder)
    - When event details are updated

    **Path Parameters:**
    - **event_id**: UUID of the event to subscribe to

    **Returns:**
    - Success message

    **Errors:**
    - 400: Already subscribed or already registered
    - 404: Event not found
    - 401: Not authenticated
    """
    from app.models.event_subscription import EventSubscription
    from app.models.registration import EventRegistration, RegistrationStatus

    # Check event exists
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    # Check if already registered
    existing_registration = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.user_id == current_user.id,
        EventRegistration.status != RegistrationStatus.CANCELLED
    ).first()
    if existing_registration:
        raise HTTPException(status_code=400, detail="Already registered for this event")

    # Check if already subscribed
    existing_subscription = db.query(EventSubscription).filter(
        EventSubscription.event_id == event_id,
        EventSubscription.user_id == current_user.id,
        EventSubscription.unsubscribed_at.is_(None)
    ).first()
    if existing_subscription:
        raise HTTPException(status_code=400, detail="Already subscribed to this event")

    # Create subscription
    subscription = EventSubscription(
        event_id=event_id,
        user_id=current_user.id,
        notify_spot_open=True,
        notify_event_start=True,
        notify_event_update=True
    )
    db.add(subscription)
    db.commit()

    return MessageResponse(
        success=True,
        message="Subscribed to event notifications"
    )


@router.delete("/{event_id}/subscribe", response_model=MessageResponse)
async def unsubscribe_from_event(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Unsubscribe from event notifications

    **Path Parameters:**
    - **event_id**: UUID of the event to unsubscribe from

    **Returns:**
    - Success message

    **Errors:**
    - 400: Not subscribed to this event
    - 404: Event not found
    - 401: Not authenticated
    """
    from app.models.event_subscription import EventSubscription
    from datetime import datetime

    # Check event exists
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    # Find subscription
    subscription = db.query(EventSubscription).filter(
        EventSubscription.event_id == event_id,
        EventSubscription.user_id == current_user.id,
        EventSubscription.unsubscribed_at.is_(None)
    ).first()

    if not subscription:
        raise HTTPException(status_code=400, detail="Not subscribed to this event")

    # Mark as unsubscribed
    subscription.unsubscribed_at = datetime.utcnow()
    db.commit()

    return MessageResponse(
        success=True,
        message="Unsubscribed from event notifications"
    )


@router.get("/{event_id}/subscription")
async def get_subscription_status(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Check if user is subscribed to event notifications

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - is_subscribed: boolean
    - subscription details if subscribed
    """
    from app.models.event_subscription import EventSubscription

    subscription = db.query(EventSubscription).filter(
        EventSubscription.event_id == event_id,
        EventSubscription.user_id == current_user.id,
        EventSubscription.unsubscribed_at.is_(None)
    ).first()

    if subscription:
        return {
            "success": True,
            "is_subscribed": True,
            "subscribed_at": subscription.subscribed_at.isoformat(),
            "notify_spot_open": subscription.notify_spot_open,
            "notify_event_start": subscription.notify_event_start,
            "notify_event_update": subscription.notify_event_update
        }

    return {
        "success": True,
        "is_subscribed": False
    }


@router.get("/{event_id}/comments", response_model=CommentListResponse)
async def get_comments(
    event_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all comments for an event (public access)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - List of comments with author information

    **Access:**
    - Public - no authentication required

    **Errors:**
    - 404: Event not found
    """
    comments = CommentService.get_comments_for_event(db=db, event_id=event_id)

    # Convert to response models
    comment_responses = [CommentResponse.model_validate(comment) for comment in comments]

    return CommentListResponse(
        success=True,
        data=comment_responses
    )


@router.post("/{event_id}/comments", response_model=CommentDetailResponse)
async def create_comment(
    event_id: UUID,
    comment_data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a comment on an event (authentication required)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Request Body:**
    - **content**: Comment text (1-2000 characters)

    **Returns:**
    - Created comment with author information

    **Errors:**
    - 404: Event not found
    - 401: Not authenticated
    """
    # Get the event to access creator info
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    comment = CommentService.create_comment(
        db=db,
        event_id=event_id,
        user_id=current_user.id,
        content=comment_data.content
    )

    # Send notification to event creator (if commenter is not the creator)
    NotificationService.notify_event_comment(
        db=db,
        event_creator_id=event.creator_id,
        commenter=current_user,
        event=event,
        comment_id=comment.id
    )

    return CommentDetailResponse(
        success=True,
        data=CommentResponse.model_validate(comment)
    )


@router.delete("/{event_id}/comments/{comment_id}")
async def delete_comment(
    event_id: UUID,
    comment_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a comment (authentication required)

    Only the comment owner or the event host can delete a comment.

    **Path Parameters:**
    - **event_id**: UUID of the event
    - **comment_id**: UUID of the comment to delete

    **Returns:**
    - Success message

    **Errors:**
    - 404: Comment or event not found
    - 403: Not authorized to delete this comment
    - 401: Not authenticated
    """
    CommentService.delete_comment(
        db=db,
        comment_id=comment_id,
        user_id=current_user.id
    )

    return {
        "success": True,
        "message": "Comment deleted successfully"
    }


# === Registration Questions Endpoints ===

@router.get("/{event_id}/questions", response_model=EventQuestionsResponse)
async def get_event_questions(
    event_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all registration questions for an event (public access)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - List of questions for the event

    **Access:**
    - Public - no authentication required
    """
    questions = EventQuestionService.get_questions_for_event(db=db, event_id=event_id)
    question_responses = [QuestionResponse.from_orm_with_conversion(q) for q in questions]

    return EventQuestionsResponse(
        success=True,
        data=question_responses
    )


@router.post("/{event_id}/questions", response_model=QuestionDetailResponse)
async def add_question(
    event_id: UUID,
    question_data: QuestionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Add a registration question to an event (creator only)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Request Body:**
    - **question_text**: The question text
    - **question_type**: Type of question (short_text, long_text, multiple_choice, multiple_select)
    - **options**: List of options (required for multiple choice/select)
    - **is_required**: Whether the question is required
    - **order**: Display order

    **Returns:**
    - Created question

    **Errors:**
    - 400: Cannot add questions after registrations exist
    - 403: Not the event creator
    - 404: Event not found
    """
    question = EventQuestionService.create_question(
        db=db,
        event_id=event_id,
        question_data=question_data,
        user_id=current_user.id
    )

    return QuestionDetailResponse(
        success=True,
        data=QuestionResponse.from_orm_with_conversion(question)
    )


@router.delete("/{event_id}/questions/{question_id}")
async def delete_question(
    event_id: UUID,
    question_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Delete a registration question (creator only)

    **Path Parameters:**
    - **event_id**: UUID of the event
    - **question_id**: UUID of the question to delete

    **Returns:**
    - Success message

    **Errors:**
    - 400: Cannot delete questions after registrations exist
    - 403: Not the event creator
    - 404: Question not found
    """
    EventQuestionService.delete_question(
        db=db,
        question_id=question_id,
        user_id=current_user.id
    )

    return {
        "success": True,
        "message": "Question deleted successfully"
    }


@router.post("/{event_id}/register-with-responses", response_model=MessageResponse)
async def register_with_responses(
    event_id: UUID,
    responses: List[ResponseCreate],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Register for an event with question responses

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Request Body:**
    - List of responses, each containing:
      - **question_id**: UUID of the question
      - **text_response**: Text answer (for short/long text questions)
      - **selected_options**: List of selected options (for choice questions)

    **Returns:**
    - Success message

    **Errors:**
    - 400: Already registered, at capacity, or missing required answers
    - 404: Event not found
    - 401: Not authenticated
    """
    # Get the event first
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    registration = EventQuestionService.register_with_responses(
        db=db,
        event_id=event_id,
        user_id=current_user.id,
        responses=responses
    )

    # Check for milestone notifications (10, 50, 100 attendees)
    registration_count = EventService.get_registration_count(db=db, event_id=event_id)
    NotificationService.check_and_notify_registration_milestone(
        db=db,
        event=event,
        current_registration_count=registration_count
    )

    if registration.status == RegistrationStatus.PENDING:
        NotificationService.create_notification(
            db=db,
            user_id=current_user.id,
            notification_type=NotificationType.REGISTRATION_PENDING,
            title="Registration Pending",
            message=f"Your registration for '{event.title}' is pending organizer approval.",
            related_event_id=event.id
        )
        if event.creator_id != current_user.id:
            NotificationService.create_notification(
                db=db,
                user_id=event.creator_id,
                notification_type=NotificationType.REGISTRATION_PENDING,
                title="New Registration",
                message=f"{current_user.name} registered for your event '{event.title}' and is awaiting approval.",
                related_user_id=current_user.id,
                related_event_id=event.id
            )
        return MessageResponse(
            success=True,
            message="Registration submitted! Waiting for organizer approval.",
            data={"status": "pending", "requires_approval": True}
        )
    else:
        NotificationService.create_notification(
            db=db,
            user_id=current_user.id,
            notification_type=NotificationType.REGISTRATION_APPROVED,
            title="Registration Confirmed",
            message=f"You're registered for '{event.title}'!",
            related_event_id=event.id
        )
        return MessageResponse(
            success=True,
            message="Successfully registered for event",
            data={"status": "registered", "requires_approval": False}
        )


@router.get("/{event_id}/registrations-with-responses")
async def get_registrations_with_responses(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all registrations with their responses (creator only)

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - List of registrations with user info and their responses

    **Errors:**
    - 403: Not the event creator
    - 404: Event not found
    - 401: Not authenticated
    """
    registrations = EventQuestionService.get_registrations_with_responses(
        db=db,
        event_id=event_id,
        user_id=current_user.id
    )

    return {
        "success": True,
        "data": registrations
    }


@router.get("/{event_id}/pending-registrations")
async def get_pending_registrations(
    event_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all pending registrations for an event (organizer only).
    Only relevant for events with requires_approval=True.

    **Path Parameters:**
    - **event_id**: UUID of the event

    **Returns:**
    - List of pending registrations with user info

    **Errors:**
    - 403: Not the event creator/admin
    - 404: Event not found
    """
    registrations = EventService.get_pending_registrations(
        db=db,
        event_id=event_id,
        user_id=current_user.id
    )

    # Get event questions to include in response
    event = db.query(Event).filter(Event.id == event_id).first()
    questions = db.query(EventQuestion).filter(EventQuestion.event_id == event_id).all()
    questions_map = {str(q.id): {"id": str(q.id), "question_text": q.question_text, "question_type": q.question_type.value if hasattr(q.question_type, 'value') else str(q.question_type)} for q in questions}

    # Build response with user info and responses
    result = []
    for reg in registrations:
        user = db.query(User).filter(User.id == reg.user_id).first()

        # Get user profile data
        user_profile = None
        if user:
            # Handle user_type - could be enum or string
            user_type_val = None
            if user.user_type:
                user_type_val = user.user_type.value if hasattr(user.user_type, 'value') else str(user.user_type)

            user_profile = {
                "id": str(user.id),
                "name": f"{user.first_name or ''} {user.last_name or ''}".strip() or user.name,
                "email": user.email,
                "avatar": user.profile_picture,
                "user_type": user_type_val,
                "major": user.major,
                "year_of_study": user.year_of_study,
                "company_name": user.company_name,
                "bio": user.profile_data.get("bio") if user.profile_data else None,
            }

        # Get question responses for this registration
        responses = []
        if reg.responses:
            for resp in reg.responses:
                question_info = questions_map.get(str(resp.question_id), {})
                responses.append({
                    "question_id": str(resp.question_id),
                    "question_text": question_info.get("question_text", "Unknown question"),
                    "question_type": question_info.get("question_type"),
                    "text_response": resp.text_response,
                    "selected_options": resp.selected_options
                })

        result.append({
            "id": str(reg.id),
            "user_id": str(reg.user_id),
            "user_name": f"{user.first_name or ''} {user.last_name or ''}".strip() or user.name or user.email.split('@')[0] if user else "Unknown",
            "user_username": user.username if user else None,
            "user_email": user.email if user else None,
            "user_avatar": user.profile_picture if user else None,
            "registered_at": reg.registered_at.isoformat() if reg.registered_at else None,
            "status": reg.status.value,
            "user_profile": user_profile,
            "responses": responses,
            "has_responses": len(responses) > 0
        })

    return {
        "success": True,
        "data": result,
        "count": len(result),
        "has_questions": len(questions) > 0
    }


@router.post("/{event_id}/registrations/{registration_id}/approve", response_model=MessageResponse)
async def approve_registration(
    event_id: UUID,
    registration_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Approve a pending registration (organizer only).

    **Path Parameters:**
    - **event_id**: UUID of the event
    - **registration_id**: UUID of the registration to approve

    **Returns:**
    - Success message

    **Errors:**
    - 400: Registration not pending or event at capacity
    - 403: Not the event creator/admin
    - 404: Registration or event not found
    """
    registration = EventService.approve_registration(
        db=db,
        registration_id=registration_id,
        approver_id=current_user.id
    )

    # Notify the user their registration was approved
    event = db.query(Event).filter(Event.id == event_id).first()
    NotificationService.create_notification(
        db=db,
        user_id=registration.user_id,
        notification_type=NotificationType.REGISTRATION_APPROVED,
        title="Registration Approved",
        message=f"Your registration for '{event.title}' has been approved!" if event else "Your registration has been approved!",
        related_event_id=event_id
    )

    return MessageResponse(
        success=True,
        message="Registration approved successfully"
    )


@router.post("/{event_id}/registrations/{registration_id}/reject", response_model=MessageResponse)
async def reject_registration(
    event_id: UUID,
    registration_id: UUID,
    reason: str = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Reject a pending registration (organizer only).

    **Path Parameters:**
    - **event_id**: UUID of the event
    - **registration_id**: UUID of the registration to reject

    **Query Parameters:**
    - **reason**: Optional reason for rejection (sent to user)

    **Returns:**
    - Success message

    **Errors:**
    - 400: Registration not pending
    - 403: Not the event creator/admin
    - 404: Registration or event not found
    """
    registration = EventService.reject_registration(
        db=db,
        registration_id=registration_id,
        rejector_id=current_user.id,
        reason=reason
    )

    # Notify the user their registration was rejected
    event = db.query(Event).filter(Event.id == event_id).first()
    reason_text = f" Reason: {reason}" if reason else ""
    NotificationService.create_notification(
        db=db,
        user_id=registration.user_id,
        notification_type=NotificationType.REGISTRATION_REJECTED,
        title="Registration Not Approved",
        message=f"Your registration for '{event.title}' was not approved.{reason_text}" if event else f"Your registration was not approved.{reason_text}",
        related_event_id=event_id
    )

    return MessageResponse(
        success=True,
        message="Registration rejected"
    )
