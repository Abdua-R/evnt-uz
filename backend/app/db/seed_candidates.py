"""
Seed script for sample candidates (students/users) for recruiter testing
"""
import sys
from pathlib import Path

sys.path.append(str(Path(__file__).resolve().parents[2]))

from sqlalchemy.orm import Session
from app.db.base import SessionLocal
from app.models.university import University
from app.models.user import User
from app.core.security import get_password_hash
import uuid


SAMPLE_CANDIDATES = [
    {
        "email": "alice.chen@stanford.edu",
        "username": "alicechen",
        "first_name": "Alice",
        "last_name": "Chen",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Computer Science",
        "year_of_study": "Senior",
        "gpa": "3.92",
        "profile_data": {
            "bio": "Passionate about machine learning and distributed systems. Built a real-time recommendation engine as my capstone project.",
            "location": "San Francisco, CA",
            "interests": "AI, Machine Learning, Distributed Systems, Cloud Computing",
            "skills": ["Python", "TensorFlow", "AWS", "Docker", "React"],
            "work_experience": [
                {"company": "Google", "role": "SWE Intern", "duration": "Summer 2025"},
                {"company": "Meta", "role": "ML Intern", "duration": "Summer 2024"},
            ],
            "education": "Stanford University - BS Computer Science",
        },
    },
    {
        "email": "bob.martinez@mit.edu",
        "username": "bobmartinez",
        "first_name": "Bob",
        "last_name": "Martinez",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Data Science",
        "year_of_study": "Graduate",
        "gpa": "3.85",
        "profile_data": {
            "bio": "Data science graduate student focusing on NLP and text mining. Published 2 papers at ACL.",
            "location": "Boston, MA",
            "interests": "NLP, Data Engineering, Statistics, Deep Learning",
            "skills": ["Python", "R", "SQL", "PyTorch", "Spark", "Tableau"],
            "work_experience": [
                {"company": "Amazon", "role": "Data Science Intern", "duration": "Summer 2025"},
            ],
            "education": "MIT - MS Data Science",
        },
    },
    {
        "email": "sarah.johnson@berkeley.edu",
        "username": "sarahjohnson",
        "first_name": "Sarah",
        "last_name": "Johnson",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Electrical Engineering",
        "year_of_study": "Junior",
        "gpa": "3.78",
        "profile_data": {
            "bio": "Interested in embedded systems and IoT. Leading the robotics club at Berkeley.",
            "location": "Berkeley, CA",
            "interests": "Embedded Systems, IoT, Robotics, Hardware Design",
            "skills": ["C", "C++", "VHDL", "Arduino", "ROS", "MATLAB"],
            "work_experience": [
                {"company": "Tesla", "role": "Firmware Intern", "duration": "Summer 2025"},
            ],
            "education": "UC Berkeley - BS Electrical Engineering",
        },
    },
    {
        "email": "david.kim@cmu.edu",
        "username": "davidkim",
        "first_name": "David",
        "last_name": "Kim",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Software Engineering",
        "year_of_study": "Senior",
        "gpa": "3.88",
        "profile_data": {
            "bio": "Full-stack developer with a passion for building scalable web applications. Open source contributor.",
            "location": "Pittsburgh, PA",
            "interests": "Web Development, DevOps, Open Source, System Design",
            "skills": ["TypeScript", "React", "Node.js", "PostgreSQL", "Kubernetes", "Go"],
            "work_experience": [
                {"company": "Stripe", "role": "SWE Intern", "duration": "Summer 2025"},
                {"company": "Shopify", "role": "Backend Intern", "duration": "Summer 2024"},
            ],
            "education": "Carnegie Mellon - BS Software Engineering",
        },
    },
    {
        "email": "emma.wilson@gatech.edu",
        "username": "emmawilson",
        "first_name": "Emma",
        "last_name": "Wilson",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Cybersecurity",
        "year_of_study": "Graduate",
        "gpa": "3.95",
        "profile_data": {
            "bio": "Cybersecurity researcher specializing in network security and penetration testing. CTF competitor.",
            "location": "Atlanta, GA",
            "interests": "Cybersecurity, Network Security, Cryptography, Ethical Hacking",
            "skills": ["Python", "Wireshark", "Burp Suite", "Linux", "Splunk", "AWS Security"],
            "work_experience": [
                {"company": "CrowdStrike", "role": "Security Intern", "duration": "Summer 2025"},
            ],
            "education": "Georgia Tech - MS Cybersecurity",
        },
    },
    {
        "email": "james.taylor@umich.edu",
        "username": "jamestaylor",
        "first_name": "James",
        "last_name": "Taylor",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Business Analytics",
        "year_of_study": "Senior",
        "gpa": "3.65",
        "profile_data": {
            "bio": "Combining business acumen with data skills. Interested in fintech and product analytics.",
            "location": "Ann Arbor, MI",
            "interests": "Fintech, Product Analytics, Business Strategy, Data Visualization",
            "skills": ["SQL", "Python", "Tableau", "Excel", "Power BI", "Looker"],
            "work_experience": [
                {"company": "JPMorgan", "role": "Analytics Intern", "duration": "Summer 2025"},
            ],
            "education": "University of Michigan - BS Business Analytics",
        },
    },
    {
        "email": "priya.patel@columbia.edu",
        "username": "priyapatel",
        "first_name": "Priya",
        "last_name": "Patel",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Biomedical Engineering",
        "year_of_study": "Graduate",
        "gpa": "3.91",
        "profile_data": {
            "bio": "Biomedical engineering grad student working on AI-driven diagnostic tools. Published in Nature BME.",
            "location": "New York, NY",
            "interests": "Biomedical AI, Medical Imaging, Healthcare Tech, Bioinformatics",
            "skills": ["Python", "MATLAB", "TensorFlow", "R", "3D Printing", "CAD"],
            "work_experience": [
                {"company": "Pfizer", "role": "Research Intern", "duration": "Summer 2025"},
                {"company": "Mount Sinai", "role": "Research Assistant", "duration": "2024-2025"},
            ],
            "education": "Columbia University - MS Biomedical Engineering",
        },
    },
    {
        "email": "michael.brown@utexas.edu",
        "username": "michaelbrown",
        "first_name": "Michael",
        "last_name": "Brown",
        "password": "Test@1234",
        "user_type": "user",
        "major": "Computer Science",
        "year_of_study": "Sophomore",
        "gpa": "3.55",
        "profile_data": {
            "bio": "Aspiring mobile developer. Built 3 apps on the App Store. Love hackathons!",
            "location": "Austin, TX",
            "interests": "Mobile Development, UI/UX, Hackathons, Startups",
            "skills": ["Swift", "Kotlin", "Flutter", "Figma", "Firebase"],
            "work_experience": [],
            "education": "UT Austin - BS Computer Science",
        },
    },
    {
        "email": "lisa.wang@uw.edu",
        "username": "lisawang",
        "first_name": "Lisa",
        "last_name": "Wang",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Information Systems",
        "year_of_study": "Senior",
        "gpa": "3.72",
        "profile_data": {
            "bio": "Bridging the gap between tech and business. Interested in product management and UX research.",
            "location": "Seattle, WA",
            "interests": "Product Management, UX Research, Agile, Cloud Architecture",
            "skills": ["SQL", "Python", "Jira", "Figma", "AWS", "Salesforce"],
            "work_experience": [
                {"company": "Microsoft", "role": "PM Intern", "duration": "Summer 2025"},
            ],
            "education": "University of Washington - BS Information Systems",
        },
    },
    {
        "email": "omar.hassan@nyu.edu",
        "username": "omarhassan",
        "first_name": "Omar",
        "last_name": "Hassan",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Artificial Intelligence",
        "year_of_study": "Graduate",
        "gpa": "3.88",
        "profile_data": {
            "bio": "AI researcher working on reinforcement learning for autonomous vehicles. 3 publications at NeurIPS.",
            "location": "New York, NY",
            "interests": "Reinforcement Learning, Autonomous Vehicles, Computer Vision, Robotics",
            "skills": ["Python", "PyTorch", "C++", "ROS", "OpenCV", "CUDA"],
            "work_experience": [
                {"company": "Waymo", "role": "Research Intern", "duration": "Summer 2025"},
                {"company": "NVIDIA", "role": "AI Intern", "duration": "Summer 2024"},
            ],
            "education": "NYU - PhD Artificial Intelligence",
        },
    },
    {
        "email": "rachel.green@ucla.edu",
        "username": "rachelgreen",
        "first_name": "Rachel",
        "last_name": "Green",
        "password": "Test@1234",
        "user_type": "student",
        "major": "UX Design",
        "year_of_study": "Junior",
        "gpa": "3.80",
        "profile_data": {
            "bio": "UX designer and front-end developer. Passionate about accessible design and inclusive tech.",
            "location": "Los Angeles, CA",
            "interests": "UX Design, Accessibility, Front-end Development, Design Systems",
            "skills": ["Figma", "HTML/CSS", "JavaScript", "React", "User Research", "Prototyping"],
            "work_experience": [
                {"company": "Airbnb", "role": "UX Design Intern", "duration": "Summer 2025"},
            ],
            "education": "UCLA - BS Design Media Arts",
        },
    },
    {
        "email": "alex.nguyen@purdue.edu",
        "username": "alexnguyen",
        "first_name": "Alex",
        "last_name": "Nguyen",
        "password": "Test@1234",
        "user_type": "student",
        "major": "Mechanical Engineering",
        "year_of_study": "Senior",
        "gpa": "3.60",
        "profile_data": {
            "bio": "Mechanical engineer with software skills. Working on simulation tools for aerospace applications.",
            "location": "West Lafayette, IN",
            "interests": "Aerospace, CAD/CAM, Simulation, Manufacturing",
            "skills": ["SolidWorks", "ANSYS", "Python", "MATLAB", "3D Printing", "GD&T"],
            "work_experience": [
                {"company": "Boeing", "role": "Engineering Intern", "duration": "Summer 2025"},
            ],
            "education": "Purdue University - BS Mechanical Engineering",
        },
    },
]


def seed_candidates():
    """Seed database with sample candidates for recruiter testing"""
    db: Session = SessionLocal()

    try:
        print("Seeding sample candidates...")

        # Get first university for association
        university = db.query(University).first()
        university_id = university.id if university else None
        if university:
            print(f"  Using university: {university.name}")

        created = 0
        skipped = 0

        for candidate in SAMPLE_CANDIDATES:
            # Check if already exists
            existing = db.query(User).filter(
                (User.email == candidate["email"]) | (User.username == candidate["username"])
            ).first()
            if existing:
                skipped += 1
                continue

            user = User(
                id=uuid.uuid4(),
                email=candidate["email"],
                username=candidate["username"],
                first_name=candidate["first_name"],
                last_name=candidate["last_name"],
                name=f"{candidate['first_name']} {candidate['last_name']}",
                password_hash=get_password_hash(candidate["password"]),
                user_type=candidate["user_type"],
                verification_status="verified",
                is_active=True,
                email_verified=True,
                is_private=False,
                major=candidate.get("major"),
                year_of_study=candidate.get("year_of_study"),
                gpa=candidate.get("gpa"),
                profile_data=candidate.get("profile_data", {}),
                university_id=university_id,
            )
            db.add(user)
            created += 1
            print(f"  + {candidate['first_name']} {candidate['last_name']} ({candidate['major']})")

        db.commit()
        print(f"\nDone: {created} created, {skipped} skipped (already exist)")

    except Exception as e:
        print(f"Error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    seed_candidates()
