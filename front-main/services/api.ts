/**
 * Base API client configuration
 * Handles HTTP requests, authentication, token refresh, and error handling
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';

// Storage keys
const TOKEN_KEY = 'evnthub_token';
const REFRESH_TOKEN_KEY = 'evnthub_refresh_token';
const USER_KEY = 'evnthub_user';
const TOKEN_EXPIRY_KEY = 'evnthub_token_expiry';
const REFRESH_TOKEN_EXPIRY_KEY = 'evnthub_refresh_token_expiry';

// Session duration in milliseconds (24 hours for access token)
const SESSION_DURATION_MS = 24 * 60 * 60 * 1000;
// Refresh token duration (30 days)
const REFRESH_TOKEN_DURATION_MS = 30 * 24 * 60 * 60 * 1000;
// Proactive refresh when less than 5 minutes remaining (on next API call)
const REFRESH_THRESHOLD_MS = 5 * 60 * 1000;

interface ApiError {
  message: string;
  status: number;
  detail?: any;
}

interface RefreshResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

class ApiClient {
  private baseURL: string;
  private isRefreshing: boolean = false;
  private refreshPromise: Promise<string | null> | null = null;

  constructor(baseURL: string) {
    this.baseURL = baseURL;
    // No background polling - we use lazy/reactive refresh on 401
  }

  /**
   * Get stored auth token
   */
  getToken(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  }

  /**
   * Get stored refresh token
   */
  getRefreshToken(): string | null {
    return localStorage.getItem(REFRESH_TOKEN_KEY);
  }

  /**
   * Store auth tokens and expiration times
   */
  setTokens(accessToken: string, refreshToken: string, expiresIn?: number): void {
    localStorage.setItem(TOKEN_KEY, accessToken);
    localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);

    // Store when the access token will expire
    const accessExpiry = Date.now() + (expiresIn ? expiresIn * 1000 : SESSION_DURATION_MS);
    localStorage.setItem(TOKEN_EXPIRY_KEY, accessExpiry.toString());

    // Store when the refresh token will expire (7 days from now)
    const refreshExpiry = Date.now() + REFRESH_TOKEN_DURATION_MS;
    localStorage.setItem(REFRESH_TOKEN_EXPIRY_KEY, refreshExpiry.toString());
  }

  /**
   * Store auth token and expiration time (backwards compatibility)
   */
  setToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    const expiryTime = Date.now() + SESSION_DURATION_MS;
    localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());
  }

  /**
   * Remove all auth tokens
   */
  clearToken(): void {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_EXPIRY_KEY);
    localStorage.removeItem(REFRESH_TOKEN_EXPIRY_KEY);
  }

  /**
   * Get token expiration time
   */
  getTokenExpiry(): number | null {
    const expiry = localStorage.getItem(TOKEN_EXPIRY_KEY);
    return expiry ? parseInt(expiry, 10) : null;
  }

  /**
   * Get refresh token expiration time
   */
  getRefreshTokenExpiry(): number | null {
    const expiry = localStorage.getItem(REFRESH_TOKEN_EXPIRY_KEY);
    return expiry ? parseInt(expiry, 10) : null;
  }

  /**
   * Get time remaining until token expires (in milliseconds)
   */
  getTimeUntilExpiry(): number {
    const expiry = this.getTokenExpiry();
    if (!expiry) return 0;
    return Math.max(0, expiry - Date.now());
  }

  /**
   * Check if access token is expired
   */
  isTokenExpired(): boolean {
    const expiry = this.getTokenExpiry();
    if (!expiry) return true;
    return Date.now() >= expiry;
  }

  /**
   * Check if refresh token is expired
   */
  isRefreshTokenExpired(): boolean {
    const expiry = this.getRefreshTokenExpiry();
    if (!expiry) return true;
    return Date.now() >= expiry;
  }

  /**
   * Check if token will expire soon (within given milliseconds)
   */
  willExpireSoon(withinMs: number = REFRESH_THRESHOLD_MS): boolean {
    const timeLeft = this.getTimeUntilExpiry();
    return timeLeft > 0 && timeLeft <= withinMs;
  }

  /**
   * Refresh the access token using the refresh token
   */
  async refreshAccessToken(): Promise<string | null> {
    // If already refreshing, wait for that to complete
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    const refreshToken = this.getRefreshToken();
    if (!refreshToken) {
      console.log('[API] No refresh token available');
      return null;
    }

    // Check if refresh token is expired
    if (this.isRefreshTokenExpired()) {
      console.log('[API] Refresh token expired, user needs to re-login');
      this.clearToken();
      return null;
    }

    this.isRefreshing = true;
    this.refreshPromise = this.doRefresh(refreshToken);

    try {
      const result = await this.refreshPromise;
      return result;
    } finally {
      this.isRefreshing = false;
      this.refreshPromise = null;
    }
  }

  /**
   * Perform the actual token refresh
   */
  private async doRefresh(refreshToken: string): Promise<string | null> {
    try {
      console.log('[API] Refreshing access token...');

      const response = await fetch(`${this.baseURL}/auth/refresh`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ refresh_token: refreshToken }),
      });

      if (!response.ok) {
        console.error('[API] Token refresh failed:', response.status);
        // If refresh fails with 401, clear tokens and redirect to login
        if (response.status === 401) {
          this.clearToken();
          // Force redirect to login — account may have been deleted or session invalidated
          if (!window.location.pathname.includes('/login')) {
            window.location.href = '/login';
          }
        }
        return null;
      }

      const data: RefreshResponse = await response.json();
      console.log('[API] Token refreshed successfully');

      // Update access token (keep the same refresh token)
      localStorage.setItem(TOKEN_KEY, data.access_token);
      const expiryTime = Date.now() + (data.expires_in * 1000);
      localStorage.setItem(TOKEN_EXPIRY_KEY, expiryTime.toString());

      return data.access_token;
    } catch (error) {
      console.error('[API] Token refresh error:', error);
      return null;
    }
  }

  /**
   * Ensure we have a valid token before making a request
   */
  private async ensureValidToken(): Promise<string | null> {
    const token = this.getToken();

    if (!token) {
      return null;
    }

    // If token is expired or expiring soon, try to refresh
    if (this.isTokenExpired() || this.willExpireSoon()) {
      const newToken = await this.refreshAccessToken();
      return newToken;
    }

    return token;
  }

  /**
   * Generic request handler with automatic token refresh
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    skipTokenRefresh: boolean = false
  ): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    // Get valid token (refresh if needed)
    const token = skipTokenRefresh ? this.getToken() : await this.ensureValidToken();

    // Default headers
    const headers: HeadersInit = {
      'Content-Type': 'application/json',
      ...options.headers,
    };

    // Add authorization header if token exists
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const config: RequestInit = {
      ...options,
      headers,
      mode: 'cors',
    };

    try {
      const response = await fetch(url, config);

      // Handle non-JSON responses (like 204 No Content)
      if (response.status === 204) {
        return {} as T;
      }

      const data = await response.json();

      if (!response.ok) {
        // If 401 and we have a refresh token, try to refresh and retry
        if (response.status === 401 && !skipTokenRefresh && this.getRefreshToken()) {
          const newToken = await this.refreshAccessToken();
          if (newToken) {
            // Retry the request with new token
            return this.request<T>(endpoint, options, true);
          }
        }

        const error: ApiError = {
          message: typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? data.detail.map((e: any) => e.msg || String(e)).join('; ') : data.message || 'An error occurred',
          status: response.status,
          detail: data,
        };
        throw error;
      }

      return data as T;
    } catch (error: any) {
      // Network errors or JSON parsing errors
      if (!error.status) {
        throw {
          message: 'Network error. Please check your connection.',
          status: 0,
          detail: error,
        } as ApiError;
      }
      throw error;
    }
  }

  /**
   * GET request
   */
  async get<T>(endpoint: string, params?: Record<string, any>): Promise<T> {
    let url = endpoint;
    if (params) {
      const queryString = new URLSearchParams(
        Object.entries(params)
          .filter(([_, value]) => value !== undefined && value !== null && value !== '')
          .reduce((acc, [key, value]) => ({ ...acc, [key]: String(value) }), {})
      ).toString();
      if (queryString) {
        url += `?${queryString}`;
      }
    }

    return this.request<T>(url, { method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'POST',
      body: JSON.stringify(body),
    });
  }

  /**
   * PUT request
   */
  async put<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PUT',
      body: JSON.stringify(body),
    });
  }

  /**
   * PATCH request
   */
  async patch<T>(endpoint: string, body?: any): Promise<T> {
    return this.request<T>(endpoint, {
      method: 'PATCH',
      body: JSON.stringify(body),
    });
  }

  /**
   * DELETE request
   */
  async delete<T>(endpoint: string): Promise<T> {
    return this.request<T>(endpoint, { method: 'DELETE' });
  }

  /**
   * POST request with FormData (for file uploads)
   */
  async postFormData<T>(endpoint: string, formData: FormData): Promise<T> {
    const url = `${this.baseURL}${endpoint}`;

    // Ensure valid token before upload
    const token = await this.ensureValidToken();

    const headers: HeadersInit = {};
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: formData,
      });

      const data = await response.json();

      if (!response.ok) {
        // If 401, try to refresh and retry
        if (response.status === 401 && this.getRefreshToken()) {
          const newToken = await this.refreshAccessToken();
          if (newToken) {
            // Retry with new token
            const retryHeaders: HeadersInit = {
              'Authorization': `Bearer ${newToken}`,
            };
            const retryResponse = await fetch(url, {
              method: 'POST',
              headers: retryHeaders,
              body: formData,
            });
            return retryResponse.json();
          }
        }

        const error: ApiError = {
          message: typeof data.detail === 'string' ? data.detail : Array.isArray(data.detail) ? data.detail.map((e: any) => e.msg || String(e)).join('; ') : data.message || 'An error occurred',
          status: response.status,
          detail: data,
        };
        throw error;
      }

      return data as T;
    } catch (error: any) {
      if (!error.status) {
        throw {
          message: 'Network error. Please check your connection.',
          status: 0,
          detail: error,
        } as ApiError;
      }
      throw error;
    }
  }
}

// Export singleton instance
export const api = new ApiClient(API_BASE_URL);

// Export types
export type { ApiError };
