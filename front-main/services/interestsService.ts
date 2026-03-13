/**
 * Interests service
 * Handles fetching available interests from backend
 */

import { api } from './api';

export interface Interest {
  id: string;
  name: string;
  category: string;
}

const interestsService = {
  /**
   * Get all available interests
   */
  async getInterests(): Promise<Interest[]> {
    try {
      const response: any = await api.get('/interests');
      return response.data || [];
    } catch (error) {
      console.error('Failed to fetch interests:', error);
      return [];
    }
  },
};

export default interestsService;
