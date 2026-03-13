"""
Seed script: Create NOT VERIFIED (pending) student, professor, host for centralasian.uz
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


PENDING_PROFILES = [
    {
        "email": "pending.student@centralasian.uz",
        "username": "pending_student",
        "password": "Test@1234",
        "first_name": "Pending",
        "last_name": "Student",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Sophomore",
            "gpa": "3.5",
            "major": "Business Administration",
        },
        "profile_data": {
            "role": "Student",
            "department": "Business Administration",
        }
    },
    {
        "email": "pending.professor@centralasian.uz",
        "username": "pending_professor",
        "password": "Test@1234",
        "first_name": "Pending",
        "last_name": "Professor",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Mathematics",
        }
    },
    {
        "email": "pending.host@centralasian.uz",
        "username": "pending_host",
        "password": "Test@1234",
        "first_name": "Pending",
        "last_name": "Host",
        "user_type": "unihost",
        "needs_university": True,
        "company_name": "CAU Events Club",
        "profile_data": {
            "role": "University Event Host",
        }
    },
]


def seed_pending():
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Pending (Not Verified) Profiles - Seed Script")
        print("=" * 60)

        university = db.query(University).filter(
            University.domain == "centralasian.uz"
        ).first()

        if not university:
            print("\n[ERROR] Central Asian University not found! Run seed_cau first.")
            return

        print(f"\n[OK] Found university: {university.name} (ID: {university.id})")

        emails = [p["email"] for p in PENDING_PROFILES]
        usernames = [p["username"] for p in PENDING_PROFILES]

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

        print("\n[+] Creating pending profiles...")

        for profile in PENDING_PROFILES:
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
        print("[OK] All pending profiles created!")
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_pending()
