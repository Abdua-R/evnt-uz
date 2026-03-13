/**
 * University Admin service
 * Handles fetching pending users and verification actions
 */

import { api } from './api';

export interface PendingUser {
  id: string;
  email: string;
  username?: string;
  name: string;
  first_name?: string;
  last_name?: string;
  user_type: string;
  verification_status: string;
  company_name?: string;
  company_description?: string;
  profile_picture?: string;
  created_at: string;
  // Affiliation request fields
  university_email?: string;
  affiliation_requested_at?: string;
  is_affiliation_request?: boolean;
}

export interface PendingUsersResponse {
  pending_students: PendingUser[];
  pending_hosts: PendingUser[];
  pending_professors: PendingUser[];
  pending_affiliations: PendingUser[];
  total_pending: number;
}

export interface UniAdminStats {
  total_users: number;
  pending_students: number;
  pending_hosts: number;
  pending_professors: number;
  pending_affiliations: number;
  verified_students: number;
  verified_hosts: number;
  verified_professors: number;
  total_events: number;
  active_events: number;
}

export interface VerificationResponse {
  success: boolean;
  message: string;
  user_id: string;
  verification_status: string;
}

export interface UniversityUser {
  id: string;
  email: string;
  username?: string;
  name: string;
  first_name?: string;
  last_name?: string;
  user_type: string;
  verification_status: string;
  company_name?: string;
  profile_picture?: string;
  created_at: string;
  verified_at?: string;
}

export interface UniversityUsersResponse {
  students: UniversityUser[];
  hosts: UniversityUser[];
  professors: UniversityUser[];
  total: number;
}

export interface BulkVerificationResponse {
  success: boolean;
  processed: number;
  skipped: number;
  message: string;
}

export interface AnalyticsData {
  success: boolean;
  period_days: number;
  summary: {
    total_users: number;
    total_verified_users: number;
    total_events: number;
    total_registrations: number;
    total_views: number;
    total_likes: number;
    total_comments: number;
    total_wishlisted: number;
  };
  user_type_distribution: Record<string, number>;
  event_visibility: {
    public: number;
    private: number;
  };
  user_growth: { date: string; count: number }[];
  event_creation: { date: string; count: number }[];
  registration_trend: { date: string; count: number }[];
  view_trend: { date: string; count: number }[];
  like_trend: { date: string; count: number }[];
  comment_trend: { date: string; count: number }[];
}

export interface UniversityEvent {
  id: string;
  title: string;
  description?: string;
  category: string;
  image_url?: string;
  date_time: string;
  duration_minutes: number;
  location?: string;
  capacity?: number;
  is_public: boolean;
  status: string;
  view_count: number;
  created_at: string;
  creator_id: string;
  creator_name?: string;
  creator_email?: string;
  registration_count: number;
  like_count: number;
}

export interface UniversityEventsResponse {
  events: UniversityEvent[];
  total: number;
  upcoming: number;
  past: number;
}

const uniAdminService = {
  /**
   * Get dashboard statistics
   */
  async getStats(): Promise<UniAdminStats> {
    return await api.get('/uni-admin/stats');
  },

  /**
   * Get pending students and hosts
   */
  async getPendingUsers(): Promise<PendingUsersResponse> {
    return await api.get('/uni-admin/pending');
  },

  /**
   * Verify a pending user (approve)
   */
  async verifyUser(userId: string): Promise<VerificationResponse> {
    return await api.post(`/uni-admin/verify/${userId}`, { action: 'verify' });
  },

  /**
   * Reject a pending user
   */
  async rejectUser(userId: string): Promise<VerificationResponse> {
    return await api.post(`/uni-admin/verify/${userId}`, { action: 'reject' });
  },

  /**
   * Bulk verify multiple pending users
   */
  async bulkVerify(userIds: string[]): Promise<BulkVerificationResponse> {
    return await api.post('/uni-admin/bulk-verify', { user_ids: userIds, action: 'verify' });
  },

  /**
   * Bulk reject multiple pending users
   */
  async bulkReject(userIds: string[]): Promise<BulkVerificationResponse> {
    return await api.post('/uni-admin/bulk-verify', { user_ids: userIds, action: 'reject' });
  },

  /**
   * Remove a verified user from the university
   */
  async unverifyUser(userId: string): Promise<{ success: boolean; message: string }> {
    return await api.post(`/uni-admin/unverify/${userId}`);
  },

  /**
   * Get all verified users (students and hosts)
   */
  async getUsers(): Promise<UniversityUsersResponse> {
    return await api.get('/uni-admin/users');
  },

  /**
   * Get all university events
   */
  async getEvents(): Promise<UniversityEventsResponse> {
    return await api.get('/uni-admin/events');
  },

  /**
   * Get university analytics
   */
  async getAnalytics(days: number = 30): Promise<AnalyticsData> {
    return await api.get(`/uni-admin/analytics?days=${days}`);
  },

  /**
   * Update university name
   */
  async updateUniversityName(name: string): Promise<{ success: boolean; university_name: string }> {
    return await api.put('/uni-admin/university-name', { name });
  },
};

export default uniAdminService;
