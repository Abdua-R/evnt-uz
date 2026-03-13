"""
Seed script for Platform Super Admin account
This creates a hardcoded super admin that any developer can use
Run this script to ensure all developers have access to the same super admin credentials
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.user import User
from app.core.security import get_password_hash
import uuid

# ==================== STANDARD SUPER ADMIN CREDENTIALS ====================
# These credentials are used across all environments for development
# All developers will use these same credentials to access the super admin portal
SUPER_ADMIN_EMAIL = "superadmin@evnt.uz"
SUPER_ADMIN_USERNAME = "superadmin"
SUPER_ADMIN_PASSWORD = "Superadmin@1234"
# ==========================================================================


def seed_super_admin(force_update: bool = False):
    """
    Seed Platform Super Admin account

    Args:
        force_update: If True, will update existing super admin to use standard credentials
    """
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Platform Super Admin - Seed Script")
        print("=" * 60)

        # Check if standard super admin already exists
        standard_admin = db.query(User).filter(User.email == SUPER_ADMIN_EMAIL).first()

        if standard_admin:
            print(f"\n[OK] Standard Super Admin already exists!")
            print(f"    Email: {standard_admin.email}")
            print(f"    Username: {standard_admin.username}")

            # Ensure settings are correct
            updated = False
            if standard_admin.user_type != 'super_admin':
                standard_admin.user_type = 'super_admin'
                updated = True
            if standard_admin.verification_status != 'verified':
                standard_admin.verification_status = 'verified'
                updated = True
            if not standard_admin.is_active:
                standard_admin.is_active = True
                updated = True
            if not standard_admin.email_verified:
                standard_admin.email_verified = True
                updated = True

            if updated:
                db.commit()
                print(f"    [FIXED] Updated super admin settings")

        else:
            # Check if there's an existing super admin with different credentials
            existing_super_admin = db.query(User).filter(User.user_type == 'super_admin').first()
            existing_by_username = db.query(User).filter(User.username == SUPER_ADMIN_USERNAME).first()

            if existing_super_admin and not force_update:
                print(f"\n[!] Found existing super admin with different credentials:")
                print(f"    Email: {existing_super_admin.email}")
                print(f"    Username: {existing_super_admin.username}")
                print(f"\n[INFO] Updating to standard credentials...")

                # Update to standard credentials
                existing_super_admin.email = SUPER_ADMIN_EMAIL
                existing_super_admin.username = SUPER_ADMIN_USERNAME
                existing_super_admin.password_hash = get_password_hash(SUPER_ADMIN_PASSWORD)
                existing_super_admin.first_name = "Super"
                existing_super_admin.last_name = "Admin"
                existing_super_admin.name = "Platform Super Admin"
                existing_super_admin.verification_status = 'verified'
                existing_super_admin.is_active = True
                existing_super_admin.email_verified = True
                db.commit()

                print(f"    [OK] Updated to standard credentials")

            elif existing_by_username and not force_update:
                print(f"\n[!] Found user with username '{SUPER_ADMIN_USERNAME}' but not super_admin type:")
                print(f"    Email: {existing_by_username.email}")
                print(f"    User type: {existing_by_username.user_type}")
                print(f"\n[INFO] Converting to super admin with standard credentials...")

                # Convert to super admin
                existing_by_username.email = SUPER_ADMIN_EMAIL
                existing_by_username.password_hash = get_password_hash(SUPER_ADMIN_PASSWORD)
                existing_by_username.first_name = "Super"
                existing_by_username.last_name = "Admin"
                existing_by_username.name = "Platform Super Admin"
                existing_by_username.user_type = 'super_admin'
                existing_by_username.verification_status = 'verified'
                existing_by_username.is_active = True
                existing_by_username.email_verified = True
                existing_by_username.university_id = None
                db.commit()

                print(f"    [OK] Converted to super admin with standard credentials")

            else:
                # Create new super admin
                print("\n[+] Creating Platform Super Admin...")

                super_admin = User(
                    id=uuid.uuid4(),
                    university_id=None,  # Super admin is not tied to any university
                    email=SUPER_ADMIN_EMAIL,
                    username=SUPER_ADMIN_USERNAME,
                    password_hash=get_password_hash(SUPER_ADMIN_PASSWORD),
                    first_name="Super",
                    last_name="Admin",
                    name="Platform Super Admin",
                    user_type="super_admin",
                    verification_status="verified",
                    is_active=True,
                    email_verified=True,
                    profile_data={
                        "role": "Platform Super Administrator",
                        "department": "Platform Operations",
                        "permissions": [
                            "manage_all_users",
                            "manage_universities",
                            "manage_uni_admins",
                            "verify_hosts",
                            "verify_students",
                            "view_platform_analytics",
                            "configure_platform_settings",
                            "delete_users",
                            "change_user_types",
                        ]
                    }
                )
                db.add(super_admin)
                db.commit()

                print(f"   [OK] Created: {super_admin.email}")
                print(f"   [KEY] Username: {super_admin.username}")
                print(f"   [ADMIN] Type: {super_admin.user_type}")

        print("\n" + "=" * 60)
        print("[OK] Super Admin seed completed successfully!")
        print("=" * 60)
        print("\n[INFO] Platform Super Admin Credentials:")
        print("-" * 60)
        print(f"   Email: {SUPER_ADMIN_EMAIL}")
        print(f"   Username: {SUPER_ADMIN_USERNAME}")
        print(f"   Password: {SUPER_ADMIN_PASSWORD}")
        print(f"   Role: super_admin")
        print("-" * 60)
        print("\n[INFO] Super Admin Capabilities:")
        print("   - View platform-wide statistics")
        print("   - Manage all users (approve/reject/delete)")
        print("   - View and manage all universities")
        print("   - Assign uni_admins to universities")
        print("   - Change user types")
        print("   - Activate/deactivate user accounts")
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_super_admin()
