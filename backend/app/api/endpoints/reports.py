"""
Report endpoints
"""
from typing import Optional
from uuid import UUID
from pydantic import BaseModel, field_validator
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session, joinedload

from app.db.base import get_db
from app.api.deps import get_current_user, get_optional_current_user
from app.models.user import User
from app.models.event import Event
from app.models.report import Report, ReportType
from app.services.notification import NotificationService
from app.models.notification import NotificationType

router = APIRouter()


class ReportCreate(BaseModel):
    report_type: str
    reported_user_id: Optional[str] = None
    reported_event_id: Optional[str] = None
    reason: str

    @field_validator("reason")
    @classmethod
    def reason_min_length(cls, v: str) -> str:
        if len(v.strip()) < 10:
            raise ValueError("Reason must be at least 10 characters")
        return v.strip()


class ContactMessageCreate(BaseModel):
    name: str
    email: str
    subject: str
    message: str

    @field_validator("message")
    @classmethod
    def message_min_length(cls, v: str) -> str:
        if len(v.strip()) < 10:
            raise ValueError("Message must be at least 10 characters")
        return v.strip()

    @field_validator("subject")
    @classmethod
    def subject_not_empty(cls, v: str) -> str:
        if not v.strip():
            raise ValueError("Subject is required")
        return v.strip()


class ReportStatusUpdate(BaseModel):
    status: str

    @field_validator("status")
    @classmethod
    def validate_status(cls, v: str) -> str:
        if v not in ("reviewed", "dismissed"):
            raise ValueError("Status must be 'reviewed' or 'dismissed'")
        return v


def _serialize_report(report: Report) -> dict:
    """Serialize a report with its relationships."""
    result = {
        "id": str(report.id),
        "report_type": report.report_type.value if hasattr(report.report_type, 'value') else report.report_type,
        "reason": report.reason,
        "subject": report.subject,
        "contact_name": report.contact_name,
        "contact_email": report.contact_email,
        "status": report.status,
        "created_at": report.created_at.isoformat() if report.created_at else None,
        "reporter": None,
        "reported_user": None,
        "reported_event": None,
    }
    if report.reporter:
        result["reporter"] = {
            "id": str(report.reporter.id),
            "name": report.reporter.name or report.reporter.first_name or "Unknown",
            "email": report.reporter.email,
        }
    if report.reported_user:
        result["reported_user"] = {
            "id": str(report.reported_user.id),
            "name": report.reported_user.name or report.reported_user.first_name or "Unknown",
            "email": report.reported_user.email,
        }
    if report.reported_event:
        result["reported_event"] = {
            "id": str(report.reported_event.id),
            "title": report.reported_event.title,
        }
    return result


@router.post("/contact", status_code=status.HTTP_201_CREATED)
async def submit_contact_message(
    data: ContactMessageCreate,
    current_user: Optional[User] = Depends(get_optional_current_user),
    db: Session = Depends(get_db)
):
    """Submit a contact message. Works for both authenticated and unauthenticated users."""
    report = Report(
        reporter_id=current_user.id if current_user else None,
        report_type=ReportType.CONTACT,
        subject=data.subject,
        contact_name=data.name.strip(),
        contact_email=data.email.strip(),
        reason=data.message,
    )

    db.add(report)
    db.commit()

    # Notify super admin(s)
    super_admins = db.query(User).filter(User.user_type == "super_admin").all()
    for admin in super_admins:
        NotificationService.create_notification(
            db=db,
            user_id=admin.id,
            notification_type=NotificationType.CONTACT_MESSAGE,
            title="New Contact Message",
            message=f"{data.name} sent a message: {data.subject}",
        )

    return {"success": True, "message": "Message sent successfully"}


@router.post("", status_code=status.HTTP_201_CREATED)
async def create_report(
    data: ReportCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Submit a report on an event or user profile."""

    # Validate report_type
    if data.report_type not in ("event", "user"):
        raise HTTPException(status_code=400, detail="report_type must be 'event' or 'user'")

    # Validate target is provided
    if data.report_type == "event" and not data.reported_event_id:
        raise HTTPException(status_code=400, detail="reported_event_id is required for event reports")
    if data.report_type == "user" and not data.reported_user_id:
        raise HTTPException(status_code=400, detail="reported_user_id is required for user reports")

    if data.report_type == "event":
        event = db.query(Event).filter(Event.id == data.reported_event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        if event.creator_id == current_user.id:
            raise HTTPException(status_code=400, detail="You cannot report your own event")

        # Check report limit (max 3 per user per target)
        existing_count = db.query(Report).filter(
            Report.reporter_id == current_user.id,
            Report.report_type == ReportType.EVENT,
            Report.reported_event_id == event.id
        ).count()
        if existing_count >= 3:
            raise HTTPException(status_code=400, detail="You have reached the maximum of 3 reports for this event")

        owner_id = event.creator_id

        report = Report(
            reporter_id=current_user.id,
            report_type=ReportType.EVENT,
            reported_event_id=event.id,
            reason=data.reason
        )

    else:  # user report
        reported_user = db.query(User).filter(User.id == data.reported_user_id).first()
        if not reported_user:
            raise HTTPException(status_code=404, detail="User not found")
        if reported_user.id == current_user.id:
            raise HTTPException(status_code=400, detail="You cannot report yourself")

        # Check report limit (max 3 per user per target)
        existing_count = db.query(Report).filter(
            Report.reporter_id == current_user.id,
            Report.report_type == ReportType.USER,
            Report.reported_user_id == reported_user.id
        ).count()
        if existing_count >= 3:
            raise HTTPException(status_code=400, detail="You have reached the maximum of 3 reports for this user")

        owner_id = reported_user.id

        report = Report(
            reporter_id=current_user.id,
            report_type=ReportType.USER,
            reported_user_id=reported_user.id,
            reason=data.reason
        )

    db.add(report)
    db.commit()

    # Notify the content owner
    NotificationService.notify_report_received(
        db=db,
        owner_id=owner_id,
        reporter_id=current_user.id,
        report_type=data.report_type,
        reason=data.reason,
        event_id=report.reported_event_id
    )

    # Notify super admin(s)
    super_admins = db.query(User).filter(User.user_type == "super_admin").all()
    for admin in super_admins:
        NotificationService.notify_admin_new_report(
            db=db,
            admin_id=admin.id,
            reporter_id=current_user.id,
            report_type=data.report_type,
            reported_user_id=report.reported_user_id,
            event_id=report.reported_event_id
        )

    return {"success": True, "message": "Report submitted successfully"}


@router.get("/admin")
async def get_admin_reports(
    report_type: Optional[str] = Query(None),
    report_status: Optional[str] = Query(None, alias="status"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Super admin: get all reports."""
    if current_user.user_type != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")

    query = db.query(Report).options(
        joinedload(Report.reporter),
        joinedload(Report.reported_user),
        joinedload(Report.reported_event),
    )

    if report_type and report_type in ("event", "user", "contact"):
        query = query.filter(Report.report_type == report_type)
    if report_status and report_status in ("pending", "reviewed", "dismissed"):
        query = query.filter(Report.status == report_status)

    total = query.count()
    reports = query.order_by(Report.created_at.desc()).offset(skip).limit(limit).all()

    return {
        "reports": [_serialize_report(r) for r in reports],
        "total": total,
    }


@router.get("/my-events")
async def get_my_event_reports(
    event_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Host: get reports on their events."""
    query = db.query(Report).options(
        joinedload(Report.reporter),
        joinedload(Report.reported_event),
    ).join(
        Event, Report.reported_event_id == Event.id
    ).filter(
        Report.report_type == ReportType.EVENT,
        Event.creator_id == current_user.id
    )

    if event_id:
        query = query.filter(Report.reported_event_id == event_id)

    total = query.count()
    reports = query.order_by(Report.created_at.desc()).all()

    return {
        "reports": [_serialize_report(r) for r in reports],
        "total": total,
    }


@router.put("/{report_id}/status")
async def update_report_status(
    report_id: UUID,
    data: ReportStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Super admin: update report status."""
    if current_user.user_type != "super_admin":
        raise HTTPException(status_code=403, detail="Super admin access required")

    report = db.query(Report).filter(Report.id == report_id).first()

    if not report:
        raise HTTPException(status_code=404, detail="Report not found")

    report.status = data.status
    db.commit()

    return {"success": True, "message": f"Report status updated to {data.status}"}
