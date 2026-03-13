import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  Search,
  MapPin,
  CreditCard,
  ChevronLeft,
  ChevronRight,
  X,
  SlidersHorizontal,
  Eye,
  Heart,
  MessageCircle,
  Users,
  RotateCcw,
  ChevronDown,
  ArrowUpDown
} from 'lucide-react';
import { EventItem, PageType } from '../../../types';
import eventService from '../../../services/eventService';
import { useAuth } from '../../../context/AuthContext';
import { EventCard } from './EventCard';
import { CustomDatePicker } from '../../UI/CustomDatePicker';

// Constants
const CATEGORIES = ["Technology", "Business", "Gaming", "Innovation", "Sports", "Art", "Education", "Music", "Other"];
const EVENT_TYPES = ["All", "Online", "Offline"];
const PAYMENT_TYPES = ["All", "Free", "Paid"];
const EVENT_STATUS = [
  { value: "All", label: "All Events" },
  { value: "Upcoming", label: "Upcoming (Soon)" },
  { value: "Open", label: "Ongoing", isLive: true },
  { value: "Completed", label: "Ended (Past)" }
];

const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest' },
  { value: 'oldest', label: 'Oldest' },
  { value: 'startDate', label: 'Start Date' },
  { value: 'views', label: 'Views' },
  { value: 'likes', label: 'Likes' },
  { value: 'comments', label: 'Comments' },
  { value: 'participants', label: 'Participants' }
];

type SortOption = 'newest' | 'oldest' | 'startDate' | 'duration' | 'views' | 'likes' | 'comments' | 'participants';

// Sort Dropdown Component
const SortDropdown: React.FC<{
  value: SortOption;
  onChange: (value: SortOption) => void;
  compact?: boolean;
}> = ({ value, onChange, compact = false }) => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const currentLabel = SORT_OPTIONS.find(opt => opt.value === value)?.label || 'Newest';

  return (
    <div ref={dropdownRef} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 bg-white border border-gray-200 hover:border-gray-300 transition-all text-gray-700 ${compact
          ? 'px-4 py-2 rounded-full text-[11px] font-bold uppercase tracking-wider'
          : 'px-4 py-3.5 rounded-xl text-sm font-medium'
          }`}
      >
        <ArrowUpDown size={14} className="text-gray-400" />
        <span>{compact ? currentLabel : <>Sort: <span className="font-bold text-gray-900">{currentLabel}</span></>}</span>
        <ChevronDown size={14} className={`transition-transform text-gray-400 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-white border border-gray-200 rounded-xl shadow-xl z-50 overflow-hidden">
          {SORT_OPTIONS.map((option) => (
            <button
              key={option.value}
              onClick={() => {
                onChange(option.value as SortOption);
                setIsOpen(false);
              }}
              className={`w-full text-left px-4 py-2.5 text-sm font-medium transition-colors ${value === option.value
                ? 'bg-[#FF0000]/10 text-[#FF0000]'
                : 'text-gray-600 hover:bg-gray-50'
                }`}
            >
              {option.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

// Helper function to format large numbers
const formatNumber = (num: number): string => {
  if (num >= 1000) {
    return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
};



// Checkbox Component - Light Theme
const FilterCheckbox: React.FC<{
  label: string;
  checked: boolean;
  onChange: () => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center gap-3 cursor-pointer group py-1.5" onClick={onChange}>
    <div className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all ${checked
      ? 'bg-[#FF0000] border-[#FF0000]'
      : 'border-gray-300 group-hover:border-gray-400'
      }`}>
      {checked && (
        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
        </svg>
      )}
    </div>
    <span className={`text-sm font-medium transition-colors ${checked ? 'text-gray-900' : 'text-gray-500 group-hover:text-gray-700'}`}>
      {label}
    </span>
  </label>
);

// Segmented Control Component - Light Theme
const SegmentedControl: React.FC<{
  options: string[];
  value: string;
  onChange: (value: string) => void;
}> = ({ options, value, onChange }) => (
  <div className="flex bg-gray-100 rounded-xl p-1">
    {options.map((option) => (
      <button
        key={option}
        onClick={() => onChange(option)}
        className={`flex-1 px-4 py-2 text-[11px] font-bold uppercase tracking-wider rounded-lg transition-all ${value === option
          ? 'bg-white text-gray-900 shadow-sm'
          : 'text-gray-500 hover:text-gray-700'
          }`}
      >
        {option}
      </button>
    ))}
  </div>
);

interface AllEventsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

const UNI_VISIBILITY = ["All", "Uni Public", "Uni Private"];

export const AllEvents: React.FC<AllEventsProps> = ({ onNavigate }) => {
  const { isAuthenticated, user } = useAuth();
  const isUniUser = ['student', 'unihost', 'professor'].includes(user?.user_type || '');
  // Filter States — restore from sessionStorage
  const [search, setSearch] = useState(() => sessionStorage.getItem('allEventsSearch') || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(() => {
    try { return JSON.parse(sessionStorage.getItem('allEventsCategories') || '[]'); } catch { return []; }
  });
  const [eventType, setEventType] = useState(() => sessionStorage.getItem('allEventsEventType') || "All");
  const [paymentType, setPaymentType] = useState(() => sessionStorage.getItem('allEventsPaymentType') || "All");
  const [status, setStatus] = useState(() => sessionStorage.getItem('allEventsStatus') || "All");
  const [dateFrom, setDateFrom] = useState(() => sessionStorage.getItem('allEventsDateFrom') || "");
  const [dateTo, setDateTo] = useState(() => sessionStorage.getItem('allEventsDateTo') || "");
  const [sortBy, setSortBy] = useState<SortOption>(() => (sessionStorage.getItem('allEventsSortBy') as SortOption) || 'newest');
  const [uniVisibility, setUniVisibility] = useState(() => sessionStorage.getItem('allEventsUniVisibility') || "All");

  // UI States - filters closed by default on mobile, open on xl+
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [allEvents, setAllEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 12;

  // Persist all filters to sessionStorage
  useEffect(() => { sessionStorage.setItem('allEventsSearch', search); }, [search]);
  useEffect(() => { sessionStorage.setItem('allEventsCategories', JSON.stringify(selectedCategories)); }, [selectedCategories]);
  useEffect(() => { sessionStorage.setItem('allEventsEventType', eventType); }, [eventType]);
  useEffect(() => { sessionStorage.setItem('allEventsPaymentType', paymentType); }, [paymentType]);
  useEffect(() => { sessionStorage.setItem('allEventsStatus', status); }, [status]);
  useEffect(() => { sessionStorage.setItem('allEventsDateFrom', dateFrom); }, [dateFrom]);
  useEffect(() => { sessionStorage.setItem('allEventsDateTo', dateTo); }, [dateTo]);
  useEffect(() => { sessionStorage.setItem('allEventsSortBy', sortBy); }, [sortBy]);
  useEffect(() => { sessionStorage.setItem('allEventsUniVisibility', uniVisibility); }, [uniVisibility]);

  // Auto-open filters on xl screens
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth >= 1280) {
        setIsFilterOpen(true);
      }
    };
    handleResize(); // Check on mount
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Lock body scroll when filter is open on mobile/tablet
  useEffect(() => {
    if (isFilterOpen && window.innerWidth < 1280) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFilterOpen]);

  // Fetch Events
  useEffect(() => {
    const fetchEvents = async () => {
      try {
        setIsLoading(true);
        setError(null);
        const events = await eventService.getEvents({ limit: 100 });
        setAllEvents(events);
      } catch (err: any) {
        console.error('Failed to fetch events:', err);
        setError('Failed to load events. Please try again later.');
        setAllEvents([]);
      } finally {
        setIsLoading(false);
      }
    };
    fetchEvents();
  }, []);

  // Get event status based on exact start time and duration
  const getEventStatus = (event: EventItem): string => {
    const now = new Date();

    // Combine date and startTime to get exact start datetime
    let startDateTime: Date;
    if (event.startTime) {
      // Parse startTime (e.g., "3:00 PM" or "15:00")
      const [datePart] = event.date.split('T');
      const dateStr = `${datePart} ${event.startTime}`;
      startDateTime = new Date(dateStr);

      // If parsing failed, try alternative format
      if (isNaN(startDateTime.getTime())) {
        startDateTime = new Date(event.date);
      }
    } else {
      startDateTime = new Date(event.date);
    }

    // Calculate end time based on duration (in minutes)
    const durationMinutes = event.durationMinutes || 120; // Default 2 hours
    const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000);

    // Check status
    if (now < startDateTime) {
      return 'Upcoming';
    } else if (now >= startDateTime && now <= endDateTime) {
      return 'Open'; // Live - event is currently happening
    } else {
      return 'Completed';
    }
  };

  // Filter and Sort Events
  const filteredEvents = useMemo(() => {
    let result = allEvents.filter(event => {
      const matchesSearch = !search ||
        event.title.toLowerCase().includes(search.toLowerCase()) ||
        event.description?.toLowerCase().includes(search.toLowerCase()) ||
        event.tags?.some(tag => tag.toLowerCase().includes(search.toLowerCase()));

      const matchesCategory = selectedCategories.length === 0 ||
        selectedCategories.some(c => c.toLowerCase() === event.category?.toLowerCase());

      let matchesType = true;
      if (eventType !== 'All') {
        matchesType = eventType === 'Online'
          ? event.location?.toLowerCase().includes('online')
          : !event.location?.toLowerCase().includes('online');
      }

      let matchesPayment = true;
      if (paymentType === 'Free') {
        matchesPayment = !event.entryType || event.entryType === 'free';
      } else if (paymentType === 'Paid') {
        matchesPayment = event.entryType === 'paid';
      }

      let matchesStatus = true;
      const currentStatus = getEventStatus(event);
      if (status === 'All') {
        matchesStatus = currentStatus !== 'Completed';
      } else {
        matchesStatus = currentStatus === status;
      }

      let matchesDateRange = true;
      if (dateFrom) {
        matchesDateRange = new Date(event.date) >= new Date(dateFrom);
      }
      if (dateTo && matchesDateRange) {
        matchesDateRange = new Date(event.date) <= new Date(dateTo);
      }

      let matchesUniVisibility = true;
      if (uniVisibility === 'Uni Public') {
        matchesUniVisibility = !!event.universityId && event.universityId === user?.university_id && event.isPublic === true;
      } else if (uniVisibility === 'Uni Private') {
        matchesUniVisibility = !!event.universityId && event.universityId === user?.university_id && event.isPublic === false;
      }

      return matchesSearch && matchesCategory && matchesType && matchesPayment &&
        matchesStatus && matchesDateRange && matchesUniVisibility;
    });

    result.sort((a, b) => {
      switch (sortBy) {
        case 'newest':
          return new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime();
        case 'oldest':
          return new Date(a.createdAt || a.date).getTime() - new Date(b.createdAt || b.date).getTime();
        case 'startDate':
          return new Date(a.date).getTime() - new Date(b.date).getTime();
        case 'views':
          return (b.views || 0) - (a.views || 0);
        case 'likes':
          return (b.likes || 0) - (a.likes || 0);
        case 'comments':
          return (b.comments || 0) - (a.comments || 0);
        case 'participants':
          return (b.participants || 0) - (a.participants || 0);
        default:
          return 0;
      }
    });

    return result;
  }, [allEvents, search, selectedCategories, eventType, paymentType, status, dateFrom, dateTo, sortBy, uniVisibility, user?.university_id]);

  // Pagination
  const totalPages = Math.ceil(filteredEvents.length / itemsPerPage);
  const paginatedEvents = filteredEvents.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [search, selectedCategories, eventType, paymentType, status, dateFrom, dateTo, sortBy]);

  const toggleCategory = (category: string) => {
    setSelectedCategories(prev =>
      prev.includes(category)
        ? prev.filter(c => c !== category)
        : [...prev, category]
    );
  };

  const resetFilters = () => {
    setSearch("");
    setSelectedCategories([]);
    setEventType("All");
    setPaymentType("All");
    setStatus("All");
    setDateFrom("");
    setDateTo("");
    setSortBy('newest');
    setUniVisibility('All');
  };

  // Count active filters
  const activeFiltersCount = [
    search ? 1 : 0,
    selectedCategories.length,
    eventType !== 'All' ? 1 : 0,
    paymentType !== 'All' ? 1 : 0,
    status !== 'All' ? 1 : 0,
    dateFrom ? 1 : 0,
    dateTo ? 1 : 0,
    uniVisibility !== 'All' ? 1 : 0
  ].reduce((a, b) => a + b, 0);

  const hasActiveFilters = activeFiltersCount > 0;

  return (
    <div className={`relative overflow-hidden min-h-screen pb-12 ${isAuthenticated ? 'pt-5 md:pt-16' : 'pt-32'}`}>
      {/* Main Content */}
      <div className="relative">
        <div className="max-w-[1500px] mx-auto px-6">
          <div className="flex gap-8 min-w-0">
            {/* Main Content Area */}
            <div className="flex-1 min-w-0 overflow-hidden">
              {/* Hero Title */}
              <div className="mb-8">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-px bg-[#FF0000]"></div>
                  <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                    Event Discovery
                  </span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                  Discover <span className="text-[#FF0000]">Events</span>
                </h1>
                <p className="text-gray-500 text-base font-medium max-w-xl">
                  Find the perfect events for your career growth and networking opportunities.
                </p>
              </div>

              {/* Search Bar + Sort (desktop) */}
              <div className="flex gap-4 mb-6">
                {/* Search */}
                <div className="relative flex-1">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by title, tags, description..."
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    className="w-full pl-12 pr-4 py-3.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                  />
                </div>

                {/* Sort Dropdown - Desktop only */}
                <div className="hidden md:block">
                  <SortDropdown value={sortBy} onChange={setSortBy} />
                </div>
              </div>

              {/* Results Count + Filters/Sort buttons (mobile) */}
              <div className="flex items-center justify-between mb-6">
                <p className="text-sm text-gray-500">
                  Showing {filteredEvents.length} events
                </p>
                <div className="flex items-center gap-2">
                  {/* Sort - Mobile only */}
                  <div className="md:hidden">
                    <SortDropdown value={sortBy} onChange={setSortBy} compact />
                  </div>
                  {/* Filters Toggle Button - visible on mobile/tablet/medium desktop */}
                  <button
                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                    className="xl:hidden flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 text-[11px] font-bold uppercase tracking-wider rounded-full hover:bg-[#FF0000] hover:text-white transition-colors"
                  >
                    <SlidersHorizontal size={14} />
                    Filters
                    {activeFiltersCount > 0 && (
                      <span className="min-w-[18px] h-[18px] flex items-center justify-center rounded-full bg-[#FF0000] text-white text-[10px] font-bold">
                        {activeFiltersCount}
                      </span>
                    )}
                  </button>
                </div>
              </div>

              {/* Error State */}
              {error && (
                <div className="p-4 rounded-xl border border-red-200 bg-red-50 text-red-600 text-sm mb-6">
                  {error}
                </div>
              )}

              {/* Loading State */}
              {isLoading && (
                <div className="flex justify-center items-center py-20">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-[#FF0000] rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 bg-[#FF0000] rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 bg-[#FF0000] rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              )}

              {/* Events Grid */}
              {!isLoading && (
                <>
                  {paginatedEvents.length > 0 ? (
                    <div className="relative">
                      <div className="flex flex-col gap-6 w-full overflow-hidden">
                        {(isAuthenticated ? paginatedEvents : paginatedEvents.slice(0, 5)).map((event) => (
                          <EventCard
                            key={event.id}
                            event={event}
                            status={getEventStatus(event)}
                            onClick={() => onNavigate('eventdetail', {
                              eventId: event.id,
                              redirectTo: 'allevents',
                              redirectData: {}
                            })}
                          />
                        ))}
                      </div>

                      {/* Login prompt card for unauthenticated users */}
                      {!isAuthenticated && paginatedEvents.length > 5 && (
                        <div className="mt-6 rounded-2xl border border-red-200 bg-red-50/60 p-8 text-center">
                          <h3 className="text-lg font-bold text-gray-900 mb-2">Sign in to see all events</h3>
                          <p className="text-gray-500 text-sm max-w-md mx-auto mb-5">
                            Create an account or log in to browse all {filteredEvents.length} events, register, and connect with organizers.
                          </p>
                          <div className="flex items-center justify-center gap-3">
                            <button
                              onClick={() => onNavigate('login')}
                              className="glow-button relative px-6 py-2.5 bg-transparent text-gray-900 border-2 border-gray-900 text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-gray-900 hover:text-white shadow-sm hover:shadow-lg hover:shadow-gray-900/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
                            >
                              Log In
                            </button>
                            <button
                              onClick={() => onNavigate('signup')}
                              className="glow-button relative px-6 py-2.5 bg-transparent text-[#FF0000] border-2 border-[#FF0000] text-xs font-bold uppercase tracking-wider rounded-xl hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
                            >
                              Sign Up
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-20 rounded-2xl border border-gray-200 bg-gray-50">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                        <Search size={24} className="text-gray-400" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">No Events Found</h3>
                      <p className="text-gray-500 text-sm max-w-md mx-auto">
                        Try adjusting your filters or search terms to find what you're looking for.
                      </p>
                      {hasActiveFilters && (
                        <button
                          onClick={resetFilters}
                          className="mt-4 px-6 py-2 text-[11px] font-bold uppercase tracking-wider text-[#FF0000] border border-[#FF0000] rounded-full hover:bg-[#FF0000] hover:text-white transition-colors"
                        >
                          Clear All Filters
                        </button>
                      )}
                    </div>
                  )}

                  {/* Pagination — only for authenticated users */}
                  {isAuthenticated && totalPages > 1 && (
                    <div className="mt-12 flex flex-col items-center">
                      <p className="text-sm text-gray-400 mb-4">
                        Page {currentPage} of {totalPages}
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                          className="w-10 h-10 rounded-full border border-gray-200 text-gray-600 flex items-center justify-center hover:bg-gray-100 hover:border-gray-300 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ChevronLeft size={16} />
                        </button>

                        <div className="flex items-center gap-1">
                          {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                            let pageNum: number;
                            if (totalPages <= 5) {
                              pageNum = i + 1;
                            } else if (currentPage <= 3) {
                              pageNum = i + 1;
                            } else if (currentPage >= totalPages - 2) {
                              pageNum = totalPages - 4 + i;
                            } else {
                              pageNum = currentPage - 2 + i;
                            }

                            return (
                              <button
                                key={pageNum}
                                onClick={() => setCurrentPage(pageNum)}
                                className={`w-10 h-10 rounded-full text-sm font-bold transition-all ${currentPage === pageNum
                                  ? 'bg-[#FF0000] text-white'
                                  : 'hover:bg-gray-100 text-gray-500'
                                  }`}
                              >
                                {pageNum}
                              </button>
                            );
                          })}
                        </div>

                        <button
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                          className="w-10 h-10 rounded-full border border-gray-200 text-gray-600 flex items-center justify-center hover:bg-gray-100 hover:border-gray-300 transition-all disabled:opacity-30 disabled:cursor-not-allowed"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Filter Sidebar - Light Theme */}
            <div
              className={`fixed xl:relative top-0 right-0 h-full xl:h-auto w-full md:w-[320px] xl:w-[320px] z-50 xl:z-auto transition-transform duration-300 xl:flex-shrink-0 ${isFilterOpen ? 'translate-x-0' : 'translate-x-full xl:translate-x-0'
                }`}
            >
              {isFilterOpen && (
                <div
                  className="fixed inset-0 bg-black/40 xl:hidden -z-10"
                  onClick={() => setIsFilterOpen(false)}
                />
              )}

              <div className="h-full xl:h-auto overflow-y-auto bg-white xl:bg-gray-50 md:border-l xl:border border-gray-200 xl:rounded-2xl xl:sticky xl:top-24">
                {/* Filter Header */}
                <div className="flex items-center justify-between p-5 border-b border-gray-200">
                  <div className="flex items-center gap-3">
                    <h3 className="text-sm font-bold uppercase tracking-wider text-gray-900">Filters</h3>
                    {hasActiveFilters && (
                      <button
                        onClick={resetFilters}
                        className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#FF0000] hover:underline"
                      >
                        <RotateCcw size={10} />
                        Reset
                      </button>
                    )}
                  </div>
                  <button
                    onClick={() => setIsFilterOpen(false)}
                    className="xl:hidden w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center hover:bg-gray-200 transition-colors text-gray-600"
                  >
                    <X size={16} />
                  </button>
                </div>

                <div className="p-5 space-y-6">
                  {/* Categories */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                      Categories
                    </label>
                    <div className="space-y-1 max-h-[200px] overflow-y-auto custom-scrollbar pr-2">
                      {CATEGORIES.map((category) => (
                        <FilterCheckbox
                          key={category}
                          label={category}
                          checked={selectedCategories.includes(category)}
                          onChange={() => toggleCategory(category)}
                        />
                      ))}
                    </div>
                  </div>

                  {/* Date Range */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                      Date Range
                    </label>
                    <div className="space-y-3">
                      <div>
                        <span className="text-[10px] font-medium text-gray-500 mb-1 block">From</span>
                        <CustomDatePicker
                          value={dateFrom}
                          onChange={setDateFrom}
                          placeholder="Select start date"
                          allowPastDates
                        />
                      </div>
                      <div>
                        <span className="text-[10px] font-medium text-gray-500 mb-1 block">To</span>
                        <CustomDatePicker
                          value={dateTo}
                          onChange={setDateTo}
                          placeholder="Select end date"
                          allowPastDates
                          minDate={dateFrom || undefined}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Event Type */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                      Event Type
                    </label>
                    <SegmentedControl
                      options={EVENT_TYPES}
                      value={eventType}
                      onChange={setEventType}
                    />
                  </div>

                  {/* University Visibility - only for uni-affiliated users */}
                  {isUniUser && (
                    <div>
                      <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                        University Events
                      </label>
                      <SegmentedControl
                        options={UNI_VISIBILITY}
                        value={uniVisibility}
                        onChange={setUniVisibility}
                      />
                    </div>
                  )}

                  {/* Payment */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                      Payment
                    </label>
                    <SegmentedControl
                      options={PAYMENT_TYPES}
                      value={paymentType}
                      onChange={setPaymentType}
                    />
                  </div>

                  {/* Event Status */}
                  <div>
                    <label className="block text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-3">
                      Event Status
                    </label>
                    <div className="space-y-1">
                      {EVENT_STATUS.map((s) => (
                        <button
                          key={s.value}
                          onClick={() => setStatus(s.value)}
                          className={`w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-all ${status === s.value
                            ? 'bg-[#FF0000]/10 text-[#FF0000]'
                            : 'hover:bg-gray-100 text-gray-500'
                            }`}
                        >
                          <span className="flex items-center gap-2">
                            {s.isLive && (
                              <span className="relative flex h-2 w-2">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF0000] opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF0000]"></span>
                              </span>
                            )}
                            {s.label}
                          </span>
                          {status === s.value && (
                            <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000]" />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Custom Styles */}
      <style>{`
        .line-clamp-2 {
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
          overflow: hidden;
        }

        /* Custom Scrollbar - Light Theme */
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: #f1f1f1;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: #ccc;
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: #aaa;
        }
      `}</style>
    </div>
  );
};

export default AllEvents;
