import React, { useMemo, useState } from 'react';
import { Calendar, Search, ChevronRight } from 'lucide-react';
import { PageType, EventItem } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { EventCard } from '../Events/EventCard';

interface AllHostEventsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const AllHostEvents: React.FC<AllHostEventsProps> = ({ onNavigate }) => {
  const { createdEvents, user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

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

  // Sort and filter events
  const sortedEvents = useMemo(() => {
    // Filter by search query
    let filtered = [...createdEvents];
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(event =>
        event.title.toLowerCase().includes(query)
      );
    }

    // Sort: ongoing first, then upcoming, then ended
    return filtered.sort((a, b) => {
      const statusA = getEventStatus(a);
      const statusB = getEventStatus(b);
      const dateA = new Date(a.date);
      const dateB = new Date(b.date);

      // Priority order: ongoing first, upcoming second, ended last
      const statusPriority: { [key: string]: number } = {
        'Open': 0,
        'Upcoming': 1,
        'Completed': 2
      };

      if (statusPriority[statusA.value] !== statusPriority[statusB.value]) {
        return statusPriority[statusA.value] - statusPriority[statusB.value];
      }

      // Within same status, sort by date (newest first)
      return dateB.getTime() - dateA.getTime();
    });
  }, [createdEvents, searchQuery]);

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              All Your Events
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            My <span className="text-[#FF0000]">Events</span>
          </h1>
          <p className="text-gray-500 text-base font-medium max-w-xl">
            {user?.name}'s created events • {createdEvents.length} total
          </p>
        </div>

        {/* Search Field */}
        <div className="mb-6">
          <div className="relative">
            <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Search events by title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#FF0000]/20 focus:border-[#FF0000] transition-all"
            />
          </div>
        </div>

        {/* Events List */}
        {sortedEvents.length > 0 ? (
          <div className="flex flex-col gap-6 w-full overflow-hidden">
            {sortedEvents.map((event) => {
              const status = getEventStatus(event);

              return (
                <div key={event.id} className="flex flex-col">
                  <EventCard
                    event={event}
                    status={status}
                    onClick={() => onNavigate('eventstats', {
                      eventId: event.id,
                      redirectTo: 'allhostevents',
                      redirectData: {}
                    })}
                  />
                  <button
                    onClick={() => onNavigate('eventstats', {
                      eventId: event.id,
                      redirectTo: 'allhostevents',
                      redirectData: {}
                    })}
                    className="flex items-center justify-end gap-2 text-sm font-medium text-[#FF0000] hover:text-[#FF0000]/80 transition-colors group mt-2"
                  >
                    <span>View detailed statistics</span>
                    <ChevronRight size={18} className="group-hover:translate-x-1 transition-transform" />
                  </button>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-20 rounded-2xl border border-gray-200 bg-gray-50">
            <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
            {searchQuery ? (
              <>
                <p className="text-gray-500 font-medium">No events found</p>
                <p className="text-gray-400 text-sm mt-2">Try a different search term</p>
              </>
            ) : (
              <>
                <p className="text-gray-500 font-medium">No events yet</p>
                <p className="text-gray-400 text-sm mt-2">Create your first event to get started</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
