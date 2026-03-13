"""
Event seed script
Creates test events for development and testing
"""
import sys
from pathlib import Path
from datetime import datetime, timedelta
import random

# Add parent directory to path
sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.event import Event, EventStatus
from app.models.user import User
from app.models.university import University
import uuid


# Event data templates
EVENT_TEMPLATES = [
    {
        "title": "Tech Innovation Summit 2025",
        "description": "Join us for the biggest tech conference of the year! Featuring keynote speakers from leading tech companies, networking opportunities, and hands-on workshops covering AI, blockchain, and cloud computing. Perfect for developers, entrepreneurs, and tech enthusiasts.",
        "location": "San Francisco Convention Center, CA",
        "image_url": "https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800",
    },
    {
        "title": "Spring Music Festival",
        "description": "Experience an unforgettable evening of live music featuring local and international artists. From indie rock to electronic beats, this festival celebrates diverse musical talents. Food trucks, art installations, and more!",
        "location": "Central Park Amphitheater, NY",
        "image_url": "https://images.unsplash.com/photo-1459749411175-04bf5292ceea?w=800",
    },
    {
        "title": "Career Fair: Future Opportunities",
        "description": "Connect with top employers actively recruiting for internships and full-time positions. Bring your resume, dress professionally, and be ready to make lasting impressions. Companies from finance, tech, healthcare, and more.",
        "location": "University Student Center, Building A",
        "image_url": "https://images.unsplash.com/photo-1511578314322-379afb476865?w=800",
    },
    {
        "title": "AI & Machine Learning Workshop",
        "description": "Deep dive into practical applications of machine learning and AI. This hands-on workshop covers neural networks, natural language processing, and computer vision. Laptops required. Beginners welcome!",
        "location": "Engineering Building, Room 301",
        "image_url": "https://images.unsplash.com/photo-1555255707-c07966088b7b?w=800",
    },
    {
        "title": "Community Food Drive",
        "description": "Help us give back to the community! Volunteer to collect, sort, and distribute food to families in need. No experience necessary - just bring your enthusiasm and willingness to help. Community service hours available.",
        "location": "Community Center, 123 Main St",
        "image_url": "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=800",
    },
    {
        "title": "Startup Pitch Competition",
        "description": "Watch aspiring entrepreneurs pitch their innovative ideas to a panel of venture capitalists and industry experts. Network with founders, investors, and fellow innovators. $50K prize for the winning team!",
        "location": "Innovation Hub, Downtown",
        "image_url": "https://images.unsplash.com/photo-1556761175-4b46a572b786?w=800",
    },
    {
        "title": "Photography Walk: Urban Landscapes",
        "description": "Join fellow photography enthusiasts for a guided walk through the city's most photogenic locations. Learn composition techniques, lighting tricks, and post-processing tips. All skill levels welcome. Bring your camera or smartphone!",
        "location": "Meet at City Hall Plaza",
        "image_url": "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?w=800",
    },
    {
        "title": "Wellness Week: Yoga & Meditation",
        "description": "Destress and recharge with daily yoga and meditation sessions. Perfect for beginners and experienced practitioners alike. Learn breathing techniques, mindfulness practices, and gentle stretching exercises. Mats provided!",
        "location": "Wellness Center, Yoga Studio",
        "image_url": "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800",
    },
    {
        "title": "Hackathon: Code for Good",
        "description": "24-hour hackathon focused on building solutions for social impact. Form teams, brainstorm ideas, and create prototypes that address real-world challenges. Prizes, free food, and swag for all participants!",
        "location": "Computer Science Building, Labs 1-5",
        "image_url": "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800",
    },
    {
        "title": "International Food Festival",
        "description": "Taste authentic cuisines from around the world! Over 30 food vendors featuring dishes from Asia, Europe, Africa, and the Americas. Live cultural performances, cooking demonstrations, and family-friendly activities.",
        "location": "Festival Grounds, Riverside Park",
        "image_url": "https://images.unsplash.com/photo-1555939594-58d7cb561ad1?w=800",
    },
    {
        "title": "Guest Lecture: Climate Change Action",
        "description": "Renowned environmental scientist Dr. Maria Santos discusses the latest research on climate change and actionable steps we can take. Q&A session to follow. Open to all students and community members.",
        "location": "Auditorium Hall, Main Campus",
        "image_url": "https://images.unsplash.com/photo-1497436072909-60f360e1d4b1?w=800",
    },
    {
        "title": "Game Night: Board Games & Pizza",
        "description": "Unwind with classic and modern board games! From strategy games to party games, we have something for everyone. Free pizza, snacks, and drinks provided. Make new friends and have fun!",
        "location": "Student Lounge, Building B",
        "image_url": "https://images.unsplash.com/photo-1606167668584-78701c57f13d?w=800",
    },
    {
        "title": "Art Exhibition: Student Showcase",
        "description": "Celebrating creativity! View stunning artworks by talented student artists including paintings, sculptures, photography, and digital art. Meet the artists, enjoy refreshments, and support local talent.",
        "location": "University Art Gallery",
        "image_url": "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=800",
    },
    {
        "title": "5K Charity Run for Education",
        "description": "Run or walk to support educational programs for underprivileged children. All fitness levels welcome! Registration includes race bib, t-shirt, and post-race refreshments. Every step makes a difference!",
        "location": "Starting at University Stadium",
        "image_url": "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=800",
    },
    {
        "title": "Business Networking Mixer",
        "description": "Expand your professional network! Connect with alumni, local business leaders, and fellow students over appetizers and drinks. Practice your elevator pitch, exchange contacts, and explore career opportunities.",
        "location": "Grand Hotel, Ballroom C",
        "image_url": "https://images.unsplash.com/photo-1511795409834-ef04bbd61622?w=800",
    },
    {
        "title": "Film Screening: Documentary Series",
        "description": "Award-winning documentary about innovation and entrepreneurship. Followed by panel discussion with filmmakers and featured entrepreneurs. Free popcorn and refreshments!",
        "location": "Cinema Hall, Arts Building",
        "image_url": "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=800",
    },
    {
        "title": "Mental Health Awareness Week",
        "description": "Break the stigma and prioritize your mental health. Week-long series of workshops, support groups, and guest speakers covering stress management, anxiety, depression, and self-care strategies. Confidential resources available.",
        "location": "Health & Counseling Center",
        "image_url": "https://images.unsplash.com/photo-1527689368864-3a821dbccc34?w=800",
    },
    {
        "title": "Coding Bootcamp: Python for Beginners",
        "description": "Learn Python programming from scratch! This intensive 3-day bootcamp covers fundamentals, data structures, and practical projects. No prior coding experience required. Laptops required, course materials provided.",
        "location": "Computer Lab, Tech Center",
        "image_url": "https://images.unsplash.com/photo-1515879218367-8466d910aaa4?w=800",
    },
    {
        "title": "Jazz Night: Live Performance",
        "description": "Smooth jazz melodies in an intimate setting. Featuring the University Jazz Ensemble and special guest performers. Enjoy great music, craft cocktails, and sophisticated ambiance. 21+ event.",
        "location": "Jazz Lounge, Downtown District",
        "image_url": "https://images.unsplash.com/photo-1415201364774-f6f0bb35f28f?w=800",
    },
    {
        "title": "Sustainability Fair: Go Green",
        "description": "Discover eco-friendly products, learn about sustainable living practices, and connect with environmental organizations. Workshops on composting, recycling, renewable energy, and zero-waste lifestyle. Plant giveaways!",
        "location": "Campus Green, Outdoor Area",
        "image_url": "https://images.unsplash.com/photo-1542601906990-b4d3fb778b09?w=800",
    },
]


def generate_event_date(days_offset: int) -> datetime:
    """Generate event date relative to today"""
    base_date = datetime.now() + timedelta(days=days_offset)
    # Set to a reasonable time (usually evenings or afternoons)
    hour = random.choice([14, 15, 16, 17, 18, 19, 20])
    return base_date.replace(hour=hour, minute=0, second=0, microsecond=0)


def seed_events():
    """Seed database with test events"""
    db: Session = SessionLocal()

    try:
        print("🎉 Starting event seed...")

        # Check if events already exist
        existing_events = db.query(Event).count()
        if existing_events > 0:
            print(f"⚠️  {existing_events} events already exist.")
            user_input = input("Do you want to add more events anyway? (y/n): ")
            if user_input.lower() != 'y':
                print("❌ Skipping seed.")
                return

        # Get university and users
        university = db.query(University).first()
        if not university:
            print("❌ No university found. Please run main seed script first.")
            return

        users = db.query(User).all()
        if not users:
            print("❌ No users found. Please run main seed script first.")
            return

        print(f"✅ Found university: {university.name}")
        print(f"✅ Found {len(users)} users")

        # Create events with diverse dates
        print("\n📅 Creating events...")

        # Mix of dates:
        # - 3 past events (already happened)
        # - 12 upcoming events (near future)
        # - 5 future events (further out)

        date_offsets = (
            [-7, -3, -1] +  # Past events
            list(range(1, 13)) +  # Next 12 days
            [15, 20, 25, 30, 45]  # Future events
        )

        created_count = 0
        for i, template in enumerate(EVENT_TEMPLATES):
            if i >= len(date_offsets):
                break

            # Randomly assign to a user (creator)
            creator = random.choice(users)

            event = Event(
                id=uuid.uuid4(),
                university_id=university.id,
                creator_id=creator.id,
                title=template["title"],
                description=template["description"],
                location=template["location"],
                image_url=template["image_url"],
                date_time=generate_event_date(date_offsets[i]),
                capacity=random.choice([None, 50, 100, 200, 500]),  # Some events have capacity limits
                is_public=True,  # All events public for MVP
                status=EventStatus.PUBLISHED
            )

            db.add(event)
            created_count += 1

            # Show event details
            status_emoji = "📅" if event.date_time > datetime.now() else "✅"
            print(f"   {status_emoji} {event.title}")
            print(f"      Date: {event.date_time.strftime('%Y-%m-%d %H:%M')}")
            print(f"      Creator: {creator.name}")
            print()

        # Commit all changes
        db.commit()

        print("=" * 60)
        print(f"✅ Successfully created {created_count} events!")
        print("=" * 60)
        print("\n📊 Event Summary:")
        print(f"   Total events in DB: {db.query(Event).count()}")

        past_count = db.query(Event).filter(Event.date_time < datetime.now()).count()
        upcoming_count = db.query(Event).filter(Event.date_time >= datetime.now()).count()

        print(f"   Past events: {past_count}")
        print(f"   Upcoming events: {upcoming_count}")
        print("=" * 60)

    except Exception as e:
        print(f"\n❌ Error seeding events: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    print("=" * 60)
    print("Event Aggregator - Event Seed Script")
    print("=" * 60)
    seed_events()
