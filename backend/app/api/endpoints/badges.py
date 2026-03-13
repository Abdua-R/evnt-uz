"""
Badges and Competition Results endpoints
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.event import Event
from app.models.badge import Badge, BadgeType
from app.models.competition_result import CompetitionResult, Placement
from app.models.course import Course
from app.models.course_enrollment import CourseEnrollment
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.notification import Notification, NotificationType
from app.services.email import EmailService

router = APIRouter()


# ==================== SCHEMAS ====================

class BadgeResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    type: str
    weight: int
    awarded_by_name: Optional[str] = None
    event_id: Optional[str] = None
    event_title: Optional[str] = None
    course_id: Optional[str] = None
    course_name: Optional[str] = None
    awarded_at: datetime

    class Config:
        from_attributes = True


class CompetitionResultResponse(BaseModel):
    id: str
    event_id: str
    user_id: str
    user_name: str
    user_email: str
    user_profile_picture: Optional[str] = None
    placement: str
    created_at: datetime

    class Config:
        from_attributes = True


class AwardBestStudentRequest(BaseModel):
    course_id: str
    student_ids: List[str]
    badge_name: Optional[str] = None
    badge_description: Optional[str] = None


class RecordResultRequest(BaseModel):
    user_id: str
    placement: str


class RecordResultsRequest(BaseModel):
    results: List[RecordResultRequest]


# ==================== BADGE QUERIES ====================

def _badge_to_response(badge: Badge) -> BadgeResponse:
    awarded_by_name = None
    if badge.awarded_by:
        u = badge.awarded_by
        awarded_by_name = u.name or f"{u.first_name or ''} {u.last_name or ''}".strip() or u.email

    event_title = None
    if badge.event:
        event_title = badge.event.title

    course_name = None
    if badge.course:
        course_name = badge.course.name

    return BadgeResponse(
        id=str(badge.id),
        name=badge.name,
        description=badge.description,
        type=badge.type.value,
        weight=badge.weight,
        awarded_by_name=awarded_by_name,
        event_id=str(badge.event_id) if badge.event_id else None,
        event_title=event_title,
        course_id=str(badge.course_id) if badge.course_id else None,
        course_name=course_name,
        awarded_at=badge.awarded_at
    )


@router.get("/me", response_model=List[BadgeResponse])
def get_my_badges(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all badges for the current user."""
    badges = db.query(Badge).filter(
        Badge.awarded_to_id == current_user.id
    ).order_by(Badge.awarded_at.desc()).all()

    return [_badge_to_response(b) for b in badges]


class AwardedBadgeResponse(BaseModel):
    id: str
    name: str
    description: Optional[str] = None
    type: str
    weight: int
    awarded_to_name: str
    awarded_to_email: str
    event_id: Optional[str] = None
    event_title: Optional[str] = None
    course_id: Optional[str] = None
    course_name: Optional[str] = None
    awarded_at: datetime

    class Config:
        from_attributes = True


@router.get("/awarded-by-me", response_model=List[AwardedBadgeResponse])
def get_badges_awarded_by_me(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get all badges awarded by the current user (for professors)."""
    badges = db.query(Badge).filter(
        Badge.awarded_by_id == current_user.id
    ).order_by(Badge.awarded_at.desc()).all()

    result = []
    for b in badges:
        to_user = b.awarded_to
        to_name = to_user.name or f"{to_user.first_name or ''} {to_user.last_name or ''}".strip() or to_user.email if to_user else "Unknown"

        event_title = None
        if b.event:
            event_title = b.event.title

        course_name = None
        if b.course:
            course_name = b.course.name

        result.append(AwardedBadgeResponse(
            id=str(b.id),
            name=b.name,
            description=b.description,
            type=b.type.value,
            weight=b.weight,
            awarded_to_name=to_name,
            awarded_to_email=to_user.email if to_user else "",
            event_id=str(b.event_id) if b.event_id else None,
            event_title=event_title,
            course_id=str(b.course_id) if b.course_id else None,
            course_name=course_name,
            awarded_at=b.awarded_at
        ))

    return result


@router.get("/user/{user_id}", response_model=List[BadgeResponse])
def get_user_badges(
    user_id: UUID,
    db: Session = Depends(get_db)
):
    """Get all badges for a specific user (public)."""
    badges = db.query(Badge).filter(
        Badge.awarded_to_id == user_id
    ).order_by(Badge.awarded_at.desc()).all()

    return [_badge_to_response(b) for b in badges]


# ==================== BEST STUDENT BADGE ====================

@router.post("/best-student", response_model=List[BadgeResponse])
def award_best_student(
    data: AwardBestStudentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Professor awards 'Best Student' badges to top students in a course.
    """
    if current_user.user_type != 'professor':
        raise HTTPException(status_code=403, detail="Only professors can award best student badges")

    # Verify course ownership
    course = db.query(Course).filter(
        Course.id == UUID(data.course_id),
        Course.professor_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found or not owned by you")

    # Get enrolled student count for top 1% calculation
    enrolled_count = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.course_id == course.id
    ).scalar() or 0

    # Max badges: ceil(enrolled_count * 0.01), minimum 1 if any students
    import math
    max_badges = max(1, math.ceil(enrolled_count * 0.01)) if enrolled_count > 0 else 0

    if len(data.student_ids) > max_badges:
        raise HTTPException(
            status_code=400,
            detail=f"Can award at most {max_badges} badges (top 1% of {enrolled_count} enrolled students)"
        )

    badge_name = data.badge_name or f"Best Student - {course.name}"
    badge_desc = data.badge_description or f"Awarded as top student in {course.name}"
    if course.semester:
        badge_desc += f" ({course.semester})"

    created_badges = []
    for sid in data.student_ids:
        student_id = UUID(sid)

        # Verify student is enrolled
        enrollment = db.query(CourseEnrollment).filter(
            CourseEnrollment.course_id == course.id,
            CourseEnrollment.student_id == student_id
        ).first()
        if not enrollment:
            continue

        # Check if badge already awarded to this student for this course
        existing = db.query(Badge).filter(
            Badge.course_id == course.id,
            Badge.awarded_to_id == student_id,
            Badge.type == BadgeType.BEST_STUDENT
        ).first()
        if existing:
            continue

        badge = Badge(
            name=badge_name,
            description=badge_desc,
            type=BadgeType.BEST_STUDENT,
            weight=8,
            awarded_by_id=current_user.id,
            awarded_to_id=student_id,
            course_id=course.id
        )
        db.add(badge)
        created_badges.append(badge)

        # Create notification
        notification = Notification(
            user_id=student_id,
            type=NotificationType.BADGE_AWARDED,
            title="Badge Awarded!",
            message=f"You received '{badge_name}' from Prof. {current_user.name or current_user.first_name or 'your professor'}",
            related_id=str(course.id)
        )
        db.add(notification)

        # Send email
        student = db.query(User).filter(User.id == student_id).first()
        if student:
            try:
                EmailService.send_badge_awarded_email(
                    to_email=student.email,
                    user_name=student.name or student.first_name or "Student",
                    badge_name=badge_name,
                    badge_type="Best Student",
                    context_name=course.name
                )
            except Exception as e:
                print(f"Failed to send badge email: {e}")

    db.commit()
    for b in created_badges:
        db.refresh(b)

    return [_badge_to_response(b) for b in created_badges]


# ==================== COMPETITION RESULTS ====================

@router.get("/event/{event_id}/results", response_model=List[CompetitionResultResponse])
def get_event_results(
    event_id: UUID,
    db: Session = Depends(get_db)
):
    """Get competition results for an event."""
    results = db.query(CompetitionResult).filter(
        CompetitionResult.event_id == event_id
    ).all()

    response = []
    for r in results:
        user = r.user
        response.append(CompetitionResultResponse(
            id=str(r.id),
            event_id=str(r.event_id),
            user_id=str(r.user_id),
            user_name=user.name or f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email,
            user_email=user.email,
            user_profile_picture=user.profile_picture,
            placement=r.placement.value,
            created_at=r.created_at
        ))

    # Sort by placement order
    placement_order = {p.value: i for i, p in enumerate(Placement)}
    response.sort(key=lambda x: placement_order.get(x.placement, 99))

    return response


@router.post("/event/{event_id}/results", response_model=List[CompetitionResultResponse])
def record_results(
    event_id: UUID,
    data: RecordResultsRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Record competition results and auto-award badges based on event criteria."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    # Permission: event creator or admin
    is_creator = str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin']
    if not is_creator and not is_admin:
        raise HTTPException(status_code=403, detail="Only event creator or admins can record results")

    created_results = []
    for item in data.results:
        user_id = UUID(item.user_id)

        # Validate placement
        try:
            placement = Placement(item.placement)
        except ValueError:
            continue

        # Check user is registered
        reg = db.query(EventRegistration).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == user_id,
            EventRegistration.status.in_([RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED])
        ).first()
        if not reg:
            continue

        # Check if already has result
        existing = db.query(CompetitionResult).filter(
            CompetitionResult.event_id == event_id,
            CompetitionResult.user_id == user_id
        ).first()
        if existing:
            existing.placement = placement
            db.flush()
            created_results.append(existing)
            continue

        result = CompetitionResult(
            event_id=event_id,
            user_id=user_id,
            placement=placement,
            recorded_by_id=current_user.id
        )
        db.add(result)
        db.flush()
        created_results.append(result)

        # Create notification
        user = db.query(User).filter(User.id == user_id).first()
        if user:
            notification = Notification(
                user_id=user_id,
                type=NotificationType.COMPETITION_RESULT,
                title="Competition Result",
                message=f"You placed {placement.value.replace('_', ' ')} in '{event.title}'",
                related_id=str(event_id)
            )
            db.add(notification)

            # Send email
            try:
                EmailService.send_competition_result_email(
                    to_email=user.email,
                    user_name=user.name or user.first_name or "Participant",
                    event_title=event.title,
                    placement=placement.value.replace('_', ' ').title()
                )
            except Exception as e:
                print(f"Failed to send competition result email: {e}")

    # Auto-award badges based on event badge_criteria
    if event.badge_criteria:
        for r in created_results:
            criteria = event.badge_criteria.get(r.placement.value)
            if criteria:
                # Check if badge already exists
                existing_badge = db.query(Badge).filter(
                    Badge.event_id == event_id,
                    Badge.awarded_to_id == r.user_id,
                    Badge.type == BadgeType.COMPETITION
                ).first()
                if not existing_badge:
                    badge = Badge(
                        name=criteria.get("badge_name", f"{r.placement.value.replace('_', ' ').title()} - {event.title}"),
                        description=criteria.get("badge_description", f"Awarded for {r.placement.value.replace('_', ' ')} in {event.title}"),
                        type=BadgeType.COMPETITION,
                        weight=criteria.get("weight", 5),
                        awarded_by_id=current_user.id,
                        awarded_to_id=r.user_id,
                        event_id=event_id
                    )
                    db.add(badge)

    db.commit()

    # Build response
    response = []
    for r in created_results:
        db.refresh(r)
        user = r.user
        response.append(CompetitionResultResponse(
            id=str(r.id),
            event_id=str(r.event_id),
            user_id=str(r.user_id),
            user_name=user.name or f"{user.first_name or ''} {user.last_name or ''}".strip() or user.email,
            user_email=user.email,
            user_profile_picture=user.profile_picture,
            placement=r.placement.value,
            created_at=r.created_at
        ))

    return response


@router.delete("/event/{event_id}/results/{result_id}")
def delete_result(
    event_id: UUID,
    result_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a competition result."""
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")

    is_creator = str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin']
    if not is_creator and not is_admin:
        raise HTTPException(status_code=403, detail="Only event creator or admins can delete results")

    result = db.query(CompetitionResult).filter(
        CompetitionResult.id == result_id,
        CompetitionResult.event_id == event_id
    ).first()
    if not result:
        raise HTTPException(status_code=404, detail="Result not found")

    db.delete(result)
    db.commit()
    return {"success": True, "message": "Result deleted"}
