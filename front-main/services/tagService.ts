/**
 * Tag service
 * Handles all tag-related API calls
 */

import { api } from './api';

export interface Tag {
  id: string;
  name: string;
  slug: string;
  usage_count: number;
  created_at: string;
}

export interface TagListResponse {
  success: boolean;
  data: Tag[];
  total: number;
}

export interface TagDetailResponse {
  success: boolean;
  data: Tag;
}

const tagService = {
  /**
   * Get all tags with optional search and sorting
   */
  async getTags(params?: { search?: string; limit?: number; sort_by?: 'usage' | 'name' | 'newest' }): Promise<Tag[]> {
    const queryParams = new URLSearchParams();
    if (params?.search) queryParams.append('search', params.search);
    if (params?.limit) queryParams.append('limit', params.limit.toString());
    if (params?.sort_by) queryParams.append('sort_by', params.sort_by);

    const response = await api.get<TagListResponse>(`/tags/?${queryParams.toString()}`);
    return response.data || [];
  },

  /**
   * Get popular tags
   */
  async getPopularTags(limit: number = 20): Promise<Tag[]> {
    const response = await api.get<TagListResponse>(`/tags/popular/?limit=${limit}`);
    return response.data || [];
  },

  /**
   * Create a new tag
   */
  async createTag(name: string): Promise<Tag> {
    const response = await api.post<TagDetailResponse>('/tags/', { name });
    return response.data;
  },

  /**
   * Create multiple tags at once
   */
  async createTagsBulk(names: string[]): Promise<Tag[]> {
    const response = await api.post<TagListResponse>('/tags/bulk/', names);
    return response.data || [];
  },
};

export default tagService;
