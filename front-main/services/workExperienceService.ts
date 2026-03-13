/**
 * Work Experience service
 * Handles work experience API calls
 */

import { api } from './api';
import { WorkExperience } from '../types';

export interface CreateWorkExperienceRequest {
  company: string;
  position: string;
  description?: string;
  start_date: string;
  end_date?: string;
  is_current?: boolean;
}

export interface UpdateWorkExperienceRequest {
  company?: string;
  position?: string;
  description?: string;
  start_date?: string;
  end_date?: string;
  is_current?: boolean;
}

interface WorkExperienceResponse {
  id: string;
  user_id: string;
  company: string;
  position: string;
  description?: string;
  start_date: string;
  end_date?: string;
  is_current: boolean;
  created_at: string;
  updated_at: string;
}

const mapWorkExperienceResponse = (exp: WorkExperienceResponse): WorkExperience => ({
  id: exp.id,
  company: exp.company,
  position: exp.position,
  description: exp.description,
  start_date: exp.start_date,
  end_date: exp.end_date,
  is_current: exp.is_current,
});

const workExperienceService = {
  /**
   * Get current user's work experiences
   */
  async getMyWorkExperiences(): Promise<WorkExperience[]> {
    const response: any = await api.get('/work-experience');
    const experiences = response.data || response;
    return (Array.isArray(experiences) ? experiences : []).map(mapWorkExperienceResponse);
  },

  /**
   * Get another user's work experiences
   */
  async getUserWorkExperiences(userId: string): Promise<WorkExperience[]> {
    const response: any = await api.get(`/work-experience/user/${userId}`);
    const experiences = response.data || response;
    return (Array.isArray(experiences) ? experiences : []).map(mapWorkExperienceResponse);
  },

  /**
   * Create a new work experience entry
   */
  async createWorkExperience(data: CreateWorkExperienceRequest): Promise<WorkExperience> {
    const response: any = await api.post('/work-experience', data);
    const experience = response.data || response;
    return mapWorkExperienceResponse(experience);
  },

  /**
   * Update a work experience entry
   */
  async updateWorkExperience(id: string, data: UpdateWorkExperienceRequest): Promise<WorkExperience> {
    const response: any = await api.put(`/work-experience/${id}`, data);
    const experience = response.data || response;
    return mapWorkExperienceResponse(experience);
  },

  /**
   * Delete a work experience entry
   */
  async deleteWorkExperience(id: string): Promise<void> {
    await api.delete(`/work-experience/${id}`);
  },
};

export default workExperienceService;
