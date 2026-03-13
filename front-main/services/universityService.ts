/**
 * University service
 * Handles fetching universities for dropdowns and email domain detection
 */

import { api } from './api';

export interface University {
  id: string;
  name: string;
  domain: string;
  settings?: {
    branding?: {
      primary_color?: string;
      secondary_color?: string;
    };
    email_domains?: string[];
    require_email_verification?: boolean;
  };
}

export interface UniversityListResponse {
  universities: University[];
  total: number;
}

export interface DetectUniversityResponse {
  detected: boolean;
  university: University | null;
  domain: string | null;
}

const universityService = {
  /**
   * Get all universities
   */
  async getAll(search?: string): Promise<University[]> {
    const params = search ? `?search=${encodeURIComponent(search)}` : '';
    const response: UniversityListResponse = await api.get(`/universities/${params}`);
    return response.universities;
  },

  /**
   * Get university by ID
   */
  async getById(id: string): Promise<University> {
    return await api.get(`/universities/${id}`);
  },

  /**
   * Get university by domain
   */
  async getByDomain(domain: string): Promise<University> {
    return await api.get(`/universities/by-domain/${domain}`);
  },

  /**
   * Auto-detect university from email address
   * Returns the detected university or null if not found
   */
  async detectByEmail(email: string): Promise<DetectUniversityResponse> {
    return await api.get(`/universities/detect-by-email/${encodeURIComponent(email)}`);
  },

  /**
   * Validate that email domain matches selected university
   */
  validateEmailDomain(email: string, university: University): { valid: boolean; message: string } {
    if (!email.includes('@')) {
      return { valid: false, message: 'Invalid email format' };
    }

    const emailDomain = email.split('@')[1].toLowerCase();
    const uniDomain = university.domain.toLowerCase();

    // Check main domain
    if (emailDomain === uniDomain) {
      return { valid: true, message: 'Email matches university domain' };
    }

    // Check additional email domains in settings
    const additionalDomains = university.settings?.email_domains || [];
    if (additionalDomains.some(d => d.toLowerCase() === emailDomain)) {
      return { valid: true, message: 'Email matches university domain' };
    }

    return {
      valid: false,
      message: `Email domain (@${emailDomain}) does not match university domain (@${uniDomain})`
    };
  },
};

export default universityService;
