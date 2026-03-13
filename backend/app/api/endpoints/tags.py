"""
Tag endpoints
"""
from typing import Optional
from uuid import UUID
import re

from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.api.deps import get_current_user, get_optional_current_user
from app.models.user import User
from app.models.tag import Tag
from app.schemas.tag import TagCreate, TagResponse, TagListResponse, TagDetailResponse

router = APIRouter()


def create_slug(name: str) -> str:
    """Create URL-friendly slug from tag name"""
    slug = name.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[\s_]+', '-', slug)
    slug = re.sub(r'-+', '-', slug)
    return slug


@router.get("/", response_model=TagListResponse)
async def get_tags(
    db: Session = Depends(get_db),
    search: Optional[str] = Query(None, description="Search tags by name"),
    limit: int = Query(50, ge=1, le=200, description="Maximum number of tags to return"),
    sort_by: str = Query("usage", description="Sort by: usage, name, newest"),
):
    """
    Get all tags with optional search and sorting

    **Query Parameters:**
    - **search**: Search query to filter tags by name
    - **limit**: Maximum tags to return (default: 50, max: 200)
    - **sort_by**: Sort order - "usage" (most used), "name" (alphabetical), "newest"

    **Returns:**
    - List of tags with usage counts
    """
    query = db.query(Tag)

    if search:
        query = query.filter(Tag.name.ilike(f"%{search}%"))

    if sort_by == "usage":
        query = query.order_by(Tag.usage_count.desc())
    elif sort_by == "name":
        query = query.order_by(Tag.name.asc())
    elif sort_by == "newest":
        query = query.order_by(Tag.created_at.desc())
    else:
        query = query.order_by(Tag.usage_count.desc())

    total = query.count()
    tags = query.limit(limit).all()

    return TagListResponse(
        success=True,
        data=[TagResponse.from_orm_with_conversion(tag) for tag in tags],
        total=total
    )


@router.post("/", response_model=TagDetailResponse)
async def create_tag(
    tag_data: TagCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create a new tag (authentication required)

    **Request Body:**
    - **name**: Tag name (1-100 characters)

    **Returns:**
    - Created tag

    **Errors:**
    - 400: Tag already exists
    - 401: Not authenticated
    """
    # Normalize tag name
    name = tag_data.name.strip().lower()
    slug = create_slug(name)

    # Check if tag already exists
    existing = db.query(Tag).filter(
        (Tag.name == name) | (Tag.slug == slug)
    ).first()

    if existing:
        return TagDetailResponse(
            success=True,
            data=TagResponse.from_orm_with_conversion(existing)
        )

    # Create new tag
    new_tag = Tag(
        name=name,
        slug=slug,
        usage_count=0
    )

    db.add(new_tag)
    db.commit()
    db.refresh(new_tag)

    return TagDetailResponse(
        success=True,
        data=TagResponse.from_orm_with_conversion(new_tag)
    )


@router.post("/bulk", response_model=TagListResponse)
async def create_tags_bulk(
    tag_names: list[str],
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """
    Create multiple tags at once (authentication required)

    **Request Body:**
    - List of tag names

    **Returns:**
    - List of created/existing tags
    """
    result_tags = []

    for tag_name in tag_names:
        name = tag_name.strip().lower()
        if not name:
            continue

        slug = create_slug(name)

        # Check if tag already exists
        existing = db.query(Tag).filter(
            (Tag.name == name) | (Tag.slug == slug)
        ).first()

        if existing:
            result_tags.append(existing)
        else:
            new_tag = Tag(name=name, slug=slug, usage_count=0)
            db.add(new_tag)
            db.flush()
            result_tags.append(new_tag)

    db.commit()

    return TagListResponse(
        success=True,
        data=[TagResponse.from_orm_with_conversion(tag) for tag in result_tags],
        total=len(result_tags)
    )


@router.get("/popular", response_model=TagListResponse)
async def get_popular_tags(
    db: Session = Depends(get_db),
    limit: int = Query(20, ge=1, le=50, description="Number of popular tags to return"),
):
    """
    Get most popular tags by usage count

    **Returns:**
    - List of most used tags
    """
    tags = db.query(Tag).order_by(Tag.usage_count.desc()).limit(limit).all()

    return TagListResponse(
        success=True,
        data=[TagResponse.from_orm_with_conversion(tag) for tag in tags],
        total=len(tags)
    )
