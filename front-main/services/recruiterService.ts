import { api } from './api';

export interface Candidate {
  id: string;
  name?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
  profile_picture?: string;
  university_name?: string;
  major?: string;
  year_of_study?: string;
  gpa?: string;
  location?: string;
  skills?: string[];
  bio?: string;
  badge_count: number;
  competition_count: number;
  event_count: number;
  is_saved: boolean;
}

export interface CandidateDetail extends Candidate {
  career_goals?: string;
  work_experience?: {
    company: string;
    position: string;
    start_date?: string;
    end_date?: string;
    is_current?: boolean;
    description?: string;
  }[];
  badges?: {
    id: string;
    name: string;
    description?: string;
    badge_type?: string;
    awarded_at?: string;
  }[];
  competitions?: {
    id: string;
    event_id?: string;
    placement?: string;
    score?: number;
  }[];
}

export interface CandidateListResponse {
  candidates: Candidate[];
  total: number;
}

export interface SavedCandidate {
  id: string;
  candidate_id: string;
  candidate_name?: string;
  candidate_email?: string;
  candidate_university?: string;
  candidate_major?: string;
  candidate_picture?: string;
  pipeline_stage: string;
  notes?: string;
  created_at: string;
  updated_at: string;
}

export interface PipelineResponse {
  stages: Record<string, SavedCandidate[]>;
}

export interface PipelineStats {
  sourced: number;
  contacted: number;
  screening: number;
  interview: number;
  offer: number;
  hired: number;
  rejected: number;
  on_hold: number;
  total: number;
}

export interface RecruiterMessage {
  id: string;
  recruiter_id: string;
  candidate_id: string;
  subject: string;
  body: string;
  is_read: boolean;
  created_at: string;
  recruiter_name?: string;
  candidate_name?: string;
}

export interface Conversation {
  candidate_id: string;
  candidate_name?: string;
  candidate_picture?: string;
  last_message?: string;
  last_message_at?: string;
  unread_count: number;
  message_count: number;
}

export interface DashboardStats {
  saved_count: number;
  messages_sent: number;
  pipeline_by_stage: Record<string, number>;
  unread_messages: number;
}

export interface CompanyInfo {
  id: string;
  name: string;
  industry?: string;
  size?: string;
  website?: string;
  logo?: string;
  description?: string;
  contact_email?: string;
  contact_phone?: string;
  verification_status: string;
  created_at: string;
}

export type PipelineStage = 'sourced' | 'contacted' | 'screening' | 'interview' | 'offer' | 'hired' | 'rejected' | 'on_hold';

const recruiterService = {
  // Candidate Discovery
  async browseCandidates(params?: {
    search?: string;
    university_id?: string;
    major?: string;
    year_of_study?: string;
    min_gpa?: number;
    skills?: string;
    location?: string;
    skip?: number;
    limit?: number;
    sort_by?: string;
  }): Promise<CandidateListResponse> {
    return api.get('/recruiter/candidates', params);
  },

  async getCandidateDetail(userId: string): Promise<CandidateDetail> {
    return api.get(`/recruiter/candidates/${userId}`);
  },

  // Pipeline
  async getPipeline(): Promise<PipelineResponse> {
    return api.get('/recruiter/pipeline');
  },

  async saveCandidate(candidateId: string, notes?: string): Promise<SavedCandidate> {
    return api.post('/recruiter/pipeline', { candidate_id: candidateId, notes });
  },

  async updatePipeline(pipelineId: string, data: { pipeline_stage?: string; notes?: string }): Promise<SavedCandidate> {
    return api.put(`/recruiter/pipeline/${pipelineId}`, data);
  },

  async removeFromPipeline(pipelineId: string): Promise<{ success: boolean }> {
    return api.delete(`/recruiter/pipeline/${pipelineId}`);
  },

  async getPipelineStats(): Promise<PipelineStats> {
    return api.get('/recruiter/pipeline/stats');
  },

  // Messaging
  async sendMessage(candidateId: string, subject: string, body: string): Promise<RecruiterMessage> {
    return api.post('/recruiter/messages', { candidate_id: candidateId, subject, body });
  },

  async getConversations(): Promise<Conversation[]> {
    return api.get('/recruiter/messages');
  },

  async getThread(candidateId: string): Promise<RecruiterMessage[]> {
    return api.get(`/recruiter/messages/${candidateId}`);
  },

  async getUnreadCount(): Promise<{ unread_count: number }> {
    return api.get('/recruiter/messages/unread-count');
  },

  // Dashboard & Company
  async getDashboardStats(): Promise<DashboardStats> {
    return api.get('/recruiter/dashboard-stats');
  },

  async getCompany(): Promise<CompanyInfo> {
    return api.get('/recruiter/company');
  },

  async updateCompany(data: Partial<CompanyInfo>): Promise<CompanyInfo> {
    return api.put('/recruiter/company', data);
  },
};

export default recruiterService;
