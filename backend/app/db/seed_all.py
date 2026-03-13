"""
Master seed script - runs all seed scripts in order
Use this to set up a fresh database with all required data
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))


def seed_all():
    """Run all seed scripts in proper order"""
    print("=" * 60)
    print("Event Platform - Master Seed Script")
    print("=" * 60)
    print("\nThis will seed all required data for the platform.\n")

    # 1. Seed basic data (default university and test users)
    print("\n[1/6] Seeding basic data...")
    print("-" * 60)
    from app.db.seed import seed_database
    seed_database()

    # 2. Seed Central Asian University and Uni Admin
    print("\n[2/6] Seeding Central Asian University...")
    print("-" * 60)
    from app.db.seed_cau import seed_cau
    seed_cau()

    # 3. Seed additional universities (Webster, WIUT)
    print("\n[3/6] Seeding additional universities...")
    print("-" * 60)
    from app.db.seed_universities import seed_universities
    seed_universities()

    # 4. Seed Platform Super Admin
    print("\n[4/6] Seeding Platform Super Admin...")
    print("-" * 60)
    from app.db.seed_super_admin import seed_super_admin
    seed_super_admin()

    # 5. Seed tags
    print("\n[5/6] Seeding event tags...")
    print("-" * 60)
    from app.db.seed_tags import main as seed_tags_main
    seed_tags_main()

    # 6. Seed speakers
    print("\n[6/6] Seeding sample speakers...")
    print("-" * 60)
    from app.db.seed_speakers import seed_speakers
    seed_speakers()

    print("\n" + "=" * 60)
    print("[OK] All seeds completed successfully!")
    print("=" * 60)

    print("\n" + "=" * 60)
    print("CREDENTIALS SUMMARY")
    print("=" * 60)

    print("\n[SUPER ADMIN] Platform Super Admin:")
    print("   Email: superadmin@evnt.uz")
    print("   Password: Superadmin@1234")
    print("   Access: /superadmindashboard")

    print("\n[UNI ADMIN] Central Asian University:")
    print("   Email: admin@centralasian.uz")
    print("   Password: Admin@1234")

    print("\n[UNI ADMIN] Webster University:")
    print("   Email: admin@webster.edu")
    print("   Password: Admin@1234")

    print("\n[UNI ADMIN] Westminster International University in Tashkent:")
    print("   Email: admin@wiut.uz")
    print("   Password: Admin@1234")

    print("\n" + "=" * 60)


if __name__ == "__main__":
    seed_all()
