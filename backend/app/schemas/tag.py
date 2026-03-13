"""
Tag schemas for request/response validation
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel, Field


class TagBase(BaseModel):
    """Base tag schema"""
    name: str = Field(..., min_length=1, max_length=100)


class TagCreate(TagBase):
    """Tag creation request"""
    pass


class TagResponse(BaseModel):
    """Tag response"""
    id: str
    name: str
    slug: str
    usage_count: int = 0
    created_at: datetime

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_with_conversion(cls, tag):
        return cls(
            id=str(tag.id),
            name=tag.name,
            slug=tag.slug,
            usage_count=tag.usage_count,
            created_at=tag.created_at
        )


class TagListResponse(BaseModel):
    """Response for list of tags"""
    success: bool = True
    data: List[TagResponse]
    total: int


class TagDetailResponse(BaseModel):
    """Response for single tag"""
    success: bool = True
    data: TagResponse
