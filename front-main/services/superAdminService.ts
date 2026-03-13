import { api } from './api';

// Types for Super Admin API responses
export interface PlatformStats {
  total_users: number;
  total_events: number;
  total_universities: number;
  pending_hosts: number;
  pending_students: number;
  pending_uni_admins: number;
  active_users: number;
  verified_users: number;
}

export interface SuperAdminUser {
  id: string;
  email: string;
  username: string | null;
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  user_type: string;
  verification_status: string;
  is_active: boolean;
  email_verified: boolean;
  company_name: string | null;
  university_id: string | null;
  university_name: string | null;
  created_at: string;
}

export interface UserListResponse {
  users: SuperAdminUser[];
  total: number;
  pending_count: number;
}

export interface University {
  id: string;
  name: string;
  domain: string;
  admin_count: number;
  user_count: number;
  created_at: string;
}

export interface UniversitiesResponse {
  universities: University[];
  total: number;
}

export interface VerifyUserRequest {
  action: 'verify' | 'reject';
  reason?: string;
}

export interface UpdateUserTypeRequest {
  user_type: string;
}

const superAdminService = {
  // Get platform-wide statistics
  async getStats(): Promise<PlatformStats> {
    return await api.get('/super-admin/stats');
  },

  // Get all users with optional filters
  async getUsers(params?: {
    user_type?: string;
    verification_status?: string;
    search?: string;
    skip?: number;
    limit?: number;
  }): Promise<UserListResponse> {
    const queryParams = new URLSearchParams();
    if (params?.user_type) queryParams.set('user_type', params.user_type);
    if (params?.verification_status) queryParams.set('verification_status', params.verification_status);
    if (params?.search) queryParams.set('search', params.search);
    if (params?.skip !== undefined) queryParams.set('skip', params.skip.toString());
    if (params?.limit !== undefined) queryParams.set('limit', params.limit.toString());

    const query = queryParams.toString();
    return await api.get(`/super-admin/users${query ? `?${query}` : ''}`);
  },

  // Get all pending users
  async getPendingUsers(): Promise<UserListResponse> {
    return await api.get('/super-admin/users/pending');
  },

  // Get a specific user
  async getUser(userId: string): Promise<SuperAdminUser> {
    return await api.get(`/super-admin/users/${userId}`);
  },

  // Verify or reject a user
  async verifyUser(userId: string, action: 'verify' | 'reject', reason?: string): Promise<any> {
    return await api.post(`/super-admin/users/${userId}/verify`, { action, reason });
  },

  // Update user type
  async updateUserType(userId: string, userType: string): Promise<any> {
    return await api.put(`/super-admin/users/${userId}/type`, { user_type: userType });
  },

  // Toggle user active status
  async toggleUserActive(userId: string): Promise<any> {
    return await api.put(`/super-admin/users/${userId}/toggle-active`);
  },

  // Delete a user
  async deleteUser(userId: string): Promise<any> {
    return await api.delete(`/super-admin/users/${userId}`);
  },

  // Get all universities
  async getUniversities(): Promise<UniversitiesResponse> {
    return await api.get('/super-admin/universities');
  },

  // Assign a user as uni_admin for a university
  async assignUniAdmin(universityId: string, userId: string): Promise<any> {
    return await api.post(`/super-admin/universities/${universityId}/assign-admin`, { user_id: userId });
  },
};

export default superAdminService;
