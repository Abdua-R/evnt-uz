"""
Speaker endpoints for managing event speakers/guests
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from pydantic import BaseModel, EmailStr
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user, get_current_user_optional
from app.models.user import User
from app.models.event import Event
from app.models.speaker import Speaker, EventSpeaker, InvitationStatus
from app.services.email import EmailService

router = APIRouter()


# ==================== SCHEMAS ====================

class SpeakerCreate(BaseModel):
    """Schema for creating a speaker"""
    name: str
    email: EmailStr
    title: Optional[str] = None
    company: Optional[str] = None
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    twitter_url: Optional[str] = None
    website_url: Optional[str] = None


class SpeakerUpdate(BaseModel):
    """Schema for updating a speaker"""
    name: Optional[str] = None
    email: Optional[EmailStr] = None
    title: Optional[str] = None
    company: Optional[str] = None
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    twitter_url: Optional[str] = None
    website_url: Optional[str] = None


class SpeakerResponse(BaseModel):
    """Response schema for a speaker"""
    id: str
    user_id: Optional[str] = None
    name: str
    email: str
    title: Optional[str] = None
    company: Optional[str] = None
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    twitter_url: Optional[str] = None
    website_url: Optional[str] = None
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True


class SpeakerListResponse(BaseModel):
    """Response schema for list of speakers"""
    speakers: List[SpeakerResponse]
    total: int


class AddSpeakerToEventRequest(BaseModel):
    """Request to add a speaker to an event"""
    speaker_id: Optional[str] = None  # Existing speaker record ID
    user_id: Optional[str] = None  # Platform user ID - auto-creates/finds speaker from user
    role: Optional[str] = None  # e.g., "Keynote Speaker", "Panelist"
    topic: Optional[str] = None  # What they'll speak about
    invitation_message: Optional[str] = None  # Custom invitation message


class EventSpeakerResponse(BaseModel):
    """Response schema for an event speaker"""
    id: str
    speaker: SpeakerResponse
    role: Optional[str] = None
    topic: Optional[str] = None
    invitation_status: str
    invited_at: datetime
    responded_at: Optional[datetime] = None

    class Config:
        from_attributes = True


# ==================== SPEAKER CRUD ====================

@router.get("", response_model=SpeakerListResponse)
def list_speakers(
    search: Optional[str] = Query(None, description="Search by name or company"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional)
):
    """
    List all active speakers.
    Available for selection when creating events.
    """
    query = db.query(Speaker).filter(Speaker.is_active == True)

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            (Speaker.name.ilike(search_term)) |
            (Speaker.company.ilike(search_term)) |
            (Speaker.title.ilike(search_term))
        )

    total = query.count()
    speakers = query.order_by(Speaker.name).offset(skip).limit(limit).all()

    return SpeakerListResponse(
        speakers=[
            SpeakerResponse(
                id=str(s.id),
                user_id=str(s.user_id) if s.user_id else None,
                name=s.name,
                email=s.email,
                title=s.title,
                company=s.company,
                bio=s.bio,
                photo_url=s.photo_url,
                linkedin_url=s.linkedin_url,
                twitter_url=s.twitter_url,
                website_url=s.website_url,
                is_active=s.is_active,
                created_at=s.created_at
            )
            for s in speakers
        ],
        total=total
    )


@router.post("", response_model=SpeakerResponse, status_code=status.HTTP_201_CREATED)
def create_speaker(
    speaker_data: SpeakerCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new speaker.
    Only hosts and admins can create speakers.
    """
    # Check if user has permission (host, unihost, uni_admin, super_admin)
    allowed_types = ['host', 'unihost', 'uni_admin', 'super_admin']
    if current_user.user_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event organizers and admins can create speakers"
        )

    # Check if speaker with same email already exists
    existing = db.query(Speaker).filter(Speaker.email == speaker_data.email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A speaker with this email already exists"
        )

    speaker = Speaker(
        name=speaker_data.name,
        email=speaker_data.email,
        title=speaker_data.title,
        company=speaker_data.company,
        bio=speaker_data.bio,
        photo_url=speaker_data.photo_url,
        linkedin_url=speaker_data.linkedin_url,
        twitter_url=speaker_data.twitter_url,
        website_url=speaker_data.website_url
    )
    db.add(speaker)
    db.commit()
    db.refresh(speaker)

    return SpeakerResponse(
        id=str(speaker.id),
        user_id=str(speaker.user_id) if speaker.user_id else None,
        name=speaker.name,
        email=speaker.email,
        title=speaker.title,
        company=speaker.company,
        bio=speaker.bio,
        photo_url=speaker.photo_url,
        linkedin_url=speaker.linkedin_url,
        twitter_url=speaker.twitter_url,
        website_url=speaker.website_url,
        is_active=speaker.is_active,
        created_at=speaker.created_at
    )


@router.get("/{speaker_id}", response_model=SpeakerResponse)
def get_speaker(
    speaker_id: UUID,
    db: Session = Depends(get_db)
):
    """Get a specific speaker by ID."""
    speaker = db.query(Speaker).filter(Speaker.id == speaker_id).first()
    if not speaker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Speaker not found"
        )

    return SpeakerResponse(
        id=str(speaker.id),
        user_id=str(speaker.user_id) if speaker.user_id else None,
        name=speaker.name,
        email=speaker.email,
        title=speaker.title,
        company=speaker.company,
        bio=speaker.bio,
        photo_url=speaker.photo_url,
        linkedin_url=speaker.linkedin_url,
        twitter_url=speaker.twitter_url,
        website_url=speaker.website_url,
        is_active=speaker.is_active,
        created_at=speaker.created_at
    )


@router.put("/{speaker_id}", response_model=SpeakerResponse)
def update_speaker(
    speaker_id: UUID,
    speaker_data: SpeakerUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a speaker. Only hosts and admins can update."""
    allowed_types = ['host', 'unihost', 'uni_admin', 'super_admin']
    if current_user.user_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event organizers and admins can update speakers"
        )

    speaker = db.query(Speaker).filter(Speaker.id == speaker_id).first()
    if not speaker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Speaker not found"
        )

    # Update fields if provided
    update_data = speaker_data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(speaker, field, value)

    db.commit()
    db.refresh(speaker)

    return SpeakerResponse(
        id=str(speaker.id),
        user_id=str(speaker.user_id) if speaker.user_id else None,
        name=speaker.name,
        email=speaker.email,
        title=speaker.title,
        company=speaker.company,
        bio=speaker.bio,
        photo_url=speaker.photo_url,
        linkedin_url=speaker.linkedin_url,
        twitter_url=speaker.twitter_url,
        website_url=speaker.website_url,
        is_active=speaker.is_active,
        created_at=speaker.created_at
    )


# ==================== EVENT SPEAKERS ====================

@router.get("/event/{event_id}", response_model=List[EventSpeakerResponse])
def get_event_speakers(
    event_id: UUID,
    db: Session = Depends(get_db)
):
    """Get all speakers assigned to an event."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    event_speakers = db.query(EventSpeaker).filter(
        EventSpeaker.event_id == event_id
    ).all()

    return [
        EventSpeakerResponse(
            id=str(es.id),
            speaker=SpeakerResponse(
                id=str(es.speaker.id),
                user_id=str(es.speaker.user_id) if es.speaker.user_id else None,
                name=es.speaker.name,
                email=es.speaker.email,
                title=es.speaker.title,
                company=es.speaker.company,
                bio=es.speaker.bio,
                photo_url=es.speaker.photo_url,
                linkedin_url=es.speaker.linkedin_url,
                twitter_url=es.speaker.twitter_url,
                website_url=es.speaker.website_url,
                is_active=es.speaker.is_active,
                created_at=es.speaker.created_at
            ),
            role=es.role,
            topic=es.topic,
            invitation_status=es.invitation_status.value,
            invited_at=es.invited_at,
            responded_at=es.responded_at
        )
        for es in event_speakers
    ]


@router.post("/event/{event_id}", response_model=EventSpeakerResponse)
def add_speaker_to_event(
    event_id: UUID,
    request: AddSpeakerToEventRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Add a speaker to an event and send invitation email.
    Only the event creator or admins can add speakers.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Check permission
    is_creator = str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin']
    if not is_creator and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator or admins can add speakers"
        )

    # Get or create speaker
    speaker = None

    if request.user_id:
        # Find or create speaker from platform user
        target_user = db.query(User).filter(User.id == UUID(request.user_id)).first()
        if not target_user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="User not found"
            )
        # Check if a speaker record already exists for this user
        speaker = db.query(Speaker).filter(Speaker.user_id == target_user.id).first()
        if not speaker:
            # Auto-create speaker from user profile
            speaker = Speaker(
                user_id=target_user.id,
                name=target_user.name or target_user.username or "Speaker",
                email=target_user.email or f"{target_user.id}@placeholder.local",
                title=None,
                company=None,
                bio=None,
                photo_url=target_user.profile_picture,
            )
            db.add(speaker)
            db.commit()
            db.refresh(speaker)
    elif request.speaker_id:
        speaker = db.query(Speaker).filter(Speaker.id == UUID(request.speaker_id)).first()

    if not speaker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Speaker not found. Provide either speaker_id or user_id."
        )

    # Check if speaker already added to this event
    existing = db.query(EventSpeaker).filter(
        EventSpeaker.event_id == event_id,
        EventSpeaker.speaker_id == speaker.id
    ).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Speaker is already added to this event"
        )

    # Create event speaker assignment
    event_speaker = EventSpeaker(
        event_id=event_id,
        speaker_id=speaker.id,
        role=request.role,
        topic=request.topic,
        invitation_message=request.invitation_message,
        invitation_status=InvitationStatus.PENDING
    )
    db.add(event_speaker)
    db.commit()
    db.refresh(event_speaker)

    # Send invitation email to speaker
    try:
        organizer_name = current_user.first_name or current_user.name or "Event Organizer"
        EmailService.send_speaker_invitation_email(
            to_email=speaker.email,
            speaker_name=speaker.name,
            event_title=event.title,
            event_date=event.date_time,
            event_location=event.location,
            organizer_name=organizer_name,
            role=request.role,
            topic=request.topic,
            custom_message=request.invitation_message
        )
    except Exception as e:
        # Log error but don't fail the request
        print(f"Failed to send speaker invitation email: {e}")

    return EventSpeakerResponse(
        id=str(event_speaker.id),
        speaker=SpeakerResponse(
            id=str(speaker.id),
            user_id=str(speaker.user_id) if speaker.user_id else None,
            name=speaker.name,
            email=speaker.email,
            title=speaker.title,
            company=speaker.company,
            bio=speaker.bio,
            photo_url=speaker.photo_url,
            linkedin_url=speaker.linkedin_url,
            twitter_url=speaker.twitter_url,
            website_url=speaker.website_url,
            is_active=speaker.is_active,
            created_at=speaker.created_at
        ),
        role=event_speaker.role,
        topic=event_speaker.topic,
        invitation_status=event_speaker.invitation_status.value,
        invited_at=event_speaker.invited_at,
        responded_at=event_speaker.responded_at
    )


@router.delete("/event/{event_id}/{speaker_id}")
def remove_speaker_from_event(
    event_id: UUID,
    speaker_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Remove a speaker from an event."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Check permission
    is_creator = str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin']
    if not is_creator and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator or admins can remove speakers"
        )

    event_speaker = db.query(EventSpeaker).filter(
        EventSpeaker.event_id == event_id,
        EventSpeaker.speaker_id == speaker_id
    ).first()

    if not event_speaker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Speaker not found in this event"
        )

    db.delete(event_speaker)
    db.commit()

    return {"success": True, "message": "Speaker removed from event"}


@router.put("/event/{event_id}/{speaker_id}/status")
def update_speaker_invitation_status(
    event_id: UUID,
    speaker_id: UUID,
    new_status: InvitationStatus,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Update speaker invitation status (authenticated).
    Speaker must be linked to current user or organizer/admin.
    """
    event_speaker = db.query(EventSpeaker).filter(
        EventSpeaker.event_id == event_id,
        EventSpeaker.speaker_id == speaker_id
    ).first()

    if not event_speaker:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Speaker invitation not found"
        )

    # Check permission: speaker's user, event creator, or admin
    speaker = db.query(Speaker).filter(Speaker.id == speaker_id).first()
    is_speaker_user = (speaker and speaker.user_id and str(speaker.user_id) == str(current_user.id)) or \
                      (speaker and speaker.email == current_user.email)
    event = db.query(Event).filter(Event.id == event_id).first()
    is_creator = event and str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin']

    if not is_speaker_user and not is_creator and not is_admin:
        raise HTTPException(status_code=403, detail="Not authorized to update this invitation")

    event_speaker.invitation_status = new_status
    event_speaker.responded_at = datetime.utcnow()
    db.commit()

    return {
        "success": True,
        "message": f"Invitation status updated to {new_status.value}",
        "status": new_status.value
    }


# ==================== SPEAKER "ME" ENDPOINTS ====================

class SpeakerInvitationResponse(BaseModel):
    """Response for a speaker invitation with event details"""
    id: str
    event_id: str
    event_title: str
    event_date: Optional[datetime] = None
    event_location: Optional[str] = None
    role: Optional[str] = None
    topic: Optional[str] = None
    invitation_status: str
    invitation_message: Optional[str] = None
    invited_at: datetime
    responded_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class SpeakerEventResponse(BaseModel):
    """Response for an event where user is accepted speaker"""
    id: str
    event_id: str
    event_title: str
    event_date: Optional[datetime] = None
    event_location: Optional[str] = None
    role: Optional[str] = None
    topic: Optional[str] = None

    class Config:
        from_attributes = True


class RespondToInvitationRequest(BaseModel):
    action: str  # "accept" or "decline"


class UpdateSpeakerProfileRequest(BaseModel):
    name: Optional[str] = None
    title: Optional[str] = None
    company: Optional[str] = None
    bio: Optional[str] = None
    photo_url: Optional[str] = None
    linkedin_url: Optional[str] = None
    twitter_url: Optional[str] = None
    website_url: Optional[str] = None


def _find_speaker_for_user(db: Session, user: User) -> Optional[Speaker]:
    """Find a Speaker record linked to this user by user_id or email."""
    speaker = db.query(Speaker).filter(Speaker.user_id == user.id).first()
    if not speaker:
        speaker = db.query(Speaker).filter(Speaker.email == user.email).first()
    return speaker


@router.get("/me/invitations", response_model=List[SpeakerInvitationResponse])
def get_my_invitations(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all speaker invitations for the current user."""
    speaker = _find_speaker_for_user(db, current_user)
    if not speaker:
        return []

    event_speakers = db.query(EventSpeaker).filter(
        EventSpeaker.speaker_id == speaker.id
    ).order_by(EventSpeaker.invited_at.desc()).all()

    result = []
    for es in event_speakers:
        event = db.query(Event).filter(Event.id == es.event_id).first()
        if event:
            result.append(SpeakerInvitationResponse(
                id=str(es.id),
                event_id=str(event.id),
                event_title=event.title,
                event_date=event.date_time,
                event_location=event.location,
                role=es.role,
                topic=es.topic,
                invitation_status=es.invitation_status.value,
                invitation_message=es.invitation_message,
                invited_at=es.invited_at,
                responded_at=es.responded_at
            ))

    return result


@router.put("/me/invitations/{invitation_id}/respond")
def respond_to_invitation(
    invitation_id: UUID,
    data: RespondToInvitationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Accept or decline a speaker invitation."""
    speaker = _find_speaker_for_user(db, current_user)
    if not speaker:
        raise HTTPException(status_code=404, detail="No speaker profile found for your account")

    event_speaker = db.query(EventSpeaker).filter(
        EventSpeaker.id == invitation_id,
        EventSpeaker.speaker_id == speaker.id
    ).first()
    if not event_speaker:
        raise HTTPException(status_code=404, detail="Invitation not found")

    if data.action == "accept":
        event_speaker.invitation_status = InvitationStatus.ACCEPTED
    elif data.action == "decline":
        event_speaker.invitation_status = InvitationStatus.DECLINED
    else:
        raise HTTPException(status_code=400, detail="Action must be 'accept' or 'decline'")

    event_speaker.responded_at = datetime.utcnow()
    db.commit()

    # Notify event creator
    event = db.query(Event).filter(Event.id == event_speaker.event_id).first()
    if event:
        try:
            creator = db.query(User).filter(User.id == event.creator_id).first()
            if creator:
                EmailService.send_speaker_response_email(
                    to_email=creator.email,
                    organizer_name=creator.name or creator.first_name or "Organizer",
                    speaker_name=speaker.name,
                    event_title=event.title,
                    accepted=(data.action == "accept")
                )
        except Exception as e:
            print(f"Failed to send speaker response email: {e}")

    return {
        "success": True,
        "message": f"Invitation {data.action}ed",
        "status": event_speaker.invitation_status.value
    }


@router.get("/me/profile", response_model=SpeakerResponse)
def get_my_speaker_profile(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get or auto-create a speaker profile for the current user."""
    speaker = _find_speaker_for_user(db, current_user)

    if not speaker:
        # Auto-create from user profile
        speaker = Speaker(
            user_id=current_user.id,
            name=current_user.name or f"{current_user.first_name or ''} {current_user.last_name or ''}".strip() or current_user.email,
            email=current_user.email,
            bio=None,
            is_active=True
        )
        db.add(speaker)
        db.commit()
        db.refresh(speaker)

    # Ensure user_id link
    if not speaker.user_id:
        speaker.user_id = current_user.id
        db.commit()
        db.refresh(speaker)

    return SpeakerResponse(
        id=str(speaker.id),
        user_id=str(speaker.user_id) if speaker.user_id else None,
        name=speaker.name,
        email=speaker.email,
        title=speaker.title,
        company=speaker.company,
        bio=speaker.bio,
        photo_url=speaker.photo_url,
        linkedin_url=speaker.linkedin_url,
        twitter_url=speaker.twitter_url,
        website_url=speaker.website_url,
        is_active=speaker.is_active,
        created_at=speaker.created_at
    )


@router.put("/me/profile", response_model=SpeakerResponse)
def update_my_speaker_profile(
    data: UpdateSpeakerProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update the current user's speaker profile."""
    speaker = _find_speaker_for_user(db, current_user)
    if not speaker:
        raise HTTPException(status_code=404, detail="No speaker profile found. Get /me/profile first to create one.")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        setattr(speaker, field, value)

    db.commit()
    db.refresh(speaker)

    return SpeakerResponse(
        id=str(speaker.id),
        user_id=str(speaker.user_id) if speaker.user_id else None,
        name=speaker.name,
        email=speaker.email,
        title=speaker.title,
        company=speaker.company,
        bio=speaker.bio,
        photo_url=speaker.photo_url,
        linkedin_url=speaker.linkedin_url,
        twitter_url=speaker.twitter_url,
        website_url=speaker.website_url,
        is_active=speaker.is_active,
        created_at=speaker.created_at
    )


@router.get("/me/events", response_model=List[SpeakerEventResponse])
def get_my_speaker_events(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all events where the current user is an accepted speaker."""
    speaker = _find_speaker_for_user(db, current_user)
    if not speaker:
        return []

    event_speakers = db.query(EventSpeaker).filter(
        EventSpeaker.speaker_id == speaker.id,
        EventSpeaker.invitation_status == InvitationStatus.ACCEPTED
    ).all()

    result = []
    for es in event_speakers:
        event = db.query(Event).filter(Event.id == es.event_id).first()
        if event:
            result.append(SpeakerEventResponse(
                id=str(es.id),
                event_id=str(event.id),
                event_title=event.title,
                event_date=event.date_time,
                event_location=event.location,
                role=es.role,
                topic=es.topic
            ))

    return result
