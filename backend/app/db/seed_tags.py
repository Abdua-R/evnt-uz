"""
Seed script for initial tags
"""
import re
from sqlalchemy.orm import Session
from app.db.base import SessionLocal, engine, Base
from app.models.tag import Tag, event_tags


# List of 100 professional tags for event platform
INITIAL_TAGS = [
    # Technology & IT (20)
    "artificial intelligence", "machine learning", "web development", "mobile development",
    "cloud computing", "cybersecurity", "blockchain", "data science", "devops", "iot",
    "software engineering", "frontend", "backend", "full stack", "api development",
    "python", "javascript", "react", "nodejs", "database",

    # Business & Entrepreneurship (15)
    "startup", "entrepreneurship", "business strategy", "marketing", "sales",
    "product management", "leadership", "finance", "investment", "venture capital",
    "growth hacking", "branding", "e-commerce", "digital marketing", "seo",

    # Event Types (15)
    "networking", "workshop", "conference", "seminar", "hackathon",
    "competition", "meetup", "webinar", "exhibition", "tournament",
    "bootcamp", "masterclass", "panel discussion", "pitch event", "demo day",

    # Education & Learning (10)
    "career", "learning", "training", "mentorship", "certification",
    "professional development", "skill building", "education", "research", "academic",

    # Creative & Design (10)
    "design", "ux ui", "graphic design", "creative", "photography",
    "video production", "animation", "game development", "art", "music",

    # Industry Specific (15)
    "fintech", "healthtech", "edtech", "agritech", "cleantech",
    "real estate", "manufacturing", "retail", "logistics", "travel",
    "media", "entertainment", "sports", "hospitality", "legal",

    # Soft Skills & Personal (10)
    "public speaking", "communication", "team building", "productivity", "time management",
    "mindfulness", "wellness", "networking skills", "negotiation", "problem solving",

    # Format & Accessibility (5)
    "virtual", "hybrid", "in-person", "free", "paid"
]


def create_slug(name: str) -> str:
    """Create URL-friendly slug from tag name"""
    slug = name.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[\s_]+', '-', slug)
    slug = re.sub(r'-+', '-', slug)
    return slug


def seed_tags(db: Session):
    """Seed initial tags into the database"""
    created_count = 0
    existing_count = 0

    for tag_name in INITIAL_TAGS:
        name = tag_name.lower().strip()
        slug = create_slug(name)

        # Check if tag already exists
        existing = db.query(Tag).filter(
            (Tag.name == name) | (Tag.slug == slug)
        ).first()

        if existing:
            existing_count += 1
            continue

        # Create new tag
        new_tag = Tag(
            name=name,
            slug=slug,
            usage_count=0
        )
        db.add(new_tag)
        created_count += 1

    db.commit()
    print(f"Tags seeded: {created_count} created, {existing_count} already existed")
    return created_count, existing_count


def create_tags_table():
    """Create tags and event_tags tables if they don't exist"""
    # Import Tag model to ensure it's registered
    from app.models.tag import Tag, event_tags

    # Create tables
    Tag.__table__.create(engine, checkfirst=True)
    event_tags.create(engine, checkfirst=True)
    print("Tags tables created/verified")


def main():
    """Main function to create tables and seed tags"""
    print("Creating tags tables...")
    create_tags_table()

    print("Seeding initial tags...")
    db = SessionLocal()
    try:
        seed_tags(db)
    finally:
        db.close()

    print("Done!")


if __name__ == "__main__":
    main()
