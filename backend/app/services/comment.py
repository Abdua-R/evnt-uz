"""
Comment service - handles comment business logic
"""
from typing import List
from uuid import UUID
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException, status

from app.models.comment import Comment
from app.models.event import Event
from app.models.notification import Notification, NotificationType


class CommentService:
    """Service for managing comments"""

    @staticmethod
    def get_comments_for_event(
        db: Session,
        event_id: UUID
    ) -> List[Comment]:
        """
        Get all comments for an event

        Args:
            db: Database session
            event_id: UUID of the event

        Returns:
            List of Comment objects with user (author) loaded

        Raises:
            HTTPException: If event not found
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found"
            )

        # Get comments ordered by creation date (oldest first)
        comments = (
            db.query(Comment)
            .options(joinedload(Comment.user))
            .filter(Comment.event_id == event_id)
            .order_by(Comment.created_at.asc())
            .all()
        )

        return comments

    @staticmethod
    def create_comment(
        db: Session,
        event_id: UUID,
        user_id: UUID,
        content: str
    ) -> Comment:
        """
        Create a new comment on an event

        Args:
            db: Database session
            event_id: UUID of the event
            user_id: UUID of the user creating the comment
            content: Comment text content

        Returns:
            Created Comment object with user (author) loaded

        Raises:
            HTTPException: If event not found
        """
        # Check if event exists
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found"
            )

        # Create comment
        comment = Comment(
            event_id=event_id,
            user_id=user_id,
            content=content
        )

        db.add(comment)
        db.commit()
        db.refresh(comment)

        # Eager-load user for profile_picture in response
        _ = comment.user

        return comment

    @staticmethod
    def delete_comment(
        db: Session,
        comment_id: UUID,
        user_id: UUID
    ) -> bool:
        """
        Delete a comment. Only comment owner or event host can delete.

        Args:
            db: Database session
            comment_id: UUID of the comment to delete
            user_id: UUID of the user requesting deletion

        Returns:
            True if deleted successfully

        Raises:
            HTTPException: If comment not found or user not authorized
        """
        # Get the comment with event loaded
        comment = db.query(Comment).filter(Comment.id == comment_id).first()
        if not comment:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Comment not found"
            )

        # Get the event to check if user is the host
        event = db.query(Event).filter(Event.id == comment.event_id).first()
        if not event:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Event not found"
            )

        # Check if user is comment owner or event host
        is_comment_owner = comment.user_id == user_id
        is_event_host = event.creator_id == user_id

        if not (is_comment_owner or is_event_host):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You can only delete your own comments or comments on events you host"
            )

        # Delete event_comment notification (like Instagram behavior)
        # Uses direct FK reference to ensure only THIS comment's notification is deleted
        db.query(Notification).filter(
            Notification.related_comment_id == comment.id
        ).delete(synchronize_session=False)

        db.delete(comment)
        db.commit()

        return True
