"""
Event statistics endpoints
Provides analytics data for event organizers
"""
from datetime import datetime, timedelta
from typing import Dict, List, Any, Optional
from uuid import UUID
from io import StringIO, BytesIO
import csv

from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.responses import StreamingResponse
from sqlalchemy import func, cast, Date, and_, or_, text
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.event import Event
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.view import EventView
from app.models.like import EventLike
from app.models.comment import Comment
from app.models.event_question import EventQuestion
from app.models.registration_response import RegistrationResponse

router = APIRouter()


@router.get("/host-analytics")
async def get_host_analytics(
    days: int = 7,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get weekly analytics for all events created by the current host.
    Returns per-day time series for views, likes, comments, and registrations.
    """
    from app.core.config import today_local

    end_date = today_local()
    start_date = end_date - timedelta(days=days - 1)

    # Get all event IDs created by this host
    host_event_ids = db.query(Event.id).filter(
        Event.creator_id == current_user.id
    ).subquery()

    def build_trend(model, date_col, extra_filter=None):
        q = db.query(
            cast(date_col, Date).label('date'),
            func.count(model.id).label('count')
        ).filter(
            model.event_id.in_(db.query(host_event_ids)),
            cast(date_col, Date) >= start_date
        )
        if extra_filter is not None:
            q = q.filter(extra_filter)
        raw = q.group_by(cast(date_col, Date)).order_by('date').all()
        date_map = {str(r.date): r.count for r in raw}
        result = []
        current = start_date
        while current <= end_date:
            ds = str(current)
            result.append({"date": ds, "count": date_map.get(ds, 0)})
            current += timedelta(days=1)
        return result

    view_trend = build_trend(EventView, EventView.created_at)
    like_trend = build_trend(EventLike, EventLike.created_at)
    comment_trend = build_trend(Comment, Comment.created_at)
    registration_trend = build_trend(
        EventRegistration, EventRegistration.registered_at,
        extra_filter=text("event_registrations.status::text IN ('REGISTERED', 'ATTENDED')")
    )

    return {
        "success": True,
        "period_days": days,
        "view_trend": view_trend,
        "like_trend": like_trend,
        "comment_trend": comment_trend,
        "registration_trend": registration_trend,
    }


@router.get("/{event_id}/stats/registrations-over-time")
async def get_registrations_over_time(
    event_id: UUID,
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get registration count over time for an event.

    Returns daily registration counts for the specified number of days.
    Only accessible by event creator.

    Query params:
    - days: Number of days to look back (default: 30, max: 365)
    """
    # Validate days
    if days < 1 or days > 365:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Days must be between 1 and 365"
        )

    # Get event and verify ownership
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can view statistics"
        )

    # Calculate date range
    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days - 1)

    # Query registrations grouped by date
    registrations = db.query(
        cast(EventRegistration.registered_at, Date).label('date'),
        func.count(EventRegistration.id).label('count')
    ).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.status != RegistrationStatus.CANCELLED,
        cast(EventRegistration.registered_at, Date) >= start_date
    ).group_by(
        cast(EventRegistration.registered_at, Date)
    ).order_by('date').all()

    # Create a complete date range with zeros for missing dates
    date_counts = {str(r.date): r.count for r in registrations}
    result = []
    current = start_date
    cumulative = 0

    while current <= end_date:
        date_str = str(current)
        count = date_counts.get(date_str, 0)
        cumulative += count
        result.append({
            "date": date_str,
            "count": count,
            "cumulative": cumulative
        })
        current += timedelta(days=1)

    return {
        "success": True,
        "event_id": str(event_id),
        "event_title": event.title,
        "period_days": days,
        "start_date": str(start_date),
        "end_date": str(end_date),
        "total_registrations": cumulative,
        "data": result
    }


@router.get("/{event_id}/stats/views-over-time")
async def get_views_over_time(
    event_id: UUID,
    days: int = 30,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get view count over time for an event.

    Returns daily view counts for the specified number of days.
    Only accessible by event creator.
    """
    if days < 1 or days > 365:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Days must be between 1 and 365"
        )

    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can view statistics"
        )

    end_date = datetime.utcnow().date()
    start_date = end_date - timedelta(days=days - 1)

    views = db.query(
        cast(EventView.created_at, Date).label('date'),
        func.count(EventView.id).label('count')
    ).filter(
        EventView.event_id == event_id,
        cast(EventView.created_at, Date) >= start_date
    ).group_by(
        cast(EventView.created_at, Date)
    ).order_by('date').all()

    date_counts = {str(v.date): v.count for v in views}
    result = []
    current = start_date
    cumulative = 0

    while current <= end_date:
        date_str = str(current)
        count = date_counts.get(date_str, 0)
        cumulative += count
        result.append({
            "date": date_str,
            "count": count,
            "cumulative": cumulative
        })
        current += timedelta(days=1)

    return {
        "success": True,
        "event_id": str(event_id),
        "event_title": event.title,
        "period_days": days,
        "start_date": str(start_date),
        "end_date": str(end_date),
        "total_views": cumulative,
        "data": result
    }


@router.get("/{event_id}/stats/attendance")
async def get_attendance_stats(
    event_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get attendance statistics for an event.

    Returns:
    - Total registrations
    - Attended count
    - Attendance rate
    - Cancelled count
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can view statistics"
        )

    # Get registration counts by status
    registered_count = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.status == RegistrationStatus.REGISTERED
    ).scalar() or 0

    attended_count = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.attended_at.isnot(None)
    ).scalar() or 0

    cancelled_count = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.status == RegistrationStatus.CANCELLED
    ).scalar() or 0

    # Calculate attendance rate
    total_valid = registered_count + attended_count  # People who registered but didn't cancel
    attendance_rate = (attended_count / total_valid * 100) if total_valid > 0 else 0.0

    return {
        "success": True,
        "event_id": str(event_id),
        "event_title": event.title,
        "capacity": event.capacity,
        "total_registered": registered_count + attended_count,
        "attended": attended_count,
        "not_attended": registered_count,
        "cancelled": cancelled_count,
        "attendance_rate": round(attendance_rate, 1),
        "capacity_filled_rate": round((registered_count + attended_count) / event.capacity * 100, 1) if event.capacity else None
    }


@router.get("/{event_id}/stats/demographics")
async def get_demographics(
    event_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get demographic breakdown of event registrants.

    Returns aggregated data from registration responses and user profiles.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can view statistics"
        )

    # Get registrations with user data
    registrations = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.status != RegistrationStatus.CANCELLED
    ).all()

    user_ids = [r.user_id for r in registrations]
    users = db.query(User).filter(User.id.in_(user_ids)).all() if user_ids else []

    # Aggregate user type distribution
    user_type_counts = {}
    for user in users:
        user_type = user.user_type or 'user'
        user_type_counts[user_type] = user_type_counts.get(user_type, 0) + 1

    # Aggregate university distribution (for students)
    university_counts = {}
    for user in users:
        if user.university:
            uni_name = user.university.name
            university_counts[uni_name] = university_counts.get(uni_name, 0) + 1

    # Aggregate registration question responses
    questions = db.query(EventQuestion).filter(
        EventQuestion.event_id == event_id
    ).order_by(EventQuestion.order).all()

    question_stats = []
    for question in questions:
        if question.question_type in ['multiple_choice', 'multiple_select']:
            # Get response counts for each option
            responses = db.query(RegistrationResponse).filter(
                RegistrationResponse.question_id == question.id
            ).all()

            option_counts = {opt: 0 for opt in (question.options or [])}
            for response in responses:
                if response.selected_options:
                    for opt in response.selected_options:
                        if opt in option_counts:
                            option_counts[opt] += 1

            question_stats.append({
                "question_id": str(question.id),
                "question_text": question.question_text,
                "question_type": question.question_type,
                "total_responses": len(responses),
                "option_counts": option_counts
            })

    return {
        "success": True,
        "event_id": str(event_id),
        "event_title": event.title,
        "total_registrants": len(registrations),
        "user_type_distribution": user_type_counts,
        "university_distribution": university_counts if university_counts else None,
        "question_responses": question_stats if question_stats else None
    }


@router.get("/{event_id}/stats/summary")
async def get_event_stats_summary(
    event_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Get comprehensive statistics summary for an event.

    Combines registrations, views, likes, comments, and engagement metrics.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can view statistics"
        )

    # Registration stats
    registered = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.status != RegistrationStatus.CANCELLED
    ).scalar() or 0

    attended = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.attended_at.isnot(None)
    ).scalar() or 0

    # View stats
    views = db.query(func.count(EventView.id)).filter(
        EventView.event_id == event_id
    ).scalar() or 0

    # Like stats
    likes = db.query(func.count(EventLike.id)).filter(
        EventLike.event_id == event_id
    ).scalar() or 0

    # Calculate engagement funnel
    view_to_register_rate = (registered / views * 100) if views > 0 else 0
    register_to_attend_rate = (attended / registered * 100) if registered > 0 else 0

    # Recent activity (last 7 days)
    week_ago = datetime.utcnow() - timedelta(days=7)

    recent_registrations = db.query(func.count(EventRegistration.id)).filter(
        EventRegistration.event_id == event_id,
        EventRegistration.registered_at >= week_ago,
        EventRegistration.status != RegistrationStatus.CANCELLED
    ).scalar() or 0

    recent_views = db.query(func.count(EventView.id)).filter(
        EventView.event_id == event_id,
        EventView.created_at >= week_ago
    ).scalar() or 0

    return {
        "success": True,
        "event_id": str(event_id),
        "event_title": event.title,
        "event_date": event.start_time.isoformat() if event.start_time else None,
        "summary": {
            "total_views": views,
            "total_registrations": registered,
            "total_attended": attended,
            "total_likes": likes,
            "capacity": event.capacity,
            "capacity_percentage": round(registered / event.capacity * 100, 1) if event.capacity else None
        },
        "engagement_funnel": {
            "view_to_register_rate": round(view_to_register_rate, 2),
            "register_to_attend_rate": round(register_to_attend_rate, 2)
        },
        "recent_activity": {
            "period_days": 7,
            "registrations": recent_registrations,
            "views": recent_views
        }
    }


@router.post("/{event_id}/check-in/{registration_id}")
async def check_in_attendee(
    event_id: UUID,
    registration_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
) -> Dict[str, Any]:
    """
    Mark a registration as attended (check-in).

    Only accessible by event creator or admins.
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can check in attendees"
        )

    registration = db.query(EventRegistration).filter(
        EventRegistration.id == registration_id,
        EventRegistration.event_id == event_id
    ).first()

    if not registration:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Registration not found"
        )

    if registration.status == RegistrationStatus.CANCELLED:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot check in a cancelled registration"
        )

    if registration.attended_at:
        return {
            "success": True,
            "message": "Already checked in",
            "registration_id": str(registration_id),
            "attended_at": registration.attended_at.isoformat()
        }

    registration.attended_at = datetime.utcnow()
    registration.status = RegistrationStatus.ATTENDED
    db.commit()

    return {
        "success": True,
        "message": "Check-in successful",
        "registration_id": str(registration_id),
        "attended_at": registration.attended_at.isoformat()
    }


@router.get("/{event_id}/export/csv")
async def export_registrations_csv(
    event_id: UUID,
    include_responses: bool = True,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Export event registrations as CSV.

    Includes:
    - User name, email
    - Registration date
    - Attendance status
    - Registration question responses (optional)
    """
    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can export registrations"
        )

    # Get registrations with user data
    registrations = db.query(EventRegistration).filter(
        EventRegistration.event_id == event_id
    ).order_by(EventRegistration.registered_at).all()

    # Get questions for headers
    questions = []
    if include_responses:
        questions = db.query(EventQuestion).filter(
            EventQuestion.event_id == event_id
        ).order_by(EventQuestion.order).all()

    # Build CSV
    output = StringIO()

    # Headers
    headers = ["Name", "Email", "User Type", "Status", "Registered At", "Attended At"]
    if include_responses:
        headers.extend([q.question_text for q in questions])

    writer = csv.writer(output)
    writer.writerow(headers)

    # Data rows
    for reg in registrations:
        user = reg.user
        row = [
            user.name if user else "Unknown",
            user.email if user else "",
            user.user_type if user else "",
            reg.status.value,
            reg.registered_at.strftime("%Y-%m-%d %H:%M") if reg.registered_at else "",
            reg.attended_at.strftime("%Y-%m-%d %H:%M") if reg.attended_at else ""
        ]

        if include_responses:
            # Get responses for this registration
            responses = {r.question_id: r for r in reg.responses}
            for q in questions:
                resp = responses.get(q.id)
                if resp:
                    if resp.text_response:
                        row.append(resp.text_response)
                    elif resp.selected_options:
                        row.append(", ".join(resp.selected_options))
                    else:
                        row.append("")
                else:
                    row.append("")

        writer.writerow(row)

    # Prepare response
    output.seek(0)
    filename = f"{event.title.replace(' ', '_')}_registrations_{datetime.now().strftime('%Y%m%d')}.csv"

    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )


@router.get("/{event_id}/export/pdf")
async def export_registrations_pdf(
    event_id: UUID,
    include_responses: bool = True,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Export event registrations as PDF.

    Includes:
    - Event details header
    - Attendee list with status
    - Registration question responses (optional)
    - Check-in statistics summary
    """
    from reportlab.lib import colors
    from reportlab.lib.pagesizes import letter, landscape
    from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
    from reportlab.lib.units import inch
    from reportlab.platypus import SimpleDocTemplate, Table, TableStyle, Paragraph, Spacer

    event = db.query(Event).filter(Event.id == event_id).first()
    if not event:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Event not found"
        )

    if event.creator_id != current_user.id and current_user.user_type not in ['uni_admin', 'super_admin']:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only event creator can export registrations"
        )

    # Get registrations with user data (eagerly load relationships)
    from sqlalchemy.orm import joinedload
    registrations = db.query(EventRegistration).options(
        joinedload(EventRegistration.user),
        joinedload(EventRegistration.responses)
    ).filter(
        EventRegistration.event_id == event_id
    ).order_by(EventRegistration.registered_at).all()

    # Get questions for columns
    questions = []
    if include_responses:
        questions = db.query(EventQuestion).filter(
            EventQuestion.event_id == event_id
        ).order_by(EventQuestion.order).all()

    # Calculate statistics
    total_registered = len([r for r in registrations if r.status == RegistrationStatus.REGISTERED])
    total_attended = len([r for r in registrations if r.attended_at is not None])
    total_pending = len([r for r in registrations if r.status == RegistrationStatus.PENDING])
    total_cancelled = len([r for r in registrations if r.status == RegistrationStatus.CANCELLED])

    # Create PDF
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=landscape(letter) if len(questions) > 2 else letter,
        rightMargin=30,
        leftMargin=30,
        topMargin=30,
        bottomMargin=30
    )

    elements = []
    styles = getSampleStyleSheet()

    # Title
    title_style = ParagraphStyle(
        'CustomTitle',
        parent=styles['Heading1'],
        fontSize=18,
        spaceAfter=12
    )
    elements.append(Paragraph(f"Attendee List: {event.title}", title_style))

    # Event info
    event_date = event.date_time.strftime("%B %d, %Y at %I:%M %p") if event.date_time else "TBA"
    info_style = styles['Normal']
    elements.append(Paragraph(f"<b>Date:</b> {event_date}", info_style))
    elements.append(Paragraph(f"<b>Location:</b> {event.location or 'TBA'}", info_style))
    elements.append(Paragraph(f"<b>Generated:</b> {datetime.now().strftime('%B %d, %Y at %I:%M %p')}", info_style))
    elements.append(Spacer(1, 12))

    # Statistics summary
    elements.append(Paragraph("<b>Statistics Summary</b>", styles['Heading3']))
    stats_data = [
        ["Total Registered", "Checked In", "Pending Approval", "Cancelled"],
        [str(total_registered), str(total_attended), str(total_pending), str(total_cancelled)]
    ]
    stats_table = Table(stats_data, colWidths=[1.5*inch]*4)
    stats_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.grey),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, 0), 10),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('BACKGROUND', (0, 1), (-1, 1), colors.beige),
        ('GRID', (0, 0), (-1, -1), 1, colors.black),
    ]))
    elements.append(stats_table)
    elements.append(Spacer(1, 20))

    # Attendee table
    elements.append(Paragraph("<b>Attendee List</b>", styles['Heading3']))

    # Build headers
    headers = ["#", "Name", "Email", "Status", "Registered", "Checked In"]
    if include_responses:
        # Truncate long question texts
        for q in questions[:3]:  # Limit to 3 questions in PDF
            q_text = q.question_text[:25] + "..." if len(q.question_text) > 25 else q.question_text
            headers.append(q_text)

    table_data = [headers]

    # Build data rows
    for idx, reg in enumerate(registrations, 1):
        user = reg.user
        row = [
            str(idx),
            (user.first_name + " " + (user.last_name or "")).strip() if user and user.first_name else (user.name if user else "Unknown"),
            user.email if user else "",
            reg.status.value.capitalize(),
            reg.registered_at.strftime("%m/%d/%y") if reg.registered_at else "",
            reg.attended_at.strftime("%m/%d/%y %H:%M") if reg.attended_at else "-"
        ]

        if include_responses:
            responses = {r.question_id: r for r in reg.responses}
            for q in questions[:3]:
                resp = responses.get(q.id)
                if resp:
                    if resp.text_response:
                        text = resp.text_response[:30] + "..." if len(resp.text_response) > 30 else resp.text_response
                        row.append(text)
                    elif resp.selected_options:
                        row.append(", ".join(resp.selected_options)[:30])
                    else:
                        row.append("")
                else:
                    row.append("")

        table_data.append(row)

    # Calculate column widths
    base_widths = [0.3*inch, 1.2*inch, 1.8*inch, 0.7*inch, 0.7*inch, 0.9*inch]
    if include_responses and questions:
        q_width = 1.2*inch
        base_widths.extend([q_width] * min(3, len(questions)))

    attendee_table = Table(table_data, colWidths=base_widths, repeatRows=1)
    attendee_table.setStyle(TableStyle([
        ('BACKGROUND', (0, 0), (-1, 0), colors.darkblue),
        ('TEXTCOLOR', (0, 0), (-1, 0), colors.whitesmoke),
        ('ALIGN', (0, 0), (-1, -1), 'LEFT'),
        ('ALIGN', (0, 0), (0, -1), 'CENTER'),
        ('FONTNAME', (0, 0), (-1, 0), 'Helvetica-Bold'),
        ('FONTSIZE', (0, 0), (-1, -1), 8),
        ('BOTTOMPADDING', (0, 0), (-1, 0), 8),
        ('BACKGROUND', (0, 1), (-1, -1), colors.white),
        ('ROWBACKGROUNDS', (0, 1), (-1, -1), [colors.white, colors.Color(0.95, 0.95, 0.95)]),
        ('GRID', (0, 0), (-1, -1), 0.5, colors.grey),
        ('VALIGN', (0, 0), (-1, -1), 'MIDDLE'),
    ]))
    elements.append(attendee_table)

    # Build PDF
    doc.build(elements)
    buffer.seek(0)

    filename = f"{event.title.replace(' ', '_')}_attendees_{datetime.now().strftime('%Y%m%d')}.pdf"

    return StreamingResponse(
        buffer,
        media_type="application/pdf",
        headers={"Content-Disposition": f"attachment; filename={filename}"}
    )
