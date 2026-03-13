/**
 * User service
 * Handles user profile and user-related API calls
 */

import { api } from './api';
import { User, EventItem } from '../types';
import { mapUserResponse, UserResponse } from './authService';
import { mapEventResponse, EventResponse } from './eventService';

export interface UpdateProfileRequest {
  name?: string;
  firstName?: string;
  lastName?: string;
  username?: string;
  bio?: string;
  role?: string;
  position?: string;
  company?: string;
  location?: string;
  website?: string;
  avatar?: string;
  // University affiliation
  university_id?: string;
  // Host-specific fields
  company_name?: string;
  company_description?: string;
  // Student-specific fields
  year_of_study?: string;
  gpa?: string;
  major?: string;
  skills?: string[];
  career_goals?: string;
  interests?: string[];
  // "Other" university fields (stored in profile_data)
  requested_university_name?: string;
  requested_user_type?: string;
}

const userService = {
  /**
   * Get user by ID
   */
  async getUser(userId: number | string): Promise<User> {
    const response: any = await api.get(`/users/${userId}`);
    // Backend returns {success: true, data: UserResponse}
    const userResponse: UserResponse = response.data || response;
    return mapUserResponse(userResponse);
  },

  /**
   * Update current user's profile
   */
  async updateProfile(data: UpdateProfileRequest): Promise<User> {
    // Transform frontend field names to backend format
    const backendData: any = {};

    // First name / last name (stored as columns)
    if (data.firstName !== undefined) {
      backendData.first_name = data.firstName;
    }
    if (data.lastName !== undefined) {
      backendData.last_name = data.lastName;
    }

    if (data.name !== undefined) {
      backendData.name = data.name;
    }

    if (data.avatar !== undefined) {
      backendData.profile_picture = data.avatar;
    }

    // University affiliation
    if (data.university_id !== undefined) {
      backendData.university_id = data.university_id;
    }

    // Host-specific fields (stored as columns)
    if (data.company_name !== undefined) {
      backendData.company_name = data.company_name;
    }
    if (data.company_description !== undefined) {
      backendData.company_description = data.company_description;
    }

    // Student-specific fields (stored as columns)
    if (data.year_of_study !== undefined) {
      backendData.year_of_study = data.year_of_study;
    }
    if (data.gpa !== undefined) {
      backendData.gpa = data.gpa;
    }
    if (data.major !== undefined) {
      backendData.major = data.major;
    }

    // Other fields go into profile_data
    const profileData: any = {};
    if (data.bio !== undefined) profileData.bio = data.bio;
    // "position" on frontend maps to "role" in profile_data
    if (data.position !== undefined) profileData.role = data.position;
    else if (data.role !== undefined) profileData.role = data.role;
    if (data.company !== undefined) profileData.company = data.company;
    if (data.location !== undefined) profileData.location = data.location;
    if (data.website !== undefined) profileData.website = data.website;
    if (data.interests !== undefined) profileData.interests = data.interests;
    // Extended profile fields (stored in JSON)
    if (data.skills !== undefined) profileData.skills = data.skills;
    if (data.career_goals !== undefined) profileData.career_goals = data.career_goals;
    // "Other" university fields
    if (data.requested_university_name !== undefined) profileData.requested_university_name = data.requested_university_name;
    if (data.requested_user_type !== undefined) profileData.requested_user_type = data.requested_user_type;

    if (Object.keys(profileData).length > 0) {
      backendData.profile_data = profileData;
    }

    const response: any = await api.put('/users/me', backendData);
    // Backend returns {success: true, data: UserResponse}
    const userResponse: UserResponse = response.data || response;
    return mapUserResponse(userResponse);
  },

  /**
   * Disconnect current user from their university
   */
  async disconnectFromUniversity(): Promise<User> {
    const response: any = await api.post('/users/me/disconnect-university');
    const userResponse: UserResponse = response.data || response;
    return mapUserResponse(userResponse);
  },

  /**
   * Get current user's registered events
   */
  async getMyEvents(): Promise<EventItem[]> {
    const response: EventResponse[] = await api.get('/users/me/events');
    return response.map(mapEventResponse);
  },

  /**
   * Get current user's wishlisted events
   */
  async getWishlistedEvents(): Promise<EventItem[]> {
    // Backend doesn't have a dedicated wishlist endpoint yet
    // We'll need to filter events where is_wishlisted = true
    const allEvents: EventResponse[] = await api.get('/events');
    return allEvents
      .filter(event => event.is_wishlisted)
      .map(mapEventResponse);
  },

  /**
   * Get events created by current user with stats
   */
  async getCreatedEvents(): Promise<EventItem[]> {
    const response: any = await api.get('/users/me/created');
    // Backend returns { success, data, meta } format
    const events = response.data || response;
    return (Array.isArray(events) ? events : []).map(mapEventResponse);
  },

  /**
   * Search users by query
   */
  async searchUsers(query: string = ''): Promise<User[]> {
    const response: any = await api.get('/users', { search: query });
    // Backend returns { success: true, data: [...], meta: {...} }
    const users = response.data || response;
    return (Array.isArray(users) ? users : []).map(mapUserResponse);
  },

  /**
   * Get all users (for browse/discovery)
   */
  async getAllUsers(): Promise<User[]> {
    const response: any = await api.get('/users');
    // Backend returns { success: true, data: [...], meta: {...} }
    const users = response.data || response;
    return (Array.isArray(users) ? users : []).map(mapUserResponse);
  },

  // === Notification Preferences ===

  /**
   * Get notification preferences
   */
  async getNotificationPreferences(): Promise<any> {
    const response: any = await api.get('/users/me/notification-preferences');
    return response.data || response;
  },

  /**
   * Update notification preferences
   */
  async updateNotificationPreferences(data: any): Promise<any> {
    const response: any = await api.put('/users/me/notification-preferences', data);
    return response.data || response;
  },

  /**
   * Reset notification preferences to defaults
   */
  async resetNotificationPreferences(): Promise<any> {
    const response: any = await api.post('/users/me/notification-preferences/reset');
    return response.data || response;
  },

  // === Personal QR Code ===

  /**
   * Get QR code for current user's profile (base64)
   */
  async getProfileQRCode(): Promise<{ qr_code: string; profile_url: string }> {
    return api.get('/users/me/qr?format=base64');
  },

  // === User Blocking ===

  /**
   * Get list of blocked users
   */
  async getBlockedUsers(): Promise<{ data: any[]; count: number }> {
    const response: any = await api.get('/users/me/blocked');
    return response;
  },

  /**
   * Block a user
   */
  async blockUser(userId: string): Promise<void> {
    await api.post(`/users/${userId}/block`);
  },

  /**
   * Unblock a user
   */
  async unblockUser(userId: string): Promise<void> {
    await api.delete(`/users/${userId}/block`);
  },

  // === Password Change ===

  /**
   * Change password (requires current password)
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<{ success: boolean; message: string }> {
    const response: any = await api.put('/users/me/password', {
      current_password: currentPassword,
      new_password: newPassword,
    });
    return { success: response.success, message: response.message };
  },

  // === Username & Email Change ===

  /**
   * Change username (20-day cooldown)
   */
  async changeUsername(newUsername: string): Promise<User> {
    const response: any = await api.put('/users/me/username', { new_username: newUsername });
    const userResponse: UserResponse = response.data || response;
    return mapUserResponse(userResponse);
  },

  /**
   * Initiate email change (sends verification code to new email)
   */
  async initiateEmailChange(newEmail: string): Promise<{ success: boolean; message: string }> {
    const response: any = await api.put('/users/me/email', { new_email: newEmail });
    return { success: response.success, message: response.message };
  },

  /**
   * Verify email change with 6-digit code
   */
  async verifyEmailChange(code: string): Promise<User> {
    const response: any = await api.post('/users/me/email/verify', { code });
    const userResponse: UserResponse = response.data || response;
    return mapUserResponse(userResponse);
  },

  // === Account Deletion ===

  /**
   * Initiate account deletion (sends verification code to email)
   */
  async initiateAccountDeletion(): Promise<{ success: boolean; message: string }> {
    const response: any = await api.post('/users/me/delete/initiate');
    return { success: response.success, message: response.message };
  },

  /**
   * Confirm account deletion with 6-digit code
   */
  async confirmAccountDeletion(code: string): Promise<{ success: boolean; message: string }> {
    const response: any = await api.post('/users/me/delete/confirm', { code });
    return { success: response.success, message: response.message };
  },

  // === Device / Session Management ===

  /**
   * Get all active sessions (logged-in devices)
   */
  async getSessions(): Promise<DeviceSession[]> {
    const response: any = await api.get('/users/me/sessions');
    return response.data || [];
  },

  /**
   * Revoke (log out) a specific session
   */
  async revokeSession(sessionId: string): Promise<void> {
    await api.delete(`/users/me/sessions/${sessionId}`);
  },

  /**
   * Revoke all sessions except the current one
   */
  async revokeAllOtherSessions(): Promise<{ message: string }> {
    const response: any = await api.delete('/users/me/sessions');
    return { message: response.message };
  },
};

export interface DeviceSession {
  id: string;
  device_name: string;
  device_type: string;
  browser: string;
  os: string;
  ip_address: string;
  location: string | null;
  last_active: string;
  is_current: boolean;
}

export default userService;
