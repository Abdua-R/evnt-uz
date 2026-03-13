/**
 * Authentication service
 * Handles login, signup, and authentication state
 */

import { api } from './api';
import { User } from '../types';

export interface LoginRequest {
  identifier: string; // Can be email or username
  password: string;
}

export interface LoginResponse {
  access_token: string;
  refresh_token: string;
  token_type: string;
  expires_in: number;
}

export interface SignupRequest {
  first_name: string;
  last_name: string;
  email: string;
  username: string;
  password: string;
  // Optional fields
  role?: string;
  company?: string;
  location?: string;
  bio?: string;
  interests?: string;
  // User type: 'user', 'host', 'student', 'unihost', 'professor'
  user_type?: 'user' | 'host' | 'student' | 'unihost' | 'professor' | 'recruiter';
  // University ID (for students and uni hosts)
  university_id?: string;
  // Host-specific fields
  company_name?: string;
  company_description?: string;
  // Student-specific fields
  year_of_study?: string;
  // Terms and Privacy acceptance
  terms_accepted?: boolean;
  privacy_accepted?: boolean;
  // Signed email verification token (deferred signup flow)
  email_verification_token?: string;
}

export interface UserResponse {
  id: string; // UUID from backend
  name: string;
  email: string;
  username?: string;
  first_name?: string;
  last_name?: string;
  profile_picture?: string | null;
  profile_data?: {
    bio?: string;
    role?: string;
    company?: string;
    location?: string;
    website?: string;
    interests?: string[];
    skills?: string[];
    career_goals?: string;
  } | null;
  created_at: string;
  university?: {
    id: string;
    name: string;
  } | null;
  // User type and host fields
  user_type?: 'user' | 'host' | 'student' | 'unihost' | 'uni_admin' | 'recruiter';
  verification_status?: 'pending' | 'verified' | 'rejected';
  company_name?: string | null;
  company_logo?: string | null;
  company_description?: string | null;
  // Student-specific fields
  year_of_study?: string | null;
  gpa?: string | null;
  major?: string | null;
  university_name?: string | null;  // Convenience field from backend
  // Student affiliation fields
  university_email?: string | null;
  affiliation_requested_at?: string | null;
  // Username/Email change cooldown
  username_changed_at?: string | null;
  email_changed_at?: string | null;
  // Blocking and connection status (set when viewing other profiles)
  is_blocked?: boolean;
  is_connected?: boolean;
}

/**
 * Convert backend user response to frontend User type
 */
const mapUserResponse = (user: UserResponse): User => {
  // Use username from backend or generate from email as fallback
  const username = user.username || user.email.split('@')[0];

  // Extract profile data fields
  const profileData = user.profile_data || {};

  return {
    id: user.id, // Keep UUID as string for proper comparison
    name: user.name,
    firstName: user.first_name || undefined,
    lastName: user.last_name || undefined,
    username,
    email: user.email,
    avatar: user.profile_picture || undefined,
    profile_picture: user.profile_picture || undefined,
    bio: profileData.bio || undefined,
    role: profileData.role || undefined,
    position: profileData.role || undefined,
    company: profileData.company || undefined,
    location: profileData.location || undefined,
    website: profileData.website || undefined,
    interests: profileData.interests || [],
    eventsAttendedCount: 0, // Will be populated separately
    createdAt: user.created_at,
    // Blocking and connection status (set by API when viewing other profiles)
    is_blocked: user.is_blocked,
    is_connected: user.is_connected,
    // User type and host fields
    user_type: user.user_type || 'user',
    verification_status: user.verification_status || 'verified',
    company_name: user.company_name || undefined,
    company_logo: user.company_logo || undefined,
    company_description: user.company_description || undefined,
    // Student-specific fields
    year_of_study: user.year_of_study || undefined,
    gpa: user.gpa || undefined,
    major: user.major || undefined,
    university_name: user.university_name || user.university?.name || undefined,
    university_id: user.university?.id || undefined,
    skills: profileData.skills || [],
    career_goals: profileData.career_goals || undefined,
    // Student affiliation fields
    university_email: user.university_email || undefined,
    affiliation_requested_at: user.affiliation_requested_at || undefined,
    // Username/Email change cooldown
    username_changed_at: user.username_changed_at || undefined,
    email_changed_at: user.email_changed_at || undefined,
  };
};

const authService = {
  /**
   * Login user with email/username and password
   */
  async login(identifier: string, password: string): Promise<{ user: User; token: string }> {
    // Backend expects JSON with identifier (email or username) and password
    const response: LoginResponse = await api.post('/auth/login', {
      identifier,
      password,
    });

    // Store both access and refresh tokens
    api.setTokens(response.access_token, response.refresh_token, response.expires_in);

    // Fetch user profile
    const user = await this.getCurrentUser();

    return { user, token: response.access_token };
  },

  /**
   * Register new user
   * Note: Does NOT auto-login - user must verify email first
   */
  async signup(data: SignupRequest): Promise<{ user: User; requiresVerification: boolean }> {
    console.log('[authService] signup called with:', {
      email: data.email,
      username: data.username,
      first_name: data.first_name,
      last_name: data.last_name
    });

    // Backend expects: email, username, password, first_name, last_name, and optional profile data
    const requestBody = {
      email: data.email,
      username: data.username,
      password: data.password,
      first_name: data.first_name,
      last_name: data.last_name,
      // Optional profile data
      role: data.role,
      company: data.company,
      location: data.location,
      bio: data.bio,
      interests: data.interests,
      // User type and host fields
      user_type: data.user_type || 'user',
      company_name: data.company_name,
      company_description: data.company_description,
      // University ID for students and uni hosts
      university_id: data.university_id,
      // Student-specific fields
      year_of_study: data.year_of_study,
      // Terms and Privacy acceptance
      terms_accepted: data.terms_accepted || false,
      privacy_accepted: data.privacy_accepted || false,
      // Signed email verification token (deferred signup)
      email_verification_token: data.email_verification_token,
    };

    console.log('[authService] Sending register request:', requestBody);
    const response: any = await api.post('/auth/register', requestBody);
    console.log('[authService] Register response:', response);

    // Unwrap response: {success: true, data: UserResponse, tokens?: {...}}
    const userResponse: UserResponse = response.data;
    console.log('[authService] User response unwrapped:', userResponse);

    // If tokens are included (deferred signup with pre-verified email), store them
    if (response.tokens) {
      api.setTokens(response.tokens.access_token, response.tokens.refresh_token, response.tokens.expires_in);
    }

    // Map to User type
    const user = mapUserResponse(userResponse);

    // requiresVerification is false when tokens were returned (pre-verified)
    return { user, requiresVerification: !response.tokens };
  },

  /**
   * Check if username is available
   */
  async checkUsernameAvailability(username: string): Promise<{ available: boolean; message: string }> {
    try {
      const response: any = await api.get(`/auth/check-username/${username}`);
      return {
        available: response.available,
        message: response.message
      };
    } catch (error) {
      return {
        available: false,
        message: 'Error checking username availability'
      };
    }
  },

  /**
   * Check if email is already registered
   */
  async checkEmailAvailability(email: string): Promise<{ available: boolean; message: string }> {
    try {
      const response: any = await api.get(`/auth/check-email/${encodeURIComponent(email)}`);
      return {
        available: response.available,
        message: response.message
      };
    } catch (error) {
      return {
        available: true, // Allow to proceed on error
        message: 'Unable to check email'
      };
    }
  },

  /**
   * Send a verification code to an email (before account creation).
   * Used in deferred signup flow.
   */
  async sendVerificationCode(email: string): Promise<{ success: boolean; message: string }> {
    const response: any = await api.post('/auth/send-verification-code', { email });
    return {
      success: response.success,
      message: response.message,
    };
  },

  /**
   * Verify code without creating an account.
   * Returns a signed verification token as proof.
   */
  async verifyCodeOnly(email: string, code: string): Promise<{ verification_token: string }> {
    const response: any = await api.post('/auth/verify-code-only', { email, code });
    return {
      verification_token: response.verification_token,
    };
  },

  /**
   * Resend verification code (pre-signup flow)
   */
  async resendVerificationCode(email: string): Promise<{ success: boolean; message: string }> {
    const response: any = await api.post('/auth/resend-verification', { email });
    return {
      success: response.success,
      message: response.message
    };
  },

  /**
   * Get current authenticated user
   */
  async getCurrentUser(): Promise<User> {
    // Backend returns {success: true, data: UserResponse}
    const response: any = await api.get('/auth/me');
    const userResponse: UserResponse = response.data;
    return mapUserResponse(userResponse);
  },

  /**
   * Logout user
   */
  logout(): void {
    api.clearToken();
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated(): boolean {
    return !!api.getToken();
  },

  /**
   * Login with Google OAuth (existing accounts only)
   * @param credential - Google ID token from Google Sign-In
   * @throws Error with status 404 if no account exists
   */
  async loginWithGoogle(credential: string): Promise<{ user: User; token: string }> {
    const response: LoginResponse = await api.post('/auth/google', {
      credential,
    });

    // Store both access and refresh tokens
    api.setTokens(response.access_token, response.refresh_token, response.expires_in);

    // Fetch user profile
    const user = await this.getCurrentUser();

    return { user, token: response.access_token };
  },

  /**
   * Sign up with Google OAuth
   * @param credential - Google ID token from Google Sign-In
   * @param username - Chosen username
   * @param userType - 'user' or 'host'
   * @param termsAccepted - Whether user accepted terms
   * @param privacyAccepted - Whether user accepted privacy policy
   */
  async signupWithGoogle(
    credential: string,
    username: string,
    userType: 'user' | 'host' = 'user',
    termsAccepted: boolean = false,
    privacyAccepted: boolean = false
  ): Promise<{ user: User; token: string }> {
    const response: LoginResponse = await api.post('/auth/google/signup', {
      credential,
      username,
      user_type: userType,
      terms_accepted: termsAccepted,
      privacy_accepted: privacyAccepted,
    });

    // Store both access and refresh tokens
    api.setTokens(response.access_token, response.refresh_token, response.expires_in);

    // Fetch user profile
    const user = await this.getCurrentUser();

    return { user, token: response.access_token };
  },
};

export default authService;
export { mapUserResponse };
