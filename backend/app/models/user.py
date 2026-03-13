"""
User model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Boolean, ForeignKey, JSON, Text
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import relationship
from app.db.base import Base


class User(Base):
    """User model - supports all types of users with optional university affiliation"""

    __tablename__ = "users"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    university_id = Column(UUID(as_uuid=True), ForeignKey("universities.id"), nullable=True, index=True)
    email = Column(String(255), nullable=False, index=True, unique=True)
    username = Column(String(50), nullable=True, index=True, unique=True)  # Username for login
    password_hash = Column(String(255), nullable=False)
    password_reset_token = Column(String(255), nullable=True)                                                                                                       
    password_reset_expires = Column(DateTime, nullable=True)  
    first_name = Column(String(100), nullable=True)  # First name
    last_name = Column(String(100), nullable=True)   # Last name
    name = Column(String(255), nullable=True)  # Full name (kept for backward compatibility)
    profile_picture = Column(Text, nullable=True)  # Can store URL or base64 data
    profile_data = Column(JSON, default={})
    is_active = Column(Boolean, default=True, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # User type: 'user' for regular users, 'host' for event organizers/hosts,
    # 'student' for university students, 'unihost' for university hosts, 'uni_admin' for university admins
    user_type = Column(String(20), default='user', nullable=False)

    # Verification status: 'pending', 'verified', 'rejected'
    # Used for students (verification by uni admin) and hosts (approval by admin)
    verification_status = Column(String(20), default='verified', nullable=False)
    verified_by_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=True)
    verified_at = Column(DateTime, nullable=True)

    # Host-specific fields (only used when user_type='host')
    company_name = Column(String(255), nullable=True)  # Company/Organization name
    company_logo = Column(Text, nullable=True)  # Company logo (URL or base64)
    company_description = Column(Text, nullable=True)  # Company description

    # Student-specific fields
    year_of_study = Column(String(50), nullable=True)  # Freshman, Sophomore, Junior, Senior, Graduate
    gpa = Column(String(10), nullable=True)  # GPA as string to handle different formats (e.g., "3.8", "3.8/4.0")
    major = Column(String(255), nullable=True)  # Student's major/field of study

    # Department (optional)
    department_id = Column(UUID(as_uuid=True), ForeignKey("departments.id", ondelete="SET NULL"), nullable=True, index=True)

    # Company (for recruiters)
    company_id = Column(UUID(as_uuid=True), ForeignKey("companies.id", ondelete="SET NULL"), nullable=True, index=True)

    # Student affiliation request (for users requesting to be affiliated with a university)
    university_email = Column(String(255), nullable=True)  # Claimed university email for verification
    affiliation_requested_at = Column(DateTime, nullable=True)  # When affiliation was requested

    # Terms and Privacy acceptance tracking
    terms_accepted_at = Column(DateTime, nullable=True)  # When terms of use were accepted
    privacy_accepted_at = Column(DateTime, nullable=True)  # When privacy policy was accepted

    # Email verification
    email_verified = Column(Boolean, default=False, nullable=False)  # Whether email is verified
    email_verification_token = Column(String(255), nullable=True)  # Token for email verification
    email_verification_token_expires = Column(DateTime, nullable=True)  # When verification token expires

    # Username/Email change cooldown fields
    username_changed_at = Column(DateTime, nullable=True)  # Last username change timestamp
    email_changed_at = Column(DateTime, nullable=True)  # Last email change timestamp
    pending_email = Column(String(255), nullable=True)  # New email awaiting verification
    pending_email_code = Column(String(6), nullable=True)  # 6-digit verification code
    pending_email_code_expires = Column(DateTime, nullable=True)  # Code expiration

    # Privacy settings
    is_private = Column(Boolean, default=False, nullable=False)  # Overall profile privacy (like Instagram)
    visibility_settings = Column(JSON, default={
        "email": False,           # Show email to others
        "phone": False,           # Show phone to others (if we add phone field)
        "bio": True,              # Show bio
        "work_experience": True,  # Show work experience
        "education": True,        # Show education/university info
        "interests": True,        # Show interests
        "events_attended": True,  # Show events attended count
        "connections": True,      # Show connections
        "gpa": False,             # Show GPA (students only)
        "major": True,            # Show major (students only)
    })  # Granular visibility settings for profile sections

    # Relationships
    university = relationship("University", back_populates="users")
    department = relationship("Department", back_populates="users")
    company = relationship("Company", back_populates="recruiters", foreign_keys=[company_id])
    created_events = relationship("Event", back_populates="creator", foreign_keys="Event.creator_id")
    registrations = relationship("EventRegistration", back_populates="user", cascade="all, delete-orphan")
    likes = relationship("EventLike", back_populates="user", cascade="all, delete-orphan")
    wishlists = relationship("EventWishlist", back_populates="user", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="user", cascade="all, delete-orphan")
    views = relationship("EventView", back_populates="user", cascade="all, delete-orphan")
    event_subscriptions = relationship("EventSubscription", back_populates="user", cascade="all, delete-orphan")

    # Social graph relationships
    sent_connections = relationship(
        "Connection",
        foreign_keys="Connection.sender_id",
        back_populates="sender",
        cascade="all, delete-orphan"
    )
    received_connections = relationship(
        "Connection",
        foreign_keys="Connection.receiver_id",
        back_populates="receiver",
        cascade="all, delete-orphan"
    )

    # Notifications
    notifications = relationship(
        "Notification",
        foreign_keys="Notification.user_id",
        back_populates="user",
        cascade="all, delete-orphan"
    )

    # Work experiences
    work_experiences = relationship(
        "WorkExperience",
        back_populates="user",
        cascade="all, delete-orphan",
        order_by="desc(WorkExperience.start_date)"
    )

    # Notification preferences (one-to-one)
    notification_preferences = relationship(
        "NotificationPreferences",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan"
    )

    def __repr__(self):
        return f"<User {self.email}>"
