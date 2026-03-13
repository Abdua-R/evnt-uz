"""
Event Question service layer
"""
from typing import List, Optional
from uuid import UUID
from sqlalchemy.orm import Session, joinedload
from fastapi import HTTPException

from app.models.event_question import EventQuestion, QuestionType
from app.models.registration_response import RegistrationResponse
from app.models.event import Event
from app.models.registration import EventRegistration, RegistrationStatus
from app.models.user import User
from app.schemas.event_question import QuestionCreate, QuestionUpdate, ResponseCreate


def parse_uuid(value: str) -> UUID:
    """Safely parse string to UUID"""
    try:
        return UUID(value)
    except (ValueError, TypeError):
        raise HTTPException(status_code=400, detail=f"Invalid UUID format: {value}")


class EventQuestionService:
    """Service for event question operations"""

    @staticmethod
    def get_questions_for_event(db: Session, event_id: UUID) -> List[EventQuestion]:
        """Get all questions for an event ordered by order field"""
        return db.query(EventQuestion).filter(
            EventQuestion.event_id == event_id
        ).order_by(EventQuestion.order).all()

    @staticmethod
    def get_question_by_id(db: Session, question_id: UUID) -> Optional[EventQuestion]:
        """Get a question by ID"""
        return db.query(EventQuestion).filter(EventQuestion.id == question_id).first()

    @staticmethod
    def create_question(
        db: Session,
        event_id: UUID,
        question_data: QuestionCreate,
        user_id: UUID
    ) -> EventQuestion:
        """Create a new question (verify user is event creator)"""
        # Verify event exists and user is creator
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        if event.creator_id != user_id:
            raise HTTPException(status_code=403, detail="Only event creator can add questions")

        # Check if event already has registrations (questions locked after creation)
        registration_count = db.query(EventRegistration).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.status == RegistrationStatus.REGISTERED
        ).count()
        if registration_count > 0:
            raise HTTPException(
                status_code=400,
                detail="Cannot add questions after users have registered"
            )

        question = EventQuestion(
            event_id=event_id,
            question_text=question_data.question_text,
            question_type=question_data.question_type,
            options=question_data.options,
            is_required=question_data.is_required,
            order=question_data.order
        )
        db.add(question)
        db.commit()
        db.refresh(question)
        return question

    @staticmethod
    def create_questions_bulk(
        db: Session,
        event_id: UUID,
        questions: List[QuestionCreate]
    ) -> List[EventQuestion]:
        """Create multiple questions at once (for event creation)"""
        created_questions = []
        for i, q_data in enumerate(questions):
            question = EventQuestion(
                event_id=event_id,
                question_text=q_data.question_text,
                question_type=q_data.question_type,
                options=q_data.options,
                is_required=q_data.is_required,
                order=q_data.order if q_data.order else i
            )
            db.add(question)
            created_questions.append(question)
        db.commit()
        for q in created_questions:
            db.refresh(q)
        return created_questions

    @staticmethod
    def delete_question(
        db: Session,
        question_id: UUID,
        user_id: UUID
    ) -> None:
        """Delete a question (verify user is event creator)"""
        question = db.query(EventQuestion).filter(EventQuestion.id == question_id).first()
        if not question:
            raise HTTPException(status_code=404, detail="Question not found")

        event = db.query(Event).filter(Event.id == question.event_id).first()
        if event.creator_id != user_id:
            raise HTTPException(status_code=403, detail="Only event creator can delete questions")

        # Check if event already has registrations
        registration_count = db.query(EventRegistration).filter(
            EventRegistration.event_id == question.event_id,
            EventRegistration.status == RegistrationStatus.REGISTERED
        ).count()
        if registration_count > 0:
            raise HTTPException(
                status_code=400,
                detail="Cannot delete questions after users have registered"
            )

        db.delete(question)
        db.commit()

    @staticmethod
    def validate_responses(
        db: Session,
        event_id: UUID,
        responses: List[ResponseCreate]
    ) -> None:
        """Validate that all required questions have responses"""
        # Get all required questions for the event
        required_questions = db.query(EventQuestion).filter(
            EventQuestion.event_id == event_id,
            EventQuestion.is_required == True
        ).all()

        # Convert string question_ids to UUIDs for comparison
        response_question_ids = set()
        for r in responses:
            try:
                response_question_ids.add(parse_uuid(r.question_id))
            except HTTPException:
                raise HTTPException(status_code=400, detail=f"Invalid question ID format: {r.question_id}")

        for question in required_questions:
            if question.id not in response_question_ids:
                raise HTTPException(
                    status_code=400,
                    detail=f"Required question '{question.question_text}' must be answered"
                )

        # Validate each response
        for response in responses:
            question_uuid = parse_uuid(response.question_id)
            question = db.query(EventQuestion).filter(
                EventQuestion.id == question_uuid
            ).first()
            if not question:
                raise HTTPException(status_code=400, detail=f"Question {response.question_id} not found")

            # Validate response type matches question type
            if question.question_type in [QuestionType.SHORT_TEXT, QuestionType.LONG_TEXT]:
                if question.is_required and not response.text_response:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Text response required for question '{question.question_text}'"
                    )
            elif question.question_type in [QuestionType.MULTIPLE_CHOICE, QuestionType.MULTIPLE_SELECT]:
                if question.is_required and not response.selected_options:
                    raise HTTPException(
                        status_code=400,
                        detail=f"Selection required for question '{question.question_text}'"
                    )
                # Validate selected options are valid
                if response.selected_options:
                    for option in response.selected_options:
                        if option not in question.options:
                            raise HTTPException(
                                status_code=400,
                                detail=f"Invalid option '{option}' for question '{question.question_text}'"
                            )
                    # Multiple choice should only have one selection
                    if question.question_type == QuestionType.MULTIPLE_CHOICE and len(response.selected_options) > 1:
                        raise HTTPException(
                            status_code=400,
                            detail=f"Only one option allowed for question '{question.question_text}'"
                        )

    @staticmethod
    def register_with_responses(
        db: Session,
        event_id: UUID,
        user_id: UUID,
        responses: List[ResponseCreate]
    ) -> EventRegistration:
        """Register for event and save question responses"""
        from app.services.event import EventService

        # Validate responses first
        EventQuestionService.validate_responses(db, event_id, responses)

        # Register for the event using existing service
        registration = EventService.register_for_event(db, event_id, user_id)

        # Save responses
        for response_data in responses:
            # Convert question_id string to UUID
            question_uuid = parse_uuid(response_data.question_id)
            response = RegistrationResponse(
                registration_id=registration.id,
                question_id=question_uuid,
                text_response=response_data.text_response,
                selected_options=response_data.selected_options
            )
            db.add(response)

        db.commit()
        return registration

    @staticmethod
    def get_registrations_with_responses(
        db: Session,
        event_id: UUID,
        user_id: UUID
    ) -> List[dict]:
        """Get all registrations with responses (verify user is event creator)"""
        # Verify event exists and user is creator
        event = db.query(Event).filter(Event.id == event_id).first()
        if not event:
            raise HTTPException(status_code=404, detail="Event not found")
        if event.creator_id != user_id:
            raise HTTPException(status_code=403, detail="Only event creator can view responses")

        # Get all active registrations with user info
        registrations = db.query(EventRegistration).options(
            joinedload(EventRegistration.user),
            joinedload(EventRegistration.responses).joinedload(RegistrationResponse.question)
        ).filter(
            EventRegistration.event_id == event_id,
            EventRegistration.status == RegistrationStatus.REGISTERED
        ).all()

        result = []
        for reg in registrations:
            result.append({
                "registration_id": str(reg.id),
                "id": str(reg.id),
                "user_id": str(reg.user_id),
                "user_name": reg.user.name,
                "user_email": reg.user.email,
                "user_avatar": reg.user.profile_picture,
                "user_username": reg.user.username if hasattr(reg.user, 'username') else None,
                "registered_at": reg.registered_at,
                "responses": [
                    {
                        "id": str(resp.id),
                        "question_id": str(resp.question_id),
                        "question_text": resp.question.question_text,
                        "question_type": resp.question.question_type,
                        "text_response": resp.text_response,
                        "selected_options": resp.selected_options,
                    }
                    for resp in reg.responses
                ],
                "has_responses": len(reg.responses) > 0
            })

        return result

    @staticmethod
    def get_user_responses(
        db: Session,
        registration_id: UUID
    ) -> List[RegistrationResponse]:
        """Get responses for a specific registration"""
        return db.query(RegistrationResponse).options(
            joinedload(RegistrationResponse.question)
        ).filter(
            RegistrationResponse.registration_id == registration_id
        ).all()
