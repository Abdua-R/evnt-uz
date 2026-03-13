"""
University endpoints for listing and retrieving university information
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.models.university import University

router = APIRouter()


class UniversityResponse(BaseModel):
    """University response schema"""
    id: UUID
    name: str
    domain: str
    settings: Optional[dict] = None

    class Config:
        from_attributes = True


class UniversityListResponse(BaseModel):
    """List of universities response"""
    universities: List[UniversityResponse]
    total: int


@router.get("/", response_model=UniversityListResponse)
def get_universities(
    db: Session = Depends(get_db),
    search: Optional[str] = None
):
    """
    Get all universities.
    Optionally filter by search term (matches name or domain).
    """
    query = db.query(University)

    if search:
        search_term = f"%{search.lower()}%"
        query = query.filter(
            (University.name.ilike(search_term)) |
            (University.domain.ilike(search_term))
        )

    universities = query.order_by(University.name).all()

    return UniversityListResponse(
        universities=universities,
        total=len(universities)
    )


@router.get("/{university_id}", response_model=UniversityResponse)
def get_university(
    university_id: UUID,
    db: Session = Depends(get_db)
):
    """Get a single university by ID"""
    university = db.query(University).filter(University.id == university_id).first()

    if not university:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="University not found"
        )

    return university


@router.get("/by-domain/{domain}", response_model=UniversityResponse)
def get_university_by_domain(
    domain: str,
    db: Session = Depends(get_db)
):
    """
    Get university by email domain.
    Useful for auto-detecting university from user's email.
    """
    # Clean the domain (remove @ if present)
    clean_domain = domain.lstrip("@").lower()

    university = db.query(University).filter(
        University.domain == clean_domain
    ).first()

    if not university:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"No university found for domain: {clean_domain}"
        )

    return university


@router.get("/detect-by-email/{email}")
def detect_university_by_email(
    email: str,
    db: Session = Depends(get_db)
):
    """
    Auto-detect university from user's email address.
    Returns the university if found, or null if not found.
    """
    # Extract domain from email
    if "@" not in email:
        return {"detected": False, "university": None, "domain": None}

    domain = email.split("@")[1].lower()

    # Try to find university by domain
    university = db.query(University).filter(
        University.domain == domain
    ).first()

    if university:
        return {
            "detected": True,
            "university": UniversityResponse.model_validate(university),
            "domain": domain
        }

    return {"detected": False, "university": None, "domain": domain}
