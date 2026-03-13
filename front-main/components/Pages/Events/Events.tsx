import React, { useState, useMemo, useEffect } from 'react';

import {
  Calendar,
  Clock,
  MapPin,
  MessageCircle,
  ChevronRight,
  Search,
} from 'lucide-react';
import { Button } from '../../UI/Button';
import { EventItem, PageType } from '../../../types';
import eventService from '../../../services/eventService';
import { EventCard } from './EventCard';

interface EventsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

type TabType = 'all' | 'liked' | 'wishlisted' | 'attending' | 'ended';

// Format date to "Nov 27, 2025" format
const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

export const Events: React.FC<EventsProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<TabType>('all');
  const [likedEvents, setLikedEvents] = useState<EventItem[]>([]);
  const [wishlistedEvents, setWishlistedEvents] = useState<EventItem[]>([]);
  const [registeredEvents, setRegisteredEvents] = useState<EventItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('myEventsSearch') || '');

  // Persist search to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('myEventsSearch', searchQuery);
  }, [searchQuery]);

  // Fetch all user events on mount
  useEffect(() => {
    const fetchAllEvents = async () => {
      setLoading(true);
      setError(null);
      try {
        const [liked, wishlisted, registered] = await Promise.all([
          eventService.getMyLikedEvents(),
          eventService.getMyWishlistedEvents(),
          eventService.getMyRegisteredEvents(),
        ]);
        setLikedEvents(liked);
        setWishlistedEvents(wishlisted);
        setRegisteredEvents(registered);
      } catch (err: any) {
        console.error('Error fetching events:', err);
        setError(err.message || 'Failed to load events');
      } finally {
        setLoading(false);
      }
    };

    fetchAllEvents();
  }, []);

  const getEventStatus = (event: EventItem) => {
    const today = new Date();
    const eventDate = new Date(event.date);
    const endDate = event.endDate ? new Date(event.endDate) : eventDate;

    if (today > endDate) return { value: 'Completed', label: 'Ended', ended: true };
    if (today >= eventDate && today <= endDate) return { value: 'Open', label: 'Ongoing', isLive: true, ended: false };
    const daysLeft = Math.ceil((eventDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return { value: 'Upcoming', label: `${daysLeft} Days Left`, ended: false };
  };

  // Sort priority: 0 = ongoing, 1 = upcoming, 2 = ended
  const getStatusPriority = (event: EventItem): number => {
    const status = getEventStatus(event);
    if (status.value === 'Open') return 0;
    if (status.value === 'Upcoming') return 1;
    return 2;
  };

  // Helper to check if event is upcoming (not ended)
  const isUpcoming = (event: EventItem) => {
    const endDate = event.endDate ? new Date(event.endDate) : new Date(event.date);
    return endDate >= new Date();
  };

  const myEvents = useMemo(() => {
    let events: EventItem[] = [];
    let isEndedTab = false;

    switch (activeTab) {
      case 'liked':
        events = likedEvents;
        break;
      case 'wishlisted':
        events = wishlistedEvents;
        break;
      case 'attending':
        events = registeredEvents;
        break;
      case 'ended':
        // Show only ended registered events
        events = registeredEvents.filter(e => !isUpcoming(e));
        isEndedTab = true;
        break;
      case 'all':
        // Combine all events and deduplicate by ID
        const allEvents = [...likedEvents, ...wishlistedEvents, ...registeredEvents];
        const uniqueEventsMap = new Map<string | number, EventItem>();
        allEvents.forEach(event => {
          uniqueEventsMap.set(event.id, event);
        });
        events = Array.from(uniqueEventsMap.values());
        break;
    }

    // Filter to show only upcoming events (except for 'ended' tab)
    if (!isEndedTab) {
      events = events.filter(isUpcoming);
    }

    // Sort: ongoing → upcoming → ended, within each group by closest time
    if (isEndedTab) {
      return events.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    }
    return events.sort((a, b) => {
      const priorityA = getStatusPriority(a);
      const priorityB = getStatusPriority(b);
      if (priorityA !== priorityB) return priorityA - priorityB;
      // Within same priority, sort by closest date first
      return new Date(a.date).getTime() - new Date(b.date).getTime();
    });
  }, [activeTab, likedEvents, wishlistedEvents, registeredEvents]);

  // Filter by search query (title + tags)
  const filteredEvents = useMemo(() => {
    if (!searchQuery.trim()) return myEvents;
    const q = searchQuery.toLowerCase();
    return myEvents.filter(event =>
      event.title.toLowerCase().includes(q) ||
      (event.tags && event.tags.some(tag => tag.toLowerCase().includes(q)))
    );
  }, [myEvents, searchQuery]);

  // Count events for each tab (only upcoming for main tabs, ended for ended tab)
  const tabCounts = useMemo(() => {
    const allEvents = [...likedEvents, ...wishlistedEvents, ...registeredEvents];
    const uniqueEventsMap = new Map<string | number, EventItem>();
    allEvents.forEach(event => {
      uniqueEventsMap.set(event.id, event);
    });
    const uniqueEvents = Array.from(uniqueEventsMap.values());

    return {
      all: uniqueEvents.filter(isUpcoming).length,
      liked: likedEvents.filter(isUpcoming).length,
      wishlisted: wishlistedEvents.filter(isUpcoming).length,
      attending: registeredEvents.filter(isUpcoming).length,
      ended: registeredEvents.filter(e => !isUpcoming(e)).length,
    };
  }, [likedEvents, wishlistedEvents, registeredEvents]);

  const tabs: { key: TabType; label: string; count: number }[] = [
    { key: 'all', label: 'All', count: tabCounts.all },
    { key: 'liked', label: 'Liked', count: tabCounts.liked },
    { key: 'wishlisted', label: 'Wishlisted', count: tabCounts.wishlisted },
    { key: 'attending', label: 'Attending', count: tabCounts.attending },
    { key: 'ended', label: 'Ended', count: tabCounts.ended },
  ];

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Your Activity
            </span>
          </div>
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-3">
            <div>
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                Engagement
              </h1>
              <p className="text-gray-500 text-base font-medium max-w-xl">
                Track and manage all events you've interacted with
              </p>
            </div>
          </div>
        </div>

        {/* Scrollable Tabs */}
        <div className="mb-8">
          <div className="relative min-w-0 w-full md:w-auto">
            <div className="md:hidden flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse">
              <div className="flex -space-x-1">
                <ChevronRight size={12} />
                <ChevronRight size={12} />
                <ChevronRight size={12} />
              </div>
              <span className="ml-1">Scroll to view more</span>
            </div>

            <div className="overflow-x-auto scrollbar-hide w-full rounded-xl bg-gray-100">
              <div className="flex flex-nowrap p-1 min-w-max">
                {tabs.map(tab => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${activeTab === tab.key
                      ? 'bg-white text-gray-900 shadow-sm'
                      : 'text-gray-500 hover:text-gray-700'
                      }`}
                  >
                    {tab.label}
                    <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === tab.key ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                      }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Search Field */}
          <div className="relative mt-4">
            <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by event name or tags..."
              className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
            />
          </div>
        </div>

        {/* Loading State */}
        {loading ? (
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 border-4 border-[#FF0000]/30 border-t-[#FF0000] rounded-full animate-spin"></div>
              <p className="text-gray-500">Loading your events...</p>
            </div>
          </div>
        ) : error ? (
          <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-red-50 flex items-center justify-center">
              <Calendar size={32} className="text-red-400 md:hidden" />
              <Calendar size={40} className="text-red-400 hidden md:block" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Error Loading Events</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto text-xs md:text-base">{error}</p>
            <div className="flex justify-center">
              <Button onClick={() => window.location.reload()} className="px-6 py-2.5 md:px-8 md:py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 text-xs md:text-sm">
                Try Again
              </Button>
            </div>
          </div>
        ) : filteredEvents.length > 0 ? (
          <div className="flex flex-col gap-6 w-full">
              {filteredEvents.map((event) => {
                const status = getEventStatus(event);

                return (
                  <div key={event.id}>
                    <EventCard
                      event={event}
                      status={status}
                      onClick={() => onNavigate('eventdetail', {
                        eventId: event.id,
                        redirectTo: 'myevents',
                        redirectData: {}
                      })}
                    />
                  </div>
                );
              })}
          </div>
        ) : searchQuery.trim() ? (
          <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
              <Search size={32} className="text-gray-300 md:hidden" />
              <Search size={40} className="text-gray-300 hidden md:block" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Results Found</h3>
            <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
              No events matching "{searchQuery}". Try a different search term.
            </p>
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
              <Calendar size={32} className="text-gray-300 md:hidden" />
              <Calendar size={40} className="text-gray-300 hidden md:block" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Events Yet</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto text-xs md:text-base">
              {activeTab === 'all'
                ? "You haven't interacted with any events yet. Start exploring and like, save, or register for events!"
                : activeTab === 'liked'
                  ? "You haven't liked any events yet."
                  : activeTab === 'wishlisted'
                    ? "Your wishlist is empty. Save events for later!"
                    : activeTab === 'ended'
                      ? "No ended events yet. Events you've attended will appear here after they end."
                      : "You're not attending any events yet."}
            </p>
            <div className="flex justify-center">
              <Button onClick={() => onNavigate('allevents')} className="px-6 py-2.5 md:px-8 md:py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 text-xs md:text-sm">
                Explore Events <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
