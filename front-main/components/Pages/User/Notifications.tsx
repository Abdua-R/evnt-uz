import React from 'react';
import {
  Bell,
  Calendar,
  UserPlus,
  UserCheck,
  Clock,
  Check,
  CheckCheck,
  ChevronRight,
  Heart,
  MessageCircle,
  Star,
} from 'lucide-react';
import { Button } from '../../UI/Button';
import { PageType, Notification } from '../../../types';
import { useAuth } from '../../../context/AuthContext';

interface NotificationsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const Notifications: React.FC<NotificationsProps> = ({ onNavigate }) => {
  const {
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    isHost,
    isAdmin,
  } = useAuth();

  // Filter out notifications older than a week
  const displayNotifications = notifications.filter(notification => {
    const date = new Date(notification.createdAt);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / 86400000);
    return diffDays < 7;
  });

  // Count unread notifications from filtered list
  const displayUnreadCount = displayNotifications.filter(n => !n.isRead).length;

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'new_event':
        return { icon: Calendar, className: 'notifications-icon event' };
      case 'connection_request':
        return { icon: UserPlus, className: 'notifications-icon connection' };
      case 'connection_accepted':
        return { icon: UserCheck, className: 'notifications-icon connection' };
      case 'event_reminder':
        return { icon: Clock, className: 'notifications-icon reminder' };
      case 'event_registration':
        return { icon: UserPlus, className: 'notifications-icon event' };
      case 'event_like':
        return { icon: Heart, className: 'notifications-icon connection' };
      case 'event_comment':
        return { icon: MessageCircle, className: 'notifications-icon reminder' };
      case 'feedback_request':
        return { icon: Star, className: 'notifications-icon event' };
      default:
        return { icon: Bell, className: 'notifications-icon event' };
    }
  };

  const formatTime = (dateString: string) => {
    // Parse date - if no timezone info, treat as UTC (backend sends UTC)
    let dateStr = dateString;
    if (!dateStr.endsWith('Z') && !dateStr.includes('+')) {
      dateStr = dateStr + 'Z';
    }

    const date = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();

    // If negative (future date), might be clock skew - treat as "just now"
    if (diffMs < 0) return '1m';

    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffSeconds / 3600);
    const diffDays = Math.floor(diffSeconds / 86400);

    // Less than 1 minute
    if (diffMins < 1) return '1m';
    // Less than 1 hour (show minutes)
    if (diffMins < 60) return `${diffMins}m`;
    // Less than 1 day (show hours)
    if (diffHours < 24) return `${diffHours}h`;
    // Less than 1 week (show days)
    if (diffDays < 7) return `${diffDays}d`;
    // Older than a week
    return null;
  };

  const handleNotificationClick = (notification: Notification) => {
    console.log('[Notifications] Click handler called:', {
      id: notification.id,
      type: notification.type,
      relatedId: notification.relatedId,
      isHost
    });

    markNotificationAsRead(notification.id);

    // Navigate based on notification type
    switch (notification.type) {
      case 'new_event':
      case 'event_reminder':
        // Navigate to the related event
        if (notification.relatedId) {
          onNavigate('eventdetail', { eventId: notification.relatedId, redirectTo: 'notifications', redirectData: {} });
        }
        break;
      case 'connection_request':
        // Navigate to connections page with requests tab
        onNavigate('connections', { tab: 'requests' });
        break;
      case 'connection_accepted':
        // Just mark as read, don't navigate
        // User will already be notified visually
        break;
      case 'event_registration':
      case 'event_like':
        // These are host notifications - don't navigate on card click
        if (isHost) {
          return;
        }
        // For non-hosts, navigate to the related event
        if (notification.relatedId) {
          onNavigate('eventdetail', { eventId: notification.relatedId, redirectTo: 'notifications', redirectData: {} });
        }
        break;
      case 'event_comment':
        // Navigate to event and scroll to comments section
        if (notification.relatedId) {
          onNavigate('eventdetail', { eventId: notification.relatedId, openComments: true, redirectTo: 'notifications', redirectData: {} });
        }
        break;
      case 'feedback_request':
        // Navigate to event details with comments section open
        if (notification.relatedId) {
          onNavigate('eventdetail', { eventId: notification.relatedId, openComments: true, redirectTo: 'notifications', redirectData: {} });
        }
        break;
      default:
        // Default: try to navigate to related event if available
        if (notification.relatedId) {
          onNavigate('eventdetail', { eventId: notification.relatedId, redirectTo: 'notifications', redirectData: {} });
        }
        break;
    }
  };

  const handleUserClick = (e: React.MouseEvent, notification: Notification) => {
    e.stopPropagation();
    if (notification.relatedUser) {
      markNotificationAsRead(notification.id);
      onNavigate('userprofile', { userId: notification.relatedUser.id });
    }
  };

  const handleEventClick = (e: React.MouseEvent, notification: Notification) => {
    e.stopPropagation();
    if (notification.relatedId) {
      markNotificationAsRead(notification.id);
      onNavigate('eventdetail', { eventId: notification.relatedId, redirectTo: 'notifications', redirectData: {} });
    }
  };

  // Host notification types (non-clickable cards)
  const isHostNotificationType = (type: string) => {
    return ['event_registration', 'event_like'].includes(type);
  };

  // Admin notification types - all admin notifications are non-clickable (no navigation)
  const isAdminNotificationType = () => isAdmin;

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              {isAdmin ? 'Admin Alerts' : 'Your Alerts'}
            </span>
          </div>
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
               Notifications
              </h1>
              {displayUnreadCount > 0 && (
                <p className="text-gray-500 text-base font-medium max-w-xl">
                  You have {displayUnreadCount} unread notification{displayUnreadCount !== 1 ? 's' : ''}
                </p>
              )}
            </div>
            {displayUnreadCount > 0 && (
              <Button
                onClick={markAllNotificationsAsRead}
                className="text-sm px-3 md:px-6"
              >
                <CheckCheck size={18} />
                <span className="hidden md:inline">Mark All Read</span>
              </Button>
            )}
          </div>
        </div>

        {/* Notifications List */}
        {displayNotifications.length > 0 ? (
          <div className="space-y-3">
              {displayNotifications.map((notification) => {
                const { icon: Icon } = getNotificationIcon(notification.type);
                const isHostType = isHostNotificationType(notification.type);
                const isAdminType = isAdminNotificationType();

                const iconBg = 'bg-gray-100 text-gray-700';

                return (
                  <div
                    key={notification.id}
                    onClick={() => !isAdminType && handleNotificationClick(notification)}
                    className={`flex gap-4 p-5 rounded-2xl border shadow-sm ${!notification.isRead
                      ? 'bg-red-50/30 border-red-200/50'
                      : 'bg-white border-gray-100'
                      } ${isHostType || isAdminType ? 'cursor-default' : 'cursor-pointer'}`}
                  >
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${iconBg}`}>
                      <Icon size={20} />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-gray-900 mb-0.5">
                            {notification.title}
                          </h3>
                          {isAdminType ? (
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {notification.message}
                            </p>
                          ) : notification.type === 'event_comment' ? (
                            <p className="text-sm text-gray-500">
                              <button
                                onClick={(e) => handleUserClick(e, notification)}
                                className="text-[#FF0000] hover:underline font-medium"
                              >
                                {notification.relatedUser?.name}
                              </button>
                              {' commented on '}
                              <span className="text-gray-900 font-medium">
                                {notification.relatedEvent?.title}
                              </span>
                            </p>
                          ) : isHostType ? (
                            <p className="text-sm text-gray-500">
                              <button
                                onClick={(e) => handleUserClick(e, notification)}
                                className="text-[#FF0000] hover:underline font-medium"
                              >
                                {notification.relatedUser?.name}
                              </button>
                              {' '}
                              {notification.type === 'event_registration' && 'registered for'}
                              {notification.type === 'event_like' && 'liked'}
                              {' '}
                              <button
                                onClick={(e) => handleEventClick(e, notification)}
                                className="text-[#FF0000] hover:underline font-medium"
                              >
                                {notification.relatedEvent?.title}
                              </button>
                            </p>
                          ) : (
                            <p className="text-sm text-gray-500 line-clamp-2">
                              {notification.message}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <span className="text-xs text-gray-400">
                            {formatTime(notification.createdAt)}
                          </span>
                          {!notification.isRead && (
                            <div className="w-2 h-2 rounded-full bg-[#FF0000]" />
                          )}
                        </div>
                      </div>

                      {!isHostType && !isAdminType && notification.type !== 'connection_accepted' && (
                        <div className="mt-2 flex items-center gap-1 text-xs text-[#FF0000] font-medium">
                          <span>View details</span>
                          <ChevronRight size={12} />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        ) : (
          <div className="text-center py-12 md:py-28 bg-white rounded-2xl md:rounded-3xl border border-gray-100 shadow-sm">
            <div className="w-16 h-16 md:w-24 md:h-24 mx-auto mb-4 md:mb-6 rounded-full bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center shadow-sm">
              <Bell className="w-8 h-8 md:w-12 md:h-12 text-gray-300" />
            </div>
            <h3 className="text-xl md:text-3xl font-black text-gray-900 mb-2 md:mb-3 uppercase tracking-tight px-4">All Caught Up!</h3>
            <p className="text-gray-500 mb-6 md:mb-8 max-w-md mx-auto text-xs md:text-base px-6">
              {isAdmin
                ? "No new admin notifications. The platform is running smoothly!"
                : isHost
                  ? "You don't have any notifications right now. Check back later for updates on your events!"
                  : "You don't have any notifications right now. Check back later or explore events to get updates!"}
            </p>
            {!isHost && !isAdmin && (
              <Button
                onClick={() => onNavigate('allevents')}
                className="text-xs md:text-sm px-4 md:px-6"
              >
                Explore Events
                <ChevronRight className="w-4 h-4 md:w-[18px] md:h-[18px]" />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
