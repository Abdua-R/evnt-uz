"""
Event reminder service
Handles sending reminder emails for upcoming events
Can be triggered via cron job or scheduled task
"""
from datetime import datetime, timedelta
from typing import List, Tuple
from sqlalchemy.orm import Session

from app.models.event import Event
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.user import User
from app.services.email import EmailService


class ReminderService:
    """Service for sending event reminders"""

    @staticmethod
    def get_events_needing_reminders(
        db: Session,
        hours_before: int = 24
    ) -> List[Tuple[Event, str]]:
        """
        Get events that need reminder emails sent.

        Args:
            db: Database session
            hours_before: Send reminder for events happening in this many hours

        Returns:
            List of (event, time_until) tuples
        """
        now = datetime.utcnow()

        # For 24h reminder: events between 23-25 hours from now
        # For 1h reminder: events between 55-65 minutes from now
        if hours_before == 24:
            window_start = now + timedelta(hours=23)
            window_end = now + timedelta(hours=25)
            time_until = "24 hours"
        elif hours_before == 1:
            window_start = now + timedelta(minutes=55)
            window_end = now + timedelta(minutes=65)
            time_until = "1 hour"
        else:
            window_start = now + timedelta(hours=hours_before - 1)
            window_end = now + timedelta(hours=hours_before + 1)
            time_until = f"{hours_before} hours"

        events = db.query(Event).filter(
            Event.date_time >= window_start,
            Event.date_time <= window_end,
            Event.status == 'published'
        ).all()

        return [(event, time_until) for event in events]

    @staticmethod
    def send_reminders_for_event(
        db: Session,
        event: Event,
        time_until: str
    ) -> int:
        """
        Send reminder emails to all registrants of an event.

        Args:
            db: Database session
            event: Event to send reminders for
            time_until: Human readable time until event (e.g., "24 hours", "1 hour")

        Returns:
            Number of emails sent successfully
        """
        registrations = db.query(EventRegistration).filter(
            EventRegistration.event_id == event.id,
            EventRegistration.status == RegistrationStatus.REGISTERED
        ).all()

        sent_count = 0
        event_date = event.date_time.strftime('%B %d, %Y at %I:%M %p')
        event_location = event.location or "TBA"

        for registration in registrations:
            user = db.query(User).filter(User.id == registration.user_id).first()
            if user:
                user_name = user.first_name or user.name or "User"
                try:
                    success = EmailService.send_event_reminder_email(
                        to_email=user.email,
                        user_name=user_name,
                        event_title=event.title,
                        event_date=event_date,
                        event_location=event_location,
                        time_until=time_until,
                        event_url=str(event.id)
                    )
                    if success:
                        sent_count += 1
                except Exception:
                    pass

        return sent_count

    @staticmethod
    def process_all_reminders(db: Session) -> dict:
        """
        Process all pending reminders (both 24h and 1h).
        Call this from a cron job hourly.

        Args:
            db: Database session

        Returns:
            Summary of reminders sent
        """
        results = {
            "24h_events": 0,
            "24h_emails_sent": 0,
            "1h_events": 0,
            "1h_emails_sent": 0
        }

        # Process 24h reminders
        events_24h = ReminderService.get_events_needing_reminders(db, hours_before=24)
        results["24h_events"] = len(events_24h)
        for event, time_until in events_24h:
            sent = ReminderService.send_reminders_for_event(db, event, time_until)
            results["24h_emails_sent"] += sent

        # Process 1h reminders
        events_1h = ReminderService.get_events_needing_reminders(db, hours_before=1)
        results["1h_events"] = len(events_1h)
        for event, time_until in events_1h:
            sent = ReminderService.send_reminders_for_event(db, event, time_until)
            results["1h_emails_sent"] += sent

        return results
