"""
API dependencies for authentication, database sessions, etc.
"""
from typing import Generator, Optional
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from app.db.base import get_db
from app.core.security import verify_token, decode_token_payload, ACCESS_TOKEN_TYPE
from app.models.user import User
from app.models.user_session import UserSession

# Security scheme for JWT Bearer tokens
security = HTTPBearer()


def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
) -> User:
    """
    Dependency to get current authenticated user from JWT token.
    Also checks that the session (if present in token) is still active.
    """
    # Extract token from credentials
    token = credentials.credentials

    # Verify token and get user ID
    user_id = verify_token(token, ACCESS_TOKEN_TYPE)

    if user_id is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )

    # Check if session has been revoked
    payload = decode_token_payload(token)
    session_id = payload.get("sid") if payload else None
    if session_id:
        session = db.query(UserSession).filter(
            UserSession.id == session_id
        ).first()
        if session and not session.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Session has been revoked",
                headers={"WWW-Authenticate": "Bearer"},
            )

    # Get user from database
    user = db.query(User).filter(User.id == user_id).first()

    if user is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User not found",
            headers={"WWW-Authenticate": "Bearer"},
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )

    return user


def get_current_active_user(
    current_user: User = Depends(get_current_user),
) -> User:
    """
    Dependency to ensure user is active

    Args:
        current_user: Current user from get_current_user dependency

    Returns:
        User object if active

    Raises:
        HTTPException 403: If user is inactive
    """
    if not current_user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Inactive user"
        )
    return current_user


def get_optional_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(HTTPBearer(auto_error=False)),
    db: Session = Depends(get_db)
) -> Optional[User]:
    """
    Dependency to optionally get current user (for public endpoints that show different data when authenticated)

    Args:
        credentials: Optional HTTP Bearer token
        db: Database session

    Returns:
        User object if token is valid, None otherwise
    """
    if credentials is None:
        return None

    token = credentials.credentials
    user_id = verify_token(token, ACCESS_TOKEN_TYPE)

    if user_id is None:
        return None

    # Check if session has been revoked
    payload = decode_token_payload(token)
    session_id = payload.get("sid") if payload else None
    if session_id:
        session = db.query(UserSession).filter(
            UserSession.id == session_id
        ).first()
        if session and not session.is_active:
            return None

    user = db.query(User).filter(User.id == user_id).first()

    if user and user.is_active:
        return user

    return None


# Alias for backward compatibility
get_current_user_optional = get_optional_current_user
