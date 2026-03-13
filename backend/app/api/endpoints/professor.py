"""
Professor endpoints for course management, student enrollment, and badges
"""
from typing import List, Optional
from datetime import datetime
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy import func
from sqlalchemy.orm import Session
from pydantic import BaseModel
from uuid import UUID

from app.db.base import get_db
from app.api.deps import get_current_user
from app.models.user import User
from app.models.course import Course, CourseStatus
from app.models.course_enrollment import CourseEnrollment
from app.models.badge import Badge, BadgeType
from app.models.department import Department

router = APIRouter()


# ==================== AUTH GUARD ====================

def require_professor(current_user: User = Depends(get_current_user)) -> User:
    """Dependency to check if current user is a professor"""
    if current_user.user_type != 'professor':
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Professor privileges required."
        )
    if not current_user.university_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Professor must be associated with a university"
        )
    return current_user


# ==================== SCHEMAS ====================

class CourseCreate(BaseModel):
    name: str
    code: Optional[str] = None
    description: Optional[str] = None
    semester: Optional[str] = None
    department_id: Optional[str] = None


class CourseUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    description: Optional[str] = None
    semester: Optional[str] = None
    department_id: Optional[str] = None
    status: Optional[str] = None


class CourseResponse(BaseModel):
    id: str
    name: str
    code: Optional[str] = None
    description: Optional[str] = None
    semester: Optional[str] = None
    department_id: Optional[str] = None
    department_name: Optional[str] = None
    status: str
    student_count: int = 0
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class CourseStudentResponse(BaseModel):
    id: str
    email: str
    name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    major: Optional[str] = None
    year_of_study: Optional[str] = None
    profile_picture: Optional[str] = None
    enrolled_at: datetime

    class Config:
        from_attributes = True


class EnrollStudentRequest(BaseModel):
    student_id: Optional[str] = None
    student_ids: Optional[List[str]] = None


class ProfessorStatsResponse(BaseModel):
    total_courses: int
    active_courses: int
    total_students: int
    badges_awarded: int


class StudentSearchResponse(BaseModel):
    id: str
    email: str
    name: str
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    major: Optional[str] = None
    year_of_study: Optional[str] = None
    profile_picture: Optional[str] = None

    class Config:
        from_attributes = True


# ==================== DASHBOARD ====================

@router.get("/dashboard-stats", response_model=ProfessorStatsResponse)
def get_professor_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Get professor dashboard statistics."""
    courses = db.query(Course).filter(Course.professor_id == current_user.id).all()
    course_ids = [c.id for c in courses]

    total_students = 0
    if course_ids:
        total_students = db.query(func.count(func.distinct(CourseEnrollment.student_id))).filter(
            CourseEnrollment.course_id.in_(course_ids)
        ).scalar() or 0

    badges_awarded = db.query(func.count(Badge.id)).filter(
        Badge.awarded_by_id == current_user.id
    ).scalar() or 0

    active_courses = sum(1 for c in courses if c.status == CourseStatus.ACTIVE)

    return ProfessorStatsResponse(
        total_courses=len(courses),
        active_courses=active_courses,
        total_students=total_students,
        badges_awarded=badges_awarded
    )


# ==================== COURSE CRUD ====================

@router.get("/courses", response_model=List[CourseResponse])
def get_courses(
    status_filter: Optional[str] = Query(None, alias="status"),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Get all courses for the current professor."""
    query = db.query(Course).filter(Course.professor_id == current_user.id)

    if status_filter:
        try:
            cs = CourseStatus(status_filter)
            query = query.filter(Course.status == cs)
        except ValueError:
            pass

    courses = query.order_by(Course.created_at.desc()).all()

    result = []
    for c in courses:
        student_count = db.query(func.count(CourseEnrollment.id)).filter(
            CourseEnrollment.course_id == c.id
        ).scalar() or 0

        dept_name = None
        if c.department_id:
            dept = db.query(Department).filter(Department.id == c.department_id).first()
            if dept:
                dept_name = dept.name

        result.append(CourseResponse(
            id=str(c.id),
            name=c.name,
            code=c.code,
            description=c.description,
            semester=c.semester,
            department_id=str(c.department_id) if c.department_id else None,
            department_name=dept_name,
            status=c.status.value,
            student_count=student_count,
            created_at=c.created_at,
            updated_at=c.updated_at
        ))

    return result


@router.post("/courses", response_model=CourseResponse, status_code=status.HTTP_201_CREATED)
def create_course(
    data: CourseCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Create a new course."""
    course = Course(
        professor_id=current_user.id,
        university_id=current_user.university_id,
        name=data.name,
        code=data.code,
        description=data.description,
        semester=data.semester,
        department_id=UUID(data.department_id) if data.department_id else None,
        status=CourseStatus.ACTIVE
    )
    db.add(course)
    db.commit()
    db.refresh(course)

    return CourseResponse(
        id=str(course.id),
        name=course.name,
        code=course.code,
        description=course.description,
        semester=course.semester,
        department_id=str(course.department_id) if course.department_id else None,
        department_name=None,
        status=course.status.value,
        student_count=0,
        created_at=course.created_at,
        updated_at=course.updated_at
    )


@router.put("/courses/{course_id}", response_model=CourseResponse)
def update_course(
    course_id: UUID,
    data: CourseUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Update a course."""
    course = db.query(Course).filter(
        Course.id == course_id,
        Course.professor_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    update_data = data.model_dump(exclude_unset=True)
    for field, value in update_data.items():
        if field == 'status' and value:
            try:
                value = CourseStatus(value)
            except ValueError:
                raise HTTPException(status_code=400, detail=f"Invalid status: {value}")
        if field == 'department_id' and value:
            value = UUID(value)
        setattr(course, field, value)

    db.commit()
    db.refresh(course)

    student_count = db.query(func.count(CourseEnrollment.id)).filter(
        CourseEnrollment.course_id == course.id
    ).scalar() or 0

    return CourseResponse(
        id=str(course.id),
        name=course.name,
        code=course.code,
        description=course.description,
        semester=course.semester,
        department_id=str(course.department_id) if course.department_id else None,
        department_name=None,
        status=course.status.value,
        student_count=student_count,
        created_at=course.created_at,
        updated_at=course.updated_at
    )


@router.delete("/courses/{course_id}")
def delete_course(
    course_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Delete a course."""
    course = db.query(Course).filter(
        Course.id == course_id,
        Course.professor_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    db.delete(course)
    db.commit()
    return {"success": True, "message": "Course deleted"}


# ==================== ENROLLMENT ====================

@router.get("/courses/{course_id}/students", response_model=List[CourseStudentResponse])
def get_course_students(
    course_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Get all students enrolled in a course."""
    course = db.query(Course).filter(
        Course.id == course_id,
        Course.professor_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    enrollments = db.query(CourseEnrollment).filter(
        CourseEnrollment.course_id == course_id
    ).all()

    result = []
    for e in enrollments:
        student = e.student
        result.append(CourseStudentResponse(
            id=str(student.id),
            email=student.email,
            name=student.name or f"{student.first_name or ''} {student.last_name or ''}".strip() or student.email,
            first_name=student.first_name,
            last_name=student.last_name,
            major=student.major,
            year_of_study=student.year_of_study,
            profile_picture=student.profile_picture,
            enrolled_at=e.enrolled_at
        ))

    return result


@router.post("/courses/{course_id}/enroll")
def enroll_students(
    course_id: UUID,
    data: EnrollStudentRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Enroll one or more students in a course."""
    course = db.query(Course).filter(
        Course.id == course_id,
        Course.professor_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    # Collect student IDs
    ids_to_enroll = []
    if data.student_ids:
        ids_to_enroll = data.student_ids
    elif data.student_id:
        ids_to_enroll = [data.student_id]
    else:
        raise HTTPException(status_code=400, detail="Provide student_id or student_ids")

    enrolled = 0
    skipped = 0
    for sid in ids_to_enroll:
        student = db.query(User).filter(User.id == UUID(sid)).first()
        if not student:
            skipped += 1
            continue

        # Check if already enrolled
        existing = db.query(CourseEnrollment).filter(
            CourseEnrollment.course_id == course_id,
            CourseEnrollment.student_id == student.id
        ).first()
        if existing:
            skipped += 1
            continue

        enrollment = CourseEnrollment(
            course_id=course_id,
            student_id=student.id
        )
        db.add(enrollment)
        enrolled += 1

    db.commit()
    return {"success": True, "enrolled": enrolled, "skipped": skipped}


@router.delete("/courses/{course_id}/enroll/{student_id}")
def remove_student(
    course_id: UUID,
    student_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Remove a student from a course."""
    course = db.query(Course).filter(
        Course.id == course_id,
        Course.professor_id == current_user.id
    ).first()
    if not course:
        raise HTTPException(status_code=404, detail="Course not found")

    enrollment = db.query(CourseEnrollment).filter(
        CourseEnrollment.course_id == course_id,
        CourseEnrollment.student_id == student_id
    ).first()
    if not enrollment:
        raise HTTPException(status_code=404, detail="Student not enrolled in this course")

    db.delete(enrollment)
    db.commit()
    return {"success": True, "message": "Student removed from course"}


# ==================== STUDENT SEARCH ====================

@router.get("/students", response_model=List[StudentSearchResponse])
def search_university_students(
    search: Optional[str] = Query(None),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_professor)
):
    """Search for students in the professor's university (for enrollment)."""
    query = db.query(User).filter(
        User.university_id == current_user.university_id,
        User.user_type == 'student',
        User.verification_status == 'verified'
    )

    if search:
        term = f"%{search}%"
        query = query.filter(
            (User.name.ilike(term)) |
            (User.first_name.ilike(term)) |
            (User.last_name.ilike(term)) |
            (User.email.ilike(term)) |
            (User.major.ilike(term))
        )

    students = query.order_by(User.name).limit(50).all()

    return [
        StudentSearchResponse(
            id=str(s.id),
            email=s.email,
            name=s.name or f"{s.first_name or ''} {s.last_name or ''}".strip() or s.email,
            first_name=s.first_name,
            last_name=s.last_name,
            major=s.major,
            year_of_study=s.year_of_study,
            profile_picture=s.profile_picture
        )
        for s in students
    ]
