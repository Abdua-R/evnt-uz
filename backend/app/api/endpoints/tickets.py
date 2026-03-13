"""
Ticket and QR Code endpoints
Handles ticket generation, QR codes, and verification for event check-in
"""
import io
import base64
import qrcode
from datetime import datetime
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException, status, Response
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user, get_current_user_optional
from app.models.user import User
from app.models.event import Event
from app.models.registration import EventRegistration, RegistrationStatus
from app.core.config import settings

router = APIRouter()


# ==================== SCHEMAS ====================

class TicketResponse(BaseModel):
    """Response schema for a ticket"""
    registration_id: str
    event_id: str
    event_title: str
    event_date: datetime
    event_location: str
    event_duration_minutes: int
    attendee_name: str
    attendee_email: str
    ticket_type: Optional[str] = None
    registration_status: str
    is_attended: bool
    attended_at: Optional[datetime] = None
    qr_code_url: str
    verify_url: str

    class Config:
        from_attributes = True


class TicketVerifyResponse(BaseModel):
    """Response for ticket verification (when QR is scanned)"""
    valid: bool
    registration_id: str
    event_id: str
    event_title: str
    event_date: datetime
    event_location: str
    attendee_name: str
    attendee_email: str
    ticket_type: Optional[str] = None
    registration_status: str
    is_attended: bool
    attended_at: Optional[datetime] = None
    can_check_in: bool
    message: str


class CheckInResponse(BaseModel):
    """Response for check-in action"""
    success: bool
    message: str
    registration_id: str
    attendee_name: str
    checked_in_at: datetime


# ==================== HELPER FUNCTIONS ====================

def generate_qr_code_base64(data: str) -> str:
    """
    Generate a QR code and return as base64 encoded PNG.

    Args:
        data: The data to encode in the QR code (URL or text)

    Returns:
        Base64 encoded PNG image string
    """
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")

    # Convert to bytes
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)

    # Encode to base64
    img_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
    return f"data:image/png;base64,{img_base64}"


def generate_qr_code_bytes(data: str) -> bytes:
    """
    Generate a QR code and return as PNG bytes.

    Args:
        data: The data to encode in the QR code

    Returns:
        PNG image bytes
    """
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(data)
    qr.make(fit=True)

    img = qr.make_image(fill_color="black", back_color="white")

    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)

    return buffer.getvalue()


def get_ticket_verify_url(registration_id: str) -> str:
    """
    Get the verification URL for a ticket.
    This URL is encoded in the QR code.

    IMPORTANT: FRONTEND_URL must be updated when deploying to production!
    """
    return f"{settings.FRONTEND_URL}/ticket/verify/{registration_id}"


# ==================== ENDPOINTS ====================

@router.get("/my-tickets")
def get_my_tickets(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all tickets for the current user.
    Returns tickets for upcoming and past events.
    """
    registrations = db.query(EventRegistration).filter(
        EventRegistration.user_id == current_user.id,
        EventRegistration.status != RegistrationStatus.CANCELLED
    ).all()

    tickets = []
    for reg in registrations:
        event = db.query(Event).filter(Event.id == reg.event_id).first()
        if not event:
            continue

        verify_url = get_ticket_verify_url(str(reg.id))

        tickets.append(TicketResponse(
            registration_id=str(reg.id),
            event_id=str(event.id),
            event_title=event.title,
            event_date=event.date_time,
            event_location=event.location,
            event_duration_minutes=event.duration_minutes,
            attendee_name=current_user.first_name or current_user.name or "Attendee",
            attendee_email=current_user.email,
            ticket_type=None,  # ticket_tier not implemented yet
            registration_status=reg.status.value,
            is_attended=reg.attended_at is not None,
            attended_at=reg.attended_at,
            qr_code_url=f"/api/tickets/{reg.id}/qr",
            verify_url=verify_url
        ))

    return {
        "tickets": tickets,
        "total": len(tickets)
    }


@router.get("/{registration_id}", response_model=TicketResponse)
def get_ticket(
    registration_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get a specific ticket by registration ID.
    User can only view their own tickets.
    """
    registration = db.query(EventRegistration).filter(
        EventRegistration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket not found"
        )

    # Check ownership
    if str(registration.user_id) != str(current_user.id):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You can only view your own tickets"
        )

    event = db.query(Event).filter(Event.id == registration.event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    verify_url = get_ticket_verify_url(str(registration.id))

    return TicketResponse(
        registration_id=str(registration.id),
        event_id=str(event.id),
        event_title=event.title,
        event_date=event.date_time,
        event_location=event.location,
        attendee_name=current_user.first_name or current_user.name or "Attendee",
        attendee_email=current_user.email,
        ticket_type=None,  # ticket_tier not implemented yet
        registration_status=registration.status.value,
        is_attended=registration.attended_at is not None,
        attended_at=registration.attended_at,
        qr_code_url=f"/api/tickets/{registration.id}/qr",
        verify_url=verify_url
    )


@router.get("/{registration_id}/qr")
def get_ticket_qr_code(
    registration_id: UUID,
    format: str = "png",  # "png" or "base64"
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user_optional)
):
    """
    Get the QR code for a ticket.

    The QR code contains a URL that, when scanned:
    - With native camera: Opens the verification page
    - With our app scanner: Directly processes the check-in

    Args:
        registration_id: The registration/ticket ID
        format: "png" returns image file, "base64" returns base64 encoded string
    """
    registration = db.query(EventRegistration).filter(
        EventRegistration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Ticket not found"
        )

    # Generate the verification URL
    verify_url = get_ticket_verify_url(str(registration_id))

    if format == "base64":
        qr_base64 = generate_qr_code_base64(verify_url)
        return {"qr_code": qr_base64, "verify_url": verify_url}
    else:
        # Return as PNG image
        qr_bytes = generate_qr_code_bytes(verify_url)
        return Response(
            content=qr_bytes,
            media_type="image/png",
            headers={
                "Content-Disposition": f"inline; filename=ticket-{registration_id}.png"
            }
        )


@router.get("/verify/{registration_id}", response_model=TicketVerifyResponse)
def verify_ticket(
    registration_id: UUID,
    db: Session = Depends(get_db)
):
    """
    Verify a ticket by registration ID.
    This endpoint is called when a QR code is scanned.

    Returns ticket validity and attendee information.
    No authentication required (so anyone scanning QR can see basic info).
    """
    registration = db.query(EventRegistration).filter(
        EventRegistration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid ticket - registration not found"
        )

    event = db.query(Event).filter(Event.id == registration.event_id).first()
    user = db.query(User).filter(User.id == registration.user_id).first()

    if not event or not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Invalid ticket - associated data not found"
        )

    # Determine if check-in is possible
    is_cancelled = registration.status == RegistrationStatus.CANCELLED
    is_already_attended = registration.attended_at is not None
    event_is_today_or_past = event.date_time.date() <= datetime.utcnow().date()

    can_check_in = (
        not is_cancelled and
        not is_already_attended and
        event_is_today_or_past
    )

    # Build message
    if is_cancelled:
        message = "This registration has been cancelled"
    elif is_already_attended:
        message = f"Already checked in at {registration.attended_at.strftime('%Y-%m-%d %H:%M')}"
    elif not event_is_today_or_past:
        message = f"Event hasn't started yet (scheduled for {event.date_time.strftime('%Y-%m-%d')})"
    else:
        message = "Valid ticket - ready for check-in"

    return TicketVerifyResponse(
        valid=not is_cancelled,
        registration_id=str(registration.id),
        event_id=str(event.id),
        event_title=event.title,
        event_date=event.date_time,
        event_location=event.location,
        attendee_name=user.first_name or user.name or "Attendee",
        attendee_email=user.email,
        ticket_type=None,  # ticket_tier not implemented yet
        registration_status=registration.status.value,
        is_attended=is_already_attended,
        attended_at=registration.attended_at,
        can_check_in=can_check_in,
        message=message
    )


@router.post("/verify/{registration_id}/check-in", response_model=CheckInResponse)
def check_in_from_verification(
    registration_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Check in an attendee from the verification page.
    Only the event creator or admins can perform check-in.

    This is called when organizer scans QR and clicks "Check In" button.
    """
    registration = db.query(EventRegistration).filter(
        EventRegistration.id == registration_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Registration not found"
        )

    event = db.query(Event).filter(Event.id == registration.event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Check permission - only event creator or admins
    is_creator = str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin', 'host', 'unihost']

    if not is_creator and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event organizers can check in attendees"
        )

    # Check if already attended
    if registration.attended_at:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Already checked in at {registration.attended_at.strftime('%Y-%m-%d %H:%M')}"
        )

    # Check if cancelled
    if registration.status == RegistrationStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot check in a cancelled registration"
        )

    # Perform check-in
    registration.attended_at = datetime.utcnow()
    registration.status = RegistrationStatus.ATTENDED
    db.commit()

    user = db.query(User).filter(User.id == registration.user_id).first()
    attendee_name = user.first_name or user.name or "Attendee" if user else "Unknown"

    return CheckInResponse(
        success=True,
        message="Check-in successful!",
        registration_id=str(registration.id),
        attendee_name=attendee_name,
        checked_in_at=registration.attended_at
    )


@router.get("/event/{event_id}/attendees")
def get_event_attendees_for_checkin(
    event_id: UUID,
    status_filter: Optional[str] = None,  # "all", "pending", "attended"
    search: Optional[str] = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Get all registrations for an event (for check-in management).
    Only event creator or admins can access.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    # Check permission
    is_creator = str(event.creator_id) == str(current_user.id)
    is_admin = current_user.user_type in ['uni_admin', 'super_admin', 'host', 'unihost']

    if not is_creator and not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event organizers can view attendee list"
        )

    # Query registrations
    query = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.status != RegistrationStatus.CANCELLED
    )

    # Apply status filter
    if status_filter == "attended":
        query = query.filter(EventRegistration.attended_at.isnot(None))
    elif status_filter == "pending":
        query = query.filter(EventRegistration.attended_at.is_(None))

    registrations = query.all()

    # Build response
    attendees = []
    for reg in registrations:
        user = db.query(User).filter(User.id == reg.user_id).first()
        if not user:
            continue

        # Apply search filter
        if search:
            search_lower = search.lower()
            name = (user.first_name or user.name or "").lower()
            email = user.email.lower()
            if search_lower not in name and search_lower not in email:
                continue

        attendees.append({
            "registration_id": str(reg.id),
            "user_id": str(user.id),
            "name": user.first_name or user.name or "Unknown",
            "email": user.email,
            "ticket_type": None,  # ticket_tier not implemented yet
            "registered_at": reg.registered_at,
            "is_attended": reg.attended_at is not None,
            "attended_at": reg.attended_at,
            "qr_verify_url": get_ticket_verify_url(str(reg.id))
        })

    # Stats
    total = len(attendees)
    attended_count = sum(1 for a in attendees if a["is_attended"])
    pending_count = total - attended_count

    return {
        "event_id": str(event_id),
        "event_title": event.title,
        "attendees": attendees,
        "total": total,
        "attended": attended_count,
        "pending": pending_count,
        "attendance_rate": round((attended_count / total * 100), 1) if total > 0 else 0
    }
