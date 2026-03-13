import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Search,
  Globe,
  Lock,
  RefreshCw,
} from 'lucide-react';
import { PageType, EventItem } from '../../../types';
import uniAdminService, { UniversityEventsResponse, UniversityEvent } from '../../../services/uniAdminService';
import { EventCard } from '../Events/EventCard';

interface EventsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';

const getImageUrl = (imageUrl: string | undefined) => {
  if (!imageUrl) return '';
  if (imageUrl.startsWith('http') || imageUrl.startsWith('data:')) return imageUrl;
  return `${API_BASE}${imageUrl}`;
};

// Map backend UniversityEvent to EventItem for EventCard
const mapToEventItem = (event: UniversityEvent): EventItem => ({
  id: event.id,
  title: event.title,
  description: event.description,
  date: event.date_time,
  image: getImageUrl(event.image_url),
  category: event.category || 'Event',
  location: event.location?.toLowerCase().includes('online') ? 'Online' : 'Offline',
  locationDetails: event.location,
  durationMinutes: event.duration_minutes,
  views: event.view_count,
  likes: event.like_count,
  participants: event.registration_count,
  isPublic: event.is_public,
  creatorId: event.creator_id,
  creatorName: event.creator_name,
  creatorEmail: event.creator_email,
});

const getEventStatus = (event: UniversityEvent) => {
  const now = new Date();
  const start = new Date(event.date_time);
  const end = new Date(start.getTime() + (event.duration_minutes || 120) * 60 * 1000);

  if (now < start) return { value: 'Upcoming', label: 'Upcoming' };
  if (now >= start && now <= end) return { value: 'Open', label: 'Live' };
  return { value: 'Completed', label: 'Ended' };
};

export const Events: React.FC<EventsProps> = ({ onNavigate }) => {
  const [events, setEvents] = useState<UniversityEventsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'public' | 'private'>('public');
  const [publicSearch, setPublicSearch] = useState('');
  const [privateSearch, setPrivateSearch] = useState('');

  useEffect(() => { loadEvents(); }, []);

  const loadEvents = async () => {
    setIsLoading(true);
    try { const data = await uniAdminService.getEvents(); setEvents(data); }
    catch (err) { console.error('Failed to load events:', err); }
    finally { setIsLoading(false); }
  };

  const handleEventClick = (eventId: string) => {
    onNavigate('eventdetail', { eventId, redirectTo: 'uniadmindashboard', redirectData: {} });
  };

  const publicEvents = useMemo(() => {
    const all = (events?.events || []).filter(e => e.is_public);
    if (!publicSearch.trim()) return all;
    const q = publicSearch.toLowerCase();
    return all.filter(e =>
      e.title.toLowerCase().includes(q) || (e.description || '').toLowerCase().includes(q) || (e.creator_name || '').toLowerCase().includes(q)
    );
  }, [events, publicSearch]);

  const privateEvents = useMemo(() => {
    const all = (events?.events || []).filter(e => !e.is_public);
    if (!privateSearch.trim()) return all;
    const q = privateSearch.toLowerCase();
    return all.filter(e =>
      e.title.toLowerCase().includes(q) || (e.description || '').toLowerCase().includes(q) || (e.creator_name || '').toLowerCase().includes(q)
    );
  }, [events, privateSearch]);

  const publicCount = (events?.events || []).filter(e => e.is_public).length;
  const privateCount = (events?.events || []).filter(e => !e.is_public).length;

  const currentEvents = activeTab === 'public' ? publicEvents : privateEvents;
  const currentSearch = activeTab === 'public' ? publicSearch : privateSearch;
  const setCurrentSearch = activeTab === 'public' ? setPublicSearch : setPrivateSearch;

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'Total Events', value: events?.total || 0, icon: Calendar },
          { label: 'Public', value: publicCount, icon: Globe },
          { label: 'Private', value: privateCount, icon: Lock },
        ].map((stat, idx) => (
          <div key={idx} className="p-5 rounded-2xl bg-white border border-gray-200 shadow-sm">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                <stat.icon size={24} className="text-[#FF0000]" />
              </div>
              <div className="flex-1">
                <p className="text-2xl text-gray-900 font-normal">{stat.value.toLocaleString()}</p>
                <p className="text-gray-500 text-sm">{stat.label}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Tabs: Public / Private */}
      <div className="rounded-xl bg-gray-100">
        <div className="flex p-1">
          <button
            onClick={() => setActiveTab('public')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'public'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Globe size={16} />
            Public
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'public' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
              {publicCount}
            </span>
          </button>
          <button
            onClick={() => setActiveTab('private')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${
              activeTab === 'private'
                ? 'bg-white text-gray-900 shadow-sm'
                : 'text-gray-500 hover:text-gray-700'
            }`}
          >
            <Lock size={16} />
            Private
            <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'private' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
              {privateCount}
            </span>
          </button>
        </div>
      </div>

      {/* Search — per tab */}
      <div className="relative">
        <Search size={20} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
        <input
          type="text"
          placeholder={`Search ${activeTab} events...`}
          value={currentSearch}
          onChange={(e) => setCurrentSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-[#FF0000]/20 focus:border-[#FF0000] transition-all"
        />
      </div>

      {/* Events List */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <RefreshCw size={24} className="text-[#FF0000] animate-spin" />
        </div>
      ) : currentEvents.length > 0 ? (
        <div className="flex flex-col gap-6 w-full overflow-hidden">
          {currentEvents.map((event) => {
            const status = getEventStatus(event);
            return (
              <EventCard
                key={event.id}
                event={mapToEventItem(event)}
                status={status}
                onClick={() => handleEventClick(event.id)}
              />
            );
          })}
        </div>
      ) : (
        <div className="text-center py-20 rounded-2xl border border-gray-200 bg-gray-50">
          <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
          {currentSearch ? (
            <>
              <p className="text-gray-500 font-medium">No events found</p>
              <p className="text-gray-400 text-sm mt-2">Try a different search term</p>
            </>
          ) : (
            <>
              <p className="text-gray-500 font-medium">No {activeTab} events yet</p>
              <p className="text-gray-400 text-sm mt-2">Events created by university hosts will appear here</p>
            </>
          )}
        </div>
      )}
    </div>
  );
};
