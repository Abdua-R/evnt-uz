"""
Seed script for sample speakers
Creates sample speakers that can be added to events
"""
import sys
from pathlib import Path

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.speaker import Speaker
import uuid


# Sample speakers data
SAMPLE_SPEAKERS = [
    {
        "name": "Dr. Sarah Chen",
        "email": "sarah.chen@techtalks.com",
        "title": "AI Research Director",
        "company": "TechTalks Institute",
        "bio": "Dr. Sarah Chen is a leading expert in artificial intelligence and machine learning. She has published over 50 papers and holds 12 patents in AI technologies. She frequently speaks at international conferences on the future of AI.",
        "linkedin_url": "https://linkedin.com/in/sarahchen",
        "twitter_url": "https://twitter.com/drsarahchen"
    },
    {
        "name": "Michael Johnson",
        "email": "m.johnson@startupguru.io",
        "title": "Founder & CEO",
        "company": "StartupGuru",
        "bio": "Serial entrepreneur with 3 successful exits. Michael has founded 5 tech startups and raised over $100M in venture capital. He now mentors young entrepreneurs and speaks about startup scaling strategies.",
        "linkedin_url": "https://linkedin.com/in/mjohnson",
        "website_url": "https://startupguru.io"
    },
    {
        "name": "Prof. Elena Rodriguez",
        "email": "e.rodriguez@university.edu",
        "title": "Professor of Computer Science",
        "company": "Stanford University",
        "bio": "Professor Rodriguez specializes in distributed systems and blockchain technology. She has been teaching for 15 years and is known for making complex topics accessible to all audiences.",
        "linkedin_url": "https://linkedin.com/in/profrodriguez"
    },
    {
        "name": "James Park",
        "email": "james@designstudio.co",
        "title": "Creative Director",
        "company": "Design Studio Co.",
        "bio": "Award-winning designer with experience at Apple and Google. James leads workshops on UX/UI design and has helped over 100 startups create beautiful, user-friendly products.",
        "linkedin_url": "https://linkedin.com/in/jamespark",
        "twitter_url": "https://twitter.com/jamesdesigns",
        "website_url": "https://jamespark.design"
    },
    {
        "name": "Aisha Patel",
        "email": "aisha@fintech.io",
        "title": "VP of Engineering",
        "company": "FinTech Solutions",
        "bio": "Aisha leads a team of 50+ engineers building the next generation of financial technology. She's passionate about diversity in tech and regularly speaks about building inclusive engineering teams.",
        "linkedin_url": "https://linkedin.com/in/aishapatel"
    },
    {
        "name": "David Kim",
        "email": "david.kim@cloudtech.com",
        "title": "Cloud Solutions Architect",
        "company": "CloudTech",
        "bio": "AWS certified solutions architect with 10+ years of experience in cloud infrastructure. David helps companies migrate to the cloud and optimize their infrastructure costs.",
        "linkedin_url": "https://linkedin.com/in/davidkimcloud"
    },
    {
        "name": "Dr. Fatima Al-Hassan",
        "email": "f.alhassan@healthtech.org",
        "title": "Chief Medical Officer",
        "company": "HealthTech Innovations",
        "bio": "Physician turned tech entrepreneur. Dr. Al-Hassan bridges the gap between healthcare and technology, speaking about digital health transformation and telemedicine.",
        "linkedin_url": "https://linkedin.com/in/drfatima",
        "twitter_url": "https://twitter.com/drfatimah"
    },
    {
        "name": "Robert Williams",
        "email": "r.williams@cybersec.io",
        "title": "Chief Security Officer",
        "company": "CyberSec Inc.",
        "bio": "Former FBI cybersecurity consultant. Robert now helps companies protect their digital assets and speaks about emerging cyber threats and security best practices.",
        "linkedin_url": "https://linkedin.com/in/rwilliamscyber"
    },
    {
        "name": "Lisa Chang",
        "email": "lisa@datadriven.ai",
        "title": "Data Science Lead",
        "company": "DataDriven AI",
        "bio": "Lisa has built data science teams at multiple Fortune 500 companies. She specializes in making data accessible to non-technical stakeholders and speaks about data-driven decision making.",
        "linkedin_url": "https://linkedin.com/in/lisachang",
        "website_url": "https://lisachang.io"
    },
    {
        "name": "Ahmed Hassan",
        "email": "ahmed@gamedev.studio",
        "title": "Game Development Lead",
        "company": "GameDev Studio",
        "bio": "Lead developer on multiple AAA game titles. Ahmed shares insights about game development, interactive storytelling, and the future of gaming at conferences worldwide.",
        "linkedin_url": "https://linkedin.com/in/ahmedgamedev",
        "twitter_url": "https://twitter.com/ahmedgames"
    }
]


def seed_speakers():
    """Seed sample speakers into the database"""
    db: Session = SessionLocal()

    try:
        print("=" * 60)
        print("Sample Speakers - Seed Script")
        print("=" * 60)

        created_count = 0
        existing_count = 0

        for speaker_data in SAMPLE_SPEAKERS:
            # Check if speaker already exists
            existing = db.query(Speaker).filter(
                Speaker.email == speaker_data["email"]
            ).first()

            if existing:
                existing_count += 1
                print(f"[!] Speaker already exists: {speaker_data['name']}")
                continue

            # Create speaker
            speaker = Speaker(
                id=uuid.uuid4(),
                name=speaker_data["name"],
                email=speaker_data["email"],
                title=speaker_data.get("title"),
                company=speaker_data.get("company"),
                bio=speaker_data.get("bio"),
                linkedin_url=speaker_data.get("linkedin_url"),
                twitter_url=speaker_data.get("twitter_url"),
                website_url=speaker_data.get("website_url"),
                is_active=True
            )
            db.add(speaker)
            created_count += 1
            print(f"[+] Created speaker: {speaker.name} ({speaker.company})")

        db.commit()

        print("\n" + "=" * 60)
        print(f"[OK] Speakers seed completed!")
        print(f"     Created: {created_count}")
        print(f"     Already existed: {existing_count}")
        print("=" * 60)

    except Exception as e:
        print(f"\n[ERROR] Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_speakers()
