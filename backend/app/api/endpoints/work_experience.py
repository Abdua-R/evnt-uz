"""
Work Experience API endpoints
"""
from typing import List
from uuid import UUID
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.work_experience import WorkExperience
from app.schemas.work_experience import (
    WorkExperienceCreate,
    WorkExperienceUpdate,
    WorkExperienceResponse,
    WorkExperienceListResponse,
    WorkExperienceResponseWrapper,
)

router = APIRouter()


@router.get("", response_model=WorkExperienceListResponse)
async def get_my_work_experiences(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get current user's work experiences

    Returns list sorted by start_date descending (most recent first)
    """
    experiences = db.query(WorkExperience).filter(
        WorkExperience.user_id == current_user.id
    ).order_by(WorkExperience.start_date.desc()).all()

    return WorkExperienceListResponse(
        success=True,
        data=[WorkExperienceResponse.model_validate(exp) for exp in experiences]
    )


@router.post("", response_model=WorkExperienceResponseWrapper, status_code=status.HTTP_201_CREATED)
async def create_work_experience(
    experience: WorkExperienceCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Add a new work experience entry
    """
    # If marking as current, clear is_current from other entries
    if experience.is_current:
        db.query(WorkExperience).filter(
            WorkExperience.user_id == current_user.id,
            WorkExperience.is_current == True
        ).update({"is_current": False})

    db_experience = WorkExperience(
        user_id=current_user.id,
        company=experience.company,
        position=experience.position,
        start_date=experience.start_date,
        end_date=experience.end_date if not experience.is_current else None,
        is_current=experience.is_current,
    )

    db.add(db_experience)
    db.commit()
    db.refresh(db_experience)

    return WorkExperienceResponseWrapper(
        success=True,
        data=WorkExperienceResponse.model_validate(db_experience)
    )


@router.put("/{experience_id}", response_model=WorkExperienceResponseWrapper)
async def update_work_experience(
    experience_id: UUID,
    experience: WorkExperienceUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Update a work experience entry
    """
    db_experience = db.query(WorkExperience).filter(
        WorkExperience.id == experience_id,
        WorkExperience.user_id == current_user.id
    ).first()

    if not db_experience:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Work experience not found"
        )

    # If marking as current, clear is_current from other entries
    if experience.is_current:
        db.query(WorkExperience).filter(
            WorkExperience.user_id == current_user.id,
            WorkExperience.is_current == True,
            WorkExperience.id != experience_id
        ).update({"is_current": False})

    # Update fields
    if experience.company is not None:
        db_experience.company = experience.company
    if experience.position is not None:
        db_experience.position = experience.position
    if experience.start_date is not None:
        db_experience.start_date = experience.start_date
    if experience.end_date is not None:
        db_experience.end_date = experience.end_date
    if experience.is_current is not None:
        db_experience.is_current = experience.is_current
        if experience.is_current:
            db_experience.end_date = None

    db.commit()
    db.refresh(db_experience)

    return WorkExperienceResponseWrapper(
        success=True,
        data=WorkExperienceResponse.model_validate(db_experience)
    )


@router.delete("/{experience_id}")
async def delete_work_experience(
    experience_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Delete a work experience entry
    """
    db_experience = db.query(WorkExperience).filter(
        WorkExperience.id == experience_id,
        WorkExperience.user_id == current_user.id
    ).first()

    if not db_experience:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Work experience not found"
        )

    db.delete(db_experience)
    db.commit()

    return {"success": True, "message": "Work experience deleted successfully"}


@router.get("/user/{user_id}", response_model=WorkExperienceListResponse)
async def get_user_work_experiences(
    user_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Get another user's work experiences (public profile)
    """
    # Check if user exists
    user = db.query(User).filter(User.id == user_id, User.is_active == True).first()
    if not user:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="User not found"
        )

    experiences = db.query(WorkExperience).filter(
        WorkExperience.user_id == user_id
    ).order_by(WorkExperience.start_date.desc()).all()

    return WorkExperienceListResponse(
        success=True,
        data=[WorkExperienceResponse.model_validate(exp) for exp in experiences]
    )
