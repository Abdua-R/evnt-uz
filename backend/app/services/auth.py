"""
Authentication service layer
"""
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional
from sqlalchemy.orm import Session
from fastapi import HTTPException, status
from google.oauth2 import id_token
from google.auth.transport import requests as google_requests
from jose import jwt, JWTError
from app.models.user import User
from app.models.university import University
from app.models.pending_verification import PendingVerification
from app.core.security import (
    verify_password,
    get_password_hash,
    create_access_token,
    create_refresh_token,
    verify_token,
    decode_token_payload,
    REFRESH_TOKEN_TYPE
)
from app.schemas.user import UserRegister
from app.core.config import settings
from app.services.email import EmailService
from app.models.user_session import UserSession
from app.utils.user_agent import parse_user_agent
from app.utils.geolocation import get_location_from_ip

EMAIL_VERIFICATION_TOKEN_TYPE = "email_verification"


class AuthService:
    """Authentication service for user registration, login, and token management"""

    @staticmethod
    def register_user(db: Session, user_data: UserRegister) -> User:
        """
        Register a new user

        Args:
            db: Database session
            user_data: User registration data

        Returns:
            Created user object

        Raises:
            HTTPException 400: If email/username already exists or university not found
        """
        # Check if university exists (if provided)
        if user_data.university_id:
            university = db.query(University).filter(
                University.id == user_data.university_id
            ).first()

            if not university:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="University not found"
                )

        # Check if email already exists
        existing_email = db.query(User).filter(
            User.email == user_data.email
        ).first()

        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        # Check if username already exists
        existing_username = db.query(User).filter(
            User.username == user_data.username.lower()
        ).first()

        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )

        # Block usernames containing "admin"
        if 'admin' in user_data.username.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username cannot contain 'admin'"
            )

        # Prepare profile data
        profile_data = {}
        if hasattr(user_data, 'role') and user_data.role:
            profile_data['role'] = user_data.role
        if hasattr(user_data, 'company') and user_data.company:
            profile_data['company'] = user_data.company
        if hasattr(user_data, 'location') and user_data.location:
            profile_data['location'] = user_data.location
        if hasattr(user_data, 'bio') and user_data.bio:
            profile_data['bio'] = user_data.bio
        if hasattr(user_data, 'interests') and user_data.interests:
            # Split comma-separated interests
            interests = [i.strip() for i in user_data.interests.split(',') if i.strip()]
            profile_data['interests'] = interests

        # Determine user type
        user_type = getattr(user_data, 'user_type', 'user') or 'user'

        # Determine verification status based on user type
        # Students and uni hosts require verification/approval from uni admin
        # Hosts require approval from super admin
        # Regular users are auto-verified
        if user_type in ['student', 'unihost', 'host', 'professor', 'recruiter']:
            verification_status = 'pending'
        else:
            verification_status = 'verified'

        # Handle terms acceptance timestamps
        terms_accepted_at = None
        privacy_accepted_at = None
        if getattr(user_data, 'terms_accepted', False):
            terms_accepted_at = datetime.utcnow()
        if getattr(user_data, 'privacy_accepted', False):
            privacy_accepted_at = datetime.utcnow()

        # Create new user
        db_user = User(
            email=user_data.email,
            username=user_data.username.lower(),
            password_hash=get_password_hash(user_data.password),
            name=user_data.name,
            first_name=user_data.first_name,
            last_name=user_data.last_name,
            profile_data=profile_data,
            university_id=user_data.university_id,
            is_active=True,
            # User type and host-specific fields
            user_type=user_type,
            verification_status=verification_status,
            company_name=getattr(user_data, 'company_name', None),
            company_description=getattr(user_data, 'company_description', None),
            # Student-specific fields
            year_of_study=getattr(user_data, 'year_of_study', None),
            gpa=getattr(user_data, 'gpa', None),
            # Terms acceptance
            terms_accepted_at=terms_accepted_at,
            privacy_accepted_at=privacy_accepted_at,
        )

        # Check if a signed email verification token was provided (deferred signup flow)
        email_verified = False
        if getattr(user_data, 'email_verification_token', None):
            verified_email = AuthService.validate_email_verification_token(
                user_data.email_verification_token
            )
            if verified_email and verified_email.lower() == user_data.email.lower():
                email_verified = True
                # Clean up pending verifications for this email
                db.query(PendingVerification).filter(
                    PendingVerification.email == user_data.email.lower()
                ).delete()
            else:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Invalid or expired email verification token"
                )

        if not email_verified:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email verification is required before creating an account. Please verify your email first."
            )

        db_user.email_verified = True
        db_user.email_verification_token = None
        db_user.email_verification_token_expires = None

        db.add(db_user)
        db.flush()

        # Auto-create Company for recruiter signups
        if user_type == 'recruiter' and getattr(user_data, 'company_name', None):
            from app.models.company import Company
            company = Company(
                name=user_data.company_name,
                industry=getattr(user_data, 'industry', None),
                website=getattr(user_data, 'company_website', None),
                contact_email=user_data.email,
            )
            db.add(company)
            db.flush()
            db_user.company_id = company.id

        db.commit()
        db.refresh(db_user)

        return db_user

    @staticmethod
    def authenticate_user(db: Session, identifier: str, password: str) -> Optional[User]:
        """
        Authenticate user with email/username and password

        Args:
            db: Database session
            identifier: User email or username
            password: Plain text password

        Returns:
            User object if authentication successful

        Raises:
            HTTPException 404: If user not found
            HTTPException 401: If password is incorrect
            HTTPException 403: If email is not verified
        """
        # Try to find user by email or username
        user = db.query(User).filter(
            (User.email == identifier) | (User.username == identifier.lower())
        ).first()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No account found with this email or username. Please sign up first."
            )

        if not verify_password(password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Incorrect password. Please try again.",
                headers={"WWW-Authenticate": "Bearer"}
            )

        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account has been deactivated. Please contact support."
            )

        # Check if email is verified (skip for admin accounts created by developers)
        if not user.email_verified and user.user_type not in ('super_admin', 'uni_admin'):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Please verify your email before logging in. Check your inbox for a verification link.",
                headers={"X-Email-Unverified": "true"}
            )

        # Check if account was rejected
        if user.verification_status == 'rejected':
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Your account application was not approved. Please contact support for more information.",
                headers={"X-Account-Rejected": "true"}
            )

        # Pending hosts/unihosts/recruiters can still log in as attendees
        # Their verification_status is checked at the feature level (e.g. event creation)

        return user

    @staticmethod
    def check_username_availability(db: Session, username: str) -> bool:
        """
        Check if username is available

        Args:
            db: Database session
            username: Username to check

        Returns:
            True if username is available, False otherwise
        """
        existing = db.query(User).filter(
            User.username == username.lower()
        ).first()
        return existing is None

    @staticmethod
    def create_tokens(user_id: str, session_id: str = None) -> dict:
        """
        Create access and refresh tokens for user

        Args:
            user_id: User ID to encode in tokens
            session_id: Optional session ID to embed in the tokens

        Returns:
            Dictionary with access_token, refresh_token, and token metadata
        """
        access_token = create_access_token(subject=user_id, session_id=session_id)
        refresh_token = create_refresh_token(subject=user_id, session_id=session_id)

        return {
            "access_token": access_token,
            "refresh_token": refresh_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60  # Convert to seconds
        }

    @staticmethod
    def refresh_access_token(db: Session, refresh_token: str) -> dict:
        """
        Refresh access token using refresh token

        Args:
            db: Database session
            refresh_token: Valid refresh token

        Returns:
            Dictionary with new access_token and metadata

        Raises:
            HTTPException 401: If refresh token is invalid or session revoked
        """
        # Verify refresh token
        user_id = verify_token(refresh_token, REFRESH_TOKEN_TYPE)

        if user_id is None:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid refresh token"
            )

        # Verify user still exists and is active
        user = db.query(User).filter(User.id == user_id).first()

        if not user or not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="User not found or inactive"
            )

        # Check session validity (if token has a session_id)
        payload = decode_token_payload(refresh_token)
        session_id = payload.get("sid") if payload else None

        if session_id:
            session = db.query(UserSession).filter(UserSession.id == session_id).first()
            if not session or not session.is_active:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Session has been revoked"
                )
            # Update last_active timestamp
            session.last_active = datetime.now(timezone.utc)
            db.commit()

        # Create new access token (preserve session_id)
        access_token = create_access_token(subject=user_id, session_id=session_id)

        return {
            "access_token": access_token,
            "token_type": "bearer",
            "expires_in": settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60
        }

    @staticmethod
    def create_session(db: Session, user_id: str, user_agent_str: str, ip_address: str = None) -> UserSession:
        """Create a new login session with device info parsed from User-Agent"""
        device_info = parse_user_agent(user_agent_str)
        location = get_location_from_ip(ip_address)
        session = UserSession(
            user_id=user_id,
            device_name=device_info["device_name"],
            device_type=device_info["device_type"],
            browser=device_info["browser"],
            os=device_info["os"],
            ip_address=ip_address,
            location=location,
            user_agent=user_agent_str,
        )
        db.add(session)
        db.commit()
        db.refresh(session)
        return session

    @staticmethod
    def verify_google_token(credential: str) -> dict:
        """
        Verify Google ID token and extract user info

        Args:
            credential: Google ID token from frontend

        Returns:
            Dictionary with user info (email, name, picture, google_id)

        Raises:
            HTTPException 401: If token is invalid
        """
        try:
            # Verify the token with Google
            idinfo = id_token.verify_oauth2_token(
                credential,
                google_requests.Request(),
                settings.GOOGLE_CLIENT_ID
            )

            # Verify the issuer
            if idinfo['iss'] not in ['accounts.google.com', 'https://accounts.google.com']:
                raise HTTPException(
                    status_code=status.HTTP_401_UNAUTHORIZED,
                    detail="Invalid token issuer"
                )

            return {
                'google_id': idinfo['sub'],
                'email': idinfo['email'],
                'name': idinfo.get('name', idinfo['email'].split('@')[0]),
                'picture': idinfo.get('picture')
            }
        except ValueError as e:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail=f"Invalid Google token: {str(e)}"
            )

    @staticmethod
    def authenticate_google_user(db: Session, credential: str) -> User:
        """
        Authenticate existing user via Google OAuth (login only, no auto-create)

        Args:
            db: Database session
            credential: Google ID token

        Returns:
            User object if account exists

        Raises:
            HTTPException 404: If no account exists with this email
        """
        # Verify Google token and get user info
        google_info = AuthService.verify_google_token(credential)

        # Check if user already exists by email
        user = db.query(User).filter(User.email == google_info['email']).first()

        if not user:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="No account found with this email. Please sign up first."
            )

        # Google OAuth verifies the email, so mark as verified if not already
        if not user.email_verified:
            user.email_verified = True
            user.email_verification_token = None
            user.email_verification_token_expires = None

        # Update profile picture if changed
        if google_info.get('picture') and user.profile_picture != google_info['picture']:
            user.profile_picture = google_info['picture']
            # Store Google ID in profile_data for reference
            if not user.profile_data:
                user.profile_data = {}
            user.profile_data['google_id'] = google_info['google_id']
            db.commit()
            db.refresh(user)

        return user

    @staticmethod
    def register_google_user(
        db: Session,
        credential: str,
        username: str,
        user_type: str = 'user',
        terms_accepted: bool = False,
        privacy_accepted: bool = False
    ) -> User:
        """
        Register a new user via Google OAuth

        Args:
            db: Database session
            credential: Google ID token
            username: Chosen username
            user_type: User type ('user' or 'host')
            terms_accepted: Whether user accepted terms
            privacy_accepted: Whether user accepted privacy policy

        Returns:
            Newly created user object

        Raises:
            HTTPException 400: If email already registered or username taken
        """
        # Verify Google token and get user info
        google_info = AuthService.verify_google_token(credential)

        # Check if email already exists
        existing_email = db.query(User).filter(User.email == google_info['email']).first()
        if existing_email:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered. Please log in instead."
            )

        # Check if username already exists
        existing_username = db.query(User).filter(User.username == username.lower()).first()
        if existing_username:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username already taken"
            )

        # Block usernames containing "admin"
        if 'admin' in username.lower():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Username cannot contain 'admin'"
            )

        # Handle terms acceptance timestamps
        terms_accepted_at = datetime.utcnow() if terms_accepted else None
        privacy_accepted_at = datetime.utcnow() if privacy_accepted else None

        # Determine verification status based on user type
        if user_type == 'host':
            verification_status = 'pending'
        else:
            verification_status = 'verified'

        # Parse name from Google info
        name_parts = google_info['name'].split(' ', 1)
        first_name = name_parts[0]
        last_name = name_parts[1] if len(name_parts) > 1 else ''

        # Create new user from Google info
        # Generate a random password hash for Google users (they can't use it - must use reset password)
        random_password = secrets.token_hex(32)
        new_user = User(
            email=google_info['email'],
            username=username.lower(),
            password_hash=get_password_hash(random_password),  # Random hash - use reset password to set real one
            name=google_info['name'],
            first_name=first_name,
            last_name=last_name,
            profile_picture=google_info.get('picture'),
            profile_data={'google_id': google_info['google_id'], 'auth_provider': 'google'},
            is_active=True,
            email_verified=True,  # Google OAuth users are pre-verified by Google
            user_type=user_type,
            verification_status=verification_status,
            terms_accepted_at=terms_accepted_at,
            privacy_accepted_at=privacy_accepted_at,
        )

        db.add(new_user)
        db.commit()
        db.refresh(new_user)

        return new_user

    @staticmethod
    def generate_password_reset_token() -> str:
        """
        Generate a secure random token for password reset

        Returns:
            32-byte hex string token
        """
        return secrets.token_hex(32)

    @staticmethod
    def generate_verification_token() -> str:
        """
        Generate a secure random token for email verification

        Returns:
            32-byte hex string token
        """
        return secrets.token_hex(32)

    @staticmethod
    def generate_verification_code() -> str:
        """
        Generate a 6-digit verification code for email verification

        Returns:
            6-digit string code
        """
        return f"{secrets.randbelow(1000000):06d}"

    @staticmethod
    def request_password_reset(
        db: Session,
        email: str,
        frontend_url: str = settings.FRONTEND_URL
    ) -> bool:
        """
        Request a password reset for a user

        Args:
            db: Database session
            email: User's email address
            frontend_url: Frontend URL for building reset link

        Returns:
            True (always returns True to prevent email enumeration)
        """
        # Find user by email
        user = db.query(User).filter(User.email == email.lower()).first()

        if user:
            # Generate reset token
            reset_token = AuthService.generate_password_reset_token()

            # Set token expiration
            expires_at = datetime.utcnow() + timedelta(
                minutes=settings.PASSWORD_RESET_TOKEN_EXPIRE_MINUTES
            )

            # Save token to user record
            user.password_reset_token = reset_token
            user.password_reset_expires = expires_at
            db.commit()

            # Send reset email
            first_name = user.first_name or user.name or "User"
            EmailService.send_password_reset_email(
                to_email=user.email,
                first_name=first_name,
                reset_token=reset_token,
                frontend_url=frontend_url
            )

        # Always return True to prevent email enumeration attacks
        return True

    @staticmethod
    def verify_reset_token(db: Session, token: str) -> Optional[User]:
        """
        Verify a password reset token is valid

        Args:
            db: Database session
            token: Password reset token

        Returns:
            User object if token is valid, None otherwise
        """
        user = db.query(User).filter(
            User.password_reset_token == token
        ).first()

        if not user:
            return None

        # Check if token has expired
        if user.password_reset_expires and user.password_reset_expires < datetime.utcnow():
            return None

        return user

    @staticmethod
    def reset_password(db: Session, token: str, new_password: str) -> bool:
        """
        Reset user's password using a valid token

        Args:
            db: Database session
            token: Password reset token
            new_password: New password (already validated)

        Returns:
            True if password reset successful

        Raises:
            HTTPException 400: If token is invalid or expired
        """
        user = AuthService.verify_reset_token(db, token)

        if not user:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid or expired reset token"
            )

        # Update password
        user.password_hash = get_password_hash(new_password)

        # Clear reset token (single use)
        user.password_reset_token = None
        user.password_reset_expires = None

        db.commit()

        return True

    # ==================== PASSWORD CHANGE ====================

    @staticmethod
    def change_password(db: Session, user: User, current_password: str, new_password: str) -> bool:
        """
        Change password for authenticated user.
        Verifies current password before updating.
        """
        if not verify_password(current_password, user.password_hash):
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Current password is incorrect"
            )

        user.password_hash = get_password_hash(new_password)
        db.commit()
        return True

    # ==================== USERNAME & EMAIL CHANGE ====================

    CHANGE_COOLDOWN_DAYS = 20

    @staticmethod
    def change_username(db: Session, user: User, new_username: str) -> User:
        """Change username with 20-day cooldown enforcement"""
        # Check cooldown
        if user.username_changed_at:
            cooldown_end = user.username_changed_at + timedelta(days=AuthService.CHANGE_COOLDOWN_DAYS)
            if datetime.utcnow() < cooldown_end:
                remaining = cooldown_end - datetime.utcnow()
                days = remaining.days
                hours = remaining.seconds // 3600
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Username can only be changed every {AuthService.CHANGE_COOLDOWN_DAYS} days. Try again in {days} days and {hours} hours."
                )

        new_username = new_username.lower().strip()

        if user.username == new_username:
            raise HTTPException(status_code=400, detail="New username is the same as your current username")

        if not AuthService.check_username_availability(db, new_username):
            raise HTTPException(status_code=400, detail="Username is already taken")

        user.username = new_username
        user.username_changed_at = datetime.utcnow()
        db.commit()
        db.refresh(user)
        return user

    @staticmethod
    def initiate_email_change(db: Session, user: User, new_email: str) -> dict:
        """Initiate email change by sending verification code to the new email"""
        # Check cooldown
        if user.email_changed_at:
            cooldown_end = user.email_changed_at + timedelta(days=AuthService.CHANGE_COOLDOWN_DAYS)
            if datetime.utcnow() < cooldown_end:
                remaining = cooldown_end - datetime.utcnow()
                days = remaining.days
                hours = remaining.seconds // 3600
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail=f"Email can only be changed every {AuthService.CHANGE_COOLDOWN_DAYS} days. Try again in {days} days and {hours} hours."
                )

        new_email = new_email.lower().strip()

        if user.email.lower() == new_email:
            raise HTTPException(status_code=400, detail="New email is the same as your current email")

        existing = db.query(User).filter(User.email == new_email).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email is already registered")

        # Generate code and store pending email
        verification_code = AuthService.generate_verification_code()
        user.pending_email = new_email
        user.pending_email_code = verification_code
        user.pending_email_code_expires = datetime.utcnow() + timedelta(minutes=15)
        db.commit()

        # Send code to new email
        from app.services.email import EmailService
        first_name = user.first_name or user.name or "User"
        EmailService.send_verification_code_email(
            to_email=new_email,
            first_name=first_name,
            verification_code=verification_code
        )

        return {"message": "Verification code sent to new email"}

    @staticmethod
    def verify_email_change(db: Session, user: User, code: str) -> User:
        """Verify email change code and complete the change"""
        if not user.pending_email or not user.pending_email_code:
            raise HTTPException(status_code=400, detail="No pending email change found")

        if user.pending_email_code != code:
            raise HTTPException(status_code=400, detail="Invalid verification code")

        if user.pending_email_code_expires and user.pending_email_code_expires < datetime.utcnow():
            raise HTTPException(status_code=400, detail="Verification code has expired. Please request a new one.")

        # Double-check new email is still available
        existing = db.query(User).filter(
            User.email == user.pending_email,
            User.id != user.id
        ).first()
        if existing:
            raise HTTPException(status_code=400, detail="Email is no longer available")

        # Apply the change
        user.email = user.pending_email
        user.email_changed_at = datetime.utcnow()
        user.pending_email = None
        user.pending_email_code = None
        user.pending_email_code_expires = None
        db.commit()
        db.refresh(user)
        return user

    # ==================== ACCOUNT DELETION ====================

    @staticmethod
    def initiate_account_deletion(db: Session, user: User) -> dict:
        """Send a 6-digit verification code to user's email to confirm account deletion"""
        verification_code = AuthService.generate_verification_code()
        user.email_verification_token = verification_code
        user.email_verification_token_expires = datetime.utcnow() + timedelta(minutes=15)
        db.commit()

        first_name = user.first_name or user.name or "User"
        EmailService.send_account_deletion_code_email(
            to_email=user.email,
            first_name=first_name,
            deletion_code=verification_code
        )

        return {"message": "Verification code sent to your email"}

    @staticmethod
    def confirm_account_deletion(db: Session, user: User, code: str) -> bool:
        """Verify deletion code and permanently delete user account and all associated data"""
        if not user.email_verification_token:
            raise HTTPException(status_code=400, detail="No deletion code found. Please request a new one.")

        if user.email_verification_token != code:
            raise HTTPException(status_code=400, detail="Invalid verification code")

        if user.email_verification_token_expires and user.email_verification_token_expires < datetime.utcnow():
            raise HTTPException(status_code=400, detail="Verification code has expired. Please request a new one.")

        # Delete events created by this user (no cascade on creator_id)
        from app.models.event import Event
        db.query(Event).filter(Event.creator_id == user.id).delete(synchronize_session=False)

        # Delete the user — CASCADE handles all other FK relationships
        db.delete(user)
        db.commit()
        return True

    # ==================== DEFERRED SIGNUP VERIFICATION ====================

    @staticmethod
    def send_verification_code(db: Session, email: str) -> bool:
        """
        Send a verification code to an email address before account creation.
        Stores the code in pending_verifications table.
        """
        # Check if email is already registered
        existing = db.query(User).filter(User.email == email.lower()).first()
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered"
            )

        # Clean up expired pending verifications
        db.query(PendingVerification).filter(
            PendingVerification.expires_at < datetime.utcnow()
        ).delete()

        # Delete any existing pending verification for this email
        db.query(PendingVerification).filter(
            PendingVerification.email == email.lower()
        ).delete()

        # Generate and store new code
        code = AuthService.generate_verification_code()
        pending = PendingVerification(
            email=email.lower(),
            code=code,
            expires_at=datetime.utcnow() + timedelta(minutes=15),
        )
        db.add(pending)
        db.commit()

        # Send the email
        EmailService.send_verification_code_email(
            to_email=email,
            first_name="there",
            verification_code=code,
        )
        return True

    @staticmethod
    def verify_code_only(db: Session, email: str, code: str) -> str:
        """
        Verify a code against pending_verifications.
        Returns a signed JWT token as proof of verification (no account created).
        """
        pending = db.query(PendingVerification).filter(
            PendingVerification.email == email.lower(),
        ).order_by(PendingVerification.created_at.desc()).first()

        if not pending:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No verification code found for this email. Please request a new one."
            )

        if pending.expires_at < datetime.utcnow():
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Verification code has expired. Please request a new one."
            )

        if pending.code != code:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid verification code"
            )

        # Generate a signed JWT as proof of email verification
        token = AuthService.create_email_verification_token(email.lower())
        return token

    @staticmethod
    def resend_pending_verification_code(db: Session, email: str) -> bool:
        """
        Resend verification code for a pending (pre-signup) verification.
        """
        # If email is already registered, no code to resend (account is already verified)
        existing_user = db.query(User).filter(User.email == email.lower()).first()
        if existing_user:
            return True  # Silent success to prevent email enumeration

        # Pre-signup flow: resend to pending_verifications
        pending = db.query(PendingVerification).filter(
            PendingVerification.email == email.lower()
        ).first()

        # Generate new code
        code = AuthService.generate_verification_code()
        if pending:
            pending.code = code
            pending.expires_at = datetime.utcnow() + timedelta(minutes=15)
        else:
            pending = PendingVerification(
                email=email.lower(),
                code=code,
                expires_at=datetime.utcnow() + timedelta(minutes=15),
            )
            db.add(pending)

        db.commit()

        EmailService.send_verification_code_email(
            to_email=email,
            first_name="there",
            verification_code=code,
        )
        return True

    @staticmethod
    def create_email_verification_token(email: str) -> str:
        """Create a short-lived signed JWT proving an email was verified."""
        expire = datetime.utcnow() + timedelta(minutes=30)
        payload = {
            "sub": email,
            "type": EMAIL_VERIFICATION_TOKEN_TYPE,
            "exp": expire,
        }
        return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)

    @staticmethod
    def validate_email_verification_token(token: str) -> Optional[str]:
        """
        Validate a signed email verification token.
        Returns the email if valid, None otherwise.
        """
        try:
            payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
            if payload.get("type") != EMAIL_VERIFICATION_TOKEN_TYPE:
                return None
            return payload.get("sub")
        except JWTError:
            return None
