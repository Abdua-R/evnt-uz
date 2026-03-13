"""
Database seed script for testing
Creates test university and users
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal, engine
from app.models.university import University
from app.models.user import User, UserRole
from app.core.security import get_password_hash
import uuid


def seed_database():
    """Seed database with test data"""
    db: Session = SessionLocal()

    try:
        print("🌱 Starting database seed...")

        # Check if data already exists
        existing_university = db.query(University).first()
        if existing_university:
            print("⚠️  Data already exists. Skipping seed.")
            print(f"   Found university: {existing_university.name}")
            existing_users = db.query(User).count()
            print(f"   Found {existing_users} users")
            return

        # Create default university
        print("\n📚 Creating default university...")
        university = University(
            id=uuid.uuid4(),
            name="Default University",
            domain="default.edu",
            settings={}
        )
        db.add(university)
        db.flush()  # Get the ID
        print(f"   ✅ Created: {university.name} (ID: {university.id})")

        # Create test users
        print("\n👥 Creating test users...")

        test_users = [
            {
                "email": "student@test.com",
                "password": "Test123",
                "name": "Test Student",
                "role": UserRole.STUDENT
            },
            {
                "email": "professor@test.com",
                "password": "Test123",
                "name": "Test Professor",
                "role": UserRole.PROFESSOR
            },
            {
                "email": "organizer@test.com",
                "password": "Test123",
                "name": "Test Organizer",
                "role": UserRole.ORGANIZER
            }
        ]

        for user_data in test_users:
            user = User(
                id=uuid.uuid4(),
                university_id=university.id,
                email=user_data["email"],
                password_hash=get_password_hash(user_data["password"]),
                name=user_data["name"],
                role=user_data["role"],
                is_active=True
            )
            db.add(user)
            print(f"   ✅ Created: {user.email} ({user.role.value})")

        # Commit all changes
        db.commit()

        print("\n" + "="*60)
        print("✅ Database seeded successfully!")
        print("="*60)
        print("\n📝 Test Credentials:")
        print("-" * 60)
        for user_data in test_users:
            print(f"   Email: {user_data['email']}")
            print(f"   Password: {user_data['password']}")
            print(f"   Role: {user_data['role'].value}")
            print()
        print("="*60)

    except Exception as e:
        print(f"\n❌ Error seeding database: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("="*60)
    print("Event Aggregator - Database Seed Script")
    print("="*60)
    seed_database()
