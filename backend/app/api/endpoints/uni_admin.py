"""
University Admin endpoints for managing students and hosts
"""
from typing import List, Optional, Dict, Any
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import func, cast, Date, or_, String, text
from sqlalchemy.orm import Session
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.university import University
from app.services.notification import NotificationService
from app.services.email import EmailService

router = APIRouter()


class PendingUserResponse(BaseModel):
    """Response for a pending user"""
    id: str
    email: str
    username: Optional[str] = None
    name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    user_type: str
    verification_status: str
    company_name: Optional[str] = None
    company_description: Optional[str] = None
    profile_picture: Optional[str] = None
    created_at: datetime
    # Affiliation request fields
    university_email: Optional[str] = None
    affiliation_requested_at: Optional[datetime] = None
    is_affiliation_request: bool = False  # True if this is an affiliation request (not original signup)

    class Config:
        from_attributes = True


class PendingUsersListResponse(BaseModel):
    """Response for list of pending users"""
    pending_students: List[PendingUserResponse]
    pending_hosts: List[PendingUserResponse]
    pending_professors: List[PendingUserResponse] = []
    pending_affiliations: List[PendingUserResponse]  # Users requesting student affiliation
    total_pending: int


class UniAdminStatsResponse(BaseModel):
    """Response for uni admin dashboard stats"""
    total_users: int
    pending_students: int
    pending_hosts: int
    pending_professors: int = 0
    pending_affiliations: int  # Users requesting student affiliation
    verified_students: int
    verified_hosts: int
    verified_professors: int = 0
    total_events: int
    active_events: int


class VerificationRequest(BaseModel):
    """Request to verify/reject a user"""
    action: str  # 'verify' or 'reject'


class BulkVerificationRequest(BaseModel):
    """Request to bulk verify/reject users"""
    user_ids: List[str]
    action: str  # 'verify' or 'reject'


class BulkVerificationResponse(BaseModel):
    """Response for bulk verification"""
    success: bool
    processed: int
    skipped: int
    message: str




class UniversityUserResponse(BaseModel):
    """Response for a university user"""
    id: str
    email: str
    username: Optional[str] = None
    name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    user_type: str
    verification_status: str
    company_name: Optional[str] = None
    profile_picture: Optional[str] = None
    created_at: datetime
    verified_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class UniversityUsersListResponse(BaseModel):
    """Response for list of university users"""
    students: List[UniversityUserResponse]
    hosts: List[UniversityUserResponse]
    professors: List[UniversityUserResponse] = []
    total: int


class UniversityEventResponse(BaseModel):
    """Response for a university event"""
    id: str
    title: str
    description: Optional[str] = None
    category: str
    image_url: Optional[str] = None
    date_time: datetime
    duration_minutes: int
    location: Optional[str] = None
    capacity: Optional[int] = None
    is_public: bool
    status: str
    view_count: int
    created_at: datetime
    # Creator info
    creator_id: str
    creator_name: Optional[str] = None
    creator_email: Optional[str] = None
    # Stats
    registration_count: int = 0
    like_count: int = 0

    class Config:
        from_attributes = True


class UniversityEventsListResponse(BaseModel):
    """Response for list of university events"""
    events: List[UniversityEventResponse]
    total: int
    upcoming: int
    past: int


def require_uni_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to check if current user is a uni admin"""
    if current_user.user_type != 'uni_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. University admin privileges required."
        )
    if not current_user.university_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Uni admin must be associated with a university"
        )
    return current_user


@router.get("/stats", response_model=UniAdminStatsResponse)
def get_uni_admin_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Get dashboard statistics for uni admin.
    Only shows stats for users affiliated with admin's university.
    """
    university_id = current_user.university_id

    # Count users by type and verification status
    base_query = db.query(User).filter(User.university_id == university_id)

    # Pending students (original signups with user_type='student')
    pending_students = base_query.filter(
        User.user_type == 'student',
        User.verification_status == 'pending'
    ).count()

    # Pending hosts (unihost)
    pending_hosts = base_query.filter(
        User.user_type == 'unihost',
        User.verification_status == 'pending'
    ).count()

    # Pending affiliations (users requesting student affiliation - user_type is 'user' or 'host' but has pending status)
    pending_affiliations = base_query.filter(
        User.user_type.in_(['user', 'host']),
        User.verification_status == 'pending',
        User.university_email.isnot(None)  # Has a university email = affiliation request
    ).count()

    # Verified students
    verified_students = base_query.filter(
        User.user_type == 'student',
        User.verification_status == 'verified'
    ).count()

    # Verified hosts
    verified_hosts = base_query.filter(
        User.user_type == 'unihost',
        User.verification_status == 'verified'
    ).count()

    # Pending professors
    pending_professors = base_query.filter(
        User.user_type == 'professor',
        User.verification_status == 'pending'
    ).count()

    # Verified professors
    verified_professors = base_query.filter(
        User.user_type == 'professor',
        User.verification_status == 'verified'
    ).count()

    # Total users (excluding uni_admin themselves)
    total_users = base_query.filter(User.user_type != 'uni_admin').count()

    # Get event stats
    from app.models.event import Event
    total_events = db.query(Event).filter(Event.university_id == university_id).count()
    active_events = db.query(Event).filter(
        Event.university_id == university_id,
        Event.date_time >= datetime.utcnow()
    ).count()

    return UniAdminStatsResponse(
        total_users=total_users,
        pending_students=pending_students,
        pending_hosts=pending_hosts,
        pending_professors=pending_professors,
        pending_affiliations=pending_affiliations,
        verified_students=verified_students,
        verified_hosts=verified_hosts,
        verified_professors=verified_professors,
        total_events=total_events,
        active_events=active_events,
    )


@router.get("/pending", response_model=PendingUsersListResponse)
def get_pending_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Get all pending students, hosts, and affiliation requests for the uni admin's university.
    """
    university_id = current_user.university_id

    # Get pending students (original signups)
    pending_students_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == 'student',
        User.verification_status == 'pending'
    ).order_by(User.created_at.desc()).all()

    # Get pending hosts (unihost)
    pending_hosts_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == 'unihost',
        User.verification_status == 'pending'
    ).order_by(User.created_at.desc()).all()

    # Get pending professors
    pending_professors_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == 'professor',
        User.verification_status == 'pending'
    ).order_by(User.created_at.desc()).all()

    # Get pending affiliations (users requesting student affiliation)
    pending_affiliations_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type.in_(['user', 'host']),
        User.verification_status == 'pending',
        User.university_email.isnot(None)
    ).order_by(User.affiliation_requested_at.desc()).all()

    # Convert to response models
    pending_students = [
        PendingUserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            company_name=u.company_name,
            company_description=u.company_description,
            profile_picture=u.profile_picture,
            created_at=u.created_at,
            is_affiliation_request=False
        )
        for u in pending_students_query
    ]

    pending_hosts = [
        PendingUserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            company_name=u.company_name,
            company_description=u.company_description,
            profile_picture=u.profile_picture,
            created_at=u.created_at,
            is_affiliation_request=False
        )
        for u in pending_hosts_query
    ]

    pending_affiliations = [
        PendingUserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            company_name=u.company_name,
            company_description=u.company_description,
            profile_picture=u.profile_picture,
            created_at=u.created_at,
            university_email=u.university_email,
            affiliation_requested_at=u.affiliation_requested_at,
            is_affiliation_request=True
        )
        for u in pending_affiliations_query
    ]

    pending_professors = [
        PendingUserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            company_name=u.company_name,
            company_description=u.company_description,
            profile_picture=u.profile_picture,
            created_at=u.created_at,
            is_affiliation_request=False
        )
        for u in pending_professors_query
    ]

    return PendingUsersListResponse(
        pending_students=pending_students,
        pending_hosts=pending_hosts,
        pending_professors=pending_professors,
        pending_affiliations=pending_affiliations,
        total_pending=len(pending_students) + len(pending_hosts) + len(pending_professors) + len(pending_affiliations)
    )


@router.get("/users", response_model=UniversityUsersListResponse)
def get_university_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Get all verified students and hosts for the uni admin's university.
    """
    university_id = current_user.university_id

    # Get verified students
    students_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == 'student',
        User.verification_status == 'verified'
    ).order_by(User.created_at.desc()).all()

    # Get verified hosts (unihost)
    hosts_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == 'unihost',
        User.verification_status == 'verified'
    ).order_by(User.created_at.desc()).all()

    # Get verified professors
    professors_query = db.query(User).filter(
        User.university_id == university_id,
        User.user_type == 'professor',
        User.verification_status == 'verified'
    ).order_by(User.created_at.desc()).all()

    def _to_user_response(u):
        return UniversityUserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name or f"{u.first_name or ''} {u.last_name or ''}".strip() or u.email,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            company_name=u.company_name,
            profile_picture=u.profile_picture,
            created_at=u.created_at,
            verified_at=u.verified_at
        )

    students = [_to_user_response(u) for u in students_query]
    hosts = [_to_user_response(u) for u in hosts_query]
    professors = [_to_user_response(u) for u in professors_query]

    return UniversityUsersListResponse(
        students=students,
        hosts=hosts,
        professors=professors,
        total=len(students) + len(hosts) + len(professors)
    )


@router.get("/events", response_model=UniversityEventsListResponse)
def get_university_events(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Get all events for the uni admin's university.
    Includes events created by university hosts (unihost users).
    """
    from app.models.event import Event
    from app.models.registration import EventRegistration
    from app.models.like import EventLike

    university_id = current_user.university_id

    # Get all events for this university
    events_query = db.query(Event).filter(
        Event.university_id == university_id
    ).order_by(Event.date_time.desc()).all()

    now = datetime.utcnow()
    upcoming_count = 0
    past_count = 0

    events = []
    for event in events_query:
        # Count upcoming vs past
        if event.date_time >= now:
            upcoming_count += 1
        else:
            past_count += 1

        # Get registration count
        registration_count = db.query(EventRegistration).filter(
            EventRegistration.event_id == event.id
        ).count()

        # Get like count
        like_count = db.query(EventLike).filter(
            EventLike.event_id == event.id
        ).count()

        # Get creator info
        creator = event.creator
        creator_name = creator.name if creator else None
        creator_email = creator.email if creator else None

        events.append(UniversityEventResponse(
            id=str(event.id),
            title=event.title,
            description=event.description,
            category=event.category,
            image_url=event.image_url,
            date_time=event.date_time,
            duration_minutes=event.duration_minutes,
            location=event.location,
            capacity=event.capacity,
            is_public=event.is_public,
            status=event.status,
            view_count=event.view_count,
            created_at=event.created_at,
            creator_id=str(event.creator_id),
            creator_name=creator_name,
            creator_email=creator_email,
            registration_count=registration_count,
            like_count=like_count
        ))

    return UniversityEventsListResponse(
        events=events,
        total=len(events),
        upcoming=upcoming_count,
        past=past_count
    )


@router.post("/verify/{user_id}")
def verify_user(
    user_id: UUID,
    request: VerificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Verify or reject a pending student/host/affiliation request.

    - action: 'verify' to approve, 'reject' to deny

    For affiliation requests (users requesting student status):
    - On verify: user_type changes to 'student'
    - On reject: affiliation data is cleared, user reverts to normal status
    """
    if request.action not in ['verify', 'reject']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid action. Use 'verify' or 'reject'"
        )

    # Find the user
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    # Check that user belongs to admin's university
    if user.university_id != current_user.university_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User does not belong to your university"
        )

    # Check that user is pending
    if user.verification_status != 'pending':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User is already {user.verification_status}"
        )

    # Check if this is an affiliation request (user/host requesting student status)
    is_affiliation_request = user.user_type in ['user', 'host'] and user.university_email is not None

    # Capture values BEFORE commit (SQLAlchemy expires attrs after commit)
    user_email = user.email
    user_name = user.name or "User"
    user_id_val = user.id

    # Update verification status
    if request.action == 'verify':
        user.verification_status = 'verified'
        user.verified_by_id = current_user.id
        user.verified_at = datetime.utcnow()

        if is_affiliation_request:
            user.user_type = 'student'
            message = f"User {user_email} has been verified as a student"
        else:
            message = f"User {user_email} has been verified"
    else:
        if is_affiliation_request:
            user.university_id = None
            user.university_email = None
            user.verification_status = 'verified'
            user.affiliation_requested_at = None
            message = f"Affiliation request from {user_email} has been rejected"
        else:
            user.verification_status = 'rejected'
            user.verified_by_id = current_user.id
            user.verified_at = datetime.utcnow()
            message = f"User {user_email} has been rejected"

    # Capture final values BEFORE commit
    final_status = user.verification_status
    final_user_type = user.user_type

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error: {str(e)}"
        )

    # Send notification (non-critical, use fresh session reads)
    try:
        if is_affiliation_request:
            if request.action == 'verify':
                NotificationService.notify_student_verified(db, user_id_val, current_user)
        elif final_user_type == 'unihost':
            if request.action == 'verify':
                NotificationService.notify_host_approved(db, user_id_val, current_user)
            else:
                NotificationService.notify_host_rejected(db, user_id_val, current_user)
        elif final_user_type == 'student':
            if request.action == 'verify':
                NotificationService.notify_student_verified(db, user_id_val, current_user)
    except Exception:
        pass

    # Send email (non-critical)
    try:
        if request.action == 'verify':
            EmailService.send_account_approved_email(
                to_email=user_email,
                user_name=user_name,
                user_type=final_user_type
            )
        else:
            EmailService.send_account_rejected_email(
                to_email=user_email,
                user_name=user_name
            )
    except Exception:
        pass

    return {
        "success": True,
        "message": message,
        "user_id": str(user_id),
        "verification_status": final_status,
        "user_type": final_user_type
    }


@router.post("/bulk-verify", response_model=BulkVerificationResponse)
def bulk_verify_users(
    request: BulkVerificationRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Bulk verify or reject pending users.
    Only processes users that belong to admin's university and are pending.
    """
    if request.action not in ['verify', 'reject']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid action. Use 'verify' or 'reject'"
        )

    if not request.user_ids:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No user IDs provided"
        )

    processed = 0
    skipped = 0

    for uid_str in request.user_ids:
        try:
            uid = UUID(uid_str)
        except ValueError:
            skipped += 1
            continue

        user = db.query(User).filter(User.id == uid).first()
        if not user:
            skipped += 1
            continue

        # Must belong to admin's university and be pending
        if user.university_id != current_user.university_id or user.verification_status != 'pending':
            skipped += 1
            continue

        is_affiliation_request = user.user_type in ['user', 'host'] and user.university_email is not None

        if request.action == 'verify':
            user.verification_status = 'verified'
            user.verified_by_id = current_user.id
            user.verified_at = datetime.utcnow()
            if is_affiliation_request:
                user.user_type = 'student'
        else:
            if is_affiliation_request:
                user.university_id = None
                user.university_email = None
                user.verification_status = 'verified'
                user.affiliation_requested_at = None
            else:
                user.verification_status = 'rejected'
                user.verified_by_id = current_user.id
                user.verified_at = datetime.utcnow()

        processed += 1

    # Commit all verification changes first
    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error: {str(e)}"
        )

    # Then send notifications and emails (non-critical)
    for uid_str in request.user_ids:
        try:
            uid = UUID(uid_str)
            user = db.query(User).filter(User.id == uid).first()
            if not user:
                continue

            u_email = user.email
            u_name = user.name or "User"
            u_type = user.user_type
            u_id = user.id
            is_affiliation_request = u_type == 'student' and user.university_email is not None

            # Send notifications
            try:
                if is_affiliation_request and request.action == 'verify':
                    NotificationService.notify_student_verified(db, u_id, current_user)
                elif u_type == 'unihost':
                    if request.action == 'verify':
                        NotificationService.notify_host_approved(db, u_id, current_user)
                    else:
                        NotificationService.notify_host_rejected(db, u_id, current_user)
                elif u_type == 'student' and request.action == 'verify':
                    NotificationService.notify_student_verified(db, u_id, current_user)
            except Exception:
                pass

            # Send email
            try:
                if request.action == 'verify':
                    EmailService.send_account_approved_email(
                        to_email=u_email,
                        user_name=u_name,
                        user_type=u_type
                    )
                else:
                    EmailService.send_account_rejected_email(
                        to_email=u_email,
                        user_name=u_name
                    )
            except Exception:
                pass
        except Exception:
            pass

    action_word = "verified" if request.action == 'verify' else "rejected"
    return BulkVerificationResponse(
        success=True,
        processed=processed,
        skipped=skipped,
        message=f"Successfully {action_word} {processed} users, skipped {skipped}"
    )


@router.post("/unverify/{user_id}")
def unverify_user(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """
    Remove a verified user from the university.
    Sets verification_status to 'unverified' and clears university association.
    """
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.university_id != current_user.university_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="User does not belong to your university"
        )

    if user.verification_status != 'verified':
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"User is not verified (current status: {user.verification_status})"
        )

    # Cannot unverify yourself
    if user.id == current_user.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot remove yourself from the university"
        )

    user_email = user.email

    user.verification_status = 'unverified'
    user.verified_by_id = None
    user.verified_at = None
    user.university_id = None

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Database error: {str(e)}"
        )

    return {
        "success": True,
        "message": f"User {user_email} has been removed from the university",
        "user_id": str(user_id)
    }


# ---- University Info ----

class UpdateUniversityNameRequest(BaseModel):
    """Request to update university name"""
    name: str


@router.put("/university-name")
def update_university_name(
    request: UpdateUniversityNameRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
):
    """Update university name. Only uni_admin and super_admin can do this."""
    name = request.name.strip()
    if not name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="University name cannot be empty")

    university = db.query(University).filter(University.id == current_user.university_id).first()
    if not university:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="University not found")

    # Check for duplicate name
    existing = db.query(University).filter(
        University.name == name,
        University.id != university.id
    ).first()
    if existing:
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="A university with this name already exists")

    university.name = name
    db.commit()

    return {"success": True, "university_name": university.name}


# ---- Analytics ----

@router.get("/analytics")
def get_university_analytics(
    days: int = Query(default=30, ge=7, le=365),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_uni_admin)
) -> Dict[str, Any]:
    """
    University-level analytics dashboard.
    Returns summary stats, user type distribution, time series, and top events.
    """
    from app.models.event import Event
    from app.models.registration import EventRegistration, RegistrationStatus
    from app.models.view import EventView
    from app.models.like import EventLike
    from app.models.comment import Comment
    from app.models.wishlist import EventWishlist

    from app.core.config import today_local

    university_id = current_user.university_id
    end_date = today_local()
    start_date = end_date - timedelta(days=days - 1)

    # --- Summary ---
    total_users = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.user_type != 'uni_admin'
    ).scalar() or 0

    total_verified_users = db.query(func.count(User.id)).filter(
        User.university_id == university_id,
        User.user_type != 'uni_admin',
        User.verification_status == 'verified'
    ).scalar() or 0

    # University events = events with university_id set OR created by any university member
    uni_user_ids = db.query(User.id).filter(User.university_id == university_id).subquery()
    uni_event_ids = db.query(Event.id).filter(
        or_(
            Event.university_id == university_id,
            Event.creator_id.in_(uni_user_ids)
        )
    ).subquery()

    total_events = db.query(func.count(Event.id)).filter(
        Event.id.in_(db.query(uni_event_ids))
    ).scalar() or 0

    total_attendees = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id.in_(db.query(uni_event_ids)),
        text("event_registrations.status::text IN ('REGISTERED', 'ATTENDED')")
    ).scalar() or 0

    total_views = db.query(func.count(EventView.id)).filter(
        EventView.event_id.in_(db.query(uni_event_ids))
    ).scalar() or 0

    total_likes = db.query(func.count(EventLike.id)).filter(
        EventLike.event_id.in_(db.query(uni_event_ids))
    ).scalar() or 0

    total_comments = db.query(func.count(Comment.id)).filter(
        Comment.event_id.in_(db.query(uni_event_ids))
    ).scalar() or 0

    total_wishlisted = db.query(func.count(EventWishlist.id)).filter(
        EventWishlist.event_id.in_(db.query(uni_event_ids))
    ).scalar() or 0

    # --- User type distribution (verified only) ---
    user_type_rows = db.query(
        User.user_type,
        func.count(User.id)
    ).filter(
        User.university_id == university_id,
        User.user_type != 'uni_admin',
        User.verification_status == 'verified'
    ).group_by(User.user_type).all()

    user_type_distribution = {row[0]: row[1] for row in user_type_rows}

    # --- Public vs Private events ---
    public_events = db.query(func.count(Event.id)).filter(
        Event.id.in_(db.query(uni_event_ids)),
        Event.is_public == True
    ).scalar() or 0

    private_events = db.query(func.count(Event.id)).filter(
        Event.id.in_(db.query(uni_event_ids)),
        Event.is_public == False
    ).scalar() or 0

    # --- Time series: user growth (by verified_at = when they joined the university) ---
    user_growth_raw = db.query(
        cast(User.verified_at, Date).label('date'),
        func.count(User.id).label('count')
    ).filter(
        User.university_id == university_id,
        User.user_type != 'uni_admin',
        User.verification_status == 'verified',
        User.verified_at.isnot(None),
        cast(User.verified_at, Date) >= start_date
    ).group_by(cast(User.verified_at, Date)).order_by('date').all()

    user_growth_map = {str(r.date): r.count for r in user_growth_raw}
    user_growth = []
    current = start_date
    while current <= end_date:
        ds = str(current)
        user_growth.append({"date": ds, "count": user_growth_map.get(ds, 0)})
        current += timedelta(days=1)

    # --- Time series: event creation ---
    event_creation_raw = db.query(
        cast(Event.created_at, Date).label('date'),
        func.count(Event.id).label('count')
    ).filter(
        Event.id.in_(db.query(uni_event_ids)),
        cast(Event.created_at, Date) >= start_date
    ).group_by(cast(Event.created_at, Date)).order_by('date').all()

    event_creation_map = {str(r.date): r.count for r in event_creation_raw}
    event_creation = []
    current = start_date
    while current <= end_date:
        ds = str(current)
        event_creation.append({"date": ds, "count": event_creation_map.get(ds, 0)})
        current += timedelta(days=1)

    # --- Time series: registration trend ---
    reg_trend_raw = db.query(
        cast(EventRegistration.registered_at, Date).label('date'),
        func.count(EventRegistration.id).label('count')
    ).filter(
        EventRegistration.event_id.in_(db.query(uni_event_ids)),
        cast(EventRegistration.registered_at, Date) >= start_date
    ).group_by(cast(EventRegistration.registered_at, Date)).order_by('date').all()

    reg_trend_map = {str(r.date): r.count for r in reg_trend_raw}
    registration_trend = []
    current = start_date
    while current <= end_date:
        ds = str(current)
        registration_trend.append({"date": ds, "count": reg_trend_map.get(ds, 0)})
        current += timedelta(days=1)

    # --- Time series: view trend ---
    view_trend_raw = db.query(
        cast(EventView.created_at, Date).label('date'),
        func.count(EventView.id).label('count')
    ).filter(
        EventView.event_id.in_(db.query(uni_event_ids)),
        cast(EventView.created_at, Date) >= start_date
    ).group_by(cast(EventView.created_at, Date)).order_by('date').all()

    view_trend_map = {str(r.date): r.count for r in view_trend_raw}
    view_trend = []
    current = start_date
    while current <= end_date:
        ds = str(current)
        view_trend.append({"date": ds, "count": view_trend_map.get(ds, 0)})
        current += timedelta(days=1)

    # --- Time series: like trend ---
    like_trend_raw = db.query(
        cast(EventLike.created_at, Date).label('date'),
        func.count(EventLike.id).label('count')
    ).filter(
        EventLike.event_id.in_(db.query(uni_event_ids)),
        cast(EventLike.created_at, Date) >= start_date
    ).group_by(cast(EventLike.created_at, Date)).order_by('date').all()

    like_trend_map = {str(r.date): r.count for r in like_trend_raw}
    like_trend = []
    current = start_date
    while current <= end_date:
        ds = str(current)
        like_trend.append({"date": ds, "count": like_trend_map.get(ds, 0)})
        current += timedelta(days=1)

    # --- Time series: comment trend ---
    comment_trend_raw = db.query(
        cast(Comment.created_at, Date).label('date'),
        func.count(Comment.id).label('count')
    ).filter(
        Comment.event_id.in_(db.query(uni_event_ids)),
        cast(Comment.created_at, Date) >= start_date
    ).group_by(cast(Comment.created_at, Date)).order_by('date').all()

    comment_trend_map = {str(r.date): r.count for r in comment_trend_raw}
    comment_trend = []
    current = start_date
    while current <= end_date:
        ds = str(current)
        comment_trend.append({"date": ds, "count": comment_trend_map.get(ds, 0)})
        current += timedelta(days=1)

    return {
        "success": True,
        "period_days": days,
        "summary": {
            "total_users": total_users,
            "total_verified_users": total_verified_users,
            "total_events": total_events,
            "total_registrations": total_attendees,
            "total_views": total_views,
            "total_likes": total_likes,
            "total_comments": total_comments,
            "total_wishlisted": total_wishlisted,
        },
        "user_type_distribution": user_type_distribution,
        "event_visibility": {
            "public": public_events,
            "private": private_events,
        },
        "user_growth": user_growth,
        "event_creation": event_creation,
        "registration_trend": registration_trend,
        "view_trend": view_trend,
        "like_trend": like_trend,
        "comment_trend": comment_trend,
    }
