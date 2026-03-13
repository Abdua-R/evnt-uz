/**
 * Avatar Service
 * Handles avatar upload, display, and optimization
 *
 * Avatar Size Guidelines:
 * - Max upload: 5 MB
 * - Storage: 512x512 px (automatically compressed on server)
 * - Supported formats: JPEG, PNG, GIF, WebP
 */

import { api } from './api';

// Avatar configuration
export const AVATAR_CONFIG = {
  MAX_SIZE_MB: 5,
  MAX_SIZE_BYTES: 5 * 1024 * 1024,
  ACCEPTED_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
  ACCEPTED_EXTENSIONS: '.jpg,.jpeg,.png,.webp',
};

export interface AvatarUploadResponse {
  success: boolean;
  message: string;
  data: {
    id: string;
    profile_picture: string;
    [key: string]: any;
  };
}

/**
 * Validate file before upload
 */
export function validateAvatarFile(file: File): { valid: boolean; error?: string } {
  // Check file type
  if (!AVATAR_CONFIG.ACCEPTED_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: `Unsupported format. Allowed: JPEG, PNG, GIF, WebP`
    };
  }

  // Check file size
  if (file.size > AVATAR_CONFIG.MAX_SIZE_BYTES) {
    return {
      valid: false,
      error: `File too large. Maximum size: ${AVATAR_CONFIG.MAX_SIZE_MB} MB`
    };
  }

  return { valid: true };
}

/**
 * Upload avatar to server
 */
export async function uploadAvatar(file: File): Promise<AvatarUploadResponse> {
  const validation = validateAvatarFile(file);
  if (!validation.valid) {
    throw new Error(validation.error);
  }

  const formData = new FormData();
  formData.append('file', file);

  return api.postFormData<AvatarUploadResponse>('/users/me/avatar', formData);
}

/**
 * Delete current avatar
 */
export async function deleteAvatar(): Promise<{ success: boolean; message: string }> {
  return api.delete('/users/me/avatar');
}

/**
 * Get placeholder avatar URL based on name
 */
export function getPlaceholderAvatar(name: string): string {
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&size=512`;
}

/**
 * Get avatar URL with fallback
 */
export function getAvatarUrl(profilePicture: string | null | undefined, name: string): string {
  if (profilePicture) {
    return profilePicture;
  }
  return getPlaceholderAvatar(name);
}

/**
 * Create preview URL from file
 */
export function createAvatarPreview(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

export default {
  uploadAvatar,
  deleteAvatar,
  validateAvatarFile,
  getPlaceholderAvatar,
  getAvatarUrl,
  createAvatarPreview,
  AVATAR_CONFIG,
};
