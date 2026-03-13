"""
Event Messages endpoints
Send updates/messages to event registrants
"""
from typing import List, Optional
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status, BackgroundTasks
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.event import Event
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.event_message import EventMessage, MessageTarget
from app.schemas.event_message import (
    EventMessageCreate,
    EventMessageResponse,
    EventMessageListResponse,
    EventMessageResponseWrapper,
    SenderBrief
)
from app.services.email import EmailService
from app.core.config import settings

router = APIRouter()


def get_event_or_404(db: Session, event_id: UUID) -> Event:
    """Get event or raise 404"""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )
    return event


def check_organizer_permission(event: Event, user: User) -> None:
    """Check if user can send messages for this event"""
    if event.creator_id != user.id and user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event organizer can send messages"
        )


def get_target_registrations(db: Session, event_id: UUID, target: MessageTarget) -> List[EventRegistration]:
    """Get registrations based on target audience"""
    query = db.query(EventRegistration).filter(EventRegistration.event_id == event_id)

    if target == MessageTarget.ALL:
        # All non-cancelled registrations
        query = query.filter(EventRegistration.status != RegistrationStatus.CANCELLED)
    elif target == MessageTarget.REGISTERED:
        query = query.filter(EventRegistration.status == RegistrationStatus.REGISTERED)
    elif target == MessageTarget.PENDING:
        query = query.filter(EventRegistration.status == RegistrationStatus.PENDING)
    elif target == MessageTarget.ATTENDED:
        query = query.filter(EventRegistration.attended_at.isnot(None))

    return query.all()


def send_message_emails(
    registrations: List[EventRegistration],
    event: Event,
    subject: str,
    body: str,
    sender: User
):
    """Send emails to registrations (background task)"""
    for reg in registrations:
        if reg.user and reg.user.email:
            try:
                # Create event URL
                event_url = f"{settings.FRONTEND_URL}/event/{event.id}"

                # Use existing email service
                EmailService.send_event_updated_email(
                    to_email=reg.user.email,
                    user_name=reg.user.name or reg.user.first_name or "Attendee",
                    event_title=event.title,
                    changes_summary=f"<strong>{subject}</strong><br><br>{body}",
                    event_url=event_url,
                    frontend_url=settings.FRONTEND_URL
                )
            except Exception as e:
                print(f"Failed to send message to {reg.user.email}: {e}")


def build_message_response(message: EventMessage) -> EventMessageResponse:
    """Build response with sender info"""
    sender_brief = None
    if message.sender:
        sender_brief = SenderBrief(
            id=message.sender.id,
            name=message.sender.name or f"{message.sender.first_name} {message.sender.last_name or ''}".strip(),
            email=message.sender.email
        )

    return EventMessageResponse(
        id=message.id,
        event_id=message.event_id,
        sender=sender_brief,
        subject=message.subject,
        body=message.body,
        target=message.target.value,
        recipients_count=message.recipients_count,
        created_at=message.created_at
    )


@router.get("/{event_id}/messages", response_model=EventMessageListResponse)
async def get_event_messages(
    event_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get message history for an event.

    Only accessible by event organizer or admins.
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    messages = db.query(EventMessage).filter(
        EventMessage.event_id == event_id
    ).order_by(EventMessage.created_at.desc()).all()

    return EventMessageListResponse(
        success=True,
        event_id=event_id,
        messages=[build_message_response(m) for m in messages],
        count=len(messages)
    )


@router.post("/{event_id}/messages", response_model=EventMessageResponseWrapper, status_code=status.HTTP_201_CREATED)
async def send_message_to_registrants(
    event_id: UUID,
    message_data: EventMessageCreate,
    background_tasks: BackgroundTasks,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Send a message to event registrants.

    The message will be sent via email to all matching registrants.

    **Target options:**
    - all: All non-cancelled registrations
    - registered: Only confirmed registrants
    - pending: Only pending approval
    - attended: Only those who have checked in
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    # Get target registrations
    target = MessageTarget(message_data.target.value)
    registrations = get_target_registrations(db, event_id, target)

    if not registrations:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"No registrants found for target '{message_data.target.value}'"
        )

    # Create message record
    message = EventMessage(
        event_id=event_id,
        sender_id=current_user.id,
        subject=message_data.subject,
        body=message_data.body,
        target=target,
        recipients_count=str(len(registrations))
    )

    db.add(message)
    db.commit()
    db.refresh(message)

    # Send emails in background
    background_tasks.add_task(
        send_message_emails,
        registrations,
        event,
        message_data.subject,
        message_data.body,
        current_user
    )

    return EventMessageResponseWrapper(
        success=True,
        data=build_message_response(message),
        recipients_count=len(registrations)
    )


@router.get("/{event_id}/messages/{message_id}", response_model=EventMessageResponseWrapper)
async def get_message_detail(
    event_id: UUID,
    message_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a specific message detail.
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    message = db.query(EventMessage).filter(
        EventMessage.id == message_id,
        EventMessage.event_id == event_id
    ).first()

    if not message:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Message not found"
        )

    return EventMessageResponseWrapper(
        success=True,
        data=build_message_response(message),
        recipients_count=int(message.recipients_count)
    )
