"""
Event schemas for request/response validation
"""
from datetime import datetime
from decimal import Decimal
from typing import Optional, Dict, Any, Union
from uuid import UUID
from pydantic import BaseModel, Field, model_validator

from app.models.event import EventStatus, EventCategory


# === Ticket Tier Schema ===

class TicketTierSchema(BaseModel):
    """Single ticket tier"""
    price: str
    currency: str = "$"  # "$" or "sum"


class TicketTiersSchema(BaseModel):
    """All ticket tiers"""
    standard: Optional[TicketTierSchema] = None
    premium: Optional[TicketTierSchema] = None
    vip: Optional[TicketTierSchema] = None


class PrizeSchema(BaseModel):
    """Single prize"""
    amount: str
    currency: str = "$"  # "$" or "sum"


class PrizesSchema(BaseModel):
    """Prizes for 1st, 2nd, 3rd places"""
    first: Optional[PrizeSchema] = None
    second: Optional[PrizeSchema] = None
    third: Optional[PrizeSchema] = None


# === Response Schemas ===

class EventCreatorResponse(BaseModel):
    """Event creator minimal info"""
    id: Union[UUID, str]
    name: str
    email: str
    username: Optional[str] = None
    profile_picture: Optional[str] = None

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings and extract username"""
        if isinstance(data, dict):
            # Handle dict input
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
            return data
        elif hasattr(data, 'id'):
            # Handle model object input (User model)
            user_id = data.id
            if isinstance(user_id, UUID):
                user_id = str(user_id)
            return {
                'id': user_id,
                'name': getattr(data, 'name', '') or '',
                'email': getattr(data, 'email', '') or '',
                'username': getattr(data, 'username', None),
                'profile_picture': getattr(data, 'profile_picture', None)
            }
        return data

    class Config:
        from_attributes = True


class EventResponse(BaseModel):
    """Event data response"""
    id: Union[UUID, str]
    title: str
    description: str
    category: EventCategory
    location: str
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    date_time: datetime
    registration_deadline: Optional[datetime] = None
    duration_minutes: int = 120
    image_url: Optional[str] = None
    capacity: Optional[int] = None
    vip_guests: Optional[list[str]] = None

    # Prize Pool
    prize_pool_type: str = "free"  # 'free' or 'paid'
    prize_pool_amount: Optional[Decimal] = None
    prize_pool_currency: Optional[str] = "$"

    # Entry Fee / Tickets
    entry_type: str = "free"  # 'free' or 'paid'
    ticket_pricing: Optional[str] = "fixed"  # 'fixed' or 'tiered'
    entry_price: Optional[Decimal] = None
    entry_currency: Optional[str] = "$"
    ticket_tiers: Optional[Dict[str, Any]] = None

    # Prizes for 1st, 2nd, 3rd places
    prizes: Optional[Dict[str, Any]] = None
    has_certificate: bool = False

    # Meeting link for online events
    meeting_link: Optional[str] = None

    # Legacy price field
    price: Optional[Decimal] = None

    is_public: bool
    requires_approval: bool = False  # If True, registrations need organizer approval
    is_competition: bool = False
    status: EventStatus
    creator: EventCreatorResponse
    created_at: datetime
    updated_at: datetime
    like_count: int = 0
    wishlist_count: int = 0
    comments_count: int = 0
    registration_count: int = 0
    view_count: int = 0
    user_has_liked: bool = False
    user_has_wishlisted: bool = False
    user_is_registered: bool = False
    user_registration_status: str | None = None  # 'registered', 'pending', or None
    tags: list[str] = []  # Array of tag names

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings"""
        if isinstance(data, dict):
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
        elif hasattr(data, 'id') and isinstance(data.id, UUID):
            if not isinstance(data, dict):
                # Convert SQLAlchemy object to dict
                result = {
                    'id': str(data.id),
                    'title': data.title,
                    'description': data.description,
                    'category': data.category,
                    'location': data.location,
                    'latitude': data.latitude,
                    'longitude': data.longitude,
                    'date_time': data.date_time,
                    'registration_deadline': getattr(data, 'registration_deadline', None),
                    'duration_minutes': getattr(data, 'duration_minutes', 120),
                    'image_url': data.image_url,
                    'capacity': data.capacity,
                    'vip_guests': data.vip_guests,
                    # Prize Pool
                    'prize_pool_type': getattr(data, 'prize_pool_type', 'free'),
                    'prize_pool_amount': getattr(data, 'prize_pool_amount', None),
                    'prize_pool_currency': getattr(data, 'prize_pool_currency', '$'),
                    # Entry Fee / Tickets
                    'entry_type': getattr(data, 'entry_type', 'free'),
                    'ticket_pricing': getattr(data, 'ticket_pricing', 'fixed'),
                    'entry_price': getattr(data, 'entry_price', None),
                    'entry_currency': getattr(data, 'entry_currency', '$'),
                    'ticket_tiers': getattr(data, 'ticket_tiers', None),
                    # Prizes
                    'prizes': getattr(data, 'prizes', None),
                    'has_certificate': getattr(data, 'has_certificate', False),
                    # Meeting link
                    'meeting_link': getattr(data, 'meeting_link', None),
                    # Legacy
                    'price': data.price,
                    'is_public': data.is_public,
                    'requires_approval': getattr(data, 'requires_approval', False),
                    'is_competition': getattr(data, 'is_competition', False),
                    'status': data.status,
                    'created_at': data.created_at,
                    'updated_at': data.updated_at,
                    'like_count': 0,  # Default value, will be overridden if provided
                    'wishlist_count': 0,  # Default value, will be overridden if provided
                    'comments_count': 0,  # Default value, will be overridden if provided
                    'registration_count': 0,  # Default value, will be overridden if provided
                    'view_count': getattr(data, 'view_count', 0),  # Get from model
                    'user_has_liked': False,  # Default value, will be overridden if provided
                    'user_has_wishlisted': False,  # Default value, will be overridden if provided
                    'user_is_registered': False,  # Default value, will be overridden if provided
                    'tags': [],  # Default empty, will be populated from tags_rel
                }
                # Add creator if loaded
                if hasattr(data, 'creator') and data.creator is not None:
                    result['creator'] = data.creator
                # Add tags if loaded
                if hasattr(data, 'tags_rel') and data.tags_rel is not None:
                    result['tags'] = [tag.name for tag in data.tags_rel]
                return result
        return data

    class Config:
        from_attributes = True


class EventListResponse(BaseModel):
    """Response for list of events with pagination"""
    success: bool = True
    data: list[EventResponse]
    meta: Dict[str, Any] = Field(default_factory=dict)


class EventDetailResponse(BaseModel):
    """Response for single event detail"""
    success: bool = True
    data: EventResponse


# === Request Schemas ===

class EventCreate(BaseModel):
    """Event creation request"""
    title: str = Field(..., min_length=1, max_length=100)
    description: str = Field(..., min_length=1)
    category: EventCategory = EventCategory.TECHNOLOGY
    location: str = Field(..., min_length=1, max_length=500)
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    date_time: datetime
    registration_deadline: datetime  # Registration deadline (required, must be before event start)
    duration_minutes: int = Field(default=120, ge=15, le=43200)  # 15 min to 30 days
    image_url: Optional[str] = Field(None, max_length=1000)
    capacity: Optional[int] = Field(None, ge=1)
    vip_guests: Optional[list[str]] = None

    # Prize Pool
    prize_pool_type: str = "free"  # 'free' or 'paid'
    prize_pool_amount: Optional[Decimal] = Field(None, ge=0)
    prize_pool_currency: Optional[str] = "$"  # '$' or 'sum'

    # Entry Fee / Tickets
    entry_type: str = "free"  # 'free' or 'paid'
    ticket_pricing: Optional[str] = "fixed"  # 'fixed' or 'tiered'
    entry_price: Optional[Decimal] = Field(None, ge=0)
    entry_currency: Optional[str] = "$"  # '$' or 'sum'
    ticket_tiers: Optional[Dict[str, Any]] = None  # For tiered pricing

    # Prizes for 1st, 2nd, 3rd places
    prizes: Optional[Dict[str, Any]] = None
    has_certificate: bool = False

    # Meeting link for online events
    meeting_link: Optional[str] = Field(None, max_length=1000)

    # Legacy price field
    price: Optional[Decimal] = Field(None, ge=0)
    is_public: bool = True
    requires_approval: bool = False  # If True, registrations need organizer approval
    is_competition: bool = False

    # Tags
    tags: Optional[list[str]] = None  # Array of tag names


class EventUpdate(BaseModel):
    """Event update request"""
    title: Optional[str] = Field(None, min_length=1, max_length=100)
    description: Optional[str] = Field(None, min_length=1)
    category: Optional[EventCategory] = None
    location: Optional[str] = Field(None, min_length=1, max_length=500)
    latitude: Optional[Decimal] = None
    longitude: Optional[Decimal] = None
    date_time: Optional[datetime] = None
    registration_deadline: Optional[datetime] = None  # Registration deadline
    duration_minutes: Optional[int] = Field(None, ge=15, le=43200)
    image_url: Optional[str] = Field(None, max_length=1000)
    capacity: Optional[int] = Field(None, ge=1)
    vip_guests: Optional[list[str]] = None

    # Prize Pool
    prize_pool_type: Optional[str] = None
    prize_pool_amount: Optional[Decimal] = Field(None, ge=0)
    prize_pool_currency: Optional[str] = None

    # Entry Fee / Tickets
    entry_type: Optional[str] = None
    ticket_pricing: Optional[str] = None
    entry_price: Optional[Decimal] = Field(None, ge=0)
    entry_currency: Optional[str] = None
    ticket_tiers: Optional[Dict[str, Any]] = None

    # Prizes for 1st, 2nd, 3rd places
    prizes: Optional[Dict[str, Any]] = None
    has_certificate: Optional[bool] = None

    # Meeting link for online events
    meeting_link: Optional[str] = Field(None, max_length=1000)

    # Legacy price field
    price: Optional[Decimal] = Field(None, ge=0)
    is_public: Optional[bool] = None
    requires_approval: Optional[bool] = None  # If True, registrations need organizer approval
    is_competition: Optional[bool] = None
    status: Optional[EventStatus] = None

    # Tags
    tags: Optional[list[str]] = None  # Array of tag names
