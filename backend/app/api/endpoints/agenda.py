"""
Event Agenda/Schedule endpoints
"""
from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.event import Event
from app.models.agenda import EventAgendaItem
from app.models.speaker import Speaker
from app.schemas.agenda import (
    AgendaItemCreate,
    AgendaItemUpdate,
    AgendaItemResponse,
    AgendaItemListResponse,
    AgendaItemResponseWrapper,
    SpeakerBrief
)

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
    """Check if user can modify event agenda"""
    if event.creator_id != user.id and user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event organizer can modify agenda"
        )


def build_agenda_response(item: EventAgendaItem) -> AgendaItemResponse:
    """Build response with speaker info"""
    speaker_brief = None
    if item.speaker:
        speaker_brief = SpeakerBrief(
            id=item.speaker.id,
            name=item.speaker.name,
            title=item.speaker.title,
            company=item.speaker.company,
            photo_url=item.speaker.photo_url
        )

    return AgendaItemResponse(
        id=item.id,
        event_id=item.event_id,
        title=item.title,
        description=item.description,
        start_time=item.start_time,
        end_time=item.end_time,
        speaker_id=item.speaker_id,
        speaker_name=item.speaker_name,
        location=item.location,
        order=item.order,
        session_type=item.session_type,
        allow_separate_registration=item.allow_separate_registration,
        capacity=item.capacity,
        speaker=speaker_brief,
        created_at=item.created_at,
        updated_at=item.updated_at
    )


@router.get("/{event_id}/agenda", response_model=AgendaItemListResponse)
async def get_event_agenda(
    event_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get all agenda items for an event.

    Public endpoint - anyone can view event agenda.
    Items are sorted by order then start_time.
    """
    event = get_event_or_404(db, event_id)

    items = db.query(EventAgendaItem).filter(
        EventAgendaItem.event_id == event_id
    ).order_by(
        EventAgendaItem.order,
        EventAgendaItem.start_time
    ).all()

    return AgendaItemListResponse(
        success=True,
        event_id=event_id,
        items=[build_agenda_response(item) for item in items],
        count=len(items)
    )


@router.post("/{event_id}/agenda", response_model=AgendaItemResponseWrapper, status_code=status.HTTP_201_CREATED)
async def create_agenda_item(
    event_id: UUID,
    item_data: AgendaItemCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a new agenda item for an event.

    Only event organizer or admins can create agenda items.
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    # Validate speaker_id if provided
    if item_data.speaker_id:
        speaker = db.query(Speaker).filter(Speaker.id == item_data.speaker_id).first()
        if not speaker:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Speaker not found"
            )

    # Validate times - only if end_time is provided
    from datetime import timedelta
    end_time = item_data.end_time
    if end_time:
        if end_time <= item_data.start_time:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="End time must be after start time"
            )
    else:
        # Default to 1 hour after start time if not provided
        end_time = item_data.start_time + timedelta(hours=1)

    agenda_item = EventAgendaItem(
        event_id=event_id,
        title=item_data.title,
        description=item_data.description,
        start_time=item_data.start_time,
        end_time=end_time,
        speaker_id=item_data.speaker_id,
        speaker_name=item_data.speaker_name,
        location=item_data.location,
        order=item_data.order,
        session_type=item_data.session_type,
        allow_separate_registration=item_data.allow_separate_registration,
        capacity=item_data.capacity
    )

    db.add(agenda_item)
    db.commit()
    db.refresh(agenda_item)

    return AgendaItemResponseWrapper(
        success=True,
        data=build_agenda_response(agenda_item)
    )


@router.get("/{event_id}/agenda/{item_id}", response_model=AgendaItemResponseWrapper)
async def get_agenda_item(
    event_id: UUID,
    item_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Get a specific agenda item.
    """
    get_event_or_404(db, event_id)

    item = db.query(EventAgendaItem).filter(
        EventAgendaItem.id == item_id,
        EventAgendaItem.event_id == event_id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agenda item not found"
        )

    return AgendaItemResponseWrapper(
        success=True,
        data=build_agenda_response(item)
    )


@router.put("/{event_id}/agenda/{item_id}", response_model=AgendaItemResponseWrapper)
async def update_agenda_item(
    event_id: UUID,
    item_id: UUID,
    item_data: AgendaItemUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update an agenda item.

    Only event organizer or admins can update agenda items.
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    item = db.query(EventAgendaItem).filter(
        EventAgendaItem.id == item_id,
        EventAgendaItem.event_id == event_id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agenda item not found"
        )

    # Validate speaker_id if provided
    if item_data.speaker_id:
        speaker = db.query(Speaker).filter(Speaker.id == item_data.speaker_id).first()
        if not speaker:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Speaker not found"
            )

    # Update fields
    update_data = item_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(item, field, value)

    # Validate times after update
    if item.end_time <= item.start_time:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="End time must be after start time"
        )

    db.commit()
    db.refresh(item)

    return AgendaItemResponseWrapper(
        success=True,
        data=build_agenda_response(item)
    )


@router.delete("/{event_id}/agenda/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_agenda_item(
    event_id: UUID,
    item_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete an agenda item.

    Only event organizer or admins can delete agenda items.
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    item = db.query(EventAgendaItem).filter(
        EventAgendaItem.id == item_id,
        EventAgendaItem.event_id == event_id
    ).first()

    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Agenda item not found"
        )

    db.delete(item)
    db.commit()
    return None


@router.post("/{event_id}/agenda/reorder", response_model=AgendaItemListResponse)
async def reorder_agenda_items(
    event_id: UUID,
    item_ids: List[UUID],
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Reorder agenda items.

    Pass a list of item IDs in the desired order.
    Only event organizer or admins can reorder agenda items.
    """
    event = get_event_or_404(db, event_id)
    check_organizer_permission(event, current_user)

    items = db.query(EventAgendaItem).filter(
        EventAgendaItem.event_id == event_id
    ).all()

    item_dict = {item.id: item for item in items}

    for order, item_id in enumerate(item_ids):
        if item_id in item_dict:
            item_dict[item_id].order = order

    db.commit()

    # Fetch updated items
    items = db.query(EventAgendaItem).filter(
        EventAgendaItem.event_id == event_id
    ).order_by(
        EventAgendaItem.order,
        EventAgendaItem.start_time
    ).all()

    return AgendaItemListResponse(
        success=True,
        event_id=event_id,
        items=[build_agenda_response(item) for item in items],
        count=len(items)
    )
