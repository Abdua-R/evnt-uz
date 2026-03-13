import { api } from './api';

export interface Badge {
  id: string;
  name: string;
  description?: string;
  type: 'best_student' | 'competition' | 'achievement';
  weight: number;
  awarded_by_name?: string;
  event_id?: string;
  event_title?: string;
  course_id?: string;
  course_name?: string;
  awarded_at: string;
}

export interface CompetitionResult {
  id: string;
  event_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  user_profile_picture?: string;
  placement: string;
  created_at: string;
}

export type PlacementType =
  | '1st_place'
  | '2nd_place'
  | '3rd_place'
  | 'finalist'
  | 'semifinalist'
  | 'quarterfinalist'
  | 'honorable_mention'
  | 'participant';

export const PLACEMENT_LABELS: Record<PlacementType, string> = {
  '1st_place': '1st Place',
  '2nd_place': '2nd Place',
  '3rd_place': '3rd Place',
  'finalist': 'Finalist',
  'semifinalist': 'Semi-finalist',
  'quarterfinalist': 'Quarter-finalist',
  'honorable_mention': 'Honorable Mention',
  'participant': 'Participant',
};

export interface AwardedBadge {
  id: string;
  name: string;
  description?: string;
  type: 'best_student' | 'competition' | 'achievement';
  weight: number;
  awarded_to_name: string;
  awarded_to_email: string;
  event_id?: string;
  event_title?: string;
  course_id?: string;
  course_name?: string;
  awarded_at: string;
}

const badgeService = {
  async getMyBadges(): Promise<Badge[]> {
    return api.get('/badges/me');
  },

  async getUserBadges(userId: string): Promise<Badge[]> {
    return api.get(`/badges/user/${userId}`);
  },

  async getAwardedByMe(): Promise<AwardedBadge[]> {
    return api.get('/badges/awarded-by-me');
  },

  async awardBestStudent(
    courseId: string,
    studentIds: string[],
    badgeName?: string,
    badgeDescription?: string
  ): Promise<Badge[]> {
    return api.post('/badges/best-student', {
      course_id: courseId,
      student_ids: studentIds,
      badge_name: badgeName,
      badge_description: badgeDescription,
    });
  },

  async getEventResults(eventId: string): Promise<CompetitionResult[]> {
    return api.get(`/badges/event/${eventId}/results`);
  },

  async recordResults(
    eventId: string,
    results: { user_id: string; placement: PlacementType }[]
  ): Promise<CompetitionResult[]> {
    return api.post(`/badges/event/${eventId}/results`, { results });
  },

  async deleteResult(eventId: string, resultId: string): Promise<{ success: boolean }> {
    return api.delete(`/badges/event/${eventId}/results/${resultId}`);
  },
};

export default badgeService;
