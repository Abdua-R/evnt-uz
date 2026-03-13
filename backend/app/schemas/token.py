"""
Token schemas for authentication
"""
from pydantic import BaseModel


class Token(BaseModel):
    """JWT token response"""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds


class TokenRefresh(BaseModel):
    """Token refresh request"""
    refresh_token: str


class TokenRefreshResponse(BaseModel):
    """Token refresh response (only returns new access token)"""
    access_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds


class TokenPayload(BaseModel):
    """JWT token payload"""
    sub: str  # User ID
    exp: int  # Expiration timestamp
    type: str  # Token type (access or refresh)


class GoogleAuthRequest(BaseModel):
    """Google OAuth token request from frontend (login only)"""
    credential: str  # Google ID token from frontend


class GoogleSignupRequest(BaseModel):
    """Google OAuth signup request from frontend"""
    credential: str  # Google ID token from frontend
    username: str  # Chosen username
    user_type: str = "user"  # 'user' or 'host'
    terms_accepted: bool = False
    privacy_accepted: bool = False
