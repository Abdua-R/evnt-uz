/**
 * Notification service
 * Handles notifications API calls
 */

import { api } from './api';
import { Notification } from '../types';

export interface NotificationResponse {
  id: string; // UUID from backend
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  related_user_id?: string | null;
  related_event_id?: string | null;
  related_user_name?: string | null;
  related_event_title?: string | null;
  created_at: string;
}

/**
 * Map backend notification type to frontend type
 * Backend returns lowercase enum values like 'connection_request', 'connection_accepted', etc.
 */
const mapNotificationType = (type: string): Notification['type'] => {
  const typeMap: Record<string, Notification['type']> = {
    // Lowercase (actual backend values)
    'connection_request': 'connection_request',
    'connection_accepted': 'connection_accepted',
    'new_event': 'new_event',
    'event_reminder': 'event_reminder',
    'event_registration': 'event_registration',
    'event_updated': 'new_event',
    'event_cancelled': 'new_event',
    'new_comment': 'event_comment',
    'feedback_request': 'feedback_request',
    'registration_approved': 'registration_approved',
    'registration_rejected': 'registration_rejected',
    'registration_pending': 'registration_pending',
    'report_received': 'report_received',
    'new_report': 'new_report',
    'contact_message': 'contact_message',
    'host_approved': 'host_approved',
    'host_rejected': 'host_rejected',
    'student_verified': 'student_verified',
    'event_milestone_likes': 'event_milestone_likes',
    'event_milestone_registrations': 'event_milestone_registrations',
    // Uppercase (fallback in case backend format changes)
    'CONNECTION_REQUEST': 'connection_request',
    'CONNECTION_ACCEPTED': 'connection_accepted',
    'NEW_EVENT': 'new_event',
    'EVENT_REMINDER': 'event_reminder',
    'EVENT_REGISTRATION': 'event_registration',
    'EVENT_UPDATE': 'new_event',
    'EVENT_CANCELLED': 'new_event',
    'NEW_COMMENT': 'event_comment',
    'FEEDBACK_REQUEST': 'feedback_request',
    'REGISTRATION_APPROVED': 'registration_approved',
    'REGISTRATION_REJECTED': 'registration_rejected',
    'REGISTRATION_PENDING': 'registration_pending',
  };

  return typeMap[type] || 'new_event';
};

/**
 * Map backend notification response to frontend Notification
 */
const mapNotificationResponse = (notif: NotificationResponse): Notification => {
  // Create a simple user object if we have related user info
  const relatedUser = notif.related_user_name ? {
    id: notif.related_user_id || '', // Keep original UUID string
    name: notif.related_user_name,
    username: notif.related_user_name.toLowerCase().replace(/\s/g, ''),
    email: '',
    avatar: null,
    role: null,
    bio: null,
    company: null,
    location: null,
    joinedDate: new Date().toISOString(),
    eventsAttendedCount: 0,
    interests: [],
  } : undefined;

  return {
    id: notif.id, // Keep original UUID string
    type: mapNotificationType(notif.type),
    title: notif.title,
    message: notif.message,
    relatedId: notif.related_event_id || undefined,
    relatedUserId: notif.related_user_id || undefined,
    relatedUser,
    relatedEvent: notif.related_event_title ? { title: notif.related_event_title } : undefined,
    isRead: notif.is_read,
    createdAt: notif.created_at,
  };
};

const notificationService = {
  /**
   * Get all notifications for current user
   */
  async getNotifications(unreadOnly: boolean = false): Promise<Notification[]> {
    const params = unreadOnly ? { unread_only: true } : {};
    const response: any = await api.get('/notifications', params);
    // Backend returns {success: true, data: [...], meta: {...}}
    return response.data.map(mapNotificationResponse);
  },

  /**
   * Get unread notifications count
   */
  async getUnreadCount(): Promise<number> {
    const response: any = await api.get('/notifications/count');
    // Backend returns {success: true, data: {unread_count: number}}
    return response.data.unread_count;
  },

  /**
   * Mark notification(s) as read
   */
  async markAsRead(notificationId: number | string): Promise<void> {
    // Backend expects PUT /notifications/read with body {notification_ids: [id]}
    await api.put('/notifications/read', {
      notification_ids: [String(notificationId)]
    });
  },

  /**
   * Mark all notifications as read
   */
  async markAllAsRead(): Promise<void> {
    // Send empty notification_ids to mark all as read
    await api.put('/notifications/read', {
      notification_ids: null
    });
  },

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: number | string): Promise<void> {
    await api.delete(`/notifications/${notificationId}`);
  },
};

export default notificationService;
export { mapNotificationResponse };
