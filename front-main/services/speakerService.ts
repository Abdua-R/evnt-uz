import { api } from './api';

export interface SpeakerProfile {
  id: string;
  name: string;
  email: string;
  title?: string;
  company?: string;
  bio?: string;
  photo_url?: string;
  linkedin_url?: string;
  twitter_url?: string;
  website_url?: string;
  is_active: boolean;
  created_at: string;
}

export interface SpeakerInvitation {
  id: string;
  event_id: string;
  event_title: string;
  event_date?: string;
  event_location?: string;
  role?: string;
  topic?: string;
  invitation_status: 'pending' | 'accepted' | 'declined';
  invitation_message?: string;
  invited_at: string;
  responded_at?: string;
}

export interface SpeakerEvent {
  id: string;
  event_id: string;
  event_title: string;
  event_date?: string;
  event_location?: string;
  role?: string;
  topic?: string;
}

const speakerService = {
  async getMyInvitations(): Promise<SpeakerInvitation[]> {
    return api.get('/speakers/me/invitations');
  },

  async respondToInvitation(invitationId: string, action: 'accept' | 'decline'): Promise<{ success: boolean; status: string }> {
    return api.put(`/speakers/me/invitations/${invitationId}/respond`, { action });
  },

  async getMyProfile(): Promise<SpeakerProfile> {
    return api.get('/speakers/me/profile');
  },

  async updateMyProfile(data: Partial<SpeakerProfile>): Promise<SpeakerProfile> {
    return api.put('/speakers/me/profile', data);
  },

  async getMyEvents(): Promise<SpeakerEvent[]> {
    return api.get('/speakers/me/events');
  },
};

export default speakerService;
