"""
Notification service layer
Handles business logic for notification operations
"""
from datetime import datetime, timedelta, timezone
from typing import Optional, List
from uuid import UUID

from sqlalchemy.orm import Session, joinedload

from app.models.notification import Notification, NotificationType
from app.models.notification_preferences import NotificationPreferences
from app.models.user import User
from app.models.event import Event

# Maps NotificationType to preference field names.
# Each entry is a list of fields to check — notification is blocked if ANY is disabled.
# Uses inapp_* when available, falls back to email_* (since no email system exists yet,
# email toggles effectively control all notifications).
_PREF_MAP = {
    # Event notifications
    NotificationType.REGISTRATION_APPROVED: ["inapp_event_registration", "email_event_registration"],
    NotificationType.REGISTRATION_REJECTED: ["inapp_event_registration", "email_event_registration"],
    NotificationType.REGISTRATION_PENDING: ["inapp_new_registration", "email_new_registration"],
    NotificationType.EVENT_REMINDER: ["inapp_event_reminder", "email_event_reminder"],
    NotificationType.EVENT_UPDATED: ["inapp_event_update", "email_event_update"],
    NotificationType.EVENT_CANCELLED: ["email_event_cancelled"],
    NotificationType.NEW_EVENT: ["inapp_event_registration"],
    # Connection notifications
    NotificationType.CONNECTION_REQUEST: ["inapp_connection_request", "email_connection_request"],
    NotificationType.CONNECTION_ACCEPTED: ["inapp_connection_accepted", "email_connection_accepted"],
}


class NotificationService:
    """Service for notification-related operations"""

    @staticmethod
    def _is_notification_enabled(db: Session, user_id: UUID, notification_type: NotificationType) -> bool:
        """Check if notification is enabled for this user and type.
        Checks both in-app and email preference fields — if either is disabled, notification is suppressed.
        """
        pref_fields = _PREF_MAP.get(notification_type)
        if not pref_fields:
            # No preference control for this type (reports, milestones, etc.) — always send
            return True

        prefs = db.query(NotificationPreferences).filter(
            NotificationPreferences.user_id == user_id
        ).first()

        if not prefs:
            # No preferences set — defaults are all True
            return True

        # Check each mapped field — if any is disabled, block the notification
        for field in pref_fields:
            if not getattr(prefs, field, True):
                return False

        return True

    @staticmethod
    def create_notification(
        db: Session,
        user_id: UUID,
        notification_type: NotificationType,
        title: str,
        message: str,
        related_user_id: Optional[UUID] = None,
        related_event_id: Optional[UUID] = None,
        related_comment_id: Optional[UUID] = None,
        related_connection_id: Optional[UUID] = None
    ) -> Optional[Notification]:
        """
        Create a new notification, respecting user preferences.

        Returns:
            Created notification, or None if user has disabled this type
        """
        # Check user's notification preferences
        if not NotificationService._is_notification_enabled(db, user_id, notification_type):
            return None

        notification = Notification(
            user_id=user_id,
            type=notification_type,
            title=title,
            message=message,
            related_user_id=related_user_id,
            related_event_id=related_event_id,
            related_comment_id=related_comment_id,
            related_connection_id=related_connection_id
        )

        db.add(notification)
        db.commit()
        db.refresh(notification)

        return notification

    @staticmethod
    def get_user_notifications(
        db: Session,
        user_id: UUID,
        limit: int = 50,
        skip: int = 0,
        unread_only: bool = False
    ) -> tuple[List[Notification], int]:
        """
        Get notifications for a user

        Args:
            db: Database session
            user_id: User ID
            limit: Maximum notifications to return
            skip: Number to skip (pagination)
            unread_only: If True, only return unread notifications

        Returns:
            Tuple of (notifications list, total count)
        """
        query = db.query(Notification).filter(
            Notification.user_id == user_id
        )

        # Eager load related entities
        query = query.options(
            joinedload(Notification.related_user),
            joinedload(Notification.related_event)
        )

        if unread_only:
            query = query.filter(Notification.is_read == False)

        # Get total count
        total = query.count()

        # Order by created_at descending (newest first)
        query = query.order_by(Notification.created_at.desc())

        # Apply pagination
        notifications = query.offset(skip).limit(limit).all()

        return notifications, total

    @staticmethod
    def get_unread_count(
        db: Session,
        user_id: UUID
    ) -> int:
        """
        Get count of unread notifications for a user

        Args:
            db: Database session
            user_id: User ID

        Returns:
            Number of unread notifications
        """
        count = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        ).count()

        return count

    @staticmethod
    def mark_as_read(
        db: Session,
        user_id: UUID,
        notification_ids: Optional[List[UUID]] = None
    ) -> int:
        """
        Mark notifications as read

        Args:
            db: Database session
            user_id: User ID (for authorization)
            notification_ids: List of notification IDs to mark as read.
                             If None, mark all as read.

        Returns:
            Number of notifications marked as read
        """
        query = db.query(Notification).filter(
            Notification.user_id == user_id,
            Notification.is_read == False
        )

        if notification_ids:
            query = query.filter(Notification.id.in_(notification_ids))

        # Update all matching notifications
        count = query.update(
            {
                Notification.is_read: True,
                Notification.read_at: datetime.now(timezone.utc)
            },
            synchronize_session=False
        )

        db.commit()

        return count

    @staticmethod
    def delete_notification(
        db: Session,
        notification_id: UUID,
        user_id: UUID
    ) -> bool:
        """
        Delete a notification

        Args:
            db: Database session
            notification_id: Notification ID
            user_id: User ID (for authorization)

        Returns:
            True if deleted, False if not found
        """
        notification = db.query(Notification).filter(
            Notification.id == notification_id,
            Notification.user_id == user_id
        ).first()

        if not notification:
            return False

        db.delete(notification)
        db.commit()

        return True

    # === Notification Creation Helpers ===

    @staticmethod
    def notify_connection_request(
        db: Session,
        receiver_id: UUID,
        sender: User,
        connection_id: UUID
    ) -> Notification:
        """
        Create notification for a new connection request

        Args:
            db: Database session
            receiver_id: User receiving the connection request
            sender: User who sent the request
            connection_id: ID of the connection request

        Returns:
            Created notification
        """
        return NotificationService.create_notification(
            db=db,
            user_id=receiver_id,
            notification_type=NotificationType.CONNECTION_REQUEST,
            title="New Connection Request",
            message=f"{sender.name} wants to connect with you",
            related_user_id=sender.id,
            related_connection_id=connection_id
        )

    @staticmethod
    def notify_connection_accepted(
        db: Session,
        requester_id: UUID,
        accepter: User,
        connection_id: UUID
    ) -> Notification:
        """
        Create notification when connection request is accepted

        Args:
            db: Database session
            requester_id: User who originally sent the request
            accepter: User who accepted the request
            connection_id: ID of the connection

        Returns:
            Created notification
        """
        return NotificationService.create_notification(
            db=db,
            user_id=requester_id,
            notification_type=NotificationType.CONNECTION_ACCEPTED,
            title="Connection Accepted",
            message=f"{accepter.name} accepted your connection request",
            related_user_id=accepter.id,
            related_connection_id=connection_id
        )

    @staticmethod
    def notify_new_event(
        db: Session,
        user_id: UUID,
        event: Event
    ) -> Notification:
        """
        Create notification for a new event

        Args:
            db: Database session
            user_id: User to notify
            event: The new event

        Returns:
            Created notification
        """
        return NotificationService.create_notification(
            db=db,
            user_id=user_id,
            notification_type=NotificationType.NEW_EVENT,
            title="New Event",
            message=f"New event: {event.title}",
            related_event_id=event.id
        )

    @staticmethod
    def notify_event_comment(
        db: Session,
        event_creator_id: UUID,
        commenter: User,
        event: Event,
        comment_id: UUID
    ) -> Notification:
        """
        Create notification when someone comments on your event

        Args:
            db: Database session
            event_creator_id: User who created the event
            commenter: User who made the comment
            event: The event that was commented on
            comment_id: ID of the comment

        Returns:
            Created notification
        """
        # Don't notify if commenting on your own event
        if event_creator_id == commenter.id:
            return None

        return NotificationService.create_notification(
            db=db,
            user_id=event_creator_id,
            notification_type=NotificationType.NEW_COMMENT,
            title="New Comment",
            message=f"{commenter.name} commented on your event: {event.title}",
            related_user_id=commenter.id,
            related_event_id=event.id,
            related_comment_id=comment_id
        )

    @staticmethod
    def notify_feedback_request(
        db: Session,
        attendee_id: UUID,
        event: Event
    ) -> Optional[Notification]:
        """
        Create notification asking attendee for feedback after event ends

        Args:
            db: Database session
            attendee_id: User who attended the event
            event: The event that ended

        Returns:
            Created notification or None if already sent
        """
        # Check if feedback notification was already sent for this event/user
        existing = db.query(Notification).filter(
            Notification.user_id == attendee_id,
            Notification.related_event_id == event.id,
            Notification.type == NotificationType.FEEDBACK_REQUEST
        ).first()

        if existing:
            return None

        return NotificationService.create_notification(
            db=db,
            user_id=attendee_id,
            notification_type=NotificationType.FEEDBACK_REQUEST,
            title="Share Your Experience",
            message=f"How was '{event.title}'? Leave a comment to share your feedback!",
            related_event_id=event.id
        )

    @staticmethod
    def send_feedback_requests_for_ended_events(db: Session) -> int:
        """
        Send feedback request notifications to all attendees of events that have ended.
        Only sends once per attendee per event.
        Sends notification 1 hour after event end time (start_time + duration).

        Args:
            db: Database session

        Returns:
            Number of notifications sent
        """
        from app.models.event import Event
        from app.models.registration import EventRegistration, RegistrationStatus

        # Threshold: 1 hour after event ends
        FEEDBACK_THRESHOLD_MINUTES = 60
        now = datetime.utcnow()

        # Get all events (we'll filter in Python to calculate end time)
        events = db.query(Event).all()

        notifications_sent = 0

        for event in events:
            # Calculate event end time: start_time + duration + threshold
            event_end_time = event.date_time + timedelta(minutes=event.duration_minutes)
            feedback_available_time = event_end_time + timedelta(minutes=FEEDBACK_THRESHOLD_MINUTES)

            # Only process if we're past the feedback threshold
            if now < feedback_available_time:
                continue

            # Get all registered attendees for this event
            registrations = db.query(EventRegistration).filter(
                EventRegistration.event_id == event.id,
                EventRegistration.status == RegistrationStatus.REGISTERED
            ).all()

            for registration in registrations:
                # Skip the event creator
                if registration.user_id == event.creator_id:
                    continue

                notification = NotificationService.notify_feedback_request(
                    db=db,
                    attendee_id=registration.user_id,
                    event=event
                )

                if notification:
                    notifications_sent += 1

        return notifications_sent

    @staticmethod
    def send_feedback_requests_for_user(db: Session, user_id: UUID) -> int:
        """
        Send feedback request notifications for a specific user's attended events that have ended.
        Only sends once per event. Called when user fetches notifications.
        Sends notification 1 hour after event end time (start_time + duration).

        Args:
            db: Database session
            user_id: User to check and send notifications for

        Returns:
            Number of notifications sent
        """
        from app.models.event import Event
        from app.models.registration import EventRegistration, RegistrationStatus

        # Threshold: 1 hour after event ends
        FEEDBACK_THRESHOLD_MINUTES = 60
        now = datetime.utcnow()

        # Find events the user is registered for (not their own events)
        registrations = db.query(EventRegistration).join(Event).filter(
            EventRegistration.user_id == user_id,
            EventRegistration.status == RegistrationStatus.REGISTERED,
            Event.creator_id != user_id  # Don't notify for own events
        ).all()

        notifications_sent = 0

        for registration in registrations:
            event = db.query(Event).filter(Event.id == registration.event_id).first()
            if not event:
                continue

            # Calculate event end time: start_time + duration + threshold
            event_end_time = event.date_time + timedelta(minutes=event.duration_minutes)
            feedback_available_time = event_end_time + timedelta(minutes=FEEDBACK_THRESHOLD_MINUTES)

            # Only send notification if we're past the feedback threshold
            if now < feedback_available_time:
                continue

            notification = NotificationService.notify_feedback_request(
                db=db,
                attendee_id=user_id,
                event=event
            )

            if notification:
                notifications_sent += 1

        return notifications_sent

    # === Milestone Notifications ===

    MILESTONES = [10, 50, 100]

    @staticmethod
    def check_and_notify_like_milestone(
        db: Session,
        event: Event,
        current_like_count: int
    ) -> Optional[Notification]:
        """
        Check if event reached a like milestone (10, 50, 100) and notify the creator.
        Only sends notification once per milestone.

        Args:
            db: Database session
            event: The event that received a like
            current_like_count: Current number of likes

        Returns:
            Created notification or None
        """
        # Check if we hit a milestone
        milestone = None
        for m in NotificationService.MILESTONES:
            if current_like_count == m:
                milestone = m
                break

        if not milestone:
            return None

        # Check if notification already sent for this milestone
        milestone_message = f"{milestone} likes"
        existing = db.query(Notification).filter(
            Notification.user_id == event.creator_id,
            Notification.related_event_id == event.id,
            Notification.type == NotificationType.EVENT_MILESTONE_LIKES,
            Notification.message.contains(milestone_message)
        ).first()

        if existing:
            return None

        return NotificationService.create_notification(
            db=db,
            user_id=event.creator_id,
            notification_type=NotificationType.EVENT_MILESTONE_LIKES,
            title=f"🎉 {milestone} Likes!",
            message=f"Your event '{event.title}' just reached {milestone} likes!",
            related_event_id=event.id
        )

    @staticmethod
    def check_and_notify_registration_milestone(
        db: Session,
        event: Event,
        current_registration_count: int
    ) -> Optional[Notification]:
        """
        Check if event reached a registration milestone (10, 50, 100) and notify the creator.
        Only sends notification once per milestone.

        Args:
            db: Database session
            event: The event that received a registration
            current_registration_count: Current number of registrations

        Returns:
            Created notification or None
        """
        # Check if we hit a milestone
        milestone = None
        for m in NotificationService.MILESTONES:
            if current_registration_count == m:
                milestone = m
                break

        if not milestone:
            return None

        # Check if notification already sent for this milestone
        milestone_message = f"{milestone} attendees"
        existing = db.query(Notification).filter(
            Notification.user_id == event.creator_id,
            Notification.related_event_id == event.id,
            Notification.type == NotificationType.EVENT_MILESTONE_REGISTRATIONS,
            Notification.message.contains(milestone_message)
        ).first()

        if existing:
            return None

        return NotificationService.create_notification(
            db=db,
            user_id=event.creator_id,
            notification_type=NotificationType.EVENT_MILESTONE_REGISTRATIONS,
            title=f"🎉 {milestone} Attendees!",
            message=f"Your event '{event.title}' just reached {milestone} attendees!",
            related_event_id=event.id
        )

    # === Verification Notifications ===

    @staticmethod
    def notify_host_approved(
        db: Session,
        host_id: UUID,
        admin: User
    ) -> Notification:
        """
        Create notification when a host is approved by admin.
        Host can now create events.

        Args:
            db: Database session
            host_id: Host user ID who was approved
            admin: Admin user who approved

        Returns:
            Created notification
        """
        return NotificationService.create_notification(
            db=db,
            user_id=host_id,
            notification_type=NotificationType.HOST_APPROVED,
            title="Host Account Approved!",
            message="Congratulations! Your host account has been approved. You can now create events.",
            related_user_id=admin.id
        )

    @staticmethod
    def notify_host_rejected(
        db: Session,
        host_id: UUID,
        admin: User
    ) -> Notification:
        """
        Create notification when a host is rejected by admin.

        Args:
            db: Database session
            host_id: Host user ID who was rejected
            admin: Admin user who rejected

        Returns:
            Created notification
        """
        return NotificationService.create_notification(
            db=db,
            user_id=host_id,
            notification_type=NotificationType.HOST_REJECTED,
            title="Host Application Not Approved",
            message="Unfortunately, your host application was not approved. Please contact the university admin for more information.",
            related_user_id=admin.id
        )

    @staticmethod
    def notify_student_verified(
        db: Session,
        student_id: UUID,
        admin: User
    ) -> Notification:
        """
        Create notification when a student is verified by admin.

        Args:
            db: Database session
            student_id: Student user ID who was verified
            admin: Admin user who verified

        Returns:
            Created notification
        """
        return NotificationService.create_notification(
            db=db,
            user_id=student_id,
            notification_type=NotificationType.STUDENT_VERIFIED,
            title="Student Status Verified!",
            message="Your student status has been verified. You now have full access to university events.",
            related_user_id=admin.id
        )

    # === Report Notifications ===

    @staticmethod
    def notify_report_received(
        db: Session,
        owner_id: UUID,
        reporter_id: UUID,
        report_type: str,
        reason: str = "",
        event_id: Optional[UUID] = None
    ) -> Notification:
        target = "event" if report_type == "event" else "profile"
        if reason:
            message = f'Your {target} has been reported: "{reason[:100]}"'
        else:
            message = f"Your {target} has been reported. An admin will review it shortly."
        return NotificationService.create_notification(
            db=db,
            user_id=owner_id,
            notification_type=NotificationType.REPORT_RECEIVED,
            title="Content Reported",
            message=message,
            related_user_id=reporter_id,
            related_event_id=event_id
        )

    @staticmethod
    def notify_admin_new_report(
        db: Session,
        admin_id: UUID,
        reporter_id: UUID,
        report_type: str,
        reported_user_id: Optional[UUID] = None,
        event_id: Optional[UUID] = None
    ) -> Notification:
        target = "an event" if report_type == "event" else "a user profile"
        return NotificationService.create_notification(
            db=db,
            user_id=admin_id,
            notification_type=NotificationType.NEW_REPORT,
            title="New Report Submitted",
            message=f"A new report has been submitted on {target}. Please review.",
            related_user_id=reported_user_id or reporter_id,
            related_event_id=event_id
        )
