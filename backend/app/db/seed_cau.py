"""
Seed script for Central Asian University and Uni Admin account
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.university import University
from app.models.user import User
from app.models.speaker import Speaker
from app.core.security import get_password_hash
import uuid


def seed_cau():
    """Seed Central Asian University and Uni Admin account"""
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Central Asian University - Seed Script")
        print("=" * 60)

        # Check if CAU already exists
        existing_cau = db.query(University).filter(
            University.domain == "centralasian.uz"
        ).first()

        if existing_cau:
            print(f"\n[!] CAU already exists: {existing_cau.name} (ID: {existing_cau.id})")
            university = existing_cau
        else:
            # Create Central Asian University
            print("\n[+] Creating Central Asian University...")
            university = University(
                id=uuid.uuid4(),
                name="Central Asian University",
                domain="centralasian.uz",
                settings={
                    "branding": {
                        "primary_color": "#1E40AF",
                        "secondary_color": "#3B82F6",
                    },
                    "email_domains": ["centralasian.uz"],
                    "require_email_verification": True,
                }
            )
            db.add(university)
            db.flush()
            print(f"   [OK] Created: {university.name}")
            print(f"   [EMAIL] Domain: @{university.domain}")
            print(f"   [ID] ID: {university.id}")

        # Check if admin already exists
        admin_email = "admin@centralasian.uz"
        existing_admin = db.query(User).filter(User.email == admin_email).first()

        if existing_admin:
            print(f"\n[!] Admin already exists: {existing_admin.email}")
            print(f"   User type: {existing_admin.user_type}")
        else:
            # Create Uni Super Admin
            print("\n[+] Creating Uni Super Admin...")
            admin_password = "Admin@1234"

            admin_user = User(
                id=uuid.uuid4(),
                university_id=university.id,
                email=admin_email,
                username="cau_admin",
                password_hash=get_password_hash(admin_password),
                first_name="Admin",
                last_name="CAU",
                name="CAU Admin",
                user_type="uni_admin",  # Special type for university admin
                verification_status="verified",  # Admin is auto-verified
                is_active=True,
                email_verified=True,  # Admin accounts skip email verification
                profile_data={
                    "role": "University Super Administrator",
                    "department": "Administration",
                    "permissions": [
                        "manage_users",
                        "verify_students",
                        "approve_hosts",
                        "manage_events",
                        "view_analytics",
                        "configure_settings",
                    ]
                }
            )
            db.add(admin_user)
            print(f"   [OK] Created: {admin_user.email}")
            print(f"   [KEY] Username: {admin_user.username}")
            print(f"   [ADMIN] Type: {admin_user.user_type}")

        # Seed test speakers
        existing_speakers = db.query(Speaker).count()
        if existing_speakers < 10:
            print("\n[+] Creating 10 test speakers...")
            test_speakers = [
                {"name": "Dr. Alisher Karimov", "email": "alisher.karimov@centralasian.uz", "title": "Professor of Computer Science", "company": "Central Asian University", "bio": "Expert in AI and machine learning with 15 years of research experience."},
                {"name": "Nodira Sultanova", "email": "nodira.s@techcorp.uz", "title": "CTO", "company": "TechCorp Uzbekistan", "bio": "Leading technology innovation in Central Asia."},
                {"name": "James Mitchell", "email": "j.mitchell@stanford.edu", "title": "Research Fellow", "company": "Stanford University", "bio": "Specialist in distributed systems and cloud computing."},
                {"name": "Malika Usmanova", "email": "malika.u@designstudio.uz", "title": "Creative Director", "company": "Design Studio Tashkent", "bio": "Award-winning designer with a passion for UX/UI."},
                {"name": "Dr. Rustam Abdullaev", "email": "rustam.a@meduni.uz", "title": "Head of Research", "company": "Medical University of Tashkent", "bio": "Pioneering biomedical research in the region."},
                {"name": "Sarah Chen", "email": "sarah.chen@globevc.com", "title": "Managing Partner", "company": "Globe Ventures Capital", "bio": "Investor focused on Central Asian tech startups."},
                {"name": "Bobur Toshmatov", "email": "bobur.t@startuplab.uz", "title": "Founder & CEO", "company": "StartupLab Tashkent", "bio": "Serial entrepreneur and startup ecosystem builder."},
                {"name": "Dr. Elena Petrova", "email": "elena.p@mathresearch.org", "title": "Professor of Mathematics", "company": "International Math Research Institute", "bio": "Fields Medal nominee, expert in algebraic topology."},
                {"name": "Kamol Yusupov", "email": "kamol.y@sportacademy.uz", "title": "Director of Sports Science", "company": "National Sports Academy", "bio": "Former Olympic athlete turned sports science researcher."},
                {"name": "Aziza Rahimova", "email": "aziza.r@greentech.uz", "title": "Environmental Scientist", "company": "GreenTech Solutions", "bio": "Advocating sustainable technology in Central Asia."},
            ]
            added = 0
            for sp in test_speakers:
                exists = db.query(Speaker).filter(Speaker.email == sp["email"]).first()
                if not exists:
                    db.add(Speaker(
                        id=uuid.uuid4(),
                        name=sp["name"],
                        email=sp["email"],
                        title=sp["title"],
                        company=sp["company"],
                        bio=sp["bio"],
                        is_active=True,
                    ))
                    added += 1
            print(f"   [OK] Added {added} new test speakers")
        else:
            print(f"\n[!] Speakers already exist ({existing_speakers}), skipping")

        # Commit all changes
        db.commit()

        print("\n" + "=" * 60)
        print("[OK] Seed completed successfully!")
        print("=" * 60)
        print("\n[INFO] Uni Admin Credentials:")
        print("-" * 60)
        print(f"   University: Central Asian University")
        print(f"   Email: admin@centralasian.uz")
        print(f"   Username: cau_admin")
        print(f"   Password: Admin@1234")
        print(f"   Role: uni_admin")
        print("-" * 60)
        print("\n[INFO] Email Domain: @centralasian.uz")
        print("   Students/hosts with @centralasian.uz emails can be verified by this admin")
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_cau()
