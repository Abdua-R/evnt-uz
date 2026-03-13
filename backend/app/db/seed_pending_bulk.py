"""
Seed script: Create 30 NOT VERIFIED (pending) users for centralasian.uz
  - 10 students (pending)
  - 10 professors (pending)
  - 10 unihosts (pending)
All with long (~20 char) realistic Uzbek/Central Asian names.
"""
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.university import University
from app.models.user import User
from app.core.security import get_password_hash
import uuid
from datetime import datetime


# ---------------------------------------------------------------------------
# 10 Students
# ---------------------------------------------------------------------------
STUDENT_PROFILES = [
    {
        "email": "pending.student1@centralasian.uz",
        "username": "pending_student_1",
        "password": "Test@1234",
        "first_name": "Shokhrukh",
        "last_name": "Abdulmutalibov",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Freshman",
            "gpa": "3.7",
            "major": "Computer Science",
        },
        "profile_data": {
            "role": "Student",
            "department": "Computer Science",
        },
    },
    {
        "email": "pending.student2@centralasian.uz",
        "username": "pending_student_2",
        "password": "Test@1234",
        "first_name": "Nodira",
        "last_name": "Rakhmatullayeva",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Sophomore",
            "gpa": "3.9",
            "major": "International Relations",
        },
        "profile_data": {
            "role": "Student",
            "department": "International Relations",
        },
    },
    {
        "email": "pending.student3@centralasian.uz",
        "username": "pending_student_3",
        "password": "Test@1234",
        "first_name": "Mirzo",
        "last_name": "Iskandarkhodzhaev",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Junior",
            "gpa": "3.4",
            "major": "Economics",
        },
        "profile_data": {
            "role": "Student",
            "department": "Economics",
        },
    },
    {
        "email": "pending.student4@centralasian.uz",
        "username": "pending_student_4",
        "password": "Test@1234",
        "first_name": "Gulbahor",
        "last_name": "Tursunmurodova",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Senior",
            "gpa": "3.6",
            "major": "Business Administration",
        },
        "profile_data": {
            "role": "Student",
            "department": "Business Administration",
        },
    },
    {
        "email": "pending.student5@centralasian.uz",
        "username": "pending_student_5",
        "password": "Test@1234",
        "first_name": "Sardorbek",
        "last_name": "Kholmurodovich",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Freshman",
            "gpa": "3.2",
            "major": "Mechanical Engineering",
        },
        "profile_data": {
            "role": "Student",
            "department": "Mechanical Engineering",
        },
    },
    {
        "email": "pending.student6@centralasian.uz",
        "username": "pending_student_6",
        "password": "Test@1234",
        "first_name": "Mohichehra",
        "last_name": "Abdurakhmonova",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Sophomore",
            "gpa": "3.8",
            "major": "Psychology",
        },
        "profile_data": {
            "role": "Student",
            "department": "Psychology",
        },
    },
    {
        "email": "pending.student7@centralasian.uz",
        "username": "pending_student_7",
        "password": "Test@1234",
        "first_name": "Ulugbek",
        "last_name": "Mukhammadiyev",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Junior",
            "gpa": "3.3",
            "major": "Information Technology",
        },
        "profile_data": {
            "role": "Student",
            "department": "Information Technology",
        },
    },
    {
        "email": "pending.student8@centralasian.uz",
        "username": "pending_student_8",
        "password": "Test@1234",
        "first_name": "Shahrizoda",
        "last_name": "Mirzakarimova",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Senior",
            "gpa": "3.5",
            "major": "Architecture",
        },
        "profile_data": {
            "role": "Student",
            "department": "Architecture",
        },
    },
    {
        "email": "pending.student9@centralasian.uz",
        "username": "pending_student_9",
        "password": "Test@1234",
        "first_name": "Javokhir",
        "last_name": "Abdurakhmanov",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Freshman",
            "gpa": "3.1",
            "major": "Political Science",
        },
        "profile_data": {
            "role": "Student",
            "department": "Political Science",
        },
    },
    {
        "email": "pending.student10@centralasian.uz",
        "username": "pending_student_10",
        "password": "Test@1234",
        "first_name": "Dilnavoz",
        "last_name": "Rakhimbergenova",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Sophomore",
            "gpa": "3.6",
            "major": "Finance",
        },
        "profile_data": {
            "role": "Student",
            "department": "Finance",
        },
    },
]


# ---------------------------------------------------------------------------
# 10 Professors
# ---------------------------------------------------------------------------
PROFESSOR_PROFILES = [
    {
        "email": "pending.professor1@centralasian.uz",
        "username": "pending_professor_1",
        "password": "Test@1234",
        "first_name": "Bakhodir",
        "last_name": "Abdukhalimovich",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Mathematics",
        },
    },
    {
        "email": "pending.professor2@centralasian.uz",
        "username": "pending_professor_2",
        "password": "Test@1234",
        "first_name": "Dilorom",
        "last_name": "Sharipboyevna",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Physics",
        },
    },
    {
        "email": "pending.professor3@centralasian.uz",
        "username": "pending_professor_3",
        "password": "Test@1234",
        "first_name": "Rustam",
        "last_name": "Toshmurodovich",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Computer Science",
        },
    },
    {
        "email": "pending.professor4@centralasian.uz",
        "username": "pending_professor_4",
        "password": "Test@1234",
        "first_name": "Nargiza",
        "last_name": "Mukhitdinovna",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "International Relations",
        },
    },
    {
        "email": "pending.professor5@centralasian.uz",
        "username": "pending_professor_5",
        "password": "Test@1234",
        "first_name": "Khamza",
        "last_name": "Ismoilkhodzhaev",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Economics",
        },
    },
    {
        "email": "pending.professor6@centralasian.uz",
        "username": "pending_professor_6",
        "password": "Test@1234",
        "first_name": "Sabohat",
        "last_name": "Abdulkasimovna",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Philosophy",
        },
    },
    {
        "email": "pending.professor7@centralasian.uz",
        "username": "pending_professor_7",
        "password": "Test@1234",
        "first_name": "Otabek",
        "last_name": "Nurmukhammadov",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Civil Engineering",
        },
    },
    {
        "email": "pending.professor8@centralasian.uz",
        "username": "pending_professor_8",
        "password": "Test@1234",
        "first_name": "Zulfiya",
        "last_name": "Tashmuhamedova",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Chemistry",
        },
    },
    {
        "email": "pending.professor9@centralasian.uz",
        "username": "pending_professor_9",
        "password": "Test@1234",
        "first_name": "Farhod",
        "last_name": "Abdurashidovich",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Business Administration",
        },
    },
    {
        "email": "pending.professor10@centralasian.uz",
        "username": "pending_professor_10",
        "password": "Test@1234",
        "first_name": "Malika",
        "last_name": "Rakhmatullayevna",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Biology",
        },
    },
]


# ---------------------------------------------------------------------------
# 10 University Hosts
# ---------------------------------------------------------------------------
UNIHOST_PROFILES = [
    {
        "email": "pending.host1@centralasian.uz",
        "username": "pending_host_1",
        "password": "Test@1234",
        "first_name": "Sherzod",
        "last_name": "Mirzakalandarov",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Cultural Society",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host2@centralasian.uz",
        "username": "pending_host_2",
        "password": "Test@1234",
        "first_name": "Kamola",
        "last_name": "Abdumalikzodeh",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Innovation Hub",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host3@centralasian.uz",
        "username": "pending_host_3",
        "password": "Test@1234",
        "first_name": "Bekzod",
        "last_name": "Tursunkhodzhaev",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Sports Federation",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host4@centralasian.uz",
        "username": "pending_host_4",
        "password": "Test@1234",
        "first_name": "Fotima",
        "last_name": "Khamidullayevna",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Debate Club",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host5@centralasian.uz",
        "username": "pending_host_5",
        "password": "Test@1234",
        "first_name": "Abdulaziz",
        "last_name": "Mukhammadjonov",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Volunteer Network",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host6@centralasian.uz",
        "username": "pending_host_6",
        "password": "Test@1234",
        "first_name": "Gulnora",
        "last_name": "Iskandarbekova",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Arts Collective",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host7@centralasian.uz",
        "username": "pending_host_7",
        "password": "Test@1234",
        "first_name": "Islombek",
        "last_name": "Rakhmonberdiyer",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Tech Conference",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host8@centralasian.uz",
        "username": "pending_host_8",
        "password": "Test@1234",
        "first_name": "Dildora",
        "last_name": "Abdurakhimzodeh",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Music Association",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host9@centralasian.uz",
        "username": "pending_host_9",
        "password": "Test@1234",
        "first_name": "Murodjon",
        "last_name": "Toshpulatkhonov",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Startup Incubator",
        "profile_data": {
            "role": "University Event Host",
        },
    },
    {
        "email": "pending.host10@centralasian.uz",
        "username": "pending_host_10",
        "password": "Test@1234",
        "first_name": "Nasiba",
        "last_name": "Mirzaabdullayeva",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Charity Foundation",
        "profile_data": {
            "role": "University Event Host",
        },
    },
]

ALL_PROFILES = STUDENT_PROFILES + PROFESSOR_PROFILES + UNIHOST_PROFILES


def seed_pending_bulk():
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Bulk Pending Profiles - Seed Script (30 users)")
        print("=" * 60)

        university = db.query(University).filter(
            University.domain == "centralasian.uz"
        ).first()

        if not university:
            print("\n[ERROR] Central Asian University not found! Run seed_cau first.")
            return

        print(f"\n[OK] Found university: {university.name} (ID: {university.id})")

        emails = [p["email"] for p in ALL_PROFILES]
        usernames = [p["username"] for p in ALL_PROFILES]

        existing = db.query(User).filter(User.email.in_(emails)).all()
        if existing:
            print(f"\n[!] Deleting {len(existing)} existing profile(s)...")
            for u in existing:
                print(f"   [-] Deleting: {u.email} ({u.user_type})")
                db.delete(u)
            db.flush()

        existing_by_username = db.query(User).filter(User.username.in_(usernames)).all()
        if existing_by_username:
            for u in existing_by_username:
                print(f"   [-] Deleting (by username): {u.username} ({u.user_type})")
                db.delete(u)
            db.flush()

        print("\n[+] Creating 30 pending profiles...")

        for profile in ALL_PROFILES:
            user = User(
                id=uuid.uuid4(),
                university_id=university.id if profile["needs_university"] else None,
                email=profile["email"],
                username=profile["username"],
                password_hash=get_password_hash(profile["password"]),
                first_name=profile["first_name"],
                last_name=profile["last_name"],
                name=f"{profile['first_name']} {profile['last_name']}",
                user_type=profile["user_type"],
                verification_status="pending",
                is_active=True,
                email_verified=True,
                profile_data=profile.get("profile_data", {}),
            )

            if "student_fields" in profile:
                user.year_of_study = profile["student_fields"]["year_of_study"]
                user.gpa = profile["student_fields"]["gpa"]
                user.major = profile["student_fields"]["major"]

            if "company_name" in profile:
                user.company_name = profile["company_name"]

            db.add(user)
            print(f"   [OK] Created (PENDING): {profile['email']} ({profile['user_type']})")

        db.commit()

        print("\n" + "=" * 60)
        print("[OK] All 30 pending profiles created!")
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_pending_bulk()
