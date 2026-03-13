"""
Event Question schemas for request/response validation
"""
from datetime import datetime
from typing import Optional, List, Union
from uuid import UUID
from pydantic import BaseModel, Field, field_validator
from enum import Enum


class QuestionType(str, Enum):
    """Question type enum"""
    SHORT_TEXT = "short_text"
    LONG_TEXT = "long_text"
    MULTIPLE_CHOICE = "multiple_choice"
    MULTIPLE_SELECT = "multiple_select"


# === Question Schemas ===

class QuestionCreate(BaseModel):
    """Schema for creating a question"""
    question_text: str = Field(..., min_length=1, max_length=500)
    question_type: QuestionType
    options: Optional[List[str]] = None  # Required for multiple_choice/multiple_select
    is_required: bool = True
    order: int = 0

    @field_validator('options')
    @classmethod
    def validate_options(cls, v, info):
        question_type = info.data.get('question_type')
        if question_type in [QuestionType.MULTIPLE_CHOICE, QuestionType.MULTIPLE_SELECT]:
            if not v or len(v) < 2:
                raise ValueError('Multiple choice/select questions require at least 2 options')
        return v


class QuestionUpdate(BaseModel):
    """Schema for updating a question"""
    question_text: Optional[str] = Field(None, min_length=1, max_length=500)
    question_type: Optional[QuestionType] = None
    options: Optional[List[str]] = None
    is_required: Optional[bool] = None
    order: Optional[int] = None


class QuestionResponse(BaseModel):
    """Schema for question response"""
    id: str
    event_id: str
    question_text: str
    question_type: QuestionType
    options: Optional[List[str]] = None
    is_required: bool
    order: int
    created_at: datetime

    class Config:
        from_attributes = True

    @classmethod
    def from_orm_with_conversion(cls, obj):
        """Convert ORM object with UUID to string conversion"""
        return cls(
            id=str(obj.id),
            event_id=str(obj.event_id),
            question_text=obj.question_text,
            question_type=obj.question_type,
            options=obj.options,
            is_required=obj.is_required,
            order=obj.order,
            created_at=obj.created_at
        )


# === Response Schemas (for registration answers) ===

class ResponseCreate(BaseModel):
    """Schema for submitting a response to a question"""
    question_id: str
    text_response: Optional[str] = None
    selected_options: Optional[List[str]] = None


class ResponseResponse(BaseModel):
    """Schema for response data"""
    id: str
    question_id: str
    question: QuestionResponse
    text_response: Optional[str] = None
    selected_options: Optional[List[str]] = None
    created_at: datetime

    class Config:
        from_attributes = True


# === Aggregated Schemas ===

class RegistrationWithResponses(BaseModel):
    """Schema for registration with all responses"""
    registration_id: str
    user_id: str
    user_name: str
    user_email: str
    registered_at: datetime
    responses: List[ResponseResponse]

    class Config:
        from_attributes = True


class EventQuestionsResponse(BaseModel):
    """Schema for event with questions"""
    success: bool = True
    data: List[QuestionResponse]


class QuestionDetailResponse(BaseModel):
    """Schema for single question response"""
    success: bool = True
    data: QuestionResponse


class RegistrationsWithResponsesResponse(BaseModel):
    """Schema for list of registrations with responses"""
    success: bool = True
    data: List[RegistrationWithResponses]
