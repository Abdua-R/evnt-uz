"""
Common schemas for API responses
"""
from typing import Optional, Any, Dict, Generic, TypeVar
from pydantic import BaseModel

DataT = TypeVar("DataT")


class SuccessResponse(BaseModel, Generic[DataT]):
    """Standard success response wrapper"""
    success: bool = True
    data: DataT
    meta: Optional[Dict[str, Any]] = None


class ErrorDetail(BaseModel):
    """Error detail structure"""
    field: Optional[str] = None
    message: str


class ErrorResponse(BaseModel):
    """Standard error response"""
    success: bool = False
    error: Dict[str, Any]


class MessageResponse(BaseModel):
    """Simple message response"""
    success: bool = True
    message: str
    data: Optional[Dict[str, Any]] = None


class PaginationMeta(BaseModel):
    """Pagination metadata"""
    page: int
    page_size: int
    total: int
    total_pages: int
