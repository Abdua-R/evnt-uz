"""
Seed script for all universities and their Uni Admin accounts
Creates Webster University, WIUT, and their admin accounts
(CAU is seeded separately in seed_cau.py)
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.university import University
from app.models.user import User
from app.core.security import get_password_hash
import uuid

# ==================== UNIVERSITY DEFINITIONS ====================
# All universities and their admin accounts
# Password is shared across all uni admins for development
UNI_ADMIN_PASSWORD = "Admin@1234"

UNIVERSITIES = [
    {
        "name": "Webster University",
        "domain": "webster.edu",
        "settings": {
            "branding": {
                "primary_color": "#003366",
                "secondary_color": "#336699",
            },
            "email_domains": ["webster.edu"],
            "require_email_verification": True,
        },
        "admin": {
            "email": "admin@webster.edu",
            "username": "webster_admin",
            "first_name": "Admin",
            "last_name": "Webster",
            "name": "Webster Admin",
        },
    },
    {
        "name": "Westminster International University in Tashkent",
        "domain": "wiut.uz",
        "settings": {
            "branding": {
                "primary_color": "#512888",
                "secondary_color": "#7B5EA7",
            },
            "email_domains": ["wiut.uz"],
            "require_email_verification": True,
        },
        "admin": {
            "email": "admin@wiut.uz",
            "username": "wiut_admin",
            "first_name": "Admin",
            "last_name": "WIUT",
            "name": "WIUT Admin",
        },
    },
]
# =================================================================


def seed_universities():
    """Seed universities and their admin accounts"""
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Universities - Seed Script")
        print("=" * 60)

        for uni_def in UNIVERSITIES:
            # Check if university already exists
            existing_uni = db.query(University).filter(
                University.domain == uni_def["domain"]
            ).first()

            if existing_uni:
                print(f"\n[!] {uni_def['name']} already exists (ID: {existing_uni.id})")
                university = existing_uni
            else:
                print(f"\n[+] Creating {uni_def['name']}...")
                university = University(
                    id=uuid.uuid4(),
                    name=uni_def["name"],
                    domain=uni_def["domain"],
                    settings=uni_def["settings"],
                )
                db.add(university)
                db.flush()
                print(f"   [OK] Created: {university.name}")
                print(f"   [EMAIL] Domain: @{university.domain}")

            # Check if admin already exists
            admin_def = uni_def["admin"]
            existing_admin = db.query(User).filter(User.email == admin_def["email"]).first()

            if existing_admin:
                print(f"   [!] Admin already exists: {existing_admin.email}")
                # Ensure correct settings
                updated = False
                if existing_admin.user_type != 'uni_admin':
                    existing_admin.user_type = 'uni_admin'
                    updated = True
                if existing_admin.university_id != university.id:
                    existing_admin.university_id = university.id
                    updated = True
                if existing_admin.verification_status != 'verified':
                    existing_admin.verification_status = 'verified'
                    updated = True
                if not existing_admin.is_active:
                    existing_admin.is_active = True
                    updated = True
                if not existing_admin.email_verified:
                    existing_admin.email_verified = True
                    updated = True
                if updated:
                    print(f"   [FIXED] Updated admin settings")
            else:
                print(f"   [+] Creating admin: {admin_def['email']}...")
                admin_user = User(
                    id=uuid.uuid4(),
                    university_id=university.id,
                    email=admin_def["email"],
                    username=admin_def["username"],
                    password_hash=get_password_hash(UNI_ADMIN_PASSWORD),
                    first_name=admin_def["first_name"],
                    last_name=admin_def["last_name"],
                    name=admin_def["name"],
                    user_type="uni_admin",
                    verification_status="verified",
                    is_active=True,
                    email_verified=True,
                    profile_data={
                        "role": "University Administrator",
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

        db.commit()

        print("\n" + "=" * 60)
        print("[OK] Universities seed completed!")
        print("=" * 60)
        print(f"\n[INFO] Uni Admin Password (all): {UNI_ADMIN_PASSWORD}")
        print("-" * 60)
        for uni_def in UNIVERSITIES:
            admin = uni_def["admin"]
            print(f"   {uni_def['name']}")
            print(f"      Email: {admin['email']}")
            print(f"      Username: {admin['username']}")
            print(f"      Domain: @{uni_def['domain']}")
            print()
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_universities()
