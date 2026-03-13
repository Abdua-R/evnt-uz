# Event Aggregator Backend API

## 🚀 Quick Start

### Prerequisites
- Python 3.11+
- PostgreSQL 14+
- pip or poetry

### Installation

1. **Create virtual environment**
```bash
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
```

2. **Install dependencies**
```bash
pip install -r requirements.txt
```

3. **Set up environment variables**
```bash
cp .env.example .env
# Edit .env with your configuration
```

4. **Create PostgreSQL database**
```bash
createdb event_app_dev
```

5. **Run database migrations**
```bash
alembic upgrade head
```

6. **Seed the database** (creates admin accounts and initial data)
```bash
python -m app.db.seed_all
```

This will create:
- Platform Super Admin account
- Central Asian University with Uni Admin
- Initial event tags
- Test user accounts

7. **Start development server**
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

API will be available at: http://localhost:8000
API Docs (Swagger UI): http://localhost:8000/docs
API Docs (ReDoc): http://localhost:8000/redoc

---

## 👤 Default Admin Accounts

After running `seed_all`, these accounts are available:

### Platform Super Admin
- **Email:** superadmin@evnt.uz
- **Password:** Superadmin@1234
- **Access:** `/super-admin` (platform-wide management)
- **Capabilities:** Manage all users, universities, approve hosts/students

### University Admin (Central Asian University)
- **Email:** admin@centralasian.uz
- **Password:** Admin@1234
- **Access:** `/admin` (university-specific management)
- **Capabilities:** Manage students/hosts within their university

### Test Users
| Email | Password | Role |
|-------|----------|------|
| student@test.com | Test123 | Student |
| professor@test.com | Test123 | Professor |
| organizer@test.com | Test123 | Organizer |

---

## 📁 Project Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── main.py                 # FastAPI application entry point
│   │
│   ├── api/                    # API routes
│   │   ├── __init__.py
│   │   ├── api.py             # Main API router
│   │   ├── endpoints/         # Individual endpoint modules
│   │   │   ├── auth.py        # Authentication endpoints
│   │   │   ├── events.py      # Event endpoints
│   │   │   └── users.py       # User endpoints
│   │   └── deps.py            # Dependencies (auth, pagination, etc.)
│   │
│   ├── core/                   # Core application config
│   │   ├── __init__.py
│   │   ├── config.py          # Settings and configuration
│   │   └── security.py        # JWT, password hashing
│   │
│   ├── db/                     # Database
│   │   ├── __init__.py
│   │   └── base.py            # Database session and base
│   │
│   ├── models/                 # SQLAlchemy models
│   │   ├── __init__.py
│   │   ├── user.py            # User model
│   │   ├── event.py           # Event model
│   │   ├── registration.py    # Event registration model
│   │   └── ...                # Other models
│   │
│   ├── schemas/                # Pydantic schemas (request/response)
│   │   ├── __init__.py
│   │   ├── user.py            # User schemas
│   │   ├── event.py           # Event schemas
│   │   └── ...                # Other schemas
│   │
│   ├── services/               # Business logic
│   │   ├── __init__.py
│   │   ├── auth.py            # Authentication logic
│   │   ├── events.py          # Event logic
│   │   └── ...                # Other services
│   │
│   ├── middleware/             # Custom middleware
│   │   ├── __init__.py
│   │   ├── tenant.py          # Multi-tenancy middleware
│   │   └── rate_limit.py      # Rate limiting
│   │
│   └── utils/                  # Utility functions
│       ├── __init__.py
│       ├── validators.py      # Custom validators
│       └── helpers.py         # Helper functions
│
├── alembic/                    # Database migrations
│   ├── versions/              # Migration files
│   └── env.py                 # Alembic configuration
│
├── tests/                      # Tests
│   ├── unit/                  # Unit tests
│   ├── integration/           # Integration tests
│   └── conftest.py            # Test configuration
│
├── .env.example               # Example environment variables
├── .gitignore
├── requirements.txt           # Python dependencies
└── README.md                  # This file
```

---

## 🗄️ Database Schema

### Core Tables

#### universities
- id (PK, UUID)
- name (VARCHAR 255)
- domain (VARCHAR 255)
- settings (JSONB)
- created_at (TIMESTAMP)

#### users
- id (PK, UUID)
- university_id (FK → universities)
- email (VARCHAR 255, unique per university)
- password_hash (VARCHAR 255)
- name (VARCHAR 255)
- role (ENUM: student, professor, staff, organizer)
- profile_data (JSONB)
- is_active (BOOLEAN)
- created_at (TIMESTAMP)

#### events
- id (PK, UUID)
- university_id (FK → universities)
- creator_id (FK → users)
- title (VARCHAR 255)
- description (TEXT)
- image_url (VARCHAR 500)
- date_time (TIMESTAMP)
- location (VARCHAR 500)
- capacity (INT, nullable)
- is_public (BOOLEAN, default: true)
- status (ENUM: draft, published, cancelled)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

#### event_registrations
- id (PK, UUID)
- event_id (FK → events)
- user_id (FK → users)
- status (ENUM: registered, cancelled)
- registered_at (TIMESTAMP)
- UNIQUE(event_id, user_id)

#### event_likes
- id (PK, UUID)
- event_id (FK → events)
- user_id (FK → users)
- created_at (TIMESTAMP)
- UNIQUE(event_id, user_id)

#### event_wishlists
- id (PK, UUID)
- event_id (FK → events)
- user_id (FK → users)
- created_at (TIMESTAMP)
- UNIQUE(event_id, user_id)

#### comments
- id (PK, UUID)
- event_id (FK → events)
- user_id (FK → users)
- content (TEXT)
- created_at (TIMESTAMP)
- updated_at (TIMESTAMP)

---

## 🔐 Authentication Flow

### Registration
1. Client sends: `POST /api/v1/auth/register` with user data
2. Backend validates and hashes password
3. Creates user in database
4. Returns user data (no token yet)

### Login
1. Client sends: `POST /api/v1/auth/login` with credentials
2. Backend validates credentials
3. Generates access token (15 min) and refresh token (7 days)
4. Returns both tokens

### Protected Requests
1. Client includes: `Authorization: Bearer <access_token>`
2. Backend validates token
3. Extracts user from token
4. Proceeds with request

### Token Refresh
1. When access token expires, client sends: `POST /api/v1/auth/refresh` with refresh token
2. Backend validates refresh token
3. Generates new access token
4. Returns new access token

---

## 📡 API Endpoints

### Authentication
```
POST   /api/v1/auth/register         # Register new user
POST   /api/v1/auth/login            # Login
POST   /api/v1/auth/refresh          # Refresh token
POST   /api/v1/auth/logout           # Logout
```

### Events
```
GET    /api/v1/events                # List events (public + filters)
POST   /api/v1/events                # Create event (auth required)
GET    /api/v1/events/{id}           # Get event details
PUT    /api/v1/events/{id}           # Update event (owner only)
DELETE /api/v1/events/{id}           # Delete event (owner only)

POST   /api/v1/events/{id}/register  # Register for event
DELETE /api/v1/events/{id}/register  # Unregister
GET    /api/v1/events/{id}/attendees # Get attendees (auth required)

POST   /api/v1/events/{id}/like      # Like event
DELETE /api/v1/events/{id}/like      # Unlike event

POST   /api/v1/events/{id}/wishlist  # Add to wishlist
DELETE /api/v1/events/{id}/wishlist  # Remove from wishlist

GET    /api/v1/events/{id}/comments  # Get comments
POST   /api/v1/events/{id}/comments  # Add comment (auth required)
```

### Users
```
GET    /api/v1/users/me              # Get current user
PUT    /api/v1/users/me              # Update profile
GET    /api/v1/users/me/events       # My registered events
GET    /api/v1/users/me/created      # Events I created
GET    /api/v1/users/me/wishlist     # My wishlist
```

---

## 🧪 Testing

### Run all tests
```bash
pytest
```

### Run specific test file
```bash
pytest tests/unit/test_auth.py
```

### Run with coverage
```bash
pytest --cov=app --cov-report=html
```

---

## 🚀 Deployment

### Environment Variables for Production
```bash
ENVIRONMENT=production
DEBUG=False
SECRET_KEY=<generate-with-openssl-rand-hex-32>
DATABASE_URL=postgresql://user:pass@host:5432/dbname
BACKEND_CORS_ORIGINS=["https://yourdomain.com"]
```

### Run with Gunicorn (production)
```bash
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

---

## 📚 Development Guidelines

### Code Style
- Follow PEP 8
- Use type hints
- Write docstrings for functions
- Format with `black`
- Lint with `flake8`

### Git Workflow
1. Create feature branch: `git checkout -b feature/your-feature`
2. Commit changes: `git commit -m "Add feature"`
3. Push branch: `git push origin feature/your-feature`
4. Create pull request

### Database Migrations
```bash
# Create new migration
alembic revision --autogenerate -m "Add users table"

# Apply migrations
alembic upgrade head

# Rollback migration
alembic downgrade -1
```

### Database Seeding
```bash
# Run all seeds (recommended for fresh setup)
python -m app.db.seed_all

# Or run individual seed scripts:
python -m app.db.seed              # Basic data (Default University, test users)
python -m app.db.seed_cau          # Central Asian University + Uni Admin
python -m app.db.seed_super_admin  # Platform Super Admin
python -m app.db.seed_tags         # Event tags
```

---

## 🔧 Troubleshooting

### Common Issues

**Database connection error**
- Verify PostgreSQL is running
- Check DATABASE_URL in .env
- Ensure database exists

**Import errors**
- Activate virtual environment
- Install requirements: `pip install -r requirements.txt`

**CORS issues**
- Add frontend URL to BACKEND_CORS_ORIGINS in .env

---

## 📖 Additional Resources

- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [SQLAlchemy Documentation](https://docs.sqlalchemy.org/)
- [Pydantic Documentation](https://docs.pydantic.dev/)
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
