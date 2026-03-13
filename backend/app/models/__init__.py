"""
Database models

Import all models here so Alembic can discover them for migrations.
"""
from app.models.university import University
from app.models.user import User
from app.models.event import Event, EventStatus
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.like import EventLike
from app.models.wishlist import EventWishlist
from app.models.comment import Comment
from app.models.connection import Connection, ConnectionStatus
from app.models.notification import Notification, NotificationType
from app.models.view import EventView
from app.models.event_question import EventQuestion, QuestionType
from app.models.registration_response import RegistrationResponse
from app.models.tag import Tag, event_tags
from app.models.work_experience import WorkExperience
from app.models.event_subscription import EventSubscription, SubscriptionType
from app.models.speaker import Speaker, EventSpeaker, InvitationStatus
from app.models.agenda import EventAgendaItem
from app.models.notification_preferences import NotificationPreferences
from app.models.event_message import EventMessage, MessageTarget
from app.models.user_block import UserBlock
from app.models.department import Department
from app.models.course import Course, CourseStatus
from app.models.course_enrollment import CourseEnrollment
from app.models.badge import Badge, BadgeType
from app.models.competition_result import CompetitionResult, Placement
from app.models.company import Company
from app.models.saved_candidate import SavedCandidate, PipelineStage
from app.models.recruiter_message import RecruiterMessage
from app.models.report import Report, ReportType
from app.models.interest import Interest
from app.models.user_session import UserSession
from app.models.pending_verification import PendingVerification

__all__ = [
    "University",
    "User",
    "Event",
    "EventStatus",
    "EventRegistration",
    "RegistrationStatus",
    "EventLike",
    "EventWishlist",
    "EventView",
    "EventQuestion",
    "QuestionType",
    "RegistrationResponse",
    "Comment",
    "Connection",
    "ConnectionStatus",
    "Notification",
    "NotificationType",
    "Tag",
    "event_tags",
    "WorkExperience",
    "EventSubscription",
    "SubscriptionType",
    "Speaker",
    "EventSpeaker",
    "InvitationStatus",
    "EventAgendaItem",
    "NotificationPreferences",
    "EventMessage",
    "MessageTarget",
    "UserBlock",
    "Department",
    "Course",
    "CourseStatus",
    "CourseEnrollment",
    "Badge",
    "BadgeType",
    "CompetitionResult",
    "Placement",
    "Company",
    "SavedCandidate",
    "PipelineStage",
    "RecruiterMessage",
    "Report",
    "ReportType",
    "Interest",
    "UserSession",
    "PendingVerification",
]
