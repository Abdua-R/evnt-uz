"""
Event model
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Text, DateTime, Integer, Boolean, Enum, ForeignKey, ARRAY, Numeric
from sqlalchemy.dialects.postgresql import UUID, JSON
from sqlalchemy.orm import relationship
import enum
from app.db.base import Base


class EventStatus(str, enum.Enum):
    """Event status enum"""
    DRAFT = "draft"
    PUBLISHED = "published"
    CANCELLED = "cancelled"
    INACTIVE = "inactive"  # Hidden from public but data preserved


class EventCategory(str, enum.Enum):
    """Event category enum"""
    TECHNOLOGY = "TECHNOLOGY"
    BUSINESS = "BUSINESS"
    GAMING = "GAMING"
    INNOVATION = "INNOVATION"
    SPORTS = "SPORTS"
    ART = "ART"
    OTHER = "OTHER"


class EntryType(str, enum.Enum):
    """Entry type enum - free or paid"""
    FREE = "free"
    PAID = "paid"


class TicketPricingType(str, enum.Enum):
    """Ticket pricing type - fixed or tiered"""
    FIXED = "fixed"
    TIERED = "tiered"


class CurrencyType(str, enum.Enum):
    """Currency type"""
    USD = "$"
    UZS = "sum"


class Event(Base):
    """Event model - core entity for the platform"""

    __tablename__ = "events"

    id = Column(UUID(as_uuid=True), primary_key=True, default=uuid.uuid4, index=True)
    university_id = Column(UUID(as_uuid=True), ForeignKey("universities.id"), nullable=True, index=True)  # Nullable for MVP
    creator_id = Column(UUID(as_uuid=True), ForeignKey("users.id"), nullable=False, index=True)

    # Event details
    title = Column(String(100), nullable=False, index=True)
    description = Column(Text, nullable=False)
    category = Column(Enum(EventCategory), default=EventCategory.TECHNOLOGY, nullable=False, index=True)
    image_url = Column(String(500), nullable=True)
    date_time = Column(DateTime, nullable=False, index=True)
    registration_deadline = Column(DateTime, nullable=True, index=True)  # Registration deadline
    duration_minutes = Column(Integer, default=120, nullable=False)  # Default 2 hours
    location = Column(String(500), nullable=False)
    latitude = Column(Numeric(10, 7), nullable=True)  # For map coordinates
    longitude = Column(Numeric(10, 7), nullable=True)  # For map coordinates

    # Capacity management
    capacity = Column(Integer, nullable=True)  # NULL = unlimited

    # VIP Guests
    vip_guests = Column(ARRAY(String), nullable=True)  # List of VIP guest names

    # Prize Pool
    prize_pool_type = Column(String(10), default='free', nullable=False)  # 'free' or 'paid'
    prize_pool_amount = Column(Numeric(15, 2), nullable=True)  # Prize amount
    prize_pool_currency = Column(String(10), default='$', nullable=True)  # '$' or 'sum' (UZS)

    # Entry Fee / Ticket Pricing
    entry_type = Column(String(10), default='free', nullable=False)  # 'free' or 'paid'
    ticket_pricing = Column(String(10), default='fixed', nullable=True)  # 'fixed' or 'tiered'
    entry_price = Column(Numeric(15, 2), nullable=True)  # For fixed pricing
    entry_currency = Column(String(10), default='$', nullable=True)  # '$' or 'sum' (UZS)

    # Tiered ticket pricing (JSON format)
    # Structure: { "standard": {"price": "100", "currency": "$"}, "premium": {...}, "vip": {...} }
    ticket_tiers = Column(JSON, nullable=True)

    # Prizes for 1st, 2nd, 3rd places (JSON format)
    # Structure: { "first": {"amount": "1000", "currency": "$"}, "second": {...}, "third": {...} }
    prizes = Column(JSON, nullable=True)
    has_certificate = Column(Boolean, default=False, nullable=False)  # Participation certificate

    # Meeting link for online events
    meeting_link = Column(String(1000), nullable=True)

    # Legacy pricing field (kept for backward compatibility)
    price = Column(Numeric(15, 2), nullable=True)  # NULL = free event

    # Course link (for professor-created events)
    course_id = Column(UUID(as_uuid=True), ForeignKey("courses.id", ondelete="SET NULL"), nullable=True, index=True)

    # Competition
    is_competition = Column(Boolean, default=False, nullable=False)
    badge_criteria = Column(JSON, nullable=True)  # e.g., {"1st_place": {"badge_name": "Gold Medal", "weight": 10}, ...}

    # Settings
    is_public = Column(Boolean, default=True, nullable=False)
    requires_approval = Column(Boolean, default=False, nullable=False)  # If True, registrations need organizer approval
    status = Column(Enum(EventStatus), default=EventStatus.PUBLISHED, nullable=False, index=True)

    # Analytics
    view_count = Column(Integer, default=0, nullable=False)

    # Timestamps
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)

    # Relationships
    university = relationship("University", back_populates="events")
    creator = relationship("User", back_populates="created_events", foreign_keys=[creator_id])
    registrations = relationship("EventRegistration", back_populates="event", cascade="all, delete-orphan")
    likes = relationship("EventLike", back_populates="event", cascade="all, delete-orphan")
    wishlists = relationship("EventWishlist", back_populates="event", cascade="all, delete-orphan")
    comments = relationship("Comment", back_populates="event", cascade="all, delete-orphan")
    views_list = relationship("EventView", back_populates="event", cascade="all, delete-orphan")
    questions = relationship("EventQuestion", back_populates="event", cascade="all, delete-orphan", order_by="EventQuestion.order")
    tags_rel = relationship("Tag", secondary="event_tags", back_populates="events")
    subscriptions = relationship("EventSubscription", back_populates="event", cascade="all, delete-orphan")
    speakers = relationship("EventSpeaker", back_populates="event", cascade="all, delete-orphan")
    agenda_items = relationship("EventAgendaItem", back_populates="event", cascade="all, delete-orphan", order_by="EventAgendaItem.order, EventAgendaItem.start_time")
    messages = relationship("EventMessage", back_populates="event", cascade="all, delete-orphan", order_by="EventMessage.created_at.desc()")
    course = relationship("Course")
    competition_results = relationship("CompetitionResult", back_populates="event", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<Event {self.title}>"
