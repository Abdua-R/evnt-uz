"""
Connection service layer
Handles business logic for user connections (friend requests)
"""
from typing import List, Optional
from uuid import UUID

from sqlalchemy import or_, and_
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.connection import Connection, ConnectionStatus
from app.models.user import User
from app.models.notification import Notification, NotificationType


class ConnectionService:
    """Service for connection-related operations"""

    @staticmethod
    def send_connection_request(
        db: Session,
        sender_id: UUID,
        receiver_id: UUID
    ) -> Connection:
        """
        Send a connection request to another user

        Args:
            db: Database session
            sender_id: User ID sending the request
            receiver_id: User ID receiving the request

        Returns:
            Created connection

        Raises:
            HTTPException: If users are the same, connection exists, or user not found
        """
        # Cannot connect to yourself
        if sender_id == receiver_id:
            raise HTTPException(status_code=400, detail="Cannot send connection request to yourself")

        # Check if receiver exists
        receiver = db.query(User).filter(User.id == receiver_id).first()
        if not receiver:
            raise HTTPException(status_code=404, detail="User not found")

        # Check if connection already exists (in either direction)
        existing = db.query(Connection).filter(
            or_(
                and_(Connection.sender_id == sender_id, Connection.receiver_id == receiver_id),
                and_(Connection.sender_id == receiver_id, Connection.receiver_id == sender_id)
            )
        ).first()

        if existing:
            if existing.status == ConnectionStatus.ACCEPTED:
                raise HTTPException(status_code=400, detail="Already connected")
            elif existing.status == ConnectionStatus.PENDING:
                raise HTTPException(status_code=400, detail="Connection request already pending")
            elif existing.status == ConnectionStatus.BLOCKED:
                raise HTTPException(status_code=403, detail="Cannot send connection request")

        # Create connection request
        connection = Connection(
            sender_id=sender_id,
            receiver_id=receiver_id,
            status=ConnectionStatus.PENDING
        )

        db.add(connection)
        db.commit()
        db.refresh(connection)

        return connection

    @staticmethod
    def accept_connection_request(
        db: Session,
        connection_id: UUID,
        user_id: UUID
    ) -> Connection:
        """
        Accept a connection request

        Args:
            db: Database session
            connection_id: Connection ID
            user_id: User ID accepting the request (must be receiver)

        Returns:
            Updated connection

        Raises:
            HTTPException: If connection not found or user is not receiver
        """
        connection = db.query(Connection).filter(Connection.id == connection_id).first()

        if not connection:
            raise HTTPException(status_code=404, detail="Connection request not found")

        # Only receiver can accept
        if connection.receiver_id != user_id:
            raise HTTPException(status_code=403, detail="Only the receiver can accept this request")

        if connection.status != ConnectionStatus.PENDING:
            raise HTTPException(status_code=400, detail="Connection request is not pending")

        connection.status = ConnectionStatus.ACCEPTED

        # Delete the connection_request notification (like Instagram behavior)
        # Uses direct FK reference to ensure only THIS connection's notification is deleted
        db.query(Notification).filter(
            Notification.related_connection_id == connection.id
        ).delete(synchronize_session=False)

        db.commit()
        db.refresh(connection)

        return connection

    @staticmethod
    def reject_connection_request(
        db: Session,
        connection_id: UUID,
        user_id: UUID
    ) -> None:
        """
        Reject a connection request

        Args:
            db: Database session
            connection_id: Connection ID
            user_id: User ID rejecting the request (must be receiver)

        Raises:
            HTTPException: If connection not found or user is not receiver
        """
        connection = db.query(Connection).filter(Connection.id == connection_id).first()

        if not connection:
            raise HTTPException(status_code=404, detail="Connection request not found")

        # Only receiver can reject
        if connection.receiver_id != user_id:
            raise HTTPException(status_code=403, detail="Only the receiver can reject this request")

        if connection.status != ConnectionStatus.PENDING:
            raise HTTPException(status_code=400, detail="Connection request is not pending")

        # Delete the connection_request notification (like Instagram behavior)
        # Uses direct FK reference to ensure only THIS connection's notification is deleted
        db.query(Notification).filter(
            Notification.related_connection_id == connection.id
        ).delete(synchronize_session=False)

        # Delete the request instead of marking as rejected
        db.delete(connection)
        db.commit()

    @staticmethod
    def get_connection_status(
        db: Session,
        user_id: UUID,
        other_user_id: UUID
    ) -> Optional[str]:
        """
        Get connection status between two users

        Args:
            db: Database session
            user_id: Current user ID
            other_user_id: Other user ID

        Returns:
            Status string: 'connected', 'pending_sent', 'pending_received', or None
        """
        if user_id == other_user_id:
            return None

        # Check for connection in either direction
        connection = db.query(Connection).filter(
            or_(
                and_(Connection.sender_id == user_id, Connection.receiver_id == other_user_id),
                and_(Connection.sender_id == other_user_id, Connection.receiver_id == user_id)
            )
        ).first()

        if not connection:
            return None

        if connection.status == ConnectionStatus.ACCEPTED:
            return 'connected'
        elif connection.status == ConnectionStatus.PENDING:
            if connection.sender_id == user_id:
                return 'pending_sent'
            else:
                return 'pending_received'

        return None

    @staticmethod
    def get_my_connections(
        db: Session,
        user_id: UUID
    ) -> List[User]:
        """
        Get all accepted connections for a user

        Args:
            db: Database session
            user_id: User ID

        Returns:
            List of connected users
        """
        # Get all accepted connections where user is either sender or receiver
        connections = db.query(Connection).filter(
            and_(
                or_(
                    Connection.sender_id == user_id,
                    Connection.receiver_id == user_id
                ),
                Connection.status == ConnectionStatus.ACCEPTED
            )
        ).all()

        # Extract the other user from each connection
        connected_user_ids = []
        for conn in connections:
            if conn.sender_id == user_id:
                connected_user_ids.append(conn.receiver_id)
            else:
                connected_user_ids.append(conn.sender_id)

        # Fetch all connected users
        if not connected_user_ids:
            return []

        users = db.query(User).filter(User.id.in_(connected_user_ids)).all()
        return users

    @staticmethod
    def get_pending_requests(
        db: Session,
        user_id: UUID
    ) -> List[Connection]:
        """
        Get all pending connection requests received by a user

        Args:
            db: Database session
            user_id: User ID

        Returns:
            List of pending connection requests with sender info
        """
        requests = db.query(Connection).options(
            joinedload(Connection.sender)
        ).filter(
            Connection.receiver_id == user_id,
            Connection.status == ConnectionStatus.PENDING
        ).all()

        return requests

    @staticmethod
    def get_sent_requests(
        db: Session,
        user_id: UUID
    ) -> List[Connection]:
        """
        Get all pending connection requests sent by a user

        Args:
            db: Database session
            user_id: User ID

        Returns:
            List of pending connection requests with receiver info
        """
        requests = db.query(Connection).options(
            joinedload(Connection.receiver)
        ).filter(
            Connection.sender_id == user_id,
            Connection.status == ConnectionStatus.PENDING
        ).all()

        return requests

    @staticmethod
    def remove_connection(
        db: Session,
        user_id: UUID,
        other_user_id: UUID
    ) -> None:
        """
        Remove an existing connection

        Args:
            db: Database session
            user_id: Current user ID
            other_user_id: User to disconnect from

        Raises:
            HTTPException: If connection not found
        """
        # Find the connection
        connection = db.query(Connection).filter(
            and_(
                or_(
                    and_(Connection.sender_id == user_id, Connection.receiver_id == other_user_id),
                    and_(Connection.sender_id == other_user_id, Connection.receiver_id == user_id)
                ),
                Connection.status == ConnectionStatus.ACCEPTED
            )
        ).first()

        if not connection:
            raise HTTPException(status_code=404, detail="Connection not found")

        # Delete connection_accepted notification (like Instagram behavior)
        # Uses direct FK reference to remove all notifications for this connection
        db.query(Notification).filter(
            Notification.related_connection_id == connection.id
        ).delete(synchronize_session=False)

        db.delete(connection)
        db.commit()
