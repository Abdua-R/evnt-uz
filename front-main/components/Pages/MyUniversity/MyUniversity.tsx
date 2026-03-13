import React, { useState, useEffect } from 'react';
import {
  Users, GraduationCap, Calendar, Globe, Building2,
  Search, Loader2, AlertCircle, ChevronRight,
} from 'lucide-react';
import { PageType, EventItem } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { api } from '../../../services/api';
import { EventCard } from '../Events/EventCard';

// ─── Types ────────────────────────────────────────────────────────

interface UniversityInfo {
  university_name: string;
  university_domain: string;
  total_verified_students: number;
  total_verified_hosts: number;
  total_verified_professors: number;
  total_university_events: number;
  upcoming_events: number;
  user_verification_status: string;
  user_role: string;
}

interface UniversityEvent {
  id: string;
  title: string;
  description: string | null;
  category: string | null;
  image_url: string | null;
  date_time: string;
  duration_minutes: number;
  location: string | null;
  location_type: string | null;
  capacity: number | null;
  entry_type: string;
  is_public: boolean;
  status: string | null;
  view_count: number;
  like_count: number;
  comments_count: number;
  wishlist_count: number;
  creator_name: string | null;
  registration_count: number;
  tags: string[];
  prize_pool_type: string | null;
  prize_pool_amount: string | null;
  prize_pool_currency: string | null;
  created_at: string;
}

interface UniversityMember {
  id: string;
  name: string | null;
  first_name: string | null;
  last_name: string | null;
  username: string | null;
  profile_picture: string | null;
  user_type: string;
  major: string | null;
  year_of_study: string | null;
  company_name: string | null;
}

type TabKey = 'events' | 'students' | 'professors' | 'hosts';

interface MyUniversityProps {
  onNavigate: (page: PageType, data?: any) => void;
}

// ─── Component ────────────────────────────────────────────────────

export const MyUniversity: React.FC<MyUniversityProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [uniInfo, setUniInfo] = useState<UniversityInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('events');
  const [searchQuery, setSearchQuery] = useState('');

  const [events, setEvents] = useState<UniversityEvent[]>([]);
  const [students, setStudents] = useState<UniversityMember[]>([]);
  const [professors, setProfessors] = useState<UniversityMember[]>([]);
  const [hosts, setHosts] = useState<UniversityMember[]>([]);
  const [tabLoading, setTabLoading] = useState(false);

  const [loadedTabs, setLoadedTabs] = useState<Set<TabKey>>(new Set());

  // ─── Fetch university info ───
  useEffect(() => {
    const fetchInfo = async () => {
      try {
        setLoading(true);
        const data = await api.get<UniversityInfo>('/my-university/info');
        setUniInfo(data);
      } catch (err: any) {
        setError(err?.message || 'Could not load university information.');
      } finally {
        setLoading(false);
      }
    };
    fetchInfo();
  }, []);

  // ─── Fetch tab data ───
  useEffect(() => {
    if (!uniInfo) return;
    if (loadedTabs.has(activeTab) && !searchQuery) return;

    const fetchTabData = async () => {
      setTabLoading(true);
      try {
        if (activeTab === 'events') {
          const params = searchQuery ? `?search=${encodeURIComponent(searchQuery)}` : '';
          const data = await api.get<{ events: UniversityEvent[]; total: number }>(`/my-university/events${params}`);
          setEvents(data.events);
        } else {
          const role = activeTab === 'students' ? 'student' : activeTab === 'professors' ? 'professor' : 'unihost';
          const params = searchQuery ? `&search=${encodeURIComponent(searchQuery)}` : '';
          const data = await api.get<{ members: UniversityMember[]; total: number }>(`/my-university/members?role=${role}${params}`);
          if (activeTab === 'students') setStudents(data.members);
          else if (activeTab === 'professors') setProfessors(data.members);
          else setHosts(data.members);
        }
        if (!searchQuery) {
          setLoadedTabs(prev => new Set(prev).add(activeTab));
        }
      } catch (err) {
        console.error('Failed to fetch tab data:', err);
      } finally {
        setTabLoading(false);
      }
    };

    const debounce = setTimeout(fetchTabData, searchQuery ? 300 : 0);
    return () => clearTimeout(debounce);
  }, [activeTab, uniInfo, searchQuery]);

  const handleTabChange = (tab: TabKey) => {
    setSearchQuery('');
    setActiveTab(tab);
  };

  // ─── Helpers ───
  const getEventStatus = (event: UniversityEvent) => {
    const now = new Date();
    const start = new Date(event.date_time);
    const end = new Date(start.getTime() + (event.duration_minutes || 120) * 60 * 1000);
    if (now < start) return { value: 'Upcoming', label: 'Upcoming' };
    if (now >= start && now <= end) return { value: 'Open', label: 'Live', isLive: true };
    return { value: 'Completed', label: 'Ended' };
  };

  const resolveImage = (url: string | null) => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) return url;
    if (url.startsWith('/uploads/')) {
      const base = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';
      return `${base}${url}`;
    }
    return url;
  };

  const toEventItem = (event: UniversityEvent): EventItem => ({
    id: event.id,
    title: event.title,
    description: event.description || undefined,
    date: event.date_time,
    image: resolveImage(event.image_url),
    category: event.category || '',
    location: (event.location_type as 'Online' | 'Offline') || 'Offline',
    locationDetails: event.location || undefined,
    durationMinutes: event.duration_minutes,
    entryType: event.entry_type as 'free' | 'paid',
    views: event.view_count,
    likes: event.like_count,
    comments: event.comments_count,
    participants: event.registration_count,
    tags: event.tags || [],
    prizePoolType: event.prize_pool_type as 'free' | 'paid' | undefined,
    prizePoolAmount: event.prize_pool_amount || undefined,
    prizePoolCurrency: event.prize_pool_currency as '$' | 'sum' | undefined,
    isPublic: event.is_public,
  });

  const getMemberDisplayName = (m: UniversityMember) => {
    if (m.name) return m.name;
    if (m.first_name || m.last_name) return `${m.first_name || ''} ${m.last_name || ''}`.trim();
    return m.username || 'Unknown';
  };

  const getAvatarUrl = (m: UniversityMember) => {
    if (m.profile_picture) return m.profile_picture;
    const name = getMemberDisplayName(m);
    return `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random&color=fff&size=80`;
  };

  // ─── Tabs config ───
  const tabs: { key: TabKey; label: string; icon: React.ElementType; count: number }[] = [
    { key: 'events', label: 'Events', icon: Calendar, count: uniInfo?.total_university_events || 0 },
    { key: 'students', label: 'Students', icon: GraduationCap, count: uniInfo?.total_verified_students || 0 },
    { key: 'professors', label: 'Professors', icon: Users, count: uniInfo?.total_verified_professors || 0 },
    { key: 'hosts', label: 'Hosts', icon: Building2, count: uniInfo?.total_verified_hosts || 0 },
  ];

  // ─── Loading ───
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-[#FF0000] animate-spin" />
          <p className="text-gray-500 text-lg">Loading university info...</p>
        </div>
      </div>
    );
  }

  // ─── Error ───
  if (error || !uniInfo) {
    return (
      <div className="min-h-screen pt-5 md:pt-16 pb-12">
        <div className="max-w-[1500px] mx-auto px-6">
          <div className="flex flex-col items-center gap-4 text-center py-20">
            <div className="w-16 h-16 rounded-2xl bg-red-50 flex items-center justify-center">
              <AlertCircle className="w-8 h-8 text-[#FF0000]" />
            </div>
            <h2 className="text-xl font-bold text-gray-900">No University Linked</h2>
            <p className="text-gray-500 max-w-md">
              {error || 'Your account is not associated with a university.'}
            </p>
          </div>
        </div>
      </div>
    );
  }

  const currentMembers = activeTab === 'students' ? students : activeTab === 'professors' ? professors : hosts;

  // ─── Search bar (rendered inside each tab content) ───
  const renderSearch = (placeholder: string) => (
    <div className="relative mb-6">
      <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
      <input
        type="text"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] transition-all"
      />
    </div>
  );

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* ─── Header ─── */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              My University
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-4">
            {uniInfo.university_name}
          </h1>
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gray-300 text-sm font-medium text-gray-600">
              <Globe className="w-3.5 h-3.5" />
              @{uniInfo.university_domain}
            </span>
            <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gray-100 text-sm font-medium text-gray-600">
              <span className="text-gray-400">Role:</span>
              {
                ({ student: 'Student', unihost: 'University Host', professor: 'Professor', uni_admin: 'University Admin', host: 'Host' } as Record<string, string>)[uniInfo.user_role]
                || uniInfo.user_role.charAt(0).toUpperCase() + uniInfo.user_role.slice(1)
              }
            </span>
          </div>
        </div>

        {/* ─── Tabs ─── */}
        <div className="overflow-x-auto scrollbar-hide rounded-xl bg-gray-100 mb-6">
          <div className="flex flex-nowrap p-1 min-w-max">
            {tabs.map((tab) => (
              <button
                key={tab.key}
                onClick={() => handleTabChange(tab.key)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                  activeTab === tab.key
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <tab.icon size={16} />
                {tab.label}
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  activeTab === tab.key
                    ? 'bg-[#FF0000]/10 text-[#FF0000]'
                    : 'bg-gray-200 text-gray-600'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>
        </div>

        {/* ─── Tab Content ─── */}
        {activeTab === 'events' ? (
          <>
            {renderSearch('Search events by title or tags...')}
            {tabLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-[#FF0000] animate-spin" />
              </div>
            ) : events.length > 0 ? (
              <div className="flex flex-col gap-6 w-full overflow-hidden">
                {events.map((event) => (
                  <EventCard
                    key={event.id}
                    event={toEventItem(event)}
                    status={getEventStatus(event)}
                    onClick={() => onNavigate('eventdetail', { eventId: event.id, redirectTo: 'myuniversity' })}
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20 rounded-2xl border border-gray-200 bg-gray-50">
                <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 font-medium">No events found</p>
                <p className="text-gray-400 text-sm mt-2">
                  {searchQuery ? 'Try a different search term' : 'No events have been created yet'}
                </p>
              </div>
            )}
          </>
        ) : (
          <>
            {renderSearch(`Search ${tabs.find(t => t.key === activeTab)?.label.toLowerCase()} by name or username...`)}
            {tabLoading ? (
              <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-[#FF0000] animate-spin" />
              </div>
            ) : currentMembers.length > 0 ? (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100 overflow-hidden">
                {currentMembers.map((member) => (
                  <button
                    key={member.id}
                    onClick={() => onNavigate('userprofile', { userId: member.id })}
                    className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={getAvatarUrl(member)}
                        alt={getMemberDisplayName(member)}
                        className="w-10 h-10 rounded-full object-cover shrink-0"
                      />
                      <div className="min-w-0">
                        <p className="font-medium text-gray-900 truncate">
                          {getMemberDisplayName(member)}
                        </p>
                        <p className="text-sm text-gray-400 truncate">
                          {member.username ? `@${member.username}` : (member.major || member.company_name || '')}
                        </p>
                      </div>
                    </div>
                    <ChevronRight size={20} className="shrink-0 ml-4 text-gray-300" />
                  </button>
                ))}
              </div>
            ) : (
              <div className="text-center py-20 rounded-2xl border border-gray-200 bg-gray-50">
                <Users size={48} className="mx-auto mb-4 text-gray-300" />
                <p className="text-gray-500 font-medium">
                  No {tabs.find(t => t.key === activeTab)?.label.toLowerCase()} found
                </p>
                <p className="text-gray-400 text-sm mt-2">
                  {searchQuery ? 'Try a different search term' : `No verified ${tabs.find(t => t.key === activeTab)?.label.toLowerCase()} yet`}
                </p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MyUniversity;
