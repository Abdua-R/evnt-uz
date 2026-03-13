import React, { useState, useEffect, useMemo } from 'react';
import { Calendar, Loader2 } from 'lucide-react';
import { EventItem, PageType, User as UserType } from '../../../types';
import eventService from '../../../services/eventService';
import userService from '../../../services/userService';
import { getAvatarUrl } from '../../../services/avatarService';
import { EventCard } from './EventCard';

interface OrganizerEventsProps {
  onNavigate: (page: PageType, data?: any) => void;
  organizerId: string;
  organizerName: string;
}

export const OrganizerEvents: React.FC<OrganizerEventsProps> = ({
  onNavigate,
  organizerId,
}) => {
  const [events, setEvents] = useState<EventItem[]>([]);
  const [profileUser, setProfileUser] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Fetch user profile
  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const userData = await userService.getUser(organizerId);
        setProfileUser(userData);
      } catch (error) {
        console.error('Failed to fetch user profile:', error);
      }
    };

    if (organizerId) {
      fetchProfile();
    }
  }, [organizerId]);

  // Fetch events by organizer
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setIsLoading(true);
        const fetchedEvents = await eventService.getEvents({
          creator_id: organizerId,
          limit: 100,
        });
        setEvents(fetchedEvents);
      } catch (error) {
        console.error('Failed to fetch organizer events:', error);
        setEvents([]);
      } finally {
        setIsLoading(false);
      }
    };

    if (organizerId) {
      fetchEvents();
    }
  }, [organizerId]);

  // Get event status based on exact start time and duration
  const getEventStatus = (event: EventItem) => {
    const now = new Date();

    // Combine date and startTime to get exact start datetime
    let startDateTime: Date;
    if (event.startTime) {
      const [datePart] = event.date.split('T');
      const dateStr = `${datePart} ${event.startTime}`;
      startDateTime = new Date(dateStr);

      if (isNaN(startDateTime.getTime())) {
        startDateTime = new Date(event.date);
      }
    } else {
      startDateTime = new Date(event.date);
    }

    // Calculate end time based on duration (in minutes)
    const durationMinutes = event.durationMinutes || 120;
    const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000);

    // Check status
    if (now < startDateTime) {
      return { value: 'Upcoming', label: 'Upcoming' };
    } else if (now >= startDateTime && now <= endDateTime) {
      return { value: 'Open', label: 'Live' };
    } else {
      return { value: 'Completed', label: 'Ended' };
    }
  };

  // Sort events: upcoming first, then live, then ended
  const sortedEvents = useMemo(() => {
    return [...events].sort((a, b) => {
      const statusA = getEventStatus(a);
      const statusB = getEventStatus(b);
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);

      // Priority order: upcoming first, live second, ended last
      const statusPriority: { [key: string]: number } = {
        'Upcoming': 0,
        'Open': 1,
        'Completed': 2
      };

      if (statusPriority[statusA.value] !== statusPriority[statusB.value]) {
        return statusPriority[statusA.value] - statusPriority[statusB.value];
      }

      // Within same status, sort by date
      if (statusA.value === 'Upcoming' || statusA.value === 'Open') {
        return dateA.getTime() - dateB.getTime(); // Ascending (nearest first)
      } else {
        return dateB.getTime() - dateA.getTime(); // Descending (most recent first)
      }
    });
  }, [events]);

  const userTypeLabel = profileUser?.user_type === 'host' ? 'Host'
    : profileUser?.user_type === 'unihost' ? 'University Host'
    : profileUser?.user_type === 'recruiter' ? 'Recruiter'
    : 'Organizer';

  return (
    <div className="min-h-screen bg-transparent pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Profile Header */}
        {profileUser && (
          <div className="mb-6 p-6 rounded-3xl bg-white border border-gray-100 shadow-sm">
            <div className="flex flex-col md:flex-row items-center gap-5">
              {/* Avatar */}
              <div
                className="w-28 h-28 rounded-full p-1 bg-white border-2 border-gray-100 flex-shrink-0 cursor-pointer hover:border-gray-300 transition-colors"
                onClick={() => onNavigate('userprofile', { userId: organizerId })}
              >
                <div className="w-full h-full rounded-full bg-gray-50 overflow-hidden">
                  <img
                    src={getAvatarUrl(profileUser.profile_picture, profileUser.name || 'User')}
                    alt={profileUser.name}
                    className="w-full h-full object-cover"
                  />
                </div>
              </div>

              {/* Info */}
              <div className="flex-1 min-w-0 text-center md:text-left">
                <div className="flex flex-col md:flex-row md:items-center gap-2 mb-1">
                  <h2 className="text-2xl font-bold text-gray-900">{profileUser.company_name || profileUser.name}</h2>
                  <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs font-medium self-center">{userTypeLabel}</span>
                </div>
                <p className="text-gray-500 font-medium">@{profileUser.username}</p>
              </div>
            </div>
          </div>
        )}

        {/* Events List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="text-[#FF0000] animate-spin" />
          </div>
        ) : sortedEvents.length > 0 ? (
          <div className="flex flex-col gap-6 w-full overflow-hidden">
            {sortedEvents.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                status={getEventStatus(event)}
                onClick={() => onNavigate('eventdetail', {
                  eventId: event.id,
                  redirectTo: 'organizerevents',
                  redirectData: { organizerId, organizerName: profileUser?.company_name || profileUser?.name || 'Organizer' }
                })}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20 rounded-2xl border border-gray-200 bg-gray-50">
            <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
            <p className="text-gray-500 font-medium">No events found</p>
            <p className="text-gray-400 text-sm mt-2">This organizer hasn't created any events yet</p>
          </div>
        )}
      </div>
    </div>
  );
};
