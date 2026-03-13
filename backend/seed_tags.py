"""
Seed script for populating initial tags in the database.
Run this after running migrations: python seed_tags.py
"""
import sys
import os

# Add the parent directory to the path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.db.base import SessionLocal
from app.models.tag import Tag

# 100 professional event tags (with readable names)
DEFAULT_TAGS = [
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
    "virtual", "hybrid", "in-person", "free", "paid",
]


def create_slug(name: str) -> str:
    """Create URL-friendly slug from tag name"""
    import re
    slug = name.lower().strip()
    slug = re.sub(r'[^\w\s-]', '', slug)
    slug = re.sub(r'[\s_]+', '-', slug)
    slug = re.sub(r'-+', '-', slug)
    return slug


def seed_tags():
    """Seed the database with default tags"""
    db = SessionLocal()

    try:
        added_count = 0
        skipped_count = 0

        for tag_name in DEFAULT_TAGS:
            name = tag_name.lower().strip()
            slug = create_slug(name)

            # Check if tag already exists
            existing = db.query(Tag).filter(
                (Tag.name == name) | (Tag.slug == slug)
            ).first()

            if existing:
                skipped_count += 1
                continue

            # Create new tag
            new_tag = Tag(
                name=name,
                slug=slug,
                usage_count=0
            )
            db.add(new_tag)
            added_count += 1

        db.commit()
        print(f"[OK] Seeding complete!")
        print(f"  - Added: {added_count} tags")
        print(f"  - Skipped (already exist): {skipped_count} tags")
        print(f"  - Total in database: {db.query(Tag).count()} tags")

    except Exception as e:
        db.rollback()
        print(f"[ERROR] Error seeding tags: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("Seeding 100 professional event tags...")
    seed_tags()
