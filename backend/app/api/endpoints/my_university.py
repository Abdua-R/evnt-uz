"""
University info endpoint for authenticated university members (students, professors, unihosts).
Provides a read-only overview of the user's university plus tabbed data.
"""
from typing import Optional, List
from datetime import datetime
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session
from pydantic import BaseModel

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.university import University
from app.models.event import Event

router = APIRouter()


# ─── helpers ───────────────────────────────────────────────────────

def _require_university(current_user: User, db: Session):
    """Validate user has a university and return the university_id."""
    if not current_user.university_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="You are not affiliated with any university",
        )
    return current_user.university_id


# ─── schemas ───────────────────────────────────────────────────────

class MyUniversityInfoResponse(BaseModel):
    """Response for the authenticated user's university overview"""
    university_name: str
    university_domain: str
    total_verified_students: int
    total_verified_hosts: int
    total_verified_professors: int
    total_university_events: int
    upcoming_events: int
    user_verification_status: str
    user_role: str


class UniversityMemberResponse(BaseModel):
    id: UUID
    name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    username: Optional[str] = None
    profile_picture: Optional[str] = None
    user_type: str
    major: Optional[str] = None
    year_of_study: Optional[str] = None
    company_name: Optional[str] = None

    class Config:
        from_attributes = True


class UniversityMembersListResponse(BaseModel):
    members: List[UniversityMemberResponse]
    total: int


class UniversityEventResponse(BaseModel):
    id: UUID
    title: str
    description: Optional[str] = None
    category: Optional[str] = None
    image_url: Optional[str] = None
    date_time: datetime
    duration_minutes: int = 120
    location: Optional[str] = None
    location_type: Optional[str] = None
    capacity: Optional[int] = None
    entry_type: str = "free"
    is_public: bool = True
    status: Optional[str] = None
    view_count: int = 0
    like_count: int = 0
    comments_count: int = 0
    wishlist_count: int = 0
    creator_name: Optional[str] = None
    registration_count: int = 0
    tags: List[str] = []
    prize_pool_type: Optional[str] = None
    prize_pool_amount: Optional[str] = None
    prize_pool_currency: Optional[str] = None
    created_at: datetime


class UniversityEventsListResponse(BaseModel):
    events: List[UniversityEventResponse]
    total: int


# ─── /info ─────────────────────────────────────────────────────────

@router.get("/info", response_model=MyUniversityInfoResponse)
def get_my_university_info(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    university_id = _require_university(current_user, db)

    university = db.query(University).filter(
        University.id == university_id
    ).first()

    if not university:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="University not found",
        )

    total_verified_students = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.user_type == "student",
        User.verification_status == "verified",
    ).scalar() or 0

    total_verified_hosts = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.user_type == "unihost",
        User.verification_status == "verified",
    ).scalar() or 0

    total_verified_professors = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.user_type == "professor",
        User.verification_status == "verified",
    ).scalar() or 0

    total_university_events = db.query(func.count(Event.id)).filter(
        Event.university_id == university_id,
    ).scalar() or 0

    upcoming_events = db.query(func.count(Event.id)).filter(
        Event.university_id == university_id,
        Event.date_time >= datetime.utcnow(),
    ).scalar() or 0

    return MyUniversityInfoResponse(
        university_name=university.name,
        university_domain=university.domain,
        total_verified_students=total_verified_students,
        total_verified_hosts=total_verified_hosts,
        total_verified_professors=total_verified_professors,
        total_university_events=total_university_events,
        upcoming_events=upcoming_events,
        user_verification_status=current_user.verification_status,
        user_role=current_user.user_type,
    )


# ─── /events ──────────────────────────────────────────────────────

@router.get("/events", response_model=UniversityEventsListResponse)
def get_my_university_events(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    university_id = _require_university(current_user, db)

    from app.models.registration import EventRegistration
    from app.models.tag import Tag, event_tags
    from app.models.like import EventLike
    from app.models.comment import Comment
    from app.models.wishlist import EventWishlist

    query = db.query(Event).filter(Event.university_id == university_id)

    if search:
        term = f"%{search.lower()}%"
        # Find event IDs that have matching tags
        tag_event_ids = db.query(event_tags.c.event_id).join(
            Tag, Tag.id == event_tags.c.tag_id
        ).filter(Tag.name.ilike(term)).subquery()

        query = query.filter(
            or_(
                Event.title.ilike(term),
                Event.id.in_(tag_event_ids),
            )
        )

    query = query.order_by(Event.date_time.desc())
    events = query.all()

    result = []
    for ev in events:
        creator = db.query(User).filter(User.id == ev.creator_id).first()
        reg_count = db.query(func.count(EventRegistration.id)).filter(
            EventRegistration.event_id == ev.id
        ).scalar() or 0
        like_count = db.query(func.count(EventLike.id)).filter(
            EventLike.event_id == ev.id
        ).scalar() or 0
        comments_count = db.query(func.count(Comment.id)).filter(
            Comment.event_id == ev.id
        ).scalar() or 0
        wishlist_count = db.query(func.count(EventWishlist.id)).filter(
            EventWishlist.event_id == ev.id
        ).scalar() or 0

        # Get tags
        event_tag_names = db.query(Tag.name).join(
            event_tags, Tag.id == event_tags.c.tag_id
        ).filter(event_tags.c.event_id == ev.id).all()
        tag_list = [t[0] for t in event_tag_names]

        # Determine location type
        loc = (ev.location or "").lower()
        location_type = "Online" if loc in ("online", "virtual", "remote") else "Offline"

        result.append(UniversityEventResponse(
            id=ev.id,
            title=ev.title,
            description=ev.description,
            category=ev.category.value if ev.category else None,
            image_url=ev.image_url,
            date_time=ev.date_time,
            duration_minutes=ev.duration_minutes or 120,
            location=ev.location,
            location_type=location_type,
            capacity=ev.capacity,
            entry_type=ev.entry_type if isinstance(ev.entry_type, str) else (ev.entry_type.value if ev.entry_type else "free"),
            is_public=ev.is_public,
            status=ev.status.value if ev.status else None,
            view_count=ev.view_count or 0,
            like_count=like_count,
            comments_count=comments_count,
            wishlist_count=wishlist_count,
            creator_name=creator.name if creator else None,
            registration_count=reg_count,
            tags=tag_list,
            prize_pool_type=ev.prize_pool_type,
            prize_pool_amount=str(ev.prize_pool_amount) if ev.prize_pool_amount else None,
            prize_pool_currency=ev.prize_pool_currency,
            created_at=ev.created_at,
        ))

    return UniversityEventsListResponse(events=result, total=len(result))


# ─── /members ─────────────────────────────────────────────────────

@router.get("/members", response_model=UniversityMembersListResponse)
def get_my_university_members(
    role: str = Query(..., description="Filter by role: student, professor, unihost"),
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    university_id = _require_university(current_user, db)

    allowed_roles = ["student", "professor", "unihost"]
    if role not in allowed_roles:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Role must be one of: {', '.join(allowed_roles)}",
        )

    query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == role,
        User.verification_status == "verified",
    )

    if search:
        term = f"%{search.lower()}%"
        query = query.filter(
            or_(
                User.name.ilike(term),
                User.first_name.ilike(term),
                User.last_name.ilike(term),
                User.username.ilike(term),
                User.major.ilike(term),
                User.company_name.ilike(term),
            )
        )

    query = query.order_by(User.name)
    members = query.all()

    return UniversityMembersListResponse(
        members=[
            UniversityMemberResponse(
                id=m.id,
                name=m.name,
                first_name=m.first_name,
                last_name=m.last_name,
                username=m.username,
                profile_picture=m.profile_picture,
                user_type=m.user_type,
                major=m.major,
                year_of_study=m.year_of_study,
                company_name=m.company_name,
            )
            for m in members
        ],
        total=len(members),
    )
