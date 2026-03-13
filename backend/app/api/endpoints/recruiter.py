"""
Recruiter endpoints for candidate discovery, pipeline management, and messaging
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from sqlalchemy import or_, func
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.university import University
from app.models.company import Company
from app.models.saved_candidate import SavedCandidate, PipelineStage
from app.models.recruiter_message import RecruiterMessage
from app.models.badge import Badge
from app.models.competition_result import CompetitionResult
from app.models.work_experience import WorkExperience

router = APIRouter()


# ==================== SCHEMAS ====================

class CandidateResponse(BaseModel):
    id: str
    name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    email: Optional[str] = None
    profile_picture: Optional[str] = None
    university_name: Optional[str] = None
    major: Optional[str] = None
    year_of_study: Optional[str] = None
    gpa: Optional[str] = None
    location: Optional[str] = None
    skills: Optional[List[str]] = None
    bio: Optional[str] = None
    badge_count: int = 0
    competition_count: int = 0
    event_count: int = 0
    is_saved: bool = False

    class Config:
        from_attributes = True


class CandidateDetailResponse(CandidateResponse):
    career_goals: Optional[str] = None
    work_experience: Optional[List[dict]] = None
    badges: Optional[List[dict]] = None
    competitions: Optional[List[dict]] = None


class CandidateListResponse(BaseModel):
    candidates: List[CandidateResponse]
    total: int


class SavedCandidateResponse(BaseModel):
    id: str
    candidate_id: str
    candidate_name: Optional[str] = None
    candidate_email: Optional[str] = None
    candidate_university: Optional[str] = None
    candidate_major: Optional[str] = None
    candidate_picture: Optional[str] = None
    pipeline_stage: str
    notes: Optional[str] = None
    created_at: datetime
    updated_at: datetime


class PipelineResponse(BaseModel):
    stages: dict  # stage_name -> list of SavedCandidateResponse


class PipelineStatsResponse(BaseModel):
    sourced: int = 0
    contacted: int = 0
    screening: int = 0
    interview: int = 0
    offer: int = 0
    hired: int = 0
    rejected: int = 0
    on_hold: int = 0
    total: int = 0


class SaveCandidateRequest(BaseModel):
    candidate_id: str
    notes: Optional[str] = None


class UpdatePipelineRequest(BaseModel):
    pipeline_stage: Optional[str] = None
    notes: Optional[str] = None


class SendMessageRequest(BaseModel):
    candidate_id: str
    subject: str
    body: str


class MessageResponse(BaseModel):
    id: str
    recruiter_id: str
    candidate_id: str
    subject: str
    body: str
    is_read: bool
    created_at: datetime
    recruiter_name: Optional[str] = None
    candidate_name: Optional[str] = None


class ConversationResponse(BaseModel):
    candidate_id: str
    candidate_name: Optional[str] = None
    candidate_picture: Optional[str] = None
    last_message: Optional[str] = None
    last_message_at: Optional[datetime] = None
    unread_count: int = 0
    message_count: int = 0


class DashboardStatsResponse(BaseModel):
    saved_count: int = 0
    messages_sent: int = 0
    pipeline_by_stage: dict = {}
    unread_messages: int = 0


class CompanyResponse(BaseModel):
    id: str
    name: str
    industry: Optional[str] = None
    size: Optional[str] = None
    website: Optional[str] = None
    logo: Optional[str] = None
    description: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None
    verification_status: str
    created_at: datetime


class UpdateCompanyRequest(BaseModel):
    name: Optional[str] = None
    industry: Optional[str] = None
    size: Optional[str] = None
    website: Optional[str] = None
    description: Optional[str] = None
    contact_email: Optional[str] = None
    contact_phone: Optional[str] = None


# ==================== DEPENDENCIES ====================

def require_recruiter(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to check if current user is a verified recruiter"""
    if current_user.user_type != 'recruiter':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Access denied. Recruiter privileges required."
        )
    if current_user.verification_status != 'verified':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your recruiter account is pending verification."
        )
    return current_user


# ==================== HELPER FUNCTIONS ====================

def _build_candidate_response(user: User, db: Session, recruiter_id=None) -> CandidateResponse:
    """Build a CandidateResponse from a User, respecting visibility settings"""
    visibility = user.visibility_settings or {}
    profile_data = user.profile_data or {}

    uni_name = None
    if user.university_id:
        uni = db.query(University).filter(University.id == user.university_id).first()
        uni_name = uni.name if uni else None

    badge_count = db.query(func.count(Badge.id)).filter(Badge.awarded_to_id == user.id).scalar() or 0
    comp_count = db.query(func.count(CompetitionResult.id)).filter(CompetitionResult.user_id == user.id).scalar() or 0

    is_saved = False
    if recruiter_id:
        is_saved = db.query(SavedCandidate).filter(
            SavedCandidate.recruiter_id == recruiter_id,
            SavedCandidate.candidate_id == user.id
        ).first() is not None

    return CandidateResponse(
        id=str(user.id),
        name=user.name,
        first_name=user.first_name,
        last_name=user.last_name,
        email=user.email if visibility.get('email', False) else None,
        profile_picture=user.profile_picture,
        university_name=uni_name if visibility.get('education', True) else None,
        major=user.major if visibility.get('major', True) else None,
        year_of_study=user.year_of_study,
        gpa=user.gpa if visibility.get('gpa', False) else None,
        location=profile_data.get('location'),
        skills=profile_data.get('skills', []),
        bio=profile_data.get('bio') if visibility.get('bio', True) else None,
        badge_count=badge_count,
        competition_count=comp_count,
        event_count=0,
        is_saved=is_saved,
    )


def _build_saved_candidate_response(sc: SavedCandidate, db: Session) -> SavedCandidateResponse:
    """Build SavedCandidateResponse from SavedCandidate"""
    candidate = db.query(User).filter(User.id == sc.candidate_id).first()
    uni_name = None
    if candidate and candidate.university_id:
        uni = db.query(University).filter(University.id == candidate.university_id).first()
        uni_name = uni.name if uni else None

    return SavedCandidateResponse(
        id=str(sc.id),
        candidate_id=str(sc.candidate_id),
        candidate_name=candidate.name if candidate else None,
        candidate_email=candidate.email if candidate else None,
        candidate_university=uni_name,
        candidate_major=candidate.major if candidate else None,
        candidate_picture=candidate.profile_picture if candidate else None,
        pipeline_stage=sc.pipeline_stage.value,
        notes=sc.notes,
        created_at=sc.created_at,
        updated_at=sc.updated_at,
    )


# ==================== CANDIDATE DISCOVERY ====================

@router.get("/candidates", response_model=CandidateListResponse)
def browse_candidates(
    search: Optional[str] = Query(None),
    university_id: Optional[str] = Query(None),
    major: Optional[str] = Query(None),
    year_of_study: Optional[str] = Query(None),
    min_gpa: Optional[float] = Query(None),
    skills: Optional[str] = Query(None, description="Comma-separated skills"),
    location: Optional[str] = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(20, ge=1, le=100),
    sort_by: Optional[str] = Query("recent", description="recent, name, gpa"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Browse candidates with filters. Only shows public, active, verified, email-verified users."""
    query = db.query(User).filter(
        User.user_type.in_(['student', 'user']),
        User.is_active == True,
        User.is_private == False,
        User.verification_status == 'verified',
        User.email_verified == True,
        User.id != current_user.id,
    )

    if search:
        term = f"%{search}%"
        query = query.filter(or_(
            User.name.ilike(term),
            User.first_name.ilike(term),
            User.last_name.ilike(term),
            User.major.ilike(term),
        ))

    if university_id:
        query = query.filter(User.university_id == university_id)

    if major:
        query = query.filter(User.major.ilike(f"%{major}%"))

    if year_of_study:
        query = query.filter(User.year_of_study == year_of_study)

    if min_gpa:
        # GPA stored as string, cast for comparison
        query = query.filter(
            func.cast(User.gpa, func.NUMERIC).isnot(None),
            func.cast(User.gpa, func.NUMERIC) >= min_gpa
        )

    if location:
        query = query.filter(
            func.cast(User.profile_data['location'], func.TEXT).ilike(f"%{location}%")
        )

    if skills:
        skill_list = [s.strip().lower() for s in skills.split(',') if s.strip()]
        for skill in skill_list:
            query = query.filter(
                func.lower(func.cast(User.profile_data['skills'], func.TEXT)).contains(skill)
            )

    total = query.count()

    if sort_by == 'name':
        query = query.order_by(User.name.asc())
    elif sort_by == 'gpa':
        query = query.order_by(User.gpa.desc().nullslast())
    else:
        query = query.order_by(User.created_at.desc())

    users = query.offset(skip).limit(limit).all()

    candidates = [_build_candidate_response(u, db, recruiter_id=current_user.id) for u in users]

    return CandidateListResponse(candidates=candidates, total=total)


@router.get("/candidates/{user_id}", response_model=CandidateDetailResponse)
def get_candidate_detail(
    user_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get full candidate profile. 403 if private."""
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    if user.is_private:
        raise HTTPException(status_code=403, detail="This user's profile is private")

    base = _build_candidate_response(user, db, recruiter_id=current_user.id)
    visibility = user.visibility_settings or {}
    profile_data = user.profile_data or {}

    # Work experience
    work_exp = []
    if visibility.get('work_experience', True):
        experiences = db.query(WorkExperience).filter(WorkExperience.user_id == user.id).order_by(WorkExperience.start_date.desc()).all()
        for we in experiences:
            work_exp.append({
                "company": we.company,
                "position": we.position,
                "start_date": str(we.start_date) if we.start_date else None,
                "end_date": str(we.end_date) if we.end_date else None,
                "is_current": we.is_current,
                "description": we.description,
            })

    # Badges
    badges = []
    badges_list = db.query(Badge).filter(Badge.awarded_to_id == user.id).all()
    for b in badges_list:
        badges.append({
            "id": str(b.id),
            "name": b.name,
            "description": b.description,
            "badge_type": b.badge_type.value if b.badge_type else None,
            "awarded_at": str(b.created_at) if b.created_at else None,
        })

    # Competitions
    competitions = []
    comp_list = db.query(CompetitionResult).filter(CompetitionResult.user_id == user.id).all()
    for c in comp_list:
        competitions.append({
            "id": str(c.id),
            "event_id": str(c.event_id) if c.event_id else None,
            "placement": c.placement.value if c.placement else None,
            "score": c.score,
        })

    return CandidateDetailResponse(
        **base.model_dump(),
        career_goals=profile_data.get('career_goals'),
        work_experience=work_exp,
        badges=badges,
        competitions=competitions,
    )


# ==================== PIPELINE (ATS) ====================

@router.get("/pipeline", response_model=PipelineResponse)
def get_pipeline(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get saved candidates grouped by pipeline stage"""
    saved = db.query(SavedCandidate).filter(
        SavedCandidate.recruiter_id == current_user.id
    ).order_by(SavedCandidate.updated_at.desc()).all()

    stages = {stage.value: [] for stage in PipelineStage}
    for sc in saved:
        resp = _build_saved_candidate_response(sc, db)
        stages[sc.pipeline_stage.value].append(resp.model_dump())

    return PipelineResponse(stages=stages)


@router.post("/pipeline", response_model=SavedCandidateResponse)
def save_candidate(
    request: SaveCandidateRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Save a candidate to pipeline (default stage: sourced)"""
    candidate = db.query(User).filter(User.id == request.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    existing = db.query(SavedCandidate).filter(
        SavedCandidate.recruiter_id == current_user.id,
        SavedCandidate.candidate_id == request.candidate_id,
    ).first()
    if existing:
        raise HTTPException(status_code=400, detail="Candidate already in pipeline")

    sc = SavedCandidate(
        recruiter_id=current_user.id,
        candidate_id=UUID(request.candidate_id),
        pipeline_stage=PipelineStage.sourced,
        notes=request.notes,
    )
    db.add(sc)
    db.commit()
    db.refresh(sc)

    return _build_saved_candidate_response(sc, db)


@router.put("/pipeline/{pipeline_id}", response_model=SavedCandidateResponse)
def update_pipeline(
    pipeline_id: UUID,
    request: UpdatePipelineRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Update pipeline stage or notes for a saved candidate"""
    sc = db.query(SavedCandidate).filter(
        SavedCandidate.id == pipeline_id,
        SavedCandidate.recruiter_id == current_user.id,
    ).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Pipeline entry not found")

    if request.pipeline_stage:
        try:
            sc.pipeline_stage = PipelineStage(request.pipeline_stage)
        except ValueError:
            raise HTTPException(status_code=400, detail=f"Invalid stage: {request.pipeline_stage}")

    if request.notes is not None:
        sc.notes = request.notes

    db.commit()
    db.refresh(sc)

    return _build_saved_candidate_response(sc, db)


@router.delete("/pipeline/{pipeline_id}")
def remove_from_pipeline(
    pipeline_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Remove candidate from pipeline"""
    sc = db.query(SavedCandidate).filter(
        SavedCandidate.id == pipeline_id,
        SavedCandidate.recruiter_id == current_user.id,
    ).first()
    if not sc:
        raise HTTPException(status_code=404, detail="Pipeline entry not found")

    db.delete(sc)
    db.commit()
    return {"success": True, "message": "Candidate removed from pipeline"}


@router.get("/pipeline/stats", response_model=PipelineStatsResponse)
def get_pipeline_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get count of candidates per pipeline stage"""
    counts = db.query(
        SavedCandidate.pipeline_stage,
        func.count(SavedCandidate.id)
    ).filter(
        SavedCandidate.recruiter_id == current_user.id
    ).group_by(SavedCandidate.pipeline_stage).all()

    stats = {stage.value: 0 for stage in PipelineStage}
    total = 0
    for stage, count in counts:
        stats[stage.value] = count
        total += count

    return PipelineStatsResponse(**stats, total=total)


# ==================== MESSAGING ====================

@router.post("/messages", response_model=MessageResponse)
def send_message(
    request: SendMessageRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Send a message to a candidate"""
    candidate = db.query(User).filter(User.id == request.candidate_id).first()
    if not candidate:
        raise HTTPException(status_code=404, detail="Candidate not found")

    msg = RecruiterMessage(
        recruiter_id=current_user.id,
        candidate_id=UUID(request.candidate_id),
        subject=request.subject,
        body=request.body,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)

    return MessageResponse(
        id=str(msg.id),
        recruiter_id=str(msg.recruiter_id),
        candidate_id=str(msg.candidate_id),
        subject=msg.subject,
        body=msg.body,
        is_read=msg.is_read,
        created_at=msg.created_at,
        recruiter_name=current_user.name,
        candidate_name=candidate.name,
    )


@router.get("/messages", response_model=List[ConversationResponse])
def get_conversations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get conversations grouped by candidate"""
    # Get distinct candidate IDs with message stats
    conversations = db.query(
        RecruiterMessage.candidate_id,
        func.count(RecruiterMessage.id).label('message_count'),
        func.max(RecruiterMessage.created_at).label('last_at'),
        func.sum(func.cast(~RecruiterMessage.is_read, func.INTEGER)).label('unread'),
    ).filter(
        RecruiterMessage.recruiter_id == current_user.id
    ).group_by(RecruiterMessage.candidate_id).all()

    result = []
    for cid, count, last_at, unread in conversations:
        candidate = db.query(User).filter(User.id == cid).first()
        # Get the last message
        last_msg = db.query(RecruiterMessage).filter(
            RecruiterMessage.recruiter_id == current_user.id,
            RecruiterMessage.candidate_id == cid,
        ).order_by(RecruiterMessage.created_at.desc()).first()

        result.append(ConversationResponse(
            candidate_id=str(cid),
            candidate_name=candidate.name if candidate else None,
            candidate_picture=candidate.profile_picture if candidate else None,
            last_message=last_msg.subject if last_msg else None,
            last_message_at=last_at,
            unread_count=unread or 0,
            message_count=count,
        ))

    # Sort by most recent message
    result.sort(key=lambda x: x.last_message_at or datetime.min, reverse=True)
    return result


@router.get("/messages/unread-count")
def get_unread_count(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get total unread message count"""
    count = db.query(func.count(RecruiterMessage.id)).filter(
        RecruiterMessage.recruiter_id == current_user.id,
        RecruiterMessage.is_read == False,
    ).scalar() or 0

    return {"unread_count": count}


@router.get("/messages/{candidate_id}", response_model=List[MessageResponse])
def get_conversation_thread(
    candidate_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get full message thread with a candidate. Marks messages as read."""
    messages = db.query(RecruiterMessage).filter(
        RecruiterMessage.recruiter_id == current_user.id,
        RecruiterMessage.candidate_id == candidate_id,
    ).order_by(RecruiterMessage.created_at.asc()).all()

    candidate = db.query(User).filter(User.id == candidate_id).first()

    # Mark all as read
    db.query(RecruiterMessage).filter(
        RecruiterMessage.recruiter_id == current_user.id,
        RecruiterMessage.candidate_id == candidate_id,
        RecruiterMessage.is_read == False,
    ).update({"is_read": True})
    db.commit()

    return [
        MessageResponse(
            id=str(m.id),
            recruiter_id=str(m.recruiter_id),
            candidate_id=str(m.candidate_id),
            subject=m.subject,
            body=m.body,
            is_read=True,
            created_at=m.created_at,
            recruiter_name=current_user.name,
            candidate_name=candidate.name if candidate else None,
        )
        for m in messages
    ]


# ==================== DASHBOARD & COMPANY ====================

@router.get("/dashboard-stats", response_model=DashboardStatsResponse)
def get_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get recruiter dashboard statistics"""
    saved_count = db.query(func.count(SavedCandidate.id)).filter(
        SavedCandidate.recruiter_id == current_user.id
    ).scalar() or 0

    messages_sent = db.query(func.count(RecruiterMessage.id)).filter(
        RecruiterMessage.recruiter_id == current_user.id
    ).scalar() or 0

    unread = db.query(func.count(RecruiterMessage.id)).filter(
        RecruiterMessage.recruiter_id == current_user.id,
        RecruiterMessage.is_read == False,
    ).scalar() or 0

    # Pipeline by stage
    counts = db.query(
        SavedCandidate.pipeline_stage,
        func.count(SavedCandidate.id)
    ).filter(
        SavedCandidate.recruiter_id == current_user.id
    ).group_by(SavedCandidate.pipeline_stage).all()

    pipeline_by_stage = {}
    for stage, count in counts:
        pipeline_by_stage[stage.value] = count

    return DashboardStatsResponse(
        saved_count=saved_count,
        messages_sent=messages_sent,
        pipeline_by_stage=pipeline_by_stage,
        unread_messages=unread,
    )


@router.get("/company", response_model=CompanyResponse)
def get_company(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Get recruiter's company info"""
    if not current_user.company_id:
        raise HTTPException(status_code=404, detail="No company associated with your account")

    company = db.query(Company).filter(Company.id == current_user.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    return CompanyResponse(
        id=str(company.id),
        name=company.name,
        industry=company.industry,
        size=company.size,
        website=company.website,
        logo=company.logo,
        description=company.description,
        contact_email=company.contact_email,
        contact_phone=company.contact_phone,
        verification_status=company.verification_status,
        created_at=company.created_at,
    )


@router.put("/company", response_model=CompanyResponse)
def update_company(
    request: UpdateCompanyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_recruiter),
):
    """Update company details"""
    if not current_user.company_id:
        raise HTTPException(status_code=404, detail="No company associated with your account")

    company = db.query(Company).filter(Company.id == current_user.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")

    update_data = request.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if value is not None:
            setattr(company, field, value)

    db.commit()
    db.refresh(company)

    return CompanyResponse(
        id=str(company.id),
        name=company.name,
        industry=company.industry,
        size=company.size,
        website=company.website,
        logo=company.logo,
        description=company.description,
        contact_email=company.contact_email,
        contact_phone=company.contact_phone,
        verification_status=company.verification_status,
        created_at=company.created_at,
    )
