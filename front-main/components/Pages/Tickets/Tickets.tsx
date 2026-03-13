import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'framer-motion';
import {
  Ticket,
  Calendar,
  QrCode,
  CheckCircle,
  Clock,
  Download,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Search,
  Play,
  History,
} from 'lucide-react';
import { Button } from '../../UI/Button';
import { PageType, Ticket as TicketType } from '../../../types';
import ticketService from '../../../services/ticketService';

interface TicketsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

const formatDate = (dateString: string): string => {
  const date = new Date(dateString);
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

type TicketFilter = 'all' | 'upcoming' | 'ongoing' | 'attended' | 'past';

const filterTabs: { key: TicketFilter; label: string; icon: React.ReactNode }[] = [
  { key: 'all', label: 'All', icon: <Ticket className="w-3.5 h-3.5" /> },
  { key: 'upcoming', label: 'Upcoming', icon: <Clock className="w-3.5 h-3.5" /> },
  { key: 'ongoing', label: 'Ongoing', icon: <Play className="w-3.5 h-3.5" /> },
  { key: 'attended', label: 'Attended', icon: <CheckCircle className="w-3.5 h-3.5" /> },
  { key: 'past', label: 'Past', icon: <History className="w-3.5 h-3.5" /> },
];

export const Tickets: React.FC<TicketsProps> = ({ onNavigate }) => {
  const [tickets, setTickets] = useState<TicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedTicket, setExpandedTicket] = useState<string | null>(null);
  const [qrCodes, setQrCodes] = useState<Record<string, string>>({});
  const [loadingQR, setLoadingQR] = useState<string | null>(null);
  const [activeFilter, setActiveFilter] = useState<TicketFilter>(() => (sessionStorage.getItem('myTicketsFilter') as TicketFilter) || 'all');
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('myTicketsSearch') || '');

  // Persist search & filter to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('myTicketsSearch', searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    sessionStorage.setItem('myTicketsFilter', activeFilter);
  }, [activeFilter]);

  useEffect(() => {
    fetchTickets();
  }, []);

  // Categorize tickets
  const categorized = useMemo(() => {
    const now = new Date();
    const upcoming: TicketType[] = [];
    const ongoing: TicketType[] = [];
    const attended: TicketType[] = [];
    const past: TicketType[] = [];

    tickets.forEach(ticket => {
      const startDate = new Date(ticket.event_date);
      const durationMs = (ticket.event_duration_minutes || 120) * 60 * 1000;
      const endDate = new Date(startDate.getTime() + durationMs);

      if (now > endDate) {
        if (ticket.is_attended) {
          attended.push(ticket);
        }
        past.push(ticket);
      } else if (now >= startDate && now <= endDate) {
        ongoing.push(ticket);
      } else {
        upcoming.push(ticket);
      }
    });

    ongoing.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
    upcoming.sort((a, b) => new Date(a.event_date).getTime() - new Date(b.event_date).getTime());
    attended.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());
    past.sort((a, b) => new Date(b.event_date).getTime() - new Date(a.event_date).getTime());

    const all = [...ongoing, ...upcoming, ...past];

    return { all, upcoming, ongoing, attended, past };
  }, [tickets]);

  // Filter counts for tab badges
  const filterCounts = useMemo(() => ({
    all: categorized.all.length,
    upcoming: categorized.upcoming.length,
    ongoing: categorized.ongoing.length,
    attended: categorized.attended.length,
    past: categorized.past.length,
  }), [categorized]);

  // Apply active filter + search query
  const filteredTickets = useMemo(() => {
    let result = categorized[activeFilter];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(ticket =>
        ticket.event_title.toLowerCase().includes(q) ||
        (ticket.ticket_type && ticket.ticket_type.toLowerCase().includes(q))
      );
    }
    return result;
  }, [categorized, activeFilter, searchQuery]);

  const fetchTickets = async () => {
    try {
      setLoading(true);
      const response = await ticketService.getMyTickets();
      setTickets(response.tickets);
    } catch (err: any) {
      setError(err.message || 'Failed to load tickets');
    } finally {
      setLoading(false);
    }
  };

  const loadQRCode = async (registrationId: string) => {
    if (qrCodes[registrationId]) return;

    try {
      setLoadingQR(registrationId);
      const response = await ticketService.getTicketQRCode(registrationId);
      setQrCodes(prev => ({ ...prev, [registrationId]: response.qr_code }));
    } catch (err) {
      console.error('Failed to load QR code:', err);
    } finally {
      setLoadingQR(null);
    }
  };

  const toggleTicket = (registrationId: string) => {
    if (expandedTicket === registrationId) {
      setExpandedTicket(null);
    } else {
      setExpandedTicket(registrationId);
      loadQRCode(registrationId);
    }
  };

  const downloadQR = (registrationId: string, eventTitle: string) => {
    const qrCode = qrCodes[registrationId];
    if (!qrCode) return;

    const link = document.createElement('a');
    link.href = qrCode;
    link.download = `ticket-${eventTitle.replace(/\s+/g, '-').toLowerCase()}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isUpcoming = (dateString: string) => {
    return new Date(dateString) > new Date();
  };

  if (loading) {
    return (
      <div className="min-h-screen pt-5 md:pt-16 pb-12">
        <div className="max-w-[1500px] mx-auto px-6">
          <div className="flex items-center justify-center py-20">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 border-4 border-[#FF0000]/30 border-t-[#FF0000] rounded-full animate-spin"></div>
              <p className="text-gray-500">Loading your tickets...</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Your Passes
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            Tickets
          </h1>
          <p className="text-gray-500 text-sm md:text-base font-medium max-w-xl">
            Your event registrations and QR codes
          </p>
        </div>

        {/* Filter Tabs + Search */}
        {tickets.length > 0 && (
          <div className="mb-8 space-y-4">
            {/* Filter Tabs */}
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {filterTabs.map(tab => (
                <button
                  key={tab.key}
                  onClick={() => setActiveFilter(tab.key)}
                  className={`flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all ${
                    activeFilter === tab.key
                      ? 'bg-[#FF0000] text-white shadow-lg shadow-red-500/20'
                      : 'bg-white text-gray-600 border border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  {tab.icon}
                  {tab.label}
                  {filterCounts[tab.key] > 0 && (
                    <span className={`ml-0.5 px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      activeFilter === tab.key
                        ? 'bg-white/20 text-white'
                        : 'bg-gray-100 text-gray-500'
                    }`}>
                      {filterCounts[tab.key]}
                    </span>
                  )}
                </button>
              ))}
            </div>

            {/* Search Field */}
            <div className="relative">
              <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by event name..."
                className="w-full pl-11 pr-4 py-3 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
              />
            </div>
          </div>
        )}

        {error && (
          <div className="p-4 rounded-xl bg-red-50 border border-red-100 text-red-600 text-sm mb-6">
            {error}
          </div>
        )}

        {tickets.length === 0 ? (
          <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
              <Ticket size={32} className="text-gray-300 md:hidden" />
              <Ticket size={40} className="text-gray-300 hidden md:block" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Tickets Yet</h3>
            <p className="text-gray-500 mb-6 max-w-md mx-auto text-xs md:text-base">
              Register for events to get your tickets and QR codes
            </p>
            <div className="flex justify-center">
              <Button onClick={() => onNavigate('allevents')} className="px-6 py-2.5 md:px-8 md:py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 text-xs md:text-sm">
                Browse Events <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
              </Button>
            </div>
          </div>
        ) : filteredTickets.length > 0 ? (
          <div className="space-y-4">
            {filteredTickets.map((ticket, index) => (
              <div key={ticket.registration_id} className="bg-white border border-gray-100 rounded-2xl overflow-hidden shadow-sm hover:shadow-md transition-all">
                {/* Ticket Header - Always visible */}
                <div
                  className="p-4 md:p-5 cursor-pointer hover:bg-gray-50/50 transition-colors"
                  onClick={() => toggleTicket(ticket.registration_id)}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                        <h3 className="text-base md:text-lg font-bold text-gray-900 truncate">
                          {ticket.event_title}
                        </h3>
                        {ticket.is_attended && (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-green-50 text-green-600 border border-green-200 text-[10px] md:text-xs font-medium rounded-full whitespace-nowrap">
                            <CheckCircle className="w-3 h-3" />
                            <span className="hidden md:inline">Attended</span>
                          </span>
                        )}
                        {!ticket.is_attended && isUpcoming(ticket.event_date) && (
                          <span className="flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 border border-blue-200 text-[10px] md:text-xs font-medium rounded-full whitespace-nowrap">
                            <Clock className="w-3 h-3" />
                            <span className="hidden md:inline">Upcoming</span>
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5 text-xs md:text-sm text-gray-500">
                        <Calendar className="w-3.5 h-3.5 flex-shrink-0" />
                        <span className="truncate">{formatDate(ticket.event_date)}</span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-shrink-0">
                      {ticket.ticket_type && (
                        <span className="px-2.5 py-1 bg-[#FF0000]/10 text-[#FF0000] text-[10px] md:text-xs font-medium rounded-lg border border-[#FF0000]/20 capitalize hidden sm:block">
                          {ticket.ticket_type}
                        </span>
                      )}
                      {expandedTicket === ticket.registration_id ? (
                        <ChevronUp className="w-5 h-5 text-gray-400" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-gray-400" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Expanded Content - QR Code */}
                {expandedTicket === ticket.registration_id && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="border-t border-gray-100 p-4 md:p-6"
                  >
                    <div className="flex flex-col md:flex-row items-center gap-6">
                      {/* QR Code */}
                      <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
                        {loadingQR === ticket.registration_id ? (
                          <div className="w-40 h-40 md:w-48 md:h-48 flex items-center justify-center">
                            <div className="w-8 h-8 border-4 border-[#FF0000]/30 border-t-[#FF0000] rounded-full animate-spin"></div>
                          </div>
                        ) : qrCodes[ticket.registration_id] ? (
                          <img
                            src={qrCodes[ticket.registration_id]}
                            alt="Ticket QR Code"
                            className="w-40 h-40 md:w-48 md:h-48"
                          />
                        ) : (
                          <div className="w-40 h-40 md:w-48 md:h-48 flex items-center justify-center text-gray-300">
                            <QrCode className="w-12 h-12" />
                          </div>
                        )}
                      </div>

                      {/* Ticket Details */}
                      <div className="flex-1 text-center md:text-left">
                        <h4 className="text-base md:text-lg font-bold text-gray-900 mb-1">
                          Scan to Check In
                        </h4>
                        <p className="text-gray-500 text-xs md:text-sm mb-4">
                          Show this QR code at the event entrance for quick check-in
                        </p>
                        <div className="space-y-2 text-xs md:text-sm">
                          <div className="flex items-center justify-center md:justify-start gap-2">
                            <span className="text-gray-400">Attendee:</span>
                            <span className="text-gray-900 font-medium">{ticket.attendee_name}</span>
                          </div>
                          <div className="flex items-center justify-center md:justify-start gap-2">
                            <span className="text-gray-400">Email:</span>
                            <span className="text-gray-900 font-medium">{ticket.attendee_email}</span>
                          </div>
                          <div className="flex items-center justify-center md:justify-start gap-2">
                            <span className="text-gray-400">Status:</span>
                            <span className={`font-medium ${ticket.is_attended ? 'text-green-600' : 'text-yellow-600'}`}>
                              {ticket.is_attended ? 'Checked In' : 'Not Checked In'}
                            </span>
                          </div>
                          {ticket.attended_at && (
                            <div className="flex items-center justify-center md:justify-start gap-2">
                              <span className="text-gray-400">Checked in at:</span>
                              <span className="text-gray-900 font-medium">{formatDate(ticket.attended_at)}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center justify-center md:justify-start gap-3 mt-5">
                          {qrCodes[ticket.registration_id] && (
                            <button
                              onClick={() => downloadQR(ticket.registration_id, ticket.event_title)}
                              className="flex items-center gap-2 px-4 py-2.5 bg-gray-50 border border-gray-200 text-gray-700 rounded-xl hover:bg-gray-100 transition-all text-xs md:text-sm font-medium"
                            >
                              <Download className="w-4 h-4" />
                              <span className="hidden md:inline">Download QR</span>
                              <span className="md:hidden">Download</span>
                            </button>
                          )}
                          <button
                            onClick={() => onNavigate('eventdetail', {
                              eventId: ticket.event_id,
                              redirectTo: 'mytickets',
                              redirectData: {}
                            })}
                            className="flex items-center gap-2 px-4 py-2.5 bg-[#FF0000] text-white rounded-xl hover:bg-[#CC0000] shadow-lg shadow-red-500/20 hover:shadow-red-500/30 transition-all text-xs md:text-sm font-medium"
                          >
                            View Event
                            <ChevronRight className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
              <Search size={32} className="text-gray-300 md:hidden" />
              <Search size={40} className="text-gray-300 hidden md:block" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Tickets Found</h3>
            <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
              {searchQuery
                ? `No tickets matching "${searchQuery}". Try a different search term.`
                : `No ${activeFilter === 'all' ? '' : activeFilter} tickets to show.`}
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
