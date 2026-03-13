"""
Event service layer
Handles business logic for event operations
"""
from datetime import datetime
from typing import Optional, Tuple, List
from uuid import UUID

from sqlalchemy import or_, and_
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.event import Event, EventStatus
from app.models.user import User
from app.models.like import EventLike
from app.models.wishlist import EventWishlist
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.comment import Comment
from app.models.view import EventView
from app.models.tag import Tag
from app.schemas.event import EventCreate, EventUpdate
from app.services.email import EmailService
from app.models.notification import NotificationType, Notification


class EventService:
    """Service for event-related operations"""

    @staticmethod
    def is_verified_university_member(user: Optional[User], university_id: Optional[UUID]) -> bool:
        """
        Check if user is a verified member of a specific university.

        A user is a verified member if:
        1. They are authenticated (user is not None)
        2. They have matching university_id
        3. Their verification_status is 'verified'

        Args:
            user: User object (or None if unauthenticated)
            university_id: UUID of the university to check membership for

        Returns:
            True if user is a verified member of the university, False otherwise
        """
        if not user or not university_id:
            return False

        return (
            user.university_id == university_id and
            user.verification_status == 'verified'
        )

    @staticmethod
    def can_access_event(event: Event, user: Optional[User]) -> bool:
        """
        Check if a user can access a specific event.

        Access rules:
        - Public events (is_public=True): Accessible to everyone
        - Private events (is_public=False): Only accessible to verified university members
        - Event creator always has access to their own events

        Args:
            event: Event object
            user: User object (or None if unauthenticated)

        Returns:
            True if user can access the event, False otherwise
        """
        # Public events are accessible to everyone
        if event.is_public:
            return True

        # For private events, user must be authenticated
        if not user:
            return False

        # Event creator always has access
        if event.creator_id == user.id:
            return True

        # Check if user is a verified member of the event's university
        return EventService.is_verified_university_member(user, event.university_id)

    @staticmethod
    def get_public_events(
        db: Session,
        skip: int = 0,
        limit: int = 20,
        search: Optional[str] = None,
        date_from: Optional[datetime] = None,
        date_to: Optional[datetime] = None,
        upcoming_only: bool = False,
        current_user: Optional[User] = None,
        creator_id: Optional[UUID] = None,
    ) -> Tuple[List[Event], int]:
        """
        Get events accessible to the current user with filters and pagination

        For authenticated verified university members, this includes:
        - All public events
        - Private events from their university

        For unauthenticated users or non-verified users:
        - Only public events

        Args:
            db: Database session
            skip: Number of records to skip (for pagination)
            limit: Maximum number of records to return
            search: Search query (searches in title, description, location)
            date_from: Filter events from this date
            date_to: Filter events until this date
            upcoming_only: If True, only return upcoming events (date >= now)
            current_user: Current authenticated user (optional)
            creator_id: Filter events by creator user ID (optional)

        Returns:
            Tuple of (events list, total count)
        """
        # Build visibility filter based on user's status
        if current_user and current_user.university_id and current_user.verification_status == 'verified':
            # Verified university member: see public events + private events from their university
            visibility_filter = or_(
                Event.is_public == True,
                and_(
                    Event.is_public == False,
                    Event.university_id == current_user.university_id
                )
            )
        else:
            # Guest or non-verified user: only see public events
            visibility_filter = Event.is_public == True

        # Base query with visibility and status filters
        query = db.query(Event).filter(
            visibility_filter,
            Event.status == EventStatus.PUBLISHED
        )

        # Eager load creator and tags to avoid N+1 queries
        query = query.options(joinedload(Event.creator), joinedload(Event.tags_rel))

        # Apply creator filter
        if creator_id:
            query = query.filter(Event.creator_id == creator_id)

        # Apply search filter
        if search:
            search_term = f"%{search}%"
            query = query.filter(
                or_(
                    Event.title.ilike(search_term),
                    Event.description.ilike(search_term),
                    Event.location.ilike(search_term)
                )
            )

        # Apply date filters
        if upcoming_only:
            query = query.filter(Event.date_time >= datetime.now())
        else:
            if date_from:
                query = query.filter(Event.date_time >= date_from)
            if date_to:
                query = query.filter(Event.date_time <= date_to)

        # Get total count before pagination
        total = query.count()

        # Apply sorting (upcoming events first, then by date)
        query = query.order_by(Event.date_time.asc())

        # Apply pagination
        events = query.offset(skip).limit(limit).all()

        return events, total

    @staticmethod
    def get_event_by_id(
        db: Session,
        event_id: UUID,
        user: Optional[User] = None
    ) -> Event:
        """
        Get event by ID with access control

        Args:
            db: Database session
            event_id: Event UUID
            user: Optional User object (for checking private events)

        Returns:
            Event object

        Raises:
            HTTPException: If event not found or not accessible
        """
        query = db.query(Event).options(joinedload(Event.creator), joinedload(Event.tags_rel))
        event = query.filter(Event.id == event_id).first()

        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if user can access this event
        if not EventService.can_access_event(event, user):
            if not user:
                raise HTTPException(
                    status_code=401,
                    detail="Authentication required to view this event"
                )
            else:
                # User is authenticated but not a verified university member
                raise HTTPException(
                    status_code=403,
                    detail="This event is only accessible to verified university members"
                )

        return event

    @staticmethod
    def create_event(
        db: Session,
        event_data: EventCreate,
        creator_id: UUID,
        university_id: Optional[UUID] = None
    ) -> Event:
        """
        Create a new event

        Args:
            db: Database session
            event_data: Event creation data
            creator_id: User ID of the creator
            university_id: Optional university ID

        Returns:
            Created event
        """
        # Verify creator exists
        creator = db.query(User).filter(User.id == creator_id).first()
        if not creator:
            raise HTTPException(status_code=404, detail="Creator not found")

        # Create event
        db_event = Event(
            university_id=university_id or creator.university_id,
            creator_id=creator_id,
            title=event_data.title,
            description=event_data.description,
            category=event_data.category,
            location=event_data.location,
            latitude=event_data.latitude,
            longitude=event_data.longitude,
            date_time=event_data.date_time,
            registration_deadline=event_data.registration_deadline,
            duration_minutes=event_data.duration_minutes,
            image_url=event_data.image_url,
            capacity=event_data.capacity,
            vip_guests=event_data.vip_guests,
            # Prize Pool
            prize_pool_type=event_data.prize_pool_type,
            prize_pool_amount=event_data.prize_pool_amount,
            prize_pool_currency=event_data.prize_pool_currency,
            # Entry Fee / Tickets
            entry_type=event_data.entry_type,
            ticket_pricing=event_data.ticket_pricing,
            entry_price=event_data.entry_price,
            entry_currency=event_data.entry_currency,
            ticket_tiers=event_data.ticket_tiers,
            # Prizes for 1st, 2nd, 3rd places
            prizes=event_data.prizes,
            has_certificate=event_data.has_certificate,
            # Meeting link for online events
            meeting_link=event_data.meeting_link,
            # Legacy price
            price=event_data.price,
            is_public=event_data.is_public,
            requires_approval=getattr(event_data, 'requires_approval', False),
            is_competition=getattr(event_data, 'is_competition', False),
            status=EventStatus.PUBLISHED
        )

        db.add(db_event)
        db.flush()  # Get ID without committing

        # Process tags if provided (before final commit)
        if event_data.tags:
            EventService._attach_tags_to_event(db, db_event, event_data.tags)

        # Commit everything together (event + tags)
        db.commit()
        db.refresh(db_event)

        # Load creator and tags relationships
        db.refresh(db_event, ['creator', 'tags_rel'])

        return db_event

    @staticmethod
    def _attach_tags_to_event(db: Session, event: Event, tag_names: List[str]) -> None:
        """
        Attach tags to an event. Creates new tags if they don't exist.

        Args:
            db: Database session
            event: Event object
            tag_names: List of tag names to attach
        """
        tags_to_attach = []
        for tag_name in tag_names:
            # Normalize tag name (remove # if present, lowercase)
            normalized_name = tag_name.strip().lstrip('#').lower()
            if not normalized_name:
                continue

            # Find or create tag
            tag = db.query(Tag).filter(Tag.name.ilike(normalized_name)).first()
            if not tag:
                # Generate slug from name (replace spaces with hyphens, keep alphanumeric)
                slug = ''.join(c if c.isalnum() else '-' for c in normalized_name).strip('-').lower()
                tag = Tag(name=normalized_name, slug=slug)
                db.add(tag)
                db.flush()  # Get the ID without committing

            # Update usage count
            tag.usage_count = (tag.usage_count or 0) + 1
            tags_to_attach.append(tag)

        # Set event tags
        event.tags_rel = tags_to_attach

    @staticmethod
    def update_event(
        db: Session,
        event_id: UUID,
        event_data: EventUpdate,
        user_id: UUID
    ) -> Event:
        """
        Update an event (only by creator)

        Args:
            db: Database session
            event_id: Event UUID
            event_data: Update data
            user_id: User ID (must be the creator)

        Returns:
            Updated event

        Raises:
            HTTPException: If event not found or user is not the creator
        """
        event = db.query(Event).filter(Event.id == event_id).first()

        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if user is the creator
        if event.creator_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="Only the event creator can update this event"
            )

        # Capture old values for change notification
        update_data = event_data.model_dump(exclude_unset=True)
        important_fields = ['title', 'date_time', 'location', 'description']
        changes = []
        for field in important_fields:
            if field in update_data:
                old_val = getattr(event, field)
                new_val = update_data[field]
                if old_val != new_val:
                    if field == 'date_time':
                        old_formatted = old_val.strftime('%B %d, %Y at %I:%M %p') if old_val else 'TBA'
                        new_formatted = new_val.strftime('%B %d, %Y at %I:%M %p') if new_val else 'TBA'
                        changes.append(f"Date/Time: {old_formatted} → {new_formatted}")
                    elif field == 'location':
                        changes.append(f"Location: {old_val or 'TBA'} → {new_val or 'TBA'}")
                    elif field == 'title':
                        changes.append(f"Title: {old_val} → {new_val}")
                    elif field == 'description':
                        changes.append("Description has been updated")

        # Handle tags separately
        tags_to_update = update_data.pop('tags', None)

        # Update fields
        for field, value in update_data.items():
            setattr(event, field, value)

        # Process tags if provided
        if tags_to_update is not None:
            # Clear old tags usage count
            for old_tag in event.tags_rel:
                old_tag.usage_count = max(0, (old_tag.usage_count or 1) - 1)
            EventService._attach_tags_to_event(db, event, tags_to_update)

        db.commit()
        db.refresh(event)
        db.refresh(event, ['creator', 'tags_rel'])

        # Send update notification to registrants if important fields changed
        if changes:
            try:
                registrations = db.query(EventRegistration).filter(
                    EventRegistration.event_id == event_id,
                    EventRegistration.status == RegistrationStatus.REGISTERED
                ).all()

                changes_summary = "<br>".join(changes)
                for reg in registrations:
                    user = db.query(User).filter(User.id == reg.user_id).first()
                    if user:
                        user_name = user.first_name or user.name or "User"
                        EmailService.send_event_updated_email(
                            to_email=user.email,
                            user_name=user_name,
                            event_title=event.title,
                            changes_summary=changes_summary,
                            event_url=str(event.id)
                        )
            except Exception:
                pass  # Don't fail update if email sending fails

        return event

    @staticmethod
    def delete_event(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> None:
        """
        Delete an event (only by creator)

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID (must be the creator)

        Raises:
            HTTPException: If event not found or user is not the creator
        """
        event = db.query(Event).filter(Event.id == event_id).first()

        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if user is the creator
        if event.creator_id != user_id:
            raise HTTPException(
                status_code=403,
                detail="Only the event creator can delete this event"
            )

        # Send cancellation emails to all registrants before deleting
        try:
            registrations = db.query(EventRegistration).filter(
                EventRegistration.event_id == event_id,
                EventRegistration.status == RegistrationStatus.REGISTERED
            ).all()

            event_title = event.title
            event_date = event.date_time.strftime('%B %d, %Y at %I:%M %p')

            for reg in registrations:
                user = db.query(User).filter(User.id == reg.user_id).first()
                if user:
                    user_name = user.first_name or user.name or "User"
                    EmailService.send_event_cancelled_email(
                        to_email=user.email,
                        user_name=user_name,
                        event_title=event_title,
                        event_date=event_date
                    )
        except Exception:
            pass  # Don't fail deletion if email sending fails

        db.delete(event)
        db.commit()

    @staticmethod
    def like_event(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> EventLike:
        """
        Like an event

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Returns:
            EventLike object

        Raises:
            HTTPException: If event not found or already liked
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if already liked
        existing_like = db.query(EventLike).filter(
            EventLike.event_id == event_id,
            EventLike.user_id == user_id
        ).first()

        if existing_like:
            raise HTTPException(status_code=400, detail="Event already liked")

        # Create like
        db_like = EventLike(
            event_id=event_id,
            user_id=user_id
        )

        db.add(db_like)
        db.commit()
        db.refresh(db_like)

        return db_like

    @staticmethod
    def unlike_event(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> None:
        """
        Unlike an event

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Raises:
            HTTPException: If event not found or not liked
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if liked
        existing_like = db.query(EventLike).filter(
            EventLike.event_id == event_id,
            EventLike.user_id == user_id
        ).first()

        if not existing_like:
            raise HTTPException(status_code=400, detail="Event not liked")

        # Delete like
        db.delete(existing_like)
        db.commit()

    @staticmethod
    def get_like_status(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> bool:
        """
        Check if a user has liked an event

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Returns:
            True if user has liked the event, False otherwise
        """
        like = db.query(EventLike).filter(
            EventLike.event_id == event_id,
            EventLike.user_id == user_id
        ).first()

        return like is not None

    @staticmethod
    def get_like_count(
        db: Session,
        event_id: UUID
    ) -> int:
        """
        Get the number of likes for an event

        Args:
            db: Database session
            event_id: Event UUID

        Returns:
            Number of likes
        """
        count = db.query(EventLike).filter(
            EventLike.event_id == event_id
        ).count()

        return count

    @staticmethod
    def get_event_likes_with_connection_status(
        db: Session,
        event_id: UUID,
        current_user_id: Optional[UUID] = None
    ) -> List[dict]:
        """
        Get all users who liked an event with their connection status to current user

        Args:
            db: Database session
            event_id: Event UUID
            current_user_id: Current user UUID (optional)

        Returns:
            List of user dicts with is_connection field, sorted with connections first
        """
        from app.models.connection import Connection, ConnectionStatus

        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Get all likes for this event with user data
        likes = db.query(EventLike).options(
            joinedload(EventLike.user)
        ).filter(
            EventLike.event_id == event_id
        ).order_by(EventLike.created_at.desc()).all()

        result = []
        for like in likes:
            user = like.user
            if not user:
                continue

            is_current_user = current_user_id and str(user.id) == str(current_user_id)
            is_connection = False

            if current_user_id and not is_current_user:
                # Check if they are connected
                connection = db.query(Connection).filter(
                    or_(
                        and_(Connection.sender_id == current_user_id, Connection.receiver_id == user.id),
                        and_(Connection.sender_id == user.id, Connection.receiver_id == current_user_id)
                    ),
                    Connection.status == ConnectionStatus.ACCEPTED
                ).first()
                is_connection = connection is not None

            # Build user name from first/last name or fallback to email
            user_name = ""
            if user.first_name:
                user_name = user.first_name
            if user.last_name:
                user_name = f"{user_name} {user.last_name}".strip()
            if not user_name:
                user_name = user.name or user.email.split('@')[0]

            result.append({
                'id': str(user.id),
                'name': user_name,
                'username': user.username or user.email.split('@')[0],
                'avatar_url': user.profile_picture,
                'liked_at': like.created_at.isoformat() if like.created_at else None,
                'is_connection': is_connection,
                'is_current_user': is_current_user
            })

        # Sort: current user first, then connections, then others
        current_user_likes = [u for u in result if u.get('is_current_user')]
        connections = [u for u in result if u['is_connection'] and not u.get('is_current_user')]
        others = [u for u in result if not u['is_connection'] and not u.get('is_current_user')]

        return current_user_likes + connections + others

    @staticmethod
    def record_view(
        db: Session,
        event_id: UUID,
        user_id: Optional[UUID] = None
    ) -> int:
        """
        Record a view for an event (unique per user)

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User UUID (optional - if not provided, view is not recorded but count is returned)

        Returns:
            Current view count

        Raises:
            HTTPException: If event not found
        """
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # If no user_id, just return current count without recording
        if not user_id:
            return event.view_count or 0

        # Check if user has already viewed this event
        existing_view = db.query(EventView).filter(
            EventView.event_id == event_id,
            EventView.user_id == user_id
        ).first()

        if existing_view:
            # User has already viewed, just return current count
            return event.view_count or 0

        # Record new view
        new_view = EventView(
            event_id=event_id,
            user_id=user_id
        )
        db.add(new_view)

        # Increment view count
        event.view_count = (event.view_count or 0) + 1
        db.commit()
        db.refresh(event)

        return event.view_count

    @staticmethod
    def add_to_wishlist(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> EventWishlist:
        """
        Add an event to user's wishlist

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Returns:
            EventWishlist object

        Raises:
            HTTPException: If event not found or already in wishlist
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if already in wishlist
        existing_wishlist = db.query(EventWishlist).filter(
            EventWishlist.event_id == event_id,
            EventWishlist.user_id == user_id
        ).first()

        if existing_wishlist:
            raise HTTPException(status_code=400, detail="Event already in wishlist")

        # Add to wishlist
        db_wishlist = EventWishlist(
            event_id=event_id,
            user_id=user_id
        )

        db.add(db_wishlist)
        db.commit()
        db.refresh(db_wishlist)

        return db_wishlist

    @staticmethod
    def remove_from_wishlist(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> None:
        """
        Remove an event from user's wishlist

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Raises:
            HTTPException: If event not found or not in wishlist
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if in wishlist
        existing_wishlist = db.query(EventWishlist).filter(
            EventWishlist.event_id == event_id,
            EventWishlist.user_id == user_id
        ).first()

        if not existing_wishlist:
            raise HTTPException(status_code=400, detail="Event not in wishlist")

        # Remove from wishlist
        db.delete(existing_wishlist)
        db.commit()

    @staticmethod
    def get_wishlist_status(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> bool:
        """
        Check if a user has added an event to wishlist

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Returns:
            True if user has wishlisted the event, False otherwise
        """
        wishlist = db.query(EventWishlist).filter(
            EventWishlist.event_id == event_id,
            EventWishlist.user_id == user_id
        ).first()

        return wishlist is not None

    @staticmethod
    def get_event_attendees(
        db: Session,
        event_id: UUID
    ) -> List[User]:
        """
        Get list of users attending an event

        Args:
            db: Database session
            event_id: Event UUID

        Returns:
            List of User objects who are registered for the event

        Raises:
            HTTPException: If event not found
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Get all registered/checked-in attendees (not cancelled/rejected)
        attendees = db.query(User).join(
            EventRegistration,
            EventRegistration.user_id == User.id
        ).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.status.in_([RegistrationStatus.REGISTERED, RegistrationStatus.ATTENDED])
        ).all()

        return attendees

    @staticmethod
    def register_for_event(
        db: Session,
        event_id: UUID,
        user_id: UUID,
        user: Optional[User] = None
    ) -> EventRegistration:
        """
        Register a user for an event

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID
            user: Optional User object (for access control on private events)

        Returns:
            EventRegistration object

        Raises:
            HTTPException: If event not found, already registered, event is full, or access denied
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check access for private events
        if not event.is_public:
            if not EventService.can_access_event(event, user):
                raise HTTPException(
                    status_code=403,
                    detail="Only verified university members can register for this private event"
                )

        # Check if any registration exists (any status)
        existing_registration = db.query(EventRegistration).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == user_id
        ).first()

        if existing_registration:
            # If already registered or pending, error
            if existing_registration.status == RegistrationStatus.REGISTERED:
                raise HTTPException(status_code=400, detail="Already registered for this event")
            if existing_registration.status == RegistrationStatus.PENDING:
                raise HTTPException(status_code=400, detail="Registration is pending approval")
            # If cancelled or rejected, re-register by updating status
            new_status = RegistrationStatus.PENDING if event.requires_approval else RegistrationStatus.REGISTERED
            existing_registration.status = new_status
            existing_registration.cancelled_at = None
            db.commit()
            db.refresh(existing_registration)
            return existing_registration

        # Check capacity if set
        if event.capacity:
            current_registrations = db.query(EventRegistration).filter(
                EventRegistration.event_id == event_id,
                EventRegistration.status == RegistrationStatus.REGISTERED
            ).count()

            if current_registrations >= event.capacity:
                raise HTTPException(status_code=400, detail="Event is at full capacity")

        # Determine registration status based on event settings
        registration_status = RegistrationStatus.PENDING if event.requires_approval else RegistrationStatus.REGISTERED

        # Create new registration
        registration = EventRegistration(
            event_id=event_id,
            user_id=user_id,
            status=registration_status
        )

        db.add(registration)
        db.commit()
        db.refresh(registration)

        # Send email notifications (non-blocking - don't fail registration if email fails)
        try:
            # Get user info for email
            registered_user = user or db.query(User).filter(User.id == user_id).first()
            if registered_user:
                user_name = registered_user.first_name or registered_user.name or "User"
                event_date = event.date_time.strftime('%B %d, %Y at %I:%M %p')
                event_location = event.location or "TBA"

                # Send confirmation email to registrant
                EmailService.send_event_registration_email(
                    to_email=registered_user.email,
                    user_name=user_name,
                    event_title=event.title,
                    event_date=event_date,
                    event_location=event_location,
                    event_url=str(event.id),
                    requires_approval=event.requires_approval
                )

                # Send notification email to event creator/organizer
                if event.creator:
                    organizer_name = event.creator.first_name or event.creator.name or "Organizer"
                    registration_count = db.query(EventRegistration).filter(
                        EventRegistration.event_id == event_id,
                        EventRegistration.status == RegistrationStatus.REGISTERED
                    ).count()

                    EmailService.send_organizer_registration_notification(
                        to_email=event.creator.email,
                        organizer_name=organizer_name,
                        attendee_name=registered_user.name or user_name,
                        attendee_email=registered_user.email,
                        event_title=event.title,
                        registration_count=registration_count,
                        event_url=str(event.id),
                        requires_approval=event.requires_approval
                    )
        except Exception:
            pass  # Don't fail registration if email sending fails

        return registration

    @staticmethod
    def unregister_from_event(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> None:
        """
        Unregister a user from an event

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Raises:
            HTTPException: If event not found or not registered
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        # Check if registered (allow cancelling both REGISTERED and PENDING)
        registration = db.query(EventRegistration).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == user_id,
            EventRegistration.status.in_([RegistrationStatus.REGISTERED, RegistrationStatus.PENDING])
        ).first()

        if not registration:
            raise HTTPException(status_code=400, detail="Not registered for this event")

        was_registered = registration.status == RegistrationStatus.REGISTERED

        # Update status to cancelled instead of deleting
        registration.status = RegistrationStatus.CANCELLED
        registration.cancelled_at = datetime.utcnow()

        db.commit()

        # Send cancellation confirmation email to user
        try:
            user = db.query(User).filter(User.id == user_id).first()
            if user:
                user_name = user.first_name or user.name or "User"
                event_date = event.date_time.strftime('%B %d, %Y at %I:%M %p')
                EmailService.send_registration_cancelled_email(
                    to_email=user.email,
                    user_name=user_name,
                    event_title=event.title,
                    event_date=event_date
                )
        except Exception:
            pass  # Don't fail unregister if email fails

        # Notify subscribers if event has capacity and a spot just opened (only if was confirmed)
        if was_registered and event.capacity:
            current_count = db.query(EventRegistration).filter(
                EventRegistration.event_id == event_id,
                EventRegistration.status == RegistrationStatus.REGISTERED
            ).count()
            spots_available = event.capacity - current_count
            if spots_available > 0:
                try:
                    EventService.notify_subscribers_spot_opened(db, event, spots_available)
                except Exception:
                    pass  # Don't fail unregister if notification fails

    @staticmethod
    def get_registration_status(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> str | None:
        """
        Check if a user is registered for an event

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID

        Returns:
            'registered', 'pending', or None
        """
        registration = db.query(EventRegistration).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.user_id == user_id,
            EventRegistration.status.in_([RegistrationStatus.REGISTERED, RegistrationStatus.PENDING])
        ).first()

        if not registration:
            return None
        return registration.status.value

    @staticmethod
    def get_registration_count(
        db: Session,
        event_id: UUID
    ) -> int:
        """
        Get the number of registrations for an event

        Args:
            db: Database session
            event_id: Event UUID

        Returns:
            Number of active registrations
        """
        count = db.query(EventRegistration).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.status == RegistrationStatus.REGISTERED
        ).count()

        return count

    @staticmethod
    def get_wishlist_count(
        db: Session,
        event_id: UUID
    ) -> int:
        """
        Get the number of wishlists for an event

        Args:
            db: Database session
            event_id: Event UUID

        Returns:
            Number of users who wishlisted the event
        """
        count = db.query(EventWishlist).filter(
            EventWishlist.event_id == event_id
        ).count()

        return count

    @staticmethod
    def get_comments_count(
        db: Session,
        event_id: UUID
    ) -> int:
        """
        Get the number of comments for an event

        Args:
            db: Database session
            event_id: Event UUID

        Returns:
            Number of comments on the event
        """
        count = db.query(Comment).filter(
            Comment.event_id == event_id
        ).count()

        return count

    @staticmethod
    def get_created_events_with_stats(
        db: Session,
        creator_id: UUID
    ) -> List[dict]:
        """
        Get all events created by a user with their stats

        Args:
            db: Database session
            creator_id: User ID of the creator

        Returns:
            List of events with stats (likes, wishlists, comments, registrations)
        """
        # Get all events created by this user
        events = db.query(Event).options(joinedload(Event.creator)).filter(
            Event.creator_id == creator_id
        ).order_by(Event.date_time.desc()).all()

        # Add stats to each event
        events_with_stats = []
        for event in events:
            event_dict = {
                'event': event,
                'like_count': EventService.get_like_count(db, event.id),
                'wishlist_count': EventService.get_wishlist_count(db, event.id),
                'comments_count': EventService.get_comments_count(db, event.id),
                'registration_count': EventService.get_registration_count(db, event.id)
            }
            events_with_stats.append(event_dict)

        return events_with_stats

    @staticmethod
    def get_user_registered_events(
        db: Session,
        user_id: UUID
    ) -> List[Event]:
        """
        Get all events a user is registered for

        Args:
            db: Database session
            user_id: User ID

        Returns:
            List of events the user is registered for
        """
        events = db.query(Event).options(joinedload(Event.creator)).join(
            EventRegistration,
            EventRegistration.event_id == Event.id
        ).filter(
            EventRegistration.user_id == user_id,
            EventRegistration.status == RegistrationStatus.REGISTERED
        ).order_by(Event.date_time.asc()).all()

        return events

    @staticmethod
    def get_user_wishlisted_events(
        db: Session,
        user_id: UUID
    ) -> List[Event]:
        """
        Get all events in a user's wishlist

        Args:
            db: Database session
            user_id: User ID

        Returns:
            List of wishlisted events
        """
        events = db.query(Event).options(joinedload(Event.creator)).join(
            EventWishlist,
            EventWishlist.event_id == Event.id
        ).filter(
            EventWishlist.user_id == user_id
        ).order_by(Event.date_time.asc()).all()

        return events

    @staticmethod
    def get_user_liked_events(
        db: Session,
        user_id: UUID
    ) -> List[Event]:
        """
        Get all events a user has liked

        Args:
            db: Database session
            user_id: User ID

        Returns:
            List of liked events
        """
        events = db.query(Event).options(joinedload(Event.creator)).join(
            EventLike,
            EventLike.event_id == Event.id
        ).filter(
            EventLike.user_id == user_id
        ).order_by(Event.date_time.asc()).all()

        return events

    @staticmethod
    def approve_registration(
        db: Session,
        registration_id: UUID,
        approver_id: UUID
    ) -> EventRegistration:
        """
        Approve a pending registration.

        Args:
            db: Database session
            registration_id: Registration UUID
            approver_id: User ID of the approver (must be event creator or admin)

        Returns:
            Updated EventRegistration

        Raises:
            HTTPException: If not found, not pending, or not authorized
        """
        registration = db.query(EventRegistration).filter(
            EventRegistration.id == registration_id
        ).first()

        if not registration:
            raise HTTPException(status_code=404, detail="Registration not found")

        if registration.status != RegistrationStatus.PENDING:
            raise HTTPException(status_code=400, detail="Registration is not pending approval")

        # Get event and check permission
        event = db.query(Event).filter(Event.id == registration.event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        approver = db.query(User).filter(User.id == approver_id).first()
        is_creator = str(event.creator_id) == str(approver_id)
        is_admin = approver and approver.user_type in ['uni_admin', 'super_admin', 'host', 'unihost']

        if not is_creator and not is_admin:
            raise HTTPException(status_code=403, detail="Only event organizers can approve registrations")

        # Check capacity
        if event.capacity:
            current_count = db.query(EventRegistration).filter(
                EventRegistration.event_id == event.id,
                EventRegistration.status == RegistrationStatus.REGISTERED
            ).count()
            if current_count >= event.capacity:
                raise HTTPException(status_code=400, detail="Event is at full capacity")

        # Approve registration
        registration.status = RegistrationStatus.REGISTERED
        db.commit()
        db.refresh(registration)

        # Send approval email and in-app notification
        try:
            user = db.query(User).filter(User.id == registration.user_id).first()
            if user:
                user_name = user.first_name or user.name or "User"
                event_date = event.date_time.strftime('%B %d, %Y at %I:%M %p')

                # Send email
                EmailService.send_registration_approved_email(
                    to_email=user.email,
                    user_name=user_name,
                    event_title=event.title,
                    event_date=event_date,
                    event_location=event.location or "TBA",
                    event_url=str(event.id)
                )

                # Create in-app notification
                notification = Notification(
                    user_id=user.id,
                    type=NotificationType.REGISTRATION_APPROVED,
                    title="Registration Approved!",
                    message=f"Your registration for '{event.title}' has been approved. See you there!",
                    related_event_id=event.id
                )
                db.add(notification)
                db.commit()
        except Exception:
            pass

        return registration

    @staticmethod
    def reject_registration(
        db: Session,
        registration_id: UUID,
        rejector_id: UUID,
        reason: str = None
    ) -> EventRegistration:
        """
        Reject a pending registration.

        Args:
            db: Database session
            registration_id: Registration UUID
            rejector_id: User ID of the rejector (must be event creator or admin)
            reason: Optional reason for rejection

        Returns:
            Updated EventRegistration

        Raises:
            HTTPException: If not found, not pending, or not authorized
        """
        registration = db.query(EventRegistration).filter(
            EventRegistration.id == registration_id
        ).first()

        if not registration:
            raise HTTPException(status_code=404, detail="Registration not found")

        if registration.status != RegistrationStatus.PENDING:
            raise HTTPException(status_code=400, detail="Registration is not pending approval")

        # Get event and check permission
        event = db.query(Event).filter(Event.id == registration.event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        rejector = db.query(User).filter(User.id == rejector_id).first()
        is_creator = str(event.creator_id) == str(rejector_id)
        is_admin = rejector and rejector.user_type in ['uni_admin', 'super_admin', 'host', 'unihost']

        if not is_creator and not is_admin:
            raise HTTPException(status_code=403, detail="Only event organizers can reject registrations")

        # Reject registration
        registration.status = RegistrationStatus.REJECTED
        db.commit()
        db.refresh(registration)

        # Send rejection email and in-app notification
        try:
            user = db.query(User).filter(User.id == registration.user_id).first()
            if user:
                user_name = user.first_name or user.name or "User"

                # Send email
                EmailService.send_registration_rejected_email(
                    to_email=user.email,
                    user_name=user_name,
                    event_title=event.title,
                    reason=reason
                )

                # Create in-app notification
                rejection_msg = f"Your registration for '{event.title}' was not approved."
                if reason:
                    rejection_msg += f" Reason: {reason}"
                notification = Notification(
                    user_id=user.id,
                    type=NotificationType.REGISTRATION_REJECTED,
                    title="Registration Not Approved",
                    message=rejection_msg,
                    related_event_id=event.id
                )
                db.add(notification)
                db.commit()
        except Exception:
            pass

        return registration

    @staticmethod
    def get_pending_registrations(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> List[EventRegistration]:
        """
        Get all pending registrations for an event.

        Args:
            db: Database session
            event_id: Event UUID
            user_id: User ID (must be event creator or admin)

        Returns:
            List of pending EventRegistration objects

        Raises:
            HTTPException: If event not found or not authorized
        """
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")

        user = db.query(User).filter(User.id == user_id).first()
        is_creator = str(event.creator_id) == str(user_id)
        is_admin = user and user.user_type in ['uni_admin', 'super_admin', 'host', 'unihost']

        if not is_creator and not is_admin:
            raise HTTPException(status_code=403, detail="Only event organizers can view pending registrations")

        from sqlalchemy.orm import joinedload

        registrations = db.query(EventRegistration).options(
            joinedload(EventRegistration.responses)
        ).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.status == RegistrationStatus.PENDING
        ).all()

        return registrations

    @staticmethod
    def notify_subscribers_spot_opened(
        db: Session,
        event: Event,
        spots_available: int
    ) -> None:
        """
        Notify subscribers that a spot has opened up for an event.

        Args:
            db: Database session
            event: Event object
            spots_available: Number of spots now available
        """
        from app.models.event_subscription import EventSubscription

        # Get subscribers who want spot notifications
        subscriptions = db.query(EventSubscription).filter(
            EventSubscription.event_id == event.id,
            EventSubscription.notify_spot_open == True
        ).all()

        event_date = event.date_time.strftime('%B %d, %Y at %I:%M %p')

        for subscription in subscriptions:
            try:
                user = db.query(User).filter(User.id == subscription.user_id).first()
                if user:
                    user_name = user.first_name or user.name or "User"
                    EmailService.send_spot_opened_email(
                        to_email=user.email,
                        user_name=user_name,
                        event_title=event.title,
                        event_date=event_date,
                        spots_available=spots_available,
                        event_url=str(event.id)
                    )
            except Exception:
                pass  # Don't fail if one email fails
