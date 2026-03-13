"""
Rich test event seed for filtering, searching, and browsing.
Creates 30+ events across all categories, with tags, prices, competitions, etc.
"""
import sys
from pathlib import Path
from datetime import datetime, timedelta
from decimal import Decimal
import random
import uuid

sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.event import Event, EventStatus, EventCategory
from app.models.user import User
from app.models.university import University
from app.models.tag import Tag

EVENTS = [
    # ── TECHNOLOGY ──────────────────────────────────────────
    {
        "title": "Web3 & Blockchain Bootcamp",
        "description": "Three-day intensive bootcamp covering Solidity smart contracts, DeFi protocols, and NFT development. Build and deploy your own dApp on Ethereum testnet by the end of day 3. Laptops required.",
        "location": "Tech Hub, Room 205",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["blockchain", "web development", "bootcamp"],
        "days_offset": 3,
        "duration_minutes": 480,
        "capacity": 40,
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1639762681485-074b7f938ba0?w=800",
    },
    {
        "title": "Flutter Mobile App Workshop",
        "description": "Build a full-featured mobile app from scratch using Flutter and Dart. We'll cover state management, API integration, and deploying to both iOS and Android. Perfect for beginners transitioning to mobile dev.",
        "location": "Computer Lab B, 3rd Floor",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["mobile development", "frontend", "workshop"],
        "days_offset": 5,
        "duration_minutes": 300,
        "capacity": 30,
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1512941937669-90a1b58e7e9c?w=800",
    },
    {
        "title": "DevOps & CI/CD Pipeline Masterclass",
        "description": "Learn Docker, Kubernetes, GitHub Actions, and cloud deployment on AWS. Hands-on labs with real-world scenarios. By the end you'll have a production-grade CI/CD pipeline running.",
        "location": "Engineering Building, Lab 401",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["devops", "cloud computing", "masterclass"],
        "days_offset": 8,
        "duration_minutes": 360,
        "capacity": 25,
        "entry_type": "paid",
        "entry_price": Decimal("15.00"),
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1667372393119-3d4c48d07fc9?w=800",
    },
    {
        "title": "Cybersecurity CTF Challenge",
        "description": "Test your hacking skills in this Capture The Flag competition! Categories include web exploitation, cryptography, reverse engineering, and forensics. Teams of 2-4. Prizes for top 3 teams.",
        "location": "Cyber Lab, Security Wing",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["cybersecurity", "competition", "hackathon"],
        "days_offset": 12,
        "duration_minutes": 720,
        "capacity": 80,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("2000.00"),
        "image_url": "https://images.unsplash.com/photo-1550751827-4bd374c3f58b?w=800",
    },
    {
        "title": "Introduction to Data Science with Python",
        "description": "From pandas to scikit-learn — learn the full data science workflow. We'll clean real datasets, build visualizations with matplotlib, and train ML models. No prior data science experience needed, basic Python required.",
        "location": "Data Lab, Room 112",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["data science", "python", "workshop"],
        "days_offset": 2,
        "duration_minutes": 240,
        "capacity": 50,
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1551288049-bebda4e38f71?w=800",
    },
    {
        "title": "AI Hackathon: Build with GPT",
        "description": "48-hour hackathon where teams build AI-powered applications using large language models. Mentors from OpenAI and Google will guide you. API credits provided. $5000 total prize pool!",
        "location": "Innovation Center, All Floors",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["artificial intelligence", "hackathon", "machine learning"],
        "days_offset": 18,
        "duration_minutes": 2880,
        "capacity": 120,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("5000.00"),
        "image_url": "https://images.unsplash.com/photo-1677442136019-21780ecad995?w=800",
    },
    {
        "title": "React & TypeScript Deep Dive",
        "description": "Advanced patterns in React with TypeScript. Custom hooks, context optimization, server components, and testing strategies. Bring your toughest React questions — we'll solve them together.",
        "location": "Online (Zoom)",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["react", "frontend", "javascript", "webinar"],
        "days_offset": 6,
        "duration_minutes": 180,
        "capacity": None,
        "meeting_link": "https://zoom.us/j/example",
        "image_url": "https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=800",
    },

    # ── BUSINESS ────────────────────────────────────────────
    {
        "title": "Startup Weekend Tashkent",
        "description": "54-hour event where aspiring entrepreneurs pitch ideas, form teams, and launch startups. Mentors, investors, and industry experts on-site. Walk in with an idea, walk out with a company.",
        "location": "IT Park Tashkent, Main Hall",
        "category": EventCategory.BUSINESS,
        "tags": ["startup", "entrepreneurship", "pitch event"],
        "days_offset": 14,
        "duration_minutes": 3240,
        "capacity": 100,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("10000.00"),
        "prize_pool_currency": "$",
        "image_url": "https://images.unsplash.com/photo-1559136555-9303baea8ebd?w=800",
    },
    {
        "title": "Digital Marketing Crash Course",
        "description": "Master SEO, Google Ads, social media marketing, and email automation in one intensive day. Real campaign examples, hands-on exercises, and templates you can use immediately. Certificate included.",
        "location": "Business School, Room 201",
        "category": EventCategory.BUSINESS,
        "tags": ["digital marketing", "seo", "training"],
        "days_offset": 4,
        "duration_minutes": 360,
        "capacity": 60,
        "entry_type": "paid",
        "entry_price": Decimal("25.00"),
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1460925895917-afdab827c52f?w=800",
    },
    {
        "title": "Venture Capital 101: How to Get Funded",
        "description": "Learn what VCs look for in startups, how to build a pitch deck that converts, and common mistakes founders make. Panel of 5 active investors sharing real deal insights. Q&A included.",
        "location": "Conference Center, Hall A",
        "category": EventCategory.BUSINESS,
        "tags": ["venture capital", "startup", "panel discussion"],
        "days_offset": 9,
        "duration_minutes": 150,
        "capacity": 200,
        "image_url": "https://images.unsplash.com/photo-1553729459-uj68a0f8d7f6?w=800",
    },
    {
        "title": "Personal Branding Workshop",
        "description": "Build a compelling personal brand that opens doors. LinkedIn optimization, content strategy, networking techniques, and portfolio building. Hands-on session with before/after profile reviews.",
        "location": "Career Center, Workshop Room",
        "category": EventCategory.BUSINESS,
        "tags": ["branding", "career", "networking"],
        "days_offset": 7,
        "duration_minutes": 180,
        "capacity": 40,
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1552664730-d307ca884978?w=800",
    },
    {
        "title": "E-Commerce Masterclass: From Zero to Store",
        "description": "Launch your online store in a day! Covers Shopify setup, product photography, payment gateways, shipping logistics, and marketing your first 100 sales. Bring your product idea.",
        "location": "Business Incubator, Floor 2",
        "category": EventCategory.BUSINESS,
        "tags": ["e-commerce", "entrepreneurship", "masterclass"],
        "days_offset": 11,
        "duration_minutes": 420,
        "capacity": 35,
        "entry_type": "paid",
        "entry_price": Decimal("30.00"),
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?w=800",
    },
    {
        "title": "Product Management Meetup",
        "description": "Monthly meetup for PMs and aspiring product managers. This month: user research methods that actually work. Guest speaker from Uzum sharing their product discovery process.",
        "location": "WeWork Coworking, Lounge",
        "category": EventCategory.BUSINESS,
        "tags": ["product management", "meetup", "networking"],
        "days_offset": 10,
        "duration_minutes": 120,
        "capacity": 50,
        "image_url": "https://images.unsplash.com/photo-1531482615713-2afd69097998?w=800",
    },

    # ── INNOVATION ──────────────────────────────────────────
    {
        "title": "Green Tech Innovation Challenge",
        "description": "Design sustainable technology solutions for Uzbekistan's environmental challenges. Water conservation, solar energy, waste management — pick your problem and build a prototype. Sponsored by UNDP.",
        "location": "Innovation Lab, Science Building",
        "category": EventCategory.INNOVATION,
        "tags": ["hackathon", "competition", "research"],
        "days_offset": 20,
        "duration_minutes": 1440,
        "capacity": 60,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("3000.00"),
        "image_url": "https://images.unsplash.com/photo-1473341304170-971dccb5ac1e?w=800",
    },
    {
        "title": "IoT Smart Campus Project Demo",
        "description": "Students present their IoT projects: smart irrigation, air quality monitors, attendance systems, and more. See live demos, vote for your favorite, and learn about embedded systems.",
        "location": "Main Atrium, Engineering Wing",
        "category": EventCategory.INNOVATION,
        "tags": ["iot", "demo day", "education"],
        "days_offset": 15,
        "duration_minutes": 180,
        "capacity": 150,
        "image_url": "https://images.unsplash.com/photo-1558346490-a72e53ae2d4f?w=800",
    },
    {
        "title": "Space Tech Talk: Satellite Innovation",
        "description": "Guest lecture by aerospace engineer from SpaceX on small satellite technology and its applications in agriculture, disaster response, and communications for developing nations.",
        "location": "Auditorium, Main Building",
        "category": EventCategory.INNOVATION,
        "tags": ["seminar", "research", "academic"],
        "days_offset": 22,
        "duration_minutes": 120,
        "capacity": 300,
        "image_url": "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=800",
    },

    # ── GAMING ──────────────────────────────────────────────
    {
        "title": "Valorant Tournament: Campus Cup",
        "description": "5v5 Valorant competition with double elimination bracket. Register your team and compete for the Campus Cup trophy and cash prizes. Streamed live on Twitch. Teams must check in 30 min early.",
        "location": "Esports Arena, Student Center",
        "category": EventCategory.GAMING,
        "tags": ["tournament", "competition", "gaming"],
        "days_offset": 7,
        "duration_minutes": 480,
        "capacity": 80,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("1500.00"),
        "image_url": "https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800",
    },
    {
        "title": "Game Dev Jam: 48 Hours",
        "description": "Create a complete game in 48 hours! Solo or teams of up to 3. Any engine (Unity, Godot, Unreal). Theme announced at kickoff. Judged on creativity, gameplay, and polish. Winners get gaming gear!",
        "location": "Game Dev Lab, CS Building",
        "category": EventCategory.GAMING,
        "tags": ["hackathon", "competition", "software engineering"],
        "days_offset": 25,
        "duration_minutes": 2880,
        "capacity": 45,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("800.00"),
        "image_url": "https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=800",
    },
    {
        "title": "Chess Championship 2026",
        "description": "Annual university chess championship. Swiss system, 7 rounds. Open to all skill levels — separate divisions for beginners and advanced. Trophies and medals for top finishers. FIDE rated.",
        "location": "Library Hall, 2nd Floor",
        "category": EventCategory.GAMING,
        "tags": ["tournament", "competition"],
        "days_offset": 16,
        "duration_minutes": 600,
        "capacity": 64,
        "is_competition": True,
        "entry_type": "paid",
        "entry_price": Decimal("5.00"),
        "image_url": "https://images.unsplash.com/photo-1529699211952-734e80c4d42b?w=800",
    },
    {
        "title": "Board Game Night: Settlers & More",
        "description": "Casual board game evening! We've got Catan, Ticket to Ride, Codenames, Azul, and 20+ other games. Free snacks and tea. Come solo or bring friends — we'll match you with a group.",
        "location": "Student Lounge, Building C",
        "category": EventCategory.GAMING,
        "tags": ["meetup", "networking"],
        "days_offset": 1,
        "duration_minutes": 180,
        "capacity": None,
        "image_url": "https://images.unsplash.com/photo-1610890716171-6b1bb98ffd09?w=800",
    },

    # ── SPORTS ──────────────────────────────────────────────
    {
        "title": "University Basketball Tournament",
        "description": "Inter-faculty basketball tournament. 5v5, round-robin group stage followed by knockout rounds. Register your faculty team by the deadline. Referees and jerseys provided. Come cheer for your faculty!",
        "location": "University Sports Complex, Court 1",
        "category": EventCategory.SPORTS,
        "tags": ["tournament", "competition"],
        "days_offset": 13,
        "duration_minutes": 600,
        "capacity": 120,
        "is_competition": True,
        "image_url": "https://images.unsplash.com/photo-1546519638-68e109498ffc?w=800",
    },
    {
        "title": "Morning Yoga in the Park",
        "description": "Start your day with energizing outdoor yoga. All levels welcome. We practice Vinyasa flow focusing on flexibility and mindfulness. Bring your own mat or borrow one of ours. Free event!",
        "location": "Botanical Garden, Main Lawn",
        "category": EventCategory.SPORTS,
        "tags": ["training", "mentorship"],
        "days_offset": 2,
        "duration_minutes": 60,
        "capacity": None,
        "image_url": "https://images.unsplash.com/photo-1544367567-0f2fcb009e0b?w=800",
    },
    {
        "title": "5K Color Run: Spring Edition",
        "description": "The most colorful run of the year! Get showered in safe, washable color powder as you run 5K through campus. Not timed — just pure fun. Includes race kit with white t-shirt and color packets.",
        "location": "Starting at Main Gate",
        "category": EventCategory.SPORTS,
        "tags": ["competition"],
        "days_offset": 19,
        "duration_minutes": 120,
        "capacity": 300,
        "entry_type": "paid",
        "entry_price": Decimal("50000"),
        "entry_currency": "sum",
        "image_url": "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=800",
    },

    # ── ART ─────────────────────────────────────────────────
    {
        "title": "Watercolor Painting Workshop",
        "description": "Learn watercolor techniques from professional artist Malika Karimova. Wet-on-wet, dry brush, and glazing methods. All materials provided. Take home your own finished painting!",
        "location": "Art Studio, Creative Building",
        "category": EventCategory.ART,
        "tags": ["workshop", "skill building", "design"],
        "days_offset": 4,
        "duration_minutes": 180,
        "capacity": 20,
        "entry_type": "paid",
        "entry_price": Decimal("20.00"),
        "image_url": "https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=800",
    },
    {
        "title": "Student Film Festival",
        "description": "Screening of 15 short films by student filmmakers. Genres: drama, comedy, documentary, animation. Audience votes for People's Choice Award. Red carpet photo booth and popcorn!",
        "location": "Cinema Hall, Arts Building",
        "category": EventCategory.ART,
        "tags": ["exhibition", "competition"],
        "days_offset": 17,
        "duration_minutes": 240,
        "capacity": 200,
        "is_competition": True,
        "image_url": "https://images.unsplash.com/photo-1478720568477-152d9b164e26?w=800",
    },
    {
        "title": "Photography Masterclass: Portrait Edition",
        "description": "Professional portrait photography techniques: lighting setups, posing, lens selection, and retouching. Studio session with live model. Bring your DSLR/mirrorless camera. SD card provided.",
        "location": "Photo Studio, Media Center",
        "category": EventCategory.ART,
        "tags": ["masterclass", "skill building"],
        "days_offset": 10,
        "duration_minutes": 240,
        "capacity": 15,
        "entry_type": "paid",
        "entry_price": Decimal("35.00"),
        "has_certificate": True,
        "image_url": "https://images.unsplash.com/photo-1452587925148-ce544e77e70d?w=800",
    },
    {
        "title": "Open Mic Night: Poetry & Music",
        "description": "Share your art! Sign up to perform poetry, spoken word, acoustic music, or comedy. Supportive audience, cozy atmosphere, free chai. First-timers especially welcome. 5 min per act.",
        "location": "Campus Café Stage",
        "category": EventCategory.ART,
        "tags": ["meetup", "networking"],
        "days_offset": 3,
        "duration_minutes": 150,
        "capacity": None,
        "image_url": "https://images.unsplash.com/photo-1516280440614-37939bbacd81?w=800",
    },

    # ── OTHER ───────────────────────────────────────────────
    {
        "title": "International Cultural Night",
        "description": "Celebrate diversity! Students from 20+ countries showcase traditional dances, foods, music, and customs. Fashion show, trivia contest, and cultural exhibitions. The most anticipated event of the semester!",
        "location": "Grand Hall, Student Center",
        "category": EventCategory.OTHER,
        "tags": ["exhibition", "networking"],
        "days_offset": 21,
        "duration_minutes": 300,
        "capacity": 500,
        "image_url": "https://images.unsplash.com/photo-1533174072545-7a4b6ad7a6c3?w=800",
    },
    {
        "title": "Mental Health Awareness: Stress Less",
        "description": "Interactive workshop on managing academic stress, anxiety, and burnout. Led by licensed psychologist Dr. Aziza. Learn practical CBT techniques, breathing exercises, and journaling methods.",
        "location": "Wellness Center, Room 3",
        "category": EventCategory.OTHER,
        "tags": ["workshop", "mentorship", "education"],
        "days_offset": 6,
        "duration_minutes": 120,
        "capacity": 30,
        "image_url": "https://images.unsplash.com/photo-1527689368864-3a821dbccc34?w=800",
    },
    {
        "title": "Campus Book Club: March Reads",
        "description": "This month we're reading 'Atomic Habits' by James Clear. Join us for discussion, book exchange, and recommendations. Coffee and cookies provided. New members always welcome!",
        "location": "Library, Reading Room",
        "category": EventCategory.OTHER,
        "tags": ["meetup", "education", "learning"],
        "days_offset": 8,
        "duration_minutes": 90,
        "capacity": None,
        "image_url": "https://images.unsplash.com/photo-1524578271613-d550eacf6090?w=800",
    },

    # ── PAST EVENTS (for testing filters) ───────────────────
    {
        "title": "Python Meetup: FastAPI Deep Dive",
        "description": "We explored advanced FastAPI patterns: dependency injection, middleware, background tasks, and WebSocket support. Great turnout with 45 attendees!",
        "location": "Tech Hub, Room 101",
        "category": EventCategory.TECHNOLOGY,
        "tags": ["python", "backend", "meetup"],
        "days_offset": -5,
        "duration_minutes": 120,
        "capacity": 50,
        "image_url": "https://images.unsplash.com/photo-1526374965328-7f61d4dc18c5?w=800",
    },
    {
        "title": "Startup Demo Day: Batch 7",
        "description": "6 startups from our accelerator program presented to investors. Total of $200K in funding commitments made on the spot. Congratulations to all teams!",
        "location": "IT Park, Main Auditorium",
        "category": EventCategory.BUSINESS,
        "tags": ["startup", "demo day", "pitch event"],
        "days_offset": -10,
        "duration_minutes": 180,
        "capacity": 250,
        "image_url": "https://images.unsplash.com/photo-1475721027785-f74eccf877e2?w=800",
    },
    {
        "title": "FIFA Tournament: Winter Cup",
        "description": "64-player single elimination FIFA tournament. Intense matches and an electric atmosphere. Congratulations to the champion!",
        "location": "Gaming Zone, Student Center",
        "category": EventCategory.GAMING,
        "tags": ["tournament", "competition"],
        "days_offset": -3,
        "duration_minutes": 360,
        "capacity": 64,
        "is_competition": True,
        "prize_pool_type": "paid",
        "prize_pool_amount": Decimal("500.00"),
        "image_url": "https://images.unsplash.com/photo-1493711662062-fa541adb3fc8?w=800",
    },
]


def seed_test_events():
    db: Session = SessionLocal()
    try:
        # Get a university and verified host users
        university = db.query(University).first()
        if not university:
            print("No university found. Run base seed first.")
            return

        # Find users who can create events (host/unihost/professor)
        creators = db.query(User).filter(
            User.user_type.in_(["host", "unihost", "professor"])
        ).all()

        if not creators:
            # Fall back to any user
            creators = db.query(User).all()

        if not creators:
            print("No users found. Run base seed first.")
            return

        # Pre-load tags
        all_tags = {t.name: t for t in db.query(Tag).all()}

        created = 0
        for ev_data in EVENTS:
            # Skip if an event with same title already exists
            exists = db.query(Event).filter(Event.title == ev_data["title"]).first()
            if exists:
                print(f"  SKIP (exists): {ev_data['title']}")
                continue

            creator = random.choice(creators)
            now = datetime.now()
            offset = ev_data["days_offset"]
            event_dt = (now + timedelta(days=offset)).replace(
                hour=random.choice([10, 14, 16, 18, 19]),
                minute=0, second=0, microsecond=0
            )

            event = Event(
                id=uuid.uuid4(),
                university_id=university.id,
                creator_id=creator.id,
                title=ev_data["title"],
                description=ev_data["description"],
                location=ev_data["location"],
                category=ev_data.get("category", EventCategory.TECHNOLOGY),
                date_time=event_dt,
                duration_minutes=ev_data.get("duration_minutes", 120),
                capacity=ev_data.get("capacity"),
                image_url=ev_data.get("image_url"),
                has_certificate=ev_data.get("has_certificate", False),
                is_competition=ev_data.get("is_competition", False),
                prize_pool_type=ev_data.get("prize_pool_type", "free"),
                prize_pool_amount=ev_data.get("prize_pool_amount"),
                prize_pool_currency=ev_data.get("prize_pool_currency", "$"),
                entry_type=ev_data.get("entry_type", "free"),
                entry_price=ev_data.get("entry_price"),
                entry_currency=ev_data.get("entry_currency", "$"),
                meeting_link=ev_data.get("meeting_link"),
                is_public=True,
                status=EventStatus.PUBLISHED,
            )

            # Attach tags
            for tag_name in ev_data.get("tags", []):
                tag = all_tags.get(tag_name)
                if tag:
                    event.tags_rel.append(tag)

            db.add(event)
            created += 1
            status = "PAST" if offset < 0 else "UPCOMING"
            print(f"  [{status}] {ev_data['title']}  ({ev_data.get('category', '').value})")

        db.commit()
        print(f"\nCreated {created} test events.")
        print(f"Total events in DB: {db.query(Event).count()}")

    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_test_events()
