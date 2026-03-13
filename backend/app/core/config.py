"""
Application configuration settings
Load from environment variables with pydantic-settings
"""
import os
import platform
from datetime import datetime, timezone, timedelta
from typing import List
from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


def get_default_database_url() -> str:
    """Auto-detect database URL based on environment"""
    # Check if running on Termux (Android)
    if "com.termux" in os.environ.get("PREFIX", "") or os.path.exists("/data/data/com.termux"):
        return "postgresql://user:password@localhost:5432/eventhub_db"
    # Default for local Mac/Linux development
    return "postgresql://localhost:5432/event_app_dev"


class Settings(BaseSettings):
    """Application settings loaded from environment variables"""

    # Load .env first, then .env.local for local overrides
    # .env.local is gitignored so each developer can have their own settings
    model_config = SettingsConfigDict(
        env_file=(".env", ".env.local"),
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore"  # Ignore extra fields in .env
    )

    # Application
    APP_NAME: str = "Event Aggregator API"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    ENVIRONMENT: str = "development"

    # API
    API_V1_PREFIX: str = "/api"
    # IMPORTANT: Change this to production URL when deploying (e.g., "https://evnt.uz")
    # Used for QR code generation - QR codes contain URLs pointing to this domain
    FRONTEND_URL: str = "http://localhost:3000"

    BACKEND_CORS_ORIGINS: List[str] = [
        "http://localhost:3000",
        "http://localhost:3001",
        "http://localhost:3002",
        "http://localhost:5173",
        "http://localhost:5174",
        "http://127.0.0.1:3000",
        "http://127.0.0.1:5173",
        "http://127.0.0.1:5174",
        "http://localhost:8080",
        "http://127.0.0.1:8080"
    ]
    

    @field_validator("BACKEND_CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: str | List[str]) -> List[str]:
        """Parse CORS origins from string or list"""
        import json
        if isinstance(v, str):
            if v.startswith("["):
                # Parse JSON array
                return json.loads(v)
            else:
                # Comma-separated string
                return [i.strip() for i in v.split(",")]
        elif isinstance(v, list):
            return v
        raise ValueError(v)

    # Database - auto-detects environment (Termux vs local Mac)
    DATABASE_URL: str = get_default_database_url()

    # Security - default key for development, override in .env for production
    SECRET_KEY: str = "change-me-generate-with-openssl-rand-base64-64"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440  # 24 hours (was 15 min)
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30  # 30 days (was 7 days)

    # Google OAuth
    GOOGLE_CLIENT_ID: str = ""
    GOOGLE_CLIENT_SECRET: str = ""

    # Email configuration                                                                                                                                           
    SMTP_HOST: str = "smtp.gmail.com"                                                                                                                               
    SMTP_PORT: int = 587                                                                                                                                            
    SMTP_USER: str = ""
    SMTP_PASSWORD: str = ""
    EMAILS_FROM_EMAIL: str = ""                                                                                                                                     
    EMAILS_FROM_NAME: str = "Evnt.uz"                                                                                                                               
    PASSWORD_RESET_TOKEN_EXPIRE_MINUTES: int = 30       

    # Password
    PASSWORD_MIN_LENGTH: int = 8
    PASSWORD_REQUIRE_UPPERCASE: bool = True
    PASSWORD_REQUIRE_NUMBERS: bool = True

    # Pagination
    DEFAULT_PAGE_SIZE: int = 20
    MAX_PAGE_SIZE: int = 100

    # File Upload
    MAX_UPLOAD_SIZE_MB: int = 5
    ALLOWED_IMAGE_EXTENSIONS: List[str] = ["jpg", "jpeg", "png", "gif", "webp"]
    UPLOAD_DIR: str = "./uploads"

    # Rate Limiting
    RATE_LIMIT_PER_MINUTE: int = 60

    # Logging
    LOG_LEVEL: str = "INFO"
    LOG_FILE: str = "app.log"

    # Timezone offset in hours (UTC+5 for Uzbekistan)
    TIMEZONE_OFFSET_HOURS: int = 5


# Create global settings instance
settings = Settings()

# Project timezone (UTC+5 Uzbekistan)
APP_TIMEZONE = timezone(timedelta(hours=settings.TIMEZONE_OFFSET_HOURS))


def now_local() -> datetime:
    """Get current datetime in project timezone (UTC+5)."""
    return datetime.now(APP_TIMEZONE).replace(tzinfo=None)


def today_local():
    """Get current date in project timezone (UTC+5)."""
    return datetime.now(APP_TIMEZONE).date()
