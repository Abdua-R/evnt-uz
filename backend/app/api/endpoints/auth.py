"""
Authentication endpoints
"""
import asyncio
import json
from fastapi import APIRouter, Depends, HTTPException, Request, WebSocket, WebSocketDisconnect, status
from sqlalchemy.orm import Session
from app.db.base import get_db
from app.schemas.user import (
    UserRegister, UserLogin, UserResponse, UserResponseWrapper,
    ForgotPasswordRequest, ResetPasswordRequest, VerifyResetTokenRequest,
    ResendVerificationRequest,
    SendVerificationCodeRequest, VerifyCodeOnlyRequest
)
from app.schemas.token import Token, TokenRefresh, TokenRefreshResponse, GoogleAuthRequest, GoogleSignupRequest
from app.schemas.common import MessageResponse
from app.services.auth import AuthService
from app.api.deps import get_current_user
from app.core.security import verify_token, decode_token_payload, ACCESS_TOKEN_TYPE
from app.core.ws_manager import ws_manager
from app.models.user import User


def _get_client_ip(request: Request) -> str | None:
    """Extract real client IP, checking X-Forwarded-For for proxied requests."""
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else None

router = APIRouter()


# ==================== WEBSOCKET SESSION ====================

@router.websocket("/ws")
async def websocket_session(websocket: WebSocket):
    """
    WebSocket endpoint for real-time session invalidation.
    1. Client connects (no token in URL)
    2. Client sends first message: {"token": "<JWT>"}
    3. Server validates and keeps connection open
    4. Server pushes {"action": "force_logout"} when account is deleted
    """
    await websocket.accept()
    user_id = None

    try:
        # Wait up to 10s for the auth message
        raw = await asyncio.wait_for(websocket.receive_text(), timeout=10)
        data = json.loads(raw)
        token = data.get("token")

        if not token:
            await websocket.send_json({"error": "missing_token"})
            await websocket.close(code=4001)
            return

        user_id = verify_token(token, ACCESS_TOKEN_TYPE)
        if not user_id:
            await websocket.send_json({"error": "invalid_token"})
            await websocket.close(code=4001)
            return

        # Extract session_id from token for targeted messaging
        payload = decode_token_payload(token)
        session_id = payload.get("sid") if payload else None

        # Authenticated — register with session_id
        user_id = str(user_id)
        ws_manager.register(user_id, websocket, session_id=session_id)
        await websocket.send_json({"status": "authenticated"})

        # Keep connection alive
        while True:
            await websocket.receive_text()

    except (WebSocketDisconnect, asyncio.TimeoutError):
        pass
    except Exception:
        pass
    finally:
        if user_id:
            ws_manager.disconnect(user_id, websocket)


@router.post("/register", status_code=status.HTTP_201_CREATED)
async def register(
    user_data: UserRegister,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Register a new user

    - **email**: Valid email address (must be unique)
    - **password**: Minimum 8 characters with at least one letter and one digit
    - **name**: User's full name
    - **university_id**: (Optional) UUID of the university if user wants to associate with one
    - **email_verification_token**: (Optional) Signed JWT proof of pre-verified email

    When email_verification_token is provided and valid, the user is created with
    email_verified=True and auth tokens are returned for immediate login.
    """
    user = AuthService.register_user(db, user_data)

    # If user was pre-verified via deferred signup, return tokens for auto-login
    if user.email_verified and user_data.email_verification_token:
        session = AuthService.create_session(
            db, str(user.id),
            user_agent_str=request.headers.get("user-agent", ""),
            ip_address=_get_client_ip(request),
        )
        tokens = AuthService.create_tokens(str(user.id), session_id=str(session.id))
        return {
            "success": True,
            "data": UserResponse.model_validate(user).model_dump(),
            "tokens": tokens,
        }

    return {
        "success": True,
        "data": UserResponse.model_validate(user).model_dump(),
    }


@router.post("/login", response_model=Token)
async def login(
    credentials: UserLogin,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Login with email/username and password

    Returns JWT access token (15 min) and refresh token (7 days)

    - **identifier**: User's email or username
    - **password**: User's password

    **Response includes**:
    - access_token: Use for API requests (Authorization: Bearer <token>)
    - refresh_token: Use to get new access token when it expires
    - token_type: "bearer"
    - expires_in: Access token expiration time in seconds

    **Error responses**:
    - 404: No account found with this email/username
    - 401: Incorrect password
    - 403: Email not verified OR account deactivated
    """
    # authenticate_user raises HTTPException for all error cases
    user = AuthService.authenticate_user(db, credentials.identifier, credentials.password)

    # Auto-link Speaker records to this user (by email match)
    try:
        from app.models.speaker import Speaker
        unlinked = db.query(Speaker).filter(
            Speaker.email == user.email,
            Speaker.user_id.is_(None)
        ).all()
        for s in unlinked:
            s.user_id = user.id
        if unlinked:
            db.commit()
    except Exception:
        pass

    # Create device session
    session = AuthService.create_session(
        db, str(user.id),
        user_agent_str=request.headers.get("user-agent", ""),
        ip_address=_get_client_ip(request),
    )

    tokens = AuthService.create_tokens(str(user.id), session_id=str(session.id))

    return Token(**tokens)


@router.post("/refresh", response_model=TokenRefreshResponse)
async def refresh_token(
    token_data: TokenRefresh,
    db: Session = Depends(get_db)
):
    """
    Refresh access token using refresh token

    When your access token expires (after 15 minutes), use this endpoint
    to get a new access token without requiring the user to log in again.

    - **refresh_token**: The refresh token received during login

    **Returns**:
    - access_token: New access token
    - token_type: "bearer"
    - expires_in: Token expiration time in seconds
    """
    new_token = AuthService.refresh_access_token(db, token_data.refresh_token)

    return TokenRefreshResponse(**new_token)


@router.post("/logout", response_model=MessageResponse)
async def logout():
    """
    Logout user

    Currently returns success message. In production, you may want to:
    1. Add refresh token to a blacklist/revocation list
    2. Clear any server-side session data
    3. Invalidate tokens in Redis cache

    For MVP, client-side token removal is sufficient.
    """
    return MessageResponse(
        success=True,
        message="Successfully logged out"
    )


@router.get("/me", response_model=UserResponseWrapper)
async def get_current_user_profile(
    current_user: User = Depends(get_current_user)
):
    """
    Get current authenticated user profile

    Requires valid JWT token in Authorization header

    Returns user profile information for the currently logged-in user
    """
    return UserResponseWrapper(
        success=True,
        data=UserResponse.model_validate(current_user)
    )


@router.post("/google", response_model=Token)
async def google_auth(
    google_data: GoogleAuthRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Login with Google OAuth (existing accounts only)

    - **credential**: Google ID token from Google Sign-In

    Only allows login for existing accounts.
    Returns 404 if no account exists with the Google email.

    Returns JWT access token and refresh token.
    """
    user = AuthService.authenticate_google_user(db, google_data.credential)
    session = AuthService.create_session(
        db, str(user.id),
        user_agent_str=request.headers.get("user-agent", ""),
        ip_address=_get_client_ip(request),
    )
    tokens = AuthService.create_tokens(str(user.id), session_id=str(session.id))
    return Token(**tokens)


@router.post("/google/signup", response_model=Token)
async def google_signup(
    google_data: GoogleSignupRequest,
    request: Request,
    db: Session = Depends(get_db)
):
    """
    Sign up with Google OAuth

    - **credential**: Google ID token from Google Sign-In
    - **username**: Chosen username (5+ chars, no 'admin')
    - **user_type**: 'user' or 'host'
    - **terms_accepted**: Must be true
    - **privacy_accepted**: Must be true

    Creates a new account using Google OAuth.
    User will have no password - must use "forgot password" to set one.

    Returns JWT access token and refresh token.
    """
    user = AuthService.register_google_user(
        db,
        google_data.credential,
        google_data.username,
        google_data.user_type,
        google_data.terms_accepted,
        google_data.privacy_accepted
    )
    session = AuthService.create_session(
        db, str(user.id),
        user_agent_str=request.headers.get("user-agent", ""),
        ip_address=_get_client_ip(request),
    )
    tokens = AuthService.create_tokens(str(user.id), session_id=str(session.id))
    return Token(**tokens)


@router.get("/check-username/{username}")
async def check_username_availability(
    username: str,
    db: Session = Depends(get_db)
):
    """
    Check if username is available

    - **username**: Username to check

    Returns availability status
    """
    # Validate username format
    if len(username) < 5:
        return {
            "success": True,
            "available": False,
            "message": "Username must be at least 5 characters"
        }

    if username[0].isdigit():
        return {
            "success": True,
            "available": False,
            "message": "Username cannot start with a digit"
        }

    if not username.replace('_', '').replace('-', '').isalnum():
        return {
            "success": True,
            "available": False,
            "message": "Username can only contain letters, numbers, underscores, and hyphens"
        }

    # Block usernames containing "admin"
    if 'admin' in username.lower():
        return {
            "success": True,
            "available": False,
            "message": "Username cannot contain 'admin'"
        }

    # Check availability in database
    is_available = AuthService.check_username_availability(db, username)

    return {
        "success": True,
        "available": is_available,
        "message": "Username is available" if is_available else "Username is already taken"
    }


@router.get("/check-email/{email}")
async def check_email_availability(
    email: str,
    db: Session = Depends(get_db)
):
    """
    Check if email is already registered

    - **email**: Email to check

    Returns availability status
    """
    from app.models.user import User
    existing_user = db.query(User).filter(User.email == email).first()

    return {
        "success": True,
        "available": existing_user is None,
        "message": "Email is available" if existing_user is None else "Email already registered"
    }


@router.post("/forgot-password", response_model=MessageResponse)
async def forgot_password(
    request: ForgotPasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Request password reset

    Sends a password reset email to the provided email address if it exists.
    For security, always returns success even if email is not found.

    - **email**: Email address associated with the account
    """
    from app.core.config import settings
    AuthService.request_password_reset(db, request.email, settings.FRONTEND_URL)

    return MessageResponse(
        success=True,
        message="If an account exists with this email, you will receive a password reset link shortly."
    )


@router.post("/reset-password", response_model=MessageResponse)
async def reset_password(
    request: ResetPasswordRequest,
    db: Session = Depends(get_db)
):
    """
    Reset password using token

    Resets the user's password using a valid reset token.
    Token is single-use and expires after 30 minutes.

    - **token**: Password reset token from the email link
    - **new_password**: New password (must meet security requirements)
    """
    AuthService.reset_password(db, request.token, request.new_password)

    return MessageResponse(
        success=True,
        message="Password has been reset successfully. You can now log in with your new password."
    )


@router.get("/verify-reset-token/{token}")
async def verify_reset_token(
    token: str,
    db: Session = Depends(get_db)
):
    """
    Verify if a password reset token is valid

    Use this to check if a token is valid before showing the password reset form.

    - **token**: Password reset token to verify

    Returns:
    - valid: True if token is valid and not expired
    """
    user = AuthService.verify_reset_token(db, token)

    return {
        "success": True,
        "valid": user is not None,
        "message": "Token is valid" if user else "Token is invalid or expired"
    }


@router.post("/send-verification-code", response_model=MessageResponse)
async def send_verification_code(
    request_data: SendVerificationCodeRequest,
    db: Session = Depends(get_db)
):
    """
    Send a 6-digit verification code to an email address (before account creation).
    Used in the deferred signup flow where the account is only created at the final step.
    """
    AuthService.send_verification_code(db, request_data.email)
    return MessageResponse(
        success=True,
        message="Verification code sent to your email."
    )


@router.post("/verify-code-only")
async def verify_code_only(
    request_data: VerifyCodeOnlyRequest,
    db: Session = Depends(get_db)
):
    """
    Verify a 6-digit code against pending_verifications (no account needed).
    Returns a signed verification token as proof the email was verified.
    """
    token = AuthService.verify_code_only(db, request_data.email, request_data.code)
    return {
        "success": True,
        "verification_token": token,
        "message": "Email verified successfully."
    }


@router.post("/resend-verification", response_model=MessageResponse)
async def resend_verification(
    request: ResendVerificationRequest,
    db: Session = Depends(get_db)
):
    """
    Resend email verification code (pre-signup flow only).

    - **email**: Email address to resend verification to
    """
    AuthService.resend_pending_verification_code(db, request.email)

    return MessageResponse(
        success=True,
        message="If a pending verification exists for this email, you will receive a new code shortly."
    )
