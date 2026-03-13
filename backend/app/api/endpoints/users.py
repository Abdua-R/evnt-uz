"""
User endpoints
"""
import io
import base64
import qrcode
from typing import List, Optional
from uuid import UUID
from datetime import datetime
from fastapi import APIRouter, Depends, Query, HTTPException, Request, UploadFile, File, status, Response
from sqlalchemy.orm import Session
from sqlalchemy import or_
from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.university import University
from app.models.user_session import UserSession
from app.core.security import decode_token_payload
from app.schemas.user import (
    UserResponse, UserResponseWrapper, UserUpdate, UserListResponse,
    StudentAffiliationRequest, ChangePasswordRequest, ChangeUsernameRequest, InitiateEmailChangeRequest, VerifyEmailChangeRequest,
    ConfirmDeleteAccountRequest
)
from app.models.user_block import UserBlock
from app.schemas.common import MessageResponse
from app.schemas.event import EventResponse
from app.services.event import EventService
from app.services.auth import AuthService
from app.core.config import settings
from app.utils.image import (
    process_avatar,
    image_to_base64,
    generate_avatar_variants,
    MAX_UPLOAD_SIZE_MB,
    MAX_UPLOAD_SIZE_BYTES
)

router = APIRouter()


@router.get("", response_model=UserListResponse)
async def search_users(
    search: Optional[str] = Query(None, description="Search query for name or email"),
    limit: int = Query(50, ge=1, le=100),
    skip: int = Query(0, ge=0),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Search users by name or email

    Returns users matching the search query, excluding:
    - The current user
    - Users who have blocked the current user
    - Users the current user has blocked
    """
    # Get IDs of users who have blocked current user or are blocked by current user
    blocked_by_me = db.query(UserBlock.blocked_id).filter(
        UserBlock.blocker_id == current_user.id
    ).subquery()
    blocked_me = db.query(UserBlock.blocker_id).filter(
        UserBlock.blocked_id == current_user.id
    ).subquery()

    query = db.query(User).filter(
        User.id != current_user.id,  # Exclude current user
        User.is_active == True,
        ~User.id.in_(blocked_by_me),  # Exclude users I blocked
        ~User.id.in_(blocked_me)  # Exclude users who blocked me
    )

    # Exclude all admin-type users from search
    query = query.filter(
        ~User.user_type.in_(['admin', 'superadmin', 'uni_admin'])
    )

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                User.name.ilike(search_term),
                User.email.ilike(search_term),
                User.username.ilike(search_term)
            )
        )

    # Get total count
    total = query.count()

    # Apply pagination and ordering
    users = query.order_by(User.name).offset(skip).limit(limit).all()

    return UserListResponse(
        success=True,
        data=[UserResponse.model_validate(user) for user in users],
        meta={
            "total": total,
            "limit": limit,
            "skip": skip
        }
    )


@router.get("/me", response_model=UserResponseWrapper)
async def get_current_user_profile(
    current_user: User = Depends(get_current_user)
):
    """
    Get current logged-in user profile

    Requires authentication (Bearer token in Authorization header)

    Returns:
    - User profile including name, email, role, university
    """
    return UserResponseWrapper(
        success=True,
        data=UserResponse.model_validate(current_user)
    )


@router.put("/me", response_model=UserResponseWrapper)
async def update_profile(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update current user profile

    Requires authentication

    **Updatable fields**:
    - name: User's full name
    - profile_picture: URL to profile picture
    - profile_data: Additional profile data (JSON object)
    - year_of_study: Student year (Freshman, Sophomore, etc.)
    - gpa: Student GPA
    - major: Student's major/field of study
    """
    # Update fields if provided
    if user_update.first_name is not None:
        current_user.first_name = user_update.first_name
    if user_update.last_name is not None:
        current_user.last_name = user_update.last_name

    # Auto-update full name when first/last name changes
    if user_update.first_name is not None or user_update.last_name is not None:
        fn = user_update.first_name or current_user.first_name or ''
        ln = user_update.last_name or current_user.last_name or ''
        current_user.name = f"{fn} {ln}".strip()
    elif user_update.name is not None:
        current_user.name = user_update.name

    if user_update.profile_picture is not None:
        current_user.profile_picture = user_update.profile_picture

    if user_update.profile_data is not None:
        # Merge with existing profile_data — create a NEW dict so SQLAlchemy detects the change
        existing = dict(current_user.profile_data or {})
        existing.update(user_update.profile_data)
        current_user.profile_data = existing

    # Update university affiliation
    if user_update.university_id is not None:
        university = db.query(University).filter(University.id == user_update.university_id).first()
        if not university:
            raise HTTPException(status_code=404, detail="University not found")
        current_user.university_id = UUID(user_update.university_id)

    # Update host-specific fields
    if user_update.company_name is not None:
        current_user.company_name = user_update.company_name

    if user_update.company_description is not None:
        current_user.company_description = user_update.company_description

    # Update student-specific fields
    if user_update.year_of_study is not None:
        current_user.year_of_study = user_update.year_of_study

    if user_update.gpa is not None:
        current_user.gpa = user_update.gpa

    if user_update.major is not None:
        current_user.major = user_update.major

    db.commit()
    db.refresh(current_user)

    return UserResponseWrapper(
        success=True,
        data=UserResponse.model_validate(current_user)
    )


@router.post("/me/student-affiliation", response_model=UserResponseWrapper)
async def request_student_affiliation(
    request: StudentAffiliationRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Request student affiliation with a university

    Allows users (regular or professional) to request student status.
    After submission, the account will be pending verification by the university admin.

    **Requirements:**
    - User must not already be a student or unihost
    - University email domain must match the selected university
    - Must not have a pending affiliation request

    **After approval:**
    - User type changes to 'student'
    - User can fill in student-specific fields (major, year of study, GPA)
    """
    # Check if user is already a student or unihost
    if current_user.user_type in ['student', 'unihost', 'uni_admin']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are already affiliated with a university"
        )

    # Check if there's already a pending affiliation request
    if current_user.verification_status == 'pending' and current_user.university_id is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You already have a pending affiliation request"
        )

    # Verify university exists
    university = db.query(University).filter(University.id == request.university_id).first()
    if not university:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="University not found"
        )

    # Verify email domain matches university domain
    email_domain = request.university_email.split('@')[1].lower()
    university_domain = university.domain.lower()
    if email_domain != university_domain:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Email domain must match university domain ({university_domain})"
        )

    # Update user with affiliation request
    current_user.university_id = UUID(request.university_id)
    current_user.university_email = request.university_email.lower()
    current_user.verification_status = 'pending'
    current_user.affiliation_requested_at = datetime.utcnow()

    db.commit()
    db.refresh(current_user)

    return UserResponseWrapper(
        success=True,
        data=UserResponse.model_validate(current_user)
    )


@router.delete("/me/student-affiliation")
async def cancel_student_affiliation(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Cancel a pending student affiliation request

    Only works if the request is still pending.
    """
    if current_user.verification_status != 'pending' or current_user.university_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No pending affiliation request to cancel"
        )

    # Only allow canceling if user is not already a student
    if current_user.user_type in ['student', 'unihost']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot cancel - you are already affiliated"
        )

    # Clear affiliation data
    current_user.university_id = None
    current_user.university_email = None
    current_user.verification_status = 'verified'  # Reset to verified (no pending request)
    current_user.affiliation_requested_at = None

    db.commit()
    db.refresh(current_user)

    return {
        "success": True,
        "message": "Affiliation request cancelled",
        "data": UserResponse.model_validate(current_user)
    }


@router.post("/me/disconnect-university")
async def disconnect_from_university(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Disconnect a verified student from their university.
    Reverts user_type to 'user' and clears all university-related fields.
    """
    if current_user.university_id is None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You are not affiliated with any university"
        )

    if current_user.user_type not in ['student', 'user']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only student accounts can disconnect from a university"
        )

    # Clear all university-related fields
    current_user.university_id = None
    current_user.university_email = None
    current_user.verification_status = 'verified'
    current_user.verified_by_id = None
    current_user.verified_at = None
    current_user.affiliation_requested_at = None
    current_user.department_id = None
    current_user.user_type = 'user'

    db.commit()
    db.refresh(current_user)

    return {
        "success": True,
        "message": "Successfully disconnected from university",
        "data": UserResponse.model_validate(current_user)
    }


@router.post("/me/avatar")
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload and process user avatar

    **Avatar Processing:**
    - Max upload size: 5 MB
    - Automatically cropped to square (center crop)
    - Resized to 512x512 px
    - Compressed to JPEG (quality 85%)
    - Final size: ~50-150 KB

    **Supported formats:** JPEG, PNG, GIF, WebP

    Returns:
    - Updated user profile with new avatar
    """
    # Validate content type
    if not file.content_type or not file.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="File must be an image")

    # Read file
    contents = await file.read()

    # Check size
    if len(contents) > MAX_UPLOAD_SIZE_BYTES:
        raise HTTPException(
            status_code=400,
            detail=f"Image size exceeds {MAX_UPLOAD_SIZE_MB} MB limit"
        )

    try:
        # Process and compress avatar
        processed_image, mime_type = process_avatar(contents, 'full')

        # Convert to base64 for storage
        avatar_data_url = image_to_base64(processed_image, mime_type)

        # Update user
        current_user.profile_picture = avatar_data_url
        db.commit()
        db.refresh(current_user)

        return {
            "success": True,
            "message": "Avatar uploaded successfully",
            "data": UserResponse.model_validate(current_user)
        }

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        raise HTTPException(status_code=500, detail="Failed to process avatar")


@router.delete("/me/avatar")
async def delete_avatar(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete user avatar

    Removes the user's profile picture
    """
    current_user.profile_picture = None
    db.commit()
    db.refresh(current_user)

    return {
        "success": True,
        "message": "Avatar deleted successfully",
        "data": UserResponse.model_validate(current_user)
    }


# ==================== PASSWORD & USERNAME & EMAIL CHANGE ====================

@router.put("/me/password")
async def change_password(
    request: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Change current user's password.
    Requires the current password for verification.
    """
    AuthService.change_password(db, current_user, request.current_password, request.new_password)
    return {
        "success": True,
        "message": "Password changed successfully"
    }


@router.put("/me/username")
async def change_username(
    request: ChangeUsernameRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Change current user's username.
    Subject to 20-day cooldown between changes.
    """
    updated_user = AuthService.change_username(db, current_user, request.new_username)
    return {
        "success": True,
        "message": "Username changed successfully",
        "data": UserResponse.model_validate(updated_user)
    }


@router.put("/me/email")
async def initiate_email_change(
    request: InitiateEmailChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Initiate email change.
    Sends a 6-digit verification code to the new email.
    Subject to 20-day cooldown between changes.
    """
    result = AuthService.initiate_email_change(db, current_user, request.new_email)
    return {"success": True, **result}


@router.post("/me/email/verify")
async def verify_email_change(
    request: VerifyEmailChangeRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Verify email change with 6-digit code.
    Completes the email change if code is valid.
    """
    updated_user = AuthService.verify_email_change(db, current_user, request.code)
    return {
        "success": True,
        "message": "Email changed successfully",
        "data": UserResponse.model_validate(updated_user)
    }


# ==================== ACCOUNT DELETION ====================

@router.post("/me/delete/initiate")
async def initiate_account_deletion(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Initiate account deletion.
    Sends a 6-digit verification code to the user's email.
    """
    result = AuthService.initiate_account_deletion(db, current_user)
    return {"success": True, **result}


@router.post("/me/delete/confirm")
async def confirm_account_deletion(
    request: ConfirmDeleteAccountRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Confirm account deletion with 6-digit code.
    Permanently deletes the user account and all associated data.
    Sends force_logout to all connected devices via WebSocket before deleting.
    """
    # Broadcast force_logout to ALL connected devices before deleting
    from app.core.ws_manager import ws_manager
    await ws_manager.send_to_user(str(current_user.id), {"action": "force_logout"})

    AuthService.confirm_account_deletion(db, current_user, request.code)
    return {"success": True, "message": "Account deleted successfully"}


# ==================== PERSONAL QR CODE ====================

def _generate_profile_qr_base64(user_id: str) -> str:
    """Generate a QR code containing the user's profile URL as base64 PNG."""
    profile_url = f"{settings.FRONTEND_URL}/profile/{user_id}"
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(profile_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    img_base64 = base64.b64encode(buffer.getvalue()).decode('utf-8')
    return f"data:image/png;base64,{img_base64}"


def _generate_profile_qr_bytes(user_id: str) -> bytes:
    """Generate a QR code containing the user's profile URL as PNG bytes."""
    profile_url = f"{settings.FRONTEND_URL}/profile/{user_id}"
    qr = qrcode.QRCode(
        version=1,
        error_correction=qrcode.constants.ERROR_CORRECT_L,
        box_size=10,
        border=4,
    )
    qr.add_data(profile_url)
    qr.make(fit=True)
    img = qr.make_image(fill_color="black", back_color="white")
    buffer = io.BytesIO()
    img.save(buffer, format='PNG')
    buffer.seek(0)
    return buffer.getvalue()


@router.get("/me/qr")
def get_my_profile_qr(
    format: str = "base64",
    current_user: User = Depends(get_current_user)
):
    """
    Get a QR code for the current user's profile.
    When scanned, opens the user's public profile page.

    Args:
        format: "png" returns image file, "base64" returns base64 encoded string
    """
    user_id = str(current_user.id)
    profile_url = f"{settings.FRONTEND_URL}/profile/{user_id}"

    if format == "base64":
        qr_base64 = _generate_profile_qr_base64(user_id)
        return {"qr_code": qr_base64, "profile_url": profile_url}
    else:
        qr_bytes = _generate_profile_qr_bytes(user_id)
        return Response(
            content=qr_bytes,
            media_type="image/png",
            headers={
                "Content-Disposition": f"inline; filename=profile-qr-{user_id}.png"
            }
        )


@router.get("/me/events")
async def get_my_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get events I'm registered for

    Requires authentication

    Returns:
    - List of events the user is registered to attend
    - Sorted by event date (upcoming first)
    """
    events = EventService.get_user_registered_events(
        db=db,
        user_id=current_user.id
    )

    # Convert to response format
    events_data = [EventResponse.model_validate(event).model_dump() for event in events]

    return {
        "success": True,
        "data": events_data,
        "meta": {
            "total": len(events_data)
        }
    }


@router.get("/me/created")
async def get_my_created_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get events I created with statistics

    Requires authentication

    Returns:
    - List of events created by the current user
    - Each event includes: like_count, wishlist_count, comments_count, registration_count
    """
    # Get events with stats
    events_with_stats = EventService.get_created_events_with_stats(
        db=db,
        creator_id=current_user.id
    )

    # Format response
    events_data = []
    for item in events_with_stats:
        event = item['event']
        # Convert event to response model
        event_response = EventResponse.model_validate(event).model_dump()

        # Add stats
        event_response['like_count'] = item['like_count']
        event_response['wishlist_count'] = item['wishlist_count']
        event_response['comments_count'] = item['comments_count']
        event_response['registration_count'] = item['registration_count']

        events_data.append(event_response)

    return {
        "success": True,
        "data": events_data,
        "meta": {
            "total": len(events_data)
        }
    }


@router.get("/me/wishlist")
async def get_my_wishlist(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get my wishlist

    Requires authentication

    Returns:
    - List of events the user has wishlisted
    - Sorted by event date (upcoming first)
    """
    events = EventService.get_user_wishlisted_events(
        db=db,
        user_id=current_user.id
    )

    # Convert to response format
    events_data = [EventResponse.model_validate(event).model_dump() for event in events]

    return {
        "success": True,
        "data": events_data,
        "meta": {
            "total": len(events_data)
        }
    }


@router.get("/me/liked")
async def get_my_liked_events(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get my liked events

    Requires authentication

    Returns:
    - List of events the user has liked
    - Sorted by event date (upcoming first)
    """
    events = EventService.get_user_liked_events(
        db=db,
        user_id=current_user.id
    )

    # Convert to response format
    events_data = [EventResponse.model_validate(event).model_dump() for event in events]

    return {
        "success": True,
        "data": events_data,
        "meta": {
            "total": len(events_data)
        }
    }


# === User Blocking ===

@router.get("/me/blocked", response_model=dict)
async def get_blocked_users(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get list of users blocked by current user
    """
    blocks = db.query(UserBlock).filter(
        UserBlock.blocker_id == current_user.id
    ).all()

    blocked_users = []
    for block in blocks:
        blocked_user = db.query(User).filter(User.id == block.blocked_id).first()
        if blocked_user:
            blocked_users.append({
                "id": str(blocked_user.id),
                "name": blocked_user.name or f"{blocked_user.first_name or ''} {blocked_user.last_name or ''}".strip(),
                "username": blocked_user.username,
                "profile_picture": blocked_user.profile_picture,
                "blocked_at": block.created_at.isoformat(),
            })

    return {
        "success": True,
        "data": blocked_users,
        "count": len(blocked_users)
    }


@router.post("/{user_id}/block", response_model=MessageResponse)
async def block_user(
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Block a user. Blocked users cannot:
    - View your profile
    - Send you connection requests
    - See you in search results
    """
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Cannot block yourself")

    # Check if user exists
    target_user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not target_user:
        raise HTTPException(status_code=404, detail="User not found")

    # Check if already blocked
    existing_block = db.query(UserBlock).filter(
        UserBlock.blocker_id == current_user.id,
        UserBlock.blocked_id == user_id
    ).first()

    if existing_block:
        raise HTTPException(status_code=400, detail="User is already blocked")

    # Create block
    block = UserBlock(
        blocker_id=current_user.id,
        blocked_id=user_id
    )
    db.add(block)

    # Also remove any existing connection between users
    from app.models.connection import Connection
    db.query(Connection).filter(
        or_(
            (Connection.sender_id == current_user.id) & (Connection.receiver_id == user_id),
            (Connection.sender_id == user_id) & (Connection.receiver_id == current_user.id)
        )
    ).delete()

    db.commit()

    return MessageResponse(success=True, message="User blocked successfully")


@router.delete("/{user_id}/block", response_model=MessageResponse)
async def unblock_user(
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Unblock a previously blocked user
    """
    block = db.query(UserBlock).filter(
        UserBlock.blocker_id == current_user.id,
        UserBlock.blocked_id == user_id
    ).first()

    if not block:
        raise HTTPException(status_code=404, detail="User is not blocked")

    db.delete(block)
    db.commit()

    return MessageResponse(success=True, message="User unblocked successfully")


# ==================== DEVICE / SESSION MANAGEMENT ====================

def _get_current_session_id(request: Request) -> str | None:
    """Extract session_id from the bearer token in the Authorization header"""
    auth = request.headers.get("authorization", "")
    token = auth.replace("Bearer ", "") if auth.startswith("Bearer ") else None
    if not token:
        return None
    payload = decode_token_payload(token)
    return payload.get("sid") if payload else None


@router.get("/me/sessions")
async def get_my_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """List all active sessions / logged-in devices for the current user"""
    sessions = (
        db.query(UserSession)
        .filter(UserSession.user_id == current_user.id, UserSession.is_active == True)
        .order_by(UserSession.last_active.desc())
        .all()
    )

    current_sid = _get_current_session_id(request)

    return {
        "success": True,
        "data": [
            {
                "id": str(s.id),
                "device_name": s.device_name,
                "device_type": s.device_type,
                "browser": s.browser,
                "os": s.os,
                "ip_address": s.ip_address,
                "location": s.location,
                "last_active": s.last_active.isoformat(),
                "is_current": str(s.id) == current_sid,
            }
            for s in sessions
        ],
    }


@router.delete("/me/sessions/{session_id}")
async def revoke_session(
    session_id: UUID,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Revoke (log out) a specific session. Cannot revoke your current session."""
    session = (
        db.query(UserSession)
        .filter(
            UserSession.id == session_id,
            UserSession.user_id == current_user.id,
            UserSession.is_active == True,
        )
        .first()
    )

    if not session:
        raise HTTPException(status_code=404, detail="Session not found")

    current_sid = _get_current_session_id(request)
    if str(session.id) == current_sid:
        raise HTTPException(status_code=400, detail="Cannot revoke your current session. Use logout instead.")

    session.is_active = False
    db.commit()

    # Push force_logout to the revoked session via WebSocket
    from app.core.ws_manager import ws_manager
    await ws_manager.send_to_session(
        str(current_user.id), str(session_id), {"action": "force_logout"}
    )

    return {"success": True, "message": "Session revoked successfully"}


@router.delete("/me/sessions")
async def revoke_all_other_sessions(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Revoke all sessions except the current one"""
    current_sid = _get_current_session_id(request)

    sessions = (
        db.query(UserSession)
        .filter(
            UserSession.user_id == current_user.id,
            UserSession.is_active == True,
        )
        .all()
    )

    revoked_ids = []
    for s in sessions:
        if str(s.id) != current_sid:
            s.is_active = False
            revoked_ids.append(str(s.id))

    db.commit()

    # Push force_logout to all revoked sessions via WebSocket
    if revoked_ids:
        from app.core.ws_manager import ws_manager
        await ws_manager.send_to_sessions(
            str(current_user.id), revoked_ids, {"action": "force_logout"}
        )

    return {"success": True, "message": f"Revoked {len(revoked_ids)} session(s)"}


# Note: This route must be AFTER all /me/* routes to avoid path conflicts
@router.get("/{user_id}", response_model=UserResponseWrapper)
async def get_user_by_id(
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get a user's public profile by ID

    All profiles are public. Returns 403 if the user has blocked you.
    """
    user = db.query(User).filter(
        User.id == user_id,
        User.is_active == True
    ).first()

    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Check if the target user has blocked the current user
    is_blocked = db.query(UserBlock).filter(
        UserBlock.blocker_id == user_id,
        UserBlock.blocked_id == current_user.id
    ).first() is not None

    if is_blocked:
        raise HTTPException(status_code=403, detail="You cannot view this profile")

    # Check if current user has blocked the target user
    has_blocked = db.query(UserBlock).filter(
        UserBlock.blocker_id == current_user.id,
        UserBlock.blocked_id == user_id
    ).first() is not None

    # Check if users are connected
    from app.models.connection import Connection
    is_connected = db.query(Connection).filter(
        Connection.status == 'accepted',
        or_(
            (Connection.sender_id == current_user.id) & (Connection.receiver_id == user.id),
            (Connection.sender_id == user.id) & (Connection.receiver_id == current_user.id)
        )
    ).first() is not None

    # Build full response - all profiles are public
    response_data = UserResponse.model_validate(user).model_dump()
    response_data["is_connected"] = is_connected
    response_data["is_blocked"] = has_blocked  # Whether current user has blocked this user

    return {
        "success": True,
        "data": response_data
    }
