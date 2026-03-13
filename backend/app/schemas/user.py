"""
User schemas for request/response validation
"""
from datetime import datetime
from typing import Optional, Dict, Any, Union
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field, field_validator, field_serializer, model_validator


# === Request Schemas ===

class UserRegister(BaseModel):
    """User registration request"""
    email: EmailStr
    username: str = Field(..., min_length=5, max_length=50)
    password: str = Field(..., min_length=8, max_length=100)
    first_name: str = Field(..., min_length=1, max_length=100)
    last_name: str = Field(..., min_length=1, max_length=100)
    name: Optional[str] = None  # Optional, will be auto-generated from first_name + last_name
    university_id: Optional[str] = None  # UUID as string, optional
    # Profile data fields
    role: Optional[str] = None
    company: Optional[str] = None
    location: Optional[str] = None
    bio: Optional[str] = None
    interests: Optional[str] = None  # Comma-separated string

    # User type: 'user' or 'host'
    user_type: str = Field(default='user')

    # Host-specific fields (required when user_type='host')
    company_name: Optional[str] = Field(None, max_length=255)  # Company/Organization name
    company_description: Optional[str] = None  # Company description

    # Recruiter-specific fields
    industry: Optional[str] = Field(None, max_length=255)
    company_website: Optional[str] = Field(None, max_length=500)

    # Student-specific fields
    year_of_study: Optional[str] = Field(None, max_length=50)  # Freshman, Sophomore, Junior, Senior, Graduate
    gpa: Optional[str] = Field(None, max_length=10)  # GPA as string
    major: Optional[str] = Field(None, max_length=255)  # Student's major/field of study

    # Terms and Privacy acceptance
    terms_accepted: bool = Field(default=False)  # User accepted Terms of Use
    privacy_accepted: bool = Field(default=False)  # User accepted Privacy Policy

    # Signed email verification token (proof email was verified before account creation)
    email_verification_token: Optional[str] = None

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        """Strip whitespace from email"""
        if isinstance(v, str):
            return v.strip()
        return v

    @field_validator("username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        """Validate username format and strip whitespace"""
        v = v.strip()  # Remove leading/trailing whitespace
        if not v:
            raise ValueError("Username cannot be empty")
        if v[0].isdigit():
            raise ValueError("Username cannot start with a digit")
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError("Username can only contain letters, numbers, underscores, and hyphens")
        return v.lower()  # Store username in lowercase for case-insensitive login

    @field_validator("password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        """Validate password strength: 8+ chars, uppercase, lowercase, digit, symbol. Strip whitespace."""
        v = v.strip()  # Remove leading/trailing whitespace
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not any(char.isupper() for char in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(char.islower() for char in v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(char.isdigit() for char in v):
            raise ValueError("Password must contain at least one digit")
        # Check for special characters
        special_chars = "!@#$%^&*()_+-=[]{}|;:,.<>?/"
        if not any(char in special_chars for char in v):
            raise ValueError("Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?/)")
        return v

    @field_validator("first_name", "last_name", mode="before")
    @classmethod
    def strip_names(cls, v: str) -> str:
        """Strip whitespace from names"""
        if isinstance(v, str):
            return v.strip()
        return v

    @model_validator(mode='after')
    def set_full_name(self):
        """Auto-generate full name from first_name and last_name if not provided"""
        if not self.name:
            self.name = f"{self.first_name} {self.last_name}"
        return self


class UserLogin(BaseModel):
    """User login request - accepts email or username"""
    identifier: str  # Can be email or username
    password: str

    @field_validator("identifier", "password", mode="before")
    @classmethod
    def strip_fields(cls, v: str) -> str:
        """Strip whitespace from identifier and password"""
        if isinstance(v, str):
            return v.strip()
        return v


class UserUpdate(BaseModel):
    """User profile update request"""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    first_name: Optional[str] = Field(None, min_length=1, max_length=100)
    last_name: Optional[str] = Field(None, min_length=1, max_length=100)
    profile_picture: Optional[str] = None  # Can be URL or base64 data
    profile_data: Optional[Dict[str, Any]] = None

    # University affiliation
    university_id: Optional[str] = None  # UUID as string

    # Host-specific fields
    company_name: Optional[str] = Field(None, max_length=255)
    company_description: Optional[str] = None

    # Student-specific fields
    year_of_study: Optional[str] = Field(None, max_length=50)
    gpa: Optional[str] = Field(None, max_length=10)
    major: Optional[str] = Field(None, max_length=255)

    @field_validator("name", "first_name", "last_name", mode="before")
    @classmethod
    def strip_name(cls, v: Optional[str]) -> Optional[str]:
        """Strip whitespace from name fields"""
        if isinstance(v, str):
            return v.strip() or None  # Return None if empty after strip
        return v


class StudentAffiliationRequest(BaseModel):
    """Request to affiliate with a university as a student"""
    university_id: str  # UUID as string
    university_email: EmailStr  # The user's university email for verification

    @field_validator("university_email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        """Strip whitespace from email"""
        if isinstance(v, str):
            return v.strip().lower()
        return v


class ForgotPasswordRequest(BaseModel):
    """Request password reset"""
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        """Strip whitespace from email"""
        if isinstance(v, str):
            return v.strip().lower()
        return v


class ResetPasswordRequest(BaseModel):
    """Reset password with token"""
    token: str
    new_password: str = Field(..., min_length=8, max_length=100)

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        """Validate password strength: 8+ chars, uppercase, lowercase, digit, symbol"""
        v = v.strip()
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not any(char.isupper() for char in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(char.islower() for char in v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(char.isdigit() for char in v):
            raise ValueError("Password must contain at least one digit")
        special_chars = "!@#$%^&*()_+-=[]{}|;:,.<>?/"
        if not any(char in special_chars for char in v):
            raise ValueError("Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?/)")
        return v


class VerifyResetTokenRequest(BaseModel):
    """Verify if a reset token is valid"""
    token: str


class ResendVerificationRequest(BaseModel):
    """Request to resend verification email"""
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        """Strip whitespace from email"""
        if isinstance(v, str):
            return v.strip().lower()
        return v


class VerifyCodeRequest(BaseModel):
    """Request to verify email with 6-digit code"""
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6)

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        """Strip whitespace from email"""
        if isinstance(v, str):
            return v.strip().lower()
        return v

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        """Validate code is 6 digits"""
        v = v.strip()
        if not v.isdigit() or len(v) != 6:
            raise ValueError("Code must be exactly 6 digits")
        return v


class SendVerificationCodeRequest(BaseModel):
    """Request to send a verification code to an email (before account creation)"""
    email: EmailStr

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().lower()
        return v


class VerifyCodeOnlyRequest(BaseModel):
    """Request to verify a code against pending_verifications (no account needed)"""
    email: EmailStr
    code: str = Field(..., min_length=6, max_length=6)

    @field_validator("email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().lower()
        return v

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        v = v.strip()
        if not v.isdigit() or len(v) != 6:
            raise ValueError("Code must be exactly 6 digits")
        return v


class ConfirmDeleteAccountRequest(BaseModel):
    """Request to confirm account deletion with 6-digit code"""
    code: str = Field(..., min_length=6, max_length=6)

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        v = v.strip()
        if not v.isdigit() or len(v) != 6:
            raise ValueError("Code must be exactly 6 digits")
        return v


class ChangePasswordRequest(BaseModel):
    """Request to change password (authenticated user)"""
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=100)

    @field_validator("new_password")
    @classmethod
    def password_strength(cls, v: str) -> str:
        """Validate password strength: 8+ chars, uppercase, lowercase, digit, symbol"""
        v = v.strip()
        if len(v) < 8:
            raise ValueError("Password must be at least 8 characters long")
        if not any(char.isupper() for char in v):
            raise ValueError("Password must contain at least one uppercase letter")
        if not any(char.islower() for char in v):
            raise ValueError("Password must contain at least one lowercase letter")
        if not any(char.isdigit() for char in v):
            raise ValueError("Password must contain at least one digit")
        special_chars = "!@#$%^&*()_+-=[]{}|;:,.<>?/"
        if not any(char in special_chars for char in v):
            raise ValueError("Password must contain at least one special character (!@#$%^&*()_+-=[]{}|;:,.<>?/)")
        return v


class ChangeUsernameRequest(BaseModel):
    """Request to change username with 20-day cooldown"""
    new_username: str = Field(..., min_length=5, max_length=50)

    @field_validator("new_username")
    @classmethod
    def validate_username(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Username cannot be empty")
        if v[0].isdigit():
            raise ValueError("Username cannot start with a digit")
        if not v.replace('_', '').replace('-', '').isalnum():
            raise ValueError("Username can only contain letters, numbers, underscores, and hyphens")
        if 'admin' in v.lower():
            raise ValueError("Username cannot contain 'admin'")
        return v.lower()


class InitiateEmailChangeRequest(BaseModel):
    """Request to initiate email change (sends verification code to new email)"""
    new_email: EmailStr

    @field_validator("new_email", mode="before")
    @classmethod
    def strip_email(cls, v: str) -> str:
        if isinstance(v, str):
            return v.strip().lower()
        return v


class VerifyEmailChangeRequest(BaseModel):
    """Request to verify email change with 6-digit code"""
    code: str = Field(..., min_length=6, max_length=6)

    @field_validator("code")
    @classmethod
    def validate_code(cls, v: str) -> str:
        v = v.strip()
        if not v.isdigit() or len(v) != 6:
            raise ValueError("Code must be exactly 6 digits")
        return v


# === Response Schemas ===

class UniversityInResponse(BaseModel):
    """University data in user response"""
    id: Union[UUID, str]
    name: str

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings before validation"""
        if isinstance(data, dict):
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
        elif hasattr(data, 'id') and isinstance(data.id, UUID):
            # Handle SQLAlchemy model objects
            if not isinstance(data, dict):
                data = {
                    'id': str(data.id),
                    'name': data.name
                }
        return data

    class Config:
        from_attributes = True


class UserResponse(BaseModel):
    """User data response"""
    id: Union[UUID, str]
    email: Optional[str] = None
    username: Optional[str] = None
    name: Optional[str] = None
    first_name: Optional[str] = None
    last_name: Optional[str] = None
    profile_picture: Optional[str] = None
    profile_data: Optional[Dict[str, Any]] = None
    university: Optional[UniversityInResponse] = None
    created_at: datetime
    role: str = "organizer"  # Default role for all users during integration

    # User type and host-specific fields
    user_type: str = "user"
    verification_status: str = "verified"  # pending, verified, rejected
    company_name: Optional[str] = None
    company_logo: Optional[str] = None
    company_description: Optional[str] = None

    # Student-specific fields
    year_of_study: Optional[str] = None
    gpa: Optional[str] = None
    major: Optional[str] = None
    university_name: Optional[str] = None  # Convenience field for university name

    # Student affiliation fields
    university_email: Optional[str] = None
    affiliation_requested_at: Optional[datetime] = None

    # Email verification
    email_verified: bool = False

    # Username/Email change cooldown
    username_changed_at: Optional[datetime] = None
    email_changed_at: Optional[datetime] = None

    # Blocking and connection status (set by endpoint, not from model)
    is_blocked: Optional[bool] = None  # Whether current user has blocked this user
    is_connected: Optional[bool] = None  # Whether users are connected

    @model_validator(mode='before')
    @classmethod
    def convert_uuids(cls, data):
        """Convert UUID fields to strings before validation"""
        if isinstance(data, dict):
            if 'id' in data and isinstance(data['id'], UUID):
                data['id'] = str(data['id'])
            # Add university_name if university exists
            if 'university' in data and data['university'] is not None:
                if isinstance(data['university'], dict):
                    data['university_name'] = data['university'].get('name')
                elif hasattr(data['university'], 'name'):
                    data['university_name'] = data['university'].name
        elif hasattr(data, 'id') and isinstance(data.id, UUID):
            # Handle SQLAlchemy model objects
            if not isinstance(data, dict):
                # Convert SQLAlchemy object to dict
                # Compute display name from first_name/last_name or use name field
                first_name = getattr(data, 'first_name', None) or ''
                last_name = getattr(data, 'last_name', None) or ''
                display_name = f"{first_name} {last_name}".strip() or data.name or data.email.split('@')[0] if data.email else 'Unknown'

                result = {
                    'id': str(data.id),
                    'email': data.email,
                    'username': getattr(data, 'username', None),
                    'name': display_name,
                    'first_name': first_name or None,
                    'last_name': last_name or None,
                    'profile_picture': data.profile_picture,
                    'profile_data': data.profile_data,
                    'created_at': data.created_at,
                    # User type and host fields
                    'user_type': getattr(data, 'user_type', 'user'),
                    'verification_status': getattr(data, 'verification_status', 'verified'),
                    'company_name': getattr(data, 'company_name', None),
                    'company_logo': getattr(data, 'company_logo', None),
                    'company_description': getattr(data, 'company_description', None),
                    # Student-specific fields
                    'year_of_study': getattr(data, 'year_of_study', None),
                    'gpa': getattr(data, 'gpa', None),
                    'major': getattr(data, 'major', None),
                    # Student affiliation fields
                    'university_email': getattr(data, 'university_email', None),
                    'affiliation_requested_at': getattr(data, 'affiliation_requested_at', None),
                    # Email verification
                    'email_verified': getattr(data, 'email_verified', False),
                    # Username/Email change cooldown
                    'username_changed_at': getattr(data, 'username_changed_at', None),
                    'email_changed_at': getattr(data, 'email_changed_at', None),
                }
                # Add university if it exists and is loaded
                if hasattr(data, 'university') and data.university is not None:
                    result['university'] = data.university
                    result['university_name'] = data.university.name
                return result
        return data

    class Config:
        from_attributes = True


class UserInDB(BaseModel):
    """User data including password hash (internal use only)"""
    id: str
    email: str
    password_hash: str
    name: str
    university_id: Optional[str]
    is_active: bool

    class Config:
        from_attributes = True


# === Standard API Response Wrappers ===

class UserResponseWrapper(BaseModel):
    """Standard success response wrapper for user data"""
    success: bool = True
    data: UserResponse


class UserListResponse(BaseModel):
    """Response for list of users"""
    success: bool = True
    data: list[UserResponse]
    meta: Optional[Dict[str, Any]] = None


