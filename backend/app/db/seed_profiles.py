"""
Seed script: Create test profiles for uni_admin, professor, recruiter, unihost, student, speaker
Deletes existing accounts with these emails before re-creating them.
"""
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.university import University
from app.models.user import User
from app.models.company import Company
from app.models.speaker import Speaker
from app.core.security import get_password_hash
import uuid
from datetime import datetime


PROFILES = [
    {
        "email": "uniadmin@centralasian.uz",
        "username": "uniadmin_test",
        "password": "Test@1234",
        "first_name": "Admin",
        "last_name": "Testov",
        "user_type": "uni_admin",
        "needs_university": True,
        "profile_data": {
            "role": "University Administrator",
            "department": "Administration",
            "permissions": [
                "manage_users", "verify_students", "approve_hosts",
                "manage_events", "view_analytics", "configure_settings",
            ]
        }
    },
    {
        "email": "professor@centralasian.uz",
        "username": "professor_test",
        "password": "Test@1234",
        "first_name": "Professor",
        "last_name": "Testov",
        "user_type": "professor",
        "needs_university": True,
        "profile_data": {
            "role": "Professor",
            "department": "Computer Science",
        }
    },
    {
        "email": "recruiter@test.com",
        "username": "recruiter_test",
        "password": "Test@1234",
        "first_name": "Recruiter",
        "last_name": "Testov",
        "user_type": "recruiter",
        "needs_university": False,
        "company_info": {
            "name": "TechCorp Solutions",
            "industry": "Technology",
            "size": "100-500",
            "website": "https://techcorp.test",
            "description": "Leading tech company for testing",
            "contact_email": "hr@techcorp.test",
        },
        "profile_data": {
            "role": "Corporate Recruiter",
        }
    },
    {
        "email": "unihost@centralasian.uz",
        "username": "unihost_test",
        "password": "Test@1234",
        "first_name": "UniHost",
        "last_name": "Testov",
        "user_type": "unihost",
        "needs_university": True,
        "profile_data": {
            "role": "University Event Host",
        }
    },
    {
        "email": "student@centralasian.uz",
        "username": "student_test",
        "password": "Test@1234",
        "first_name": "Student",
        "last_name": "Testov",
        "user_type": "student",
        "needs_university": True,
        "student_fields": {
            "year_of_study": "Junior",
            "gpa": "3.7",
            "major": "Computer Science",
        },
        "profile_data": {
            "role": "Student",
            "department": "Computer Science",
        }
    },
    {
        "email": "speaker@test.com",
        "username": "speaker_test",
        "password": "Test@1234",
        "first_name": "Speaker",
        "last_name": "Testov",
        "user_type": "user",
        "needs_university": False,
        "is_speaker": True,
        "speaker_info": {
            "title": "Tech Evangelist",
            "company": "InnovateTech",
            "bio": "Experienced speaker and technology evangelist. Passionate about sharing knowledge on software engineering, AI, and startup culture.",
            "linkedin_url": "https://linkedin.com/in/speakertestov",
        },
        "profile_data": {
            "role": "Speaker",
        }
    },
]


def seed_profiles():
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Test Profiles - Seed Script")
        print("=" * 60)

        # Get CAU university
        university = db.query(University).filter(
            University.domain == "centralasian.uz"
        ).first()

        if not university:
            print("\n[ERROR] Central Asian University not found! Run seed_cau first.")
            return

        print(f"\n[OK] Found university: {university.name} (ID: {university.id})")

        # Delete existing profiles with these emails
        emails = [p["email"] for p in PROFILES]
        usernames = [p["username"] for p in PROFILES]

        existing = db.query(User).filter(User.email.in_(emails)).all()
        if existing:
            print(f"\n[!] Deleting {len(existing)} existing profile(s)...")
            for u in existing:
                print(f"   [-] Deleting: {u.email} ({u.user_type})")
                db.delete(u)
            db.flush()

        # Also delete by username in case email was changed
        existing_by_username = db.query(User).filter(User.username.in_(usernames)).all()
        if existing_by_username:
            for u in existing_by_username:
                print(f"   [-] Deleting (by username): {u.username} ({u.user_type})")
                db.delete(u)
            db.flush()

        # Delete test company if exists
        existing_company = db.query(Company).filter(
            Company.name == "TechCorp Solutions"
        ).first()
        if existing_company:
            print(f"   [-] Deleting company: {existing_company.name}")
            db.delete(existing_company)
            db.flush()

        # Delete test speaker if exists
        existing_speaker = db.query(Speaker).filter(
            Speaker.email == "speaker@test.com"
        ).first()
        if existing_speaker:
            print(f"   [-] Deleting speaker record: {existing_speaker.name}")
            db.delete(existing_speaker)
            db.flush()

        # Create profiles
        print("\n[+] Creating profiles...")
        created = []

        for profile in PROFILES:
            company_id = None

            # Create company for recruiter
            if "company_info" in profile:
                company = Company(
                    id=uuid.uuid4(),
                    **profile["company_info"],
                    verification_status="verified",
                    verified_at=datetime.utcnow(),
                )
                db.add(company)
                db.flush()
                company_id = company.id
                print(f"   [+] Created company: {company.name}")

            user_id = uuid.uuid4()

            user = User(
                id=user_id,
                university_id=university.id if profile["needs_university"] else None,
                email=profile["email"],
                username=profile["username"],
                password_hash=get_password_hash(profile["password"]),
                first_name=profile["first_name"],
                last_name=profile["last_name"],
                name=f"{profile['first_name']} {profile['last_name']}",
                user_type=profile["user_type"],
                verification_status="verified",
                is_active=True,
                email_verified=True,
                profile_data=profile.get("profile_data", {}),
                company_id=company_id,
            )

            # Set student-specific fields
            if "student_fields" in profile:
                user.year_of_study = profile["student_fields"]["year_of_study"]
                user.gpa = profile["student_fields"]["gpa"]
                user.major = profile["student_fields"]["major"]

            db.add(user)
            db.flush()

            # Create linked Speaker record
            if profile.get("is_speaker"):
                speaker_info = profile["speaker_info"]
                speaker = Speaker(
                    id=uuid.uuid4(),
                    user_id=user_id,
                    name=f"{profile['first_name']} {profile['last_name']}",
                    email=profile["email"],
                    title=speaker_info.get("title"),
                    company=speaker_info.get("company"),
                    bio=speaker_info.get("bio"),
                    linkedin_url=speaker_info.get("linkedin_url"),
                    is_active=True,
                )
                db.add(speaker)
                print(f"   [+] Created speaker record: {speaker.name}")

            created.append(profile)
            print(f"   [OK] Created: {profile['email']} ({profile['user_type']})")

        db.commit()

        print("\n" + "=" * 60)
        print("[OK] All profiles created successfully!")
        print("=" * 60)
        print("\nCredentials:")
        print("-" * 60)
        for p in created:
            print(f"  {p['user_type'].upper()}")
            print(f"    Email:    {p['email']}")
            print(f"    Username: {p['username']}")
            print(f"    Password: {p['password']}")
            print()
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_profiles()
