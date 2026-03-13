"""
Super Admin endpoints for platform-wide management
Can oversee all users, universities, and uni_admins
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.university import University
from app.models.event import Event
from app.services.notification import NotificationService
from app.services.email import EmailService

router = APIRouter()


# ==================== SCHEMAS ====================

class UserResponse(BaseModel):
    """Response for a user"""
    id: str
    email: str
    username: Optional[str] = None
    name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    user_type: str
    verification_status: str
    is_active: bool
    email_verified: bool
    company_name: Optional[str] = None
    university_id: Optional[str] = None
    university_name: Optional[str] = None
    created_at: datetime

    class Config:
        from_attributes = True


class UserListResponse(BaseModel):
    """Response for list of users"""
    users: List[UserResponse]
    total: int
    pending_count: int


class PlatformStatsResponse(BaseModel):
    """Response for platform-wide statistics"""
    total_users: int
    total_events: int
    total_universities: int
    pending_hosts: int
    pending_students: int
    pending_uni_admins: int
    pending_recruiters: int = 0
    active_users: int
    verified_users: int


class VerifyUserRequest(BaseModel):
    """Request to verify/reject a user"""
    action: str  # 'verify' or 'reject'
    reason: Optional[str] = None  # Optional reason for rejection


class UpdateUserTypeRequest(BaseModel):
    """Request to change user type"""
    user_type: str  # 'user', 'host', 'student', 'unihost', 'uni_admin', 'super_admin'


class CreateUniAdminRequest(BaseModel):
    """Request to create/assign uni admin"""
    user_id: Optional[str] = None  # Existing user to promote
    university_id: str


# ==================== DEPENDENCIES ====================

def require_super_admin(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to check if current user is a super admin"""
    if current_user.user_type != 'super_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Super admin privileges required."
        )
    return current_user


# ==================== ENDPOINTS ====================

@router.get("/stats", response_model=PlatformStatsResponse)
def get_platform_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Get platform-wide statistics.
    """
    # All user stats exclude super_admin for consistency
    total_users = db.query(User).filter(User.user_type != 'super_admin').count()
    total_events = db.query(Event).count()
    total_universities = db.query(University).count()

    pending_hosts = db.query(User).filter(
        User.user_type == 'host',
        User.verification_status == 'pending'
    ).count()

    pending_students = db.query(User).filter(
        User.user_type == 'student',
        User.verification_status == 'pending'
    ).count()

    pending_uni_admins = db.query(User).filter(
        User.user_type == 'uni_admin',
        User.verification_status == 'pending'
    ).count()

    pending_recruiters = db.query(User).filter(
        User.user_type == 'recruiter',
        User.verification_status == 'pending'
    ).count()

    active_users = db.query(User).filter(
        User.is_active == True,
        User.user_type != 'super_admin'
    ).count()
    verified_users = db.query(User).filter(
        User.verification_status == 'verified',
        User.user_type != 'super_admin'
    ).count()

    return PlatformStatsResponse(
        total_users=total_users,
        total_events=total_events,
        total_universities=total_universities,
        pending_hosts=pending_hosts,
        pending_students=pending_students,
        pending_uni_admins=pending_uni_admins,
        pending_recruiters=pending_recruiters,
        active_users=active_users,
        verified_users=verified_users
    )


@router.get("/users", response_model=UserListResponse)
def get_all_users(
    user_type: Optional[str] = Query(None, description="Filter by user type"),
    verification_status: Optional[str] = Query(None, description="Filter by verification status"),
    search: Optional[str] = Query(None, description="Search by email or name"),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Get all users with optional filters.
    Super admin can see all users including uni_admins.
    """
    query = db.query(User).filter(User.user_type != 'super_admin')

    if user_type:
        query = query.filter(User.user_type == user_type)

    if verification_status:
        query = query.filter(User.verification_status == verification_status)

    if search:
        search_term = f"%{search}%"
        query = query.filter(
            or_(
                User.email.ilike(search_term),
                User.name.ilike(search_term),
                User.first_name.ilike(search_term),
                User.last_name.ilike(search_term),
                User.company_name.ilike(search_term)
            )
        )

    total = query.count()
    pending_count = db.query(User).filter(
        User.verification_status == 'pending',
        User.user_type != 'super_admin'
    ).count()

    users = query.order_by(User.created_at.desc()).offset(skip).limit(limit).all()

    user_responses = []
    for u in users:
        uni_name = None
        if u.university_id:
            uni = db.query(University).filter(University.id == u.university_id).first()
            uni_name = uni.name if uni else None

        user_responses.append(UserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            is_active=u.is_active,
            email_verified=u.email_verified,
            company_name=u.company_name,
            university_id=str(u.university_id) if u.university_id else None,
            university_name=uni_name,
            created_at=u.created_at
        ))

    return UserListResponse(
        users=user_responses,
        total=total,
        pending_count=pending_count
    )


@router.get("/users/pending", response_model=UserListResponse)
def get_pending_users(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Get all pending users awaiting approval.
    Includes hosts, students, and uni_admins.
    """
    users = db.query(User).filter(
        User.verification_status == 'pending',
        User.user_type != 'super_admin'
    ).order_by(User.created_at.desc()).all()

    user_responses = []
    for u in users:
        uni_name = None
        if u.university_id:
            uni = db.query(University).filter(University.id == u.university_id).first()
            uni_name = uni.name if uni else None

        user_responses.append(UserResponse(
            id=str(u.id),
            email=u.email,
            username=u.username,
            name=u.name,
            first_name=u.first_name,
            last_name=u.last_name,
            user_type=u.user_type,
            verification_status=u.verification_status,
            is_active=u.is_active,
            email_verified=u.email_verified,
            company_name=u.company_name,
            university_id=str(u.university_id) if u.university_id else None,
            university_name=uni_name,
            created_at=u.created_at
        ))

    return UserListResponse(
        users=user_responses,
        total=len(user_responses),
        pending_count=len(user_responses)
    )


@router.get("/users/{user_id}", response_model=UserResponse)
def get_user(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Get a specific user by ID.
    """
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    uni_name = None
    if user.university_id:
        uni = db.query(University).filter(University.id == user.university_id).first()
        uni_name = uni.name if uni else None

    return UserResponse(
        id=str(user.id),
        email=user.email,
        username=user.username,
        name=user.name,
        first_name=user.first_name,
        last_name=user.last_name,
        user_type=user.user_type,
        verification_status=user.verification_status,
        is_active=user.is_active,
        email_verified=user.email_verified,
        company_name=user.company_name,
        university_id=str(user.university_id) if user.university_id else None,
        university_name=uni_name,
        created_at=user.created_at
    )


@router.post("/users/{user_id}/verify")
def verify_user(
    user_id: UUID,
    request: VerifyUserRequest,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Verify or reject any user (hosts, students, uni_admins, etc.)

    - action: 'verify' to approve, 'reject' to deny
    - reason: Optional reason for rejection
    """
    if request.action not in ['verify', 'reject']:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid action. Use 'verify' or 'reject'"
        )

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.user_type == 'super_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify super admin accounts"
        )

    old_status = user.verification_status
    user_name = user.first_name or user.name or "User"

    if request.action == 'verify':
        user.verification_status = 'verified'
        user.verified_by_id = current_user.id
        user.verified_at = datetime.utcnow()
        message = f"User {user.email} ({user.user_type}) has been verified"

        # In-app notification
        NotificationService.notify_host_approved(db, user.id, current_user)

        # Send approval email in background
        background_tasks.add_task(
            EmailService.send_account_approved_email,
            to_email=user.email,
            user_name=user_name,
            user_type=user.user_type
        )
    else:
        user.verification_status = 'rejected'
        user.verified_by_id = current_user.id
        user.verified_at = datetime.utcnow()
        message = f"User {user.email} ({user.user_type}) has been rejected"

        # In-app notification
        NotificationService.notify_host_rejected(db, user.id, current_user)

        # Send rejection email in background
        background_tasks.add_task(
            EmailService.send_account_rejected_email,
            to_email=user.email,
            user_name=user_name,
            rejection_reason=request.reason
        )

    db.commit()

    return {
        "success": True,
        "message": message,
        "user_id": str(user_id),
        "old_status": old_status,
        "new_status": user.verification_status,
        "user_type": user.user_type
    }


@router.put("/users/{user_id}/type")
def update_user_type(
    user_id: UUID,
    request: UpdateUserTypeRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Change a user's type (promote/demote).
    Cannot change super_admin accounts.
    """
    valid_types = ['user', 'host', 'student', 'unihost', 'uni_admin', 'recruiter']

    if request.user_type not in valid_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid user type. Must be one of: {', '.join(valid_types)}"
        )

    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.user_type == 'super_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify super admin accounts"
        )

    old_type = user.user_type
    user.user_type = request.user_type

    # If promoting to uni_admin or unihost without university, set to pending
    if request.user_type in ['uni_admin', 'unihost', 'student'] and not user.university_id:
        user.verification_status = 'pending'

    db.commit()

    return {
        "success": True,
        "message": f"User type changed from {old_type} to {request.user_type}",
        "user_id": str(user_id),
        "old_type": old_type,
        "new_type": request.user_type
    }


@router.put("/users/{user_id}/toggle-active")
def toggle_user_active(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Activate or deactivate a user account.
    """
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.user_type == 'super_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify super admin accounts"
        )

    user.is_active = not user.is_active
    db.commit()

    action = "activated" if user.is_active else "deactivated"

    return {
        "success": True,
        "message": f"User {user.email} has been {action}",
        "user_id": str(user_id),
        "is_active": user.is_active
    }


@router.delete("/users/{user_id}")
def delete_user(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Permanently delete a user account.
    Use with caution - this cannot be undone.
    """
    user = db.query(User).filter(User.id == user_id).first()

    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.user_type == 'super_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot delete super admin accounts"
        )

    email = user.email
    db.delete(user)
    db.commit()

    return {
        "success": True,
        "message": f"User {email} has been permanently deleted"
    }


@router.get("/universities")
def get_all_universities(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Get all universities with their admin info.
    """
    universities = db.query(University).all()

    result = []
    for uni in universities:
        # Get uni admin count
        admin_count = db.query(User).filter(
            User.university_id == uni.id,
            User.user_type == 'uni_admin'
        ).count()

        # Get total users for this university
        user_count = db.query(User).filter(
            User.university_id == uni.id
        ).count()

        result.append({
            "id": str(uni.id),
            "name": uni.name,
            "domain": uni.domain,
            "admin_count": admin_count,
            "user_count": user_count,
            "created_at": uni.created_at
        })

    return {
        "universities": result,
        "total": len(result)
    }


@router.post("/universities/{university_id}/assign-admin")
def assign_uni_admin(
    university_id: UUID,
    request: CreateUniAdminRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_super_admin)
):
    """
    Assign an existing user as uni_admin for a university.
    """
    # Check university exists
    university = db.query(University).filter(University.id == university_id).first()
    if not university:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="University not found"
        )

    if not request.user_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="user_id is required"
        )

    user = db.query(User).filter(User.id == UUID(request.user_id)).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    if user.user_type == 'super_admin':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Cannot modify super admin accounts"
        )

    # Update user
    user.user_type = 'uni_admin'
    user.university_id = university_id
    user.verification_status = 'verified'
    user.verified_by_id = current_user.id
    user.verified_at = datetime.utcnow()

    db.commit()

    return {
        "success": True,
        "message": f"User {user.email} is now uni_admin for {university.name}",
        "user_id": str(user.id),
        "university_id": str(university_id)
    }
