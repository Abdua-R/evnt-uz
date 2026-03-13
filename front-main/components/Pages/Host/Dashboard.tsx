import React, { useMemo, useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Calendar,
  Heart,
  Bookmark,
  MessageCircle,
  Users,
  Eye,
  TrendingUp,
  TrendingDown,
  ChevronRight,
  ChevronDown,
  ChevronLeft,
  BarChart3,
  Activity,
  PenSquare,
  ArrowRight,
  CheckCircle,
  XCircle,
  Clock,
  UserCheck,
  Download,
  Mail,
  X,
  Send,
  Loader2,
  ListOrdered,
  Trash2,
  FileText,
  FileSpreadsheet,
  Flag,
} from 'lucide-react';
import { Button } from '../../UI/Button';
import { EventCard } from '../Events/EventCard';
import { EventItem, PageType, Comment } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import eventService from '../../../services/eventService';
import reportService, { ReportItem } from '../../../services/reportService';
import userService from '../../../services/userService';

interface DashboardProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onNavigate }) => {
  const { createdEvents, user, isPendingHost } = useAuth();

  // Calculate total stats
  const totalStats = useMemo(() => {
    return createdEvents.reduce(
      (acc, event) => ({
        likes: acc.likes + (event.likes || 0),
        wishlisted: acc.wishlisted + (event.wishlisted || 0),
        comments: acc.comments + (event.comments || 0),
        attendees: acc.attendees + (event.participants || 0),
        views: acc.views + (event.views || 0),
      }),
      { likes: 0, wishlisted: 0, comments: 0, attendees: 0, views: 0 }
    );
  }, [createdEvents]);

  const getEventStatus = (event: EventItem) => {
    const today = new Date();
    const eventDate = new Date(event.date);
    const endDate = event.endDate ? new Date(event.endDate) : eventDate;

    if (today > endDate) return { value: 'Completed', label: 'Ended' };
    if (today >= eventDate && today <= endDate) return { value: 'Open', label: 'Live', isLive: true };
    return { value: 'Upcoming', label: 'Upcoming' };
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // Pending registrations state
  const [pendingRegistrations, setPendingRegistrations] = useState<Map<string, any[]>>(new Map());
  const [loadingPending, setLoadingPending] = useState(false);
  const [processingRegistration, setProcessingRegistration] = useState<string | null>(null);
  const [usernames, setUsernames] = useState<Map<string, string>>(new Map()); // userId -> username

  // Message modal state
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [messageEventId, setMessageEventId] = useState<string | null>(null);
  const [messageEventTitle, setMessageEventTitle] = useState('');
  const [messageSubject, setMessageSubject] = useState('');
  const [messageBody, setMessageBody] = useState('');
  const [messageTarget, setMessageTarget] = useState<'all' | 'registered' | 'pending' | 'attended'>('all');
  const [sendingMessage, setSendingMessage] = useState(false);
  const [messageSent, setMessageSent] = useState(false);

  // Agenda modal state
  const [showAgendaModal, setShowAgendaModal] = useState(false);
  const [agendaEventId, setAgendaEventId] = useState<string | null>(null);
  const [agendaEventTitle, setAgendaEventTitle] = useState('');
  const [agendaItems, setAgendaItems] = useState<any[]>([]);
  const [loadingAgenda, setLoadingAgenda] = useState(false);
  const [savingAgenda, setSavingAgenda] = useState(false);
  const [newAgendaItem, setNewAgendaItem] = useState({
    title: '',
    description: '',
    start_time: '',
    end_time: '',
    speaker_name: '',
    location: '',
    session_type: 'session',
  });

  // Review registration modal state
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewingRegistration, setReviewingRegistration] = useState<any>(null);

  // Reject confirmation modal state
  const [showRejectConfirmation, setShowRejectConfirmation] = useState(false);
  const [rejectingRegistration, setRejectingRegistration] = useState<{ eventId: string; registrationId: string } | null>(null);

  // Prevent scroll when Review Registration modal is open
  useEffect(() => {
    if (showReviewModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showReviewModal]);

  // Prevent scroll when Reject Confirmation modal is open
  useEffect(() => {
    if (showRejectConfirmation) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showRejectConfirmation]);

  // Selected event for pending approvals
  const [selectedPendingEventId, setSelectedPendingEventId] = useState<string | null>(null);

  // Attendee list modal state
  const [showAttendeeModal, setShowAttendeeModal] = useState(false);
  const [attendeeEventId, setAttendeeEventId] = useState<string | null>(null);
  const [attendeeEventTitle, setAttendeeEventTitle] = useState('');
  const [attendees, setAttendees] = useState<any[]>([]);
  const [loadingAttendees, setLoadingAttendees] = useState(false);

  // Export dropdown state
  const [showExportDropdown, setShowExportDropdown] = useState<string | null>(null);

  // Event reports state
  const [eventReports, setEventReports] = useState<ReportItem[]>([]);
  const [showReportsSection, setShowReportsSection] = useState(true);

  // Close export dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = () => setShowExportDropdown(null);
    if (showExportDropdown) {
      document.addEventListener('click', handleClickOutside);
      return () => document.removeEventListener('click', handleClickOutside);
    }
  }, [showExportDropdown]);

  // Fetch pending registrations for all events
  useEffect(() => {
    const fetchPendingRegistrations = async () => {
      if (createdEvents.length === 0) return;
      setLoadingPending(true);
      const pendingMap = new Map<string, any[]>();
      const usernameMap = new Map<string, string>();

      for (const event of createdEvents) {
        try {
          const pending = await eventService.getPendingRegistrations(event.id);
          if (pending.length > 0) {
            pendingMap.set(String(event.id), pending.map(p => ({ ...p, eventTitle: event.title })));

            // Fetch usernames for each unique user
            const uniqueUserIds = [...new Set(pending.map(p => p.user_id))];
            await Promise.all(
              uniqueUserIds.map(async (userId) => {
                if (!usernameMap.has(userId)) {
                  try {
                    const userProfile = await userService.getUser(userId);
                    if (userProfile.username) {
                      usernameMap.set(userId, userProfile.username);
                    }
                  } catch (err) {
                    console.error(`Failed to fetch username for user ${userId}:`, err);
                  }
                }
              })
            );
          }
        } catch (err) {
          console.error(`Failed to fetch pending for event ${event.id}:`, err);
        }
      }

      setPendingRegistrations(pendingMap);
      setUsernames(usernameMap);
      setLoadingPending(false);
    };

    fetchPendingRegistrations();
  }, [createdEvents]);

  // Handle approve/reject
  const handleApprove = async (eventId: string, registrationId: string) => {
    setProcessingRegistration(registrationId);
    try {
      await eventService.approveRegistration(eventId, registrationId);
      // Remove from pending
      setPendingRegistrations(prev => {
        const updated = new Map(prev);
        const eventPending = updated.get(eventId) || [];
        const newPending = eventPending.filter(r => r.id !== registrationId);
        if (newPending.length === 0) {
          updated.delete(eventId);
          // Reset selection if this was the selected event
          if (selectedPendingEventId === eventId) {
            setSelectedPendingEventId(null);
          }
        } else {
          updated.set(eventId, newPending);
        }
        return updated;
      });
    } catch (err) {
      console.error('Failed to approve:', err);
      alert('Failed to approve registration');
    } finally {
      setProcessingRegistration(null);
    }
  };

  const openRejectConfirmation = (eventId: string, registrationId: string) => {
    setRejectingRegistration({ eventId, registrationId });
    setShowRejectConfirmation(true);
  };

  const handleReject = async (eventId: string, registrationId: string) => {
    setProcessingRegistration(registrationId);
    setShowRejectConfirmation(false);
    try {
      await eventService.rejectRegistration(eventId, registrationId, undefined);
      // Remove from pending
      setPendingRegistrations(prev => {
        const updated = new Map(prev);
        const eventPending = updated.get(eventId) || [];
        const newPending = eventPending.filter(r => r.id !== registrationId);
        if (newPending.length === 0) {
          updated.delete(eventId);
          // Reset selection if this was the selected event
          if (selectedPendingEventId === eventId) {
            setSelectedPendingEventId(null);
          }
        } else {
          updated.set(eventId, newPending);
        }
        return updated;
      });
    } catch (err) {
      console.error('Failed to reject:', err);
      alert('Failed to reject registration');
    } finally {
      setProcessingRegistration(null);
      setRejectingRegistration(null);
    }
  };

  // Export handlers
  const handleExportCSV = async (eventId: string) => {
    try {
      const token = localStorage.getItem('evnthub_token');
      if (!token) {
        alert('Please log in to export');
        return;
      }
      const response = await fetch(`http://localhost:8000/api/events/${eventId}/export/csv`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `attendees_${eventId}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      setShowExportDropdown(null);
    } catch (err) {
      console.error('Export CSV failed:', err);
      alert('Failed to export attendee list');
    }
  };

  const handleExportPDF = async (eventId: string) => {
    try {
      const token = localStorage.getItem('evnthub_token');
      if (!token) {
        alert('Please log in to export');
        return;
      }
      const response = await fetch(`http://localhost:8000/api/events/${eventId}/export/pdf`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `event_${eventId}.pdf`;
      a.click();
      window.URL.revokeObjectURL(url);
      setShowExportDropdown(null);
    } catch (err) {
      console.error('Export PDF failed:', err);
      alert('Failed to export event PDF');
    }
  };

  // Message handler
  const openMessageModal = (eventId: string, eventTitle: string) => {
    setMessageEventId(eventId);
    setMessageEventTitle(eventTitle);
    setMessageSubject('');
    setMessageBody('');
    setMessageTarget('all');
    setMessageSent(false);
    setShowMessageModal(true);
  };

  const openAttendeeModal = async (eventId: string, eventTitle: string) => {
    setAttendeeEventId(eventId);
    setAttendeeEventTitle(eventTitle);
    setAttendees([]);
    setShowAttendeeModal(true);
    setLoadingAttendees(true);

    try {
      const data = await eventService.getAttendees(eventId);
      setAttendees(data);
    } catch (err) {
      console.error('Failed to fetch attendees:', err);
    } finally {
      setLoadingAttendees(false);
    }
  };

  const handleSendMessage = async () => {
    if (!messageEventId || !messageSubject.trim() || !messageBody.trim()) return;
    setSendingMessage(true);
    try {
      const response = await fetch(`http://localhost:8000/api/events/${messageEventId}/messages`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('access_token')}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          subject: messageSubject,
          body: messageBody,
          target: messageTarget
        })
      });
      const data = await response.json();
      if (data.success) {
        setMessageSent(true);
        setTimeout(() => setShowMessageModal(false), 2000);
      } else {
        alert(data.detail || 'Failed to send message');
      }
    } catch (err) {
      console.error('Send message failed:', err);
      alert('Failed to send message');
    } finally {
      setSendingMessage(false);
    }
  };

  // Agenda handlers
  const openAgendaModal = async (eventId: string, eventTitle: string) => {
    setAgendaEventId(eventId);
    setAgendaEventTitle(eventTitle);
    setShowAgendaModal(true);
    setLoadingAgenda(true);
    try {
      const result = await eventService.getEventAgenda(eventId);
      setAgendaItems(result.items || []);
    } catch (err) {
      console.error('Failed to load agenda:', err);
      setAgendaItems([]);
    } finally {
      setLoadingAgenda(false);
    }
  };

  const handleAddAgendaItem = async () => {
    if (!agendaEventId || !newAgendaItem.title.trim() || !newAgendaItem.start_time || !newAgendaItem.end_time) {
      alert('Please fill in title, start time, and end time');
      return;
    }
    setSavingAgenda(true);
    try {
      const created = await eventService.createAgendaItem(agendaEventId, {
        title: newAgendaItem.title,
        description: newAgendaItem.description || undefined,
        start_time: newAgendaItem.start_time,
        end_time: newAgendaItem.end_time,
        speaker_name: newAgendaItem.speaker_name || undefined,
        location: newAgendaItem.location || undefined,
        session_type: newAgendaItem.session_type,
        order: agendaItems.length,
      });
      setAgendaItems([...agendaItems, created]);
      setNewAgendaItem({
        title: '',
        description: '',
        start_time: '',
        end_time: '',
        speaker_name: '',
        location: '',
        session_type: 'session',
      });
    } catch (err) {
      console.error('Failed to add agenda item:', err);
      alert('Failed to add agenda item');
    } finally {
      setSavingAgenda(false);
    }
  };

  const handleDeleteAgendaItem = async (itemId: string) => {
    if (!agendaEventId || !confirm('Delete this agenda item?')) return;
    try {
      await eventService.deleteAgendaItem(agendaEventId, itemId);
      setAgendaItems(agendaItems.filter(item => item.id !== itemId));
    } catch (err) {
      console.error('Failed to delete agenda item:', err);
      alert('Failed to delete agenda item');
    }
  };

  // Get all pending registrations as flat list
  const allPendingRegistrations = useMemo(() => {
    const all: any[] = [];
    pendingRegistrations.forEach((regs, eventId) => {
      regs.forEach(r => all.push({ ...r, eventId }));
    });
    return all;
  }, [pendingRegistrations]);

  // Get events that have pending registrations
  const eventsWithPending = useMemo(() => {
    const events: { id: string; title: string; count: number; image?: string }[] = [];
    pendingRegistrations.forEach((regs, eventId) => {
      if (regs.length > 0) {
        const event = createdEvents.find(e => String(e.id) === eventId);
        events.push({
          id: eventId,
          title: regs[0]?.eventTitle || event?.title || 'Unknown Event',
          count: regs.length,
          image: event?.image
        });
      }
    });
    return events;
  }, [pendingRegistrations, createdEvents]);

  // Get pending registrations for selected event
  const selectedEventPending = useMemo(() => {
    if (!selectedPendingEventId) return [];
    const regs = pendingRegistrations.get(selectedPendingEventId) || [];
    return regs.map(r => ({ ...r, eventId: selectedPendingEventId }));
  }, [selectedPendingEventId, pendingRegistrations]);

  const stats = [
    { label: 'Total Events', value: createdEvents.length, icon: Calendar, clickable: true },
    { label: 'Total Views', value: totalStats.views, icon: Eye, clickable: false },
    { label: 'Total Likes', value: totalStats.likes, icon: Heart, clickable: false },
    { label: 'Total Comments', value: totalStats.comments, icon: MessageCircle, clickable: false },
    { label: 'Total Attendees', value: totalStats.attendees, icon: Users, clickable: false },
    { label: 'Total Wishlisted', value: totalStats.wishlisted, icon: Bookmark, clickable: false },
  ];

  // All events sorted by creation date
  const sortedEvents = useMemo(() => {
    return [...createdEvents].sort(
      (a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
    );
  }, [createdEvents]);

  // Show only 5 events on dashboard
  const displayedEvents = sortedEvents.slice(0, 5);
  const hasMoreEvents = sortedEvents.length > 5;

  // Analytics chart state
  const [activeChartTab, setActiveChartTab] = useState<'views' | 'likes' | 'comments' | 'attendees'>('views');
  const [chartData, setChartData] = useState<{
    views: number[]; likes: number[]; comments: number[]; attendees: number[];
  }>({ views: [0,0,0,0,0,0,0], likes: [0,0,0,0,0,0,0], comments: [0,0,0,0,0,0,0], attendees: [0,0,0,0,0,0,0] });
  const [chartLoading, setChartLoading] = useState(true);

  // Fetch weekly analytics from backend
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setChartLoading(true);
      try {
        const data = await eventService.getHostAnalytics(7);
        if (cancelled) return;
        const toArray = (trend: { date: string; count: number }[]) => trend.map(d => d.count);
        setChartData({
          views: toArray(data.view_trend),
          likes: toArray(data.like_trend),
          comments: toArray(data.comment_trend),
          attendees: toArray(data.registration_trend),
        });
      } catch (err) {
        console.error('Failed to load host analytics:', err);
      } finally {
        if (!cancelled) setChartLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const chartTabs = [
    { key: 'views' as const, label: 'Views', icon: Eye },
    { key: 'likes' as const, label: 'Likes', icon: Heart },
    { key: 'comments' as const, label: 'Comments', icon: MessageCircle },
    { key: 'attendees' as const, label: 'Attendees', icon: Users },
  ];

  const activeData = chartData[activeChartTab];
  const maxValue = Math.max(...activeData, 1);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Comments state
  interface CommentWithEvent extends Comment {
    eventTitle: string;
  }
  const [recentComments, setRecentComments] = useState<CommentWithEvent[]>([]);

  useEffect(() => {
    const fetchAllComments = async () => {
      if (createdEvents.length === 0) {
        setRecentComments([]);
        return;
      }

      try {
        const commentsPromises = createdEvents.map(async (event) => {
          try {
            const comments = await eventService.getComments(event.id);
            return comments.map((comment) => ({
              ...comment,
              eventTitle: event.title,
            }));
          } catch {
            return [];
          }
        });

        const allCommentsArrays = await Promise.all(commentsPromises);
        const allComments = allCommentsArrays
          .flat()
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 5);

        setRecentComments(allComments);
      } catch (error) {
        console.error('Failed to fetch comments:', error);
        setRecentComments([]);
      }
    };

    fetchAllComments();
  }, [createdEvents]);

  // Fetch reports on host's events
  useEffect(() => {
    const fetchEventReports = async () => {
      try {
        const data = await reportService.getMyEventReports();
        setEventReports(data.reports);
      } catch {
        setEventReports([]);
      }
    };
    fetchEventReports();
  }, []);

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Host Dashboard
            </span>
          </div>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                Dashboard
              </h1>
              <p className="text-gray-500 text-base font-medium max-w-xl">
                Welcome back, {user?.name}! Manage your events and track engagement.
              </p>
            </div>

            {!isPendingHost && (
              <button
                onClick={() => onNavigate('createselection')}
                className="hidden md:inline-flex relative p-3 rounded-xl bg-transparent text-[#FF0000] border-2 border-[#FF0000] hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden items-center justify-center active:scale-[0.98]"
                title="Create"
              >
                <Plus size={20} />
              </button>
            )}
          </div>
        </div>

        {/* Pending Approval Banner */}
        {isPendingHost && (
          <div className="mb-6 p-5 rounded-2xl bg-yellow-50 border border-yellow-200">
            <div className="flex items-start gap-4">
              <div className="p-2.5 rounded-full bg-yellow-100 flex-shrink-0">
                <Clock size={22} className="text-yellow-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-yellow-700 mb-1">Host Account Pending Approval</h3>
                <p className="text-gray-600 text-sm">
                  Your host account is awaiting approval from an administrator. Once approved, you'll be able to create and manage events.
                  In the meantime, you can browse events, connect with others, and update your profile.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 mb-8">
          {stats.map((stat, index) => (
            <div
              key={stat.label}
              onClick={stat.clickable ? () => onNavigate('allhostevents') : undefined}
              className={`bg-white rounded-2xl p-4 border border-gray-100 shadow-sm hover:shadow-md transition-all ${stat.clickable ? 'cursor-pointer hover:border-[#FF0000]/30' : ''
                }`}
            >
              <div className="text-3xl text-gray-900 mb-3">{stat.value.toLocaleString()}</div>
              <div className="flex items-center gap-2">
                <stat.icon size={16} className="text-gray-500" />
                <span className="text-xs text-gray-500 font-medium flex items-center gap-1">
                  {stat.label}
                  {stat.clickable && <ArrowRight size={10} className="text-[#FF0000]" />}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Pending Registrations Section */}
        {eventsWithPending.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <UserCheck size={20} className="text-[#FF0000]" />
              Pending Approvals ({allPendingRegistrations.length})
            </h2>

            <div className="max-h-96 overflow-y-auto">
                  {/* Event Selection - Show when no event selected */}
                  {!selectedPendingEventId && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                      <div className="p-4 border-b border-gray-100 bg-gray-50">
                        <p className="text-sm font-medium text-gray-600">Select an event to review pending registrations</p>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {eventsWithPending.map((event) => (
                          <button
                            key={event.id}
                            onClick={() => setSelectedPendingEventId(event.id)}
                            className="w-full p-4 flex items-center justify-between hover:bg-gray-50 transition-colors text-left"
                          >
                            <div className="flex items-center gap-3">
                              {event.image ? (
                                <img
                                  src={event.image}
                                  alt={event.title}
                                  className="w-12 h-12 rounded-lg object-cover"
                                />
                              ) : (
                                <div className="w-12 h-12 bg-gradient-to-br from-[#FF0000] to-[#CC0000] rounded-lg flex items-center justify-center">
                                  <Calendar size={20} className="text-white" />
                                </div>
                              )}
                              <div>
                                <p className="font-medium text-gray-900">{event.title}</p>
                                <p className="text-xs text-[#FF0000] flex items-center gap-1">
                                  <Users size={10} />
                                  {event.count} pending {event.count === 1 ? 'registration' : 'registrations'}
                                </p>
                              </div>
                            </div>
                            <ChevronRight size={20} className="text-gray-400" />
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* User List - Show when event is selected */}
                  {selectedPendingEventId && (
                    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                      {/* Back button and event title */}
                      <div className="p-4 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
                        <button
                          onClick={() => setSelectedPendingEventId(null)}
                          className="p-2 hover:bg-gray-200 rounded-lg transition-colors"
                        >
                          <ChevronLeft size={20} className="text-gray-600" />
                        </button>
                        <div>
                          <p className="font-medium text-gray-900">
                            {eventsWithPending.find(e => e.id === selectedPendingEventId)?.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            {selectedEventPending.length} pending {selectedEventPending.length === 1 ? 'registration' : 'registrations'}
                          </p>
                        </div>
                      </div>
                      <div className="divide-y divide-gray-100">
                        {selectedEventPending.map((reg) => (
                          <div
                            key={reg.id}
                            className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={reg.user_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(reg.user_name)}&background=random`}
                                alt={reg.user_name}
                                className="w-10 h-10 rounded-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div>
                                <button
                                  onClick={() => onNavigate('userprofile', { userId: reg.user_id })}
                                  className="font-medium text-gray-900 hover:text-[#FF0000] transition-colors text-left"
                                >
                                  {reg.user_name}
                                </button>
                                {usernames.get(reg.user_id) && (
                                  <p className="text-xs text-gray-500">@{usernames.get(reg.user_id)}</p>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => {
                                  setReviewingRegistration(reg);
                                  setShowReviewModal(true);
                                }}
                                className="p-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg transition-colors"
                                title="Review Profile & Responses"
                              >
                                <Eye size={18} />
                              </button>
                              <button
                                onClick={() => handleApprove(reg.eventId, reg.id)}
                                disabled={processingRegistration === reg.id}
                                className="p-2 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg transition-colors disabled:opacity-50"
                                title="Approve"
                              >
                                <CheckCircle size={18} />
                              </button>
                              <button
                                onClick={() => openRejectConfirmation(reg.eventId, reg.id)}
                                disabled={processingRegistration === reg.id}
                                className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors disabled:opacity-50"
                                title="Reject"
                              >
                                <XCircle size={18} />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
            </div>
          </section>
        )}

        {/* Analytics Chart */}
        <section className="mb-10">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Activity size={20} className="text-[#FF0000]" />
            Weekly Analytics
          </h2>

          <div>
            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              {/* Tabs */}
              <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                {chartTabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveChartTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${activeChartTab === tab.key
                      ? 'bg-[#FF0000] text-white'
                      : 'text-gray-500 hover:bg-gray-100'
                      }`}
                  >
                    <tab.icon size={16} />
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Bar Chart */}
              {chartLoading ? (
                <div className="flex items-center justify-center h-48">
                  <Loader2 size={24} className="text-[#FF0000] animate-spin" />
                </div>
              ) : (
              <>
              <div className="flex items-end gap-2 sm:gap-3 h-48 mb-2">
                {activeData.map((value, i) => {
                  const heightPct = maxValue > 0 ? (value / maxValue) * 100 : 0;
                  const isMax = value === Math.max(...activeData) && value > 0;
                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                      <span className={`text-xs font-semibold tabular-nums opacity-0 group-hover:opacity-100 transition-opacity ${isMax ? 'text-[#FF0000]' : 'text-gray-500'}`}>
                        {value}
                      </span>
                      <div
                        className={`w-full rounded-lg transition-all duration-300 ${isMax ? 'bg-[#FF0000]' : 'bg-red-100 group-hover:bg-red-200'}`}
                        style={{ height: `${Math.max(heightPct, 2)}%` }}
                      />
                      <span className="text-[11px] text-gray-400 font-medium">{days[i]}</span>
                    </div>
                  );
                })}
              </div>

              {/* Summary */}
              <div className="flex gap-6 mt-4 pt-4 border-t border-gray-100">
                <div>
                  <p className="text-gray-400 text-xs">Total This Week</p>
                  <p className="text-xl font-bold text-[#FF0000]">
                    {activeData.reduce((a, b) => a + b, 0).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs">Daily Average</p>
                  <p className="text-xl font-bold text-gray-900">
                    {Math.round(activeData.reduce((a, b) => a + b, 0) / 7).toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-gray-400 text-xs">Peak Day</p>
                  <p className="text-xl font-bold text-gray-900">
                    {days[activeData.indexOf(Math.max(...activeData))]}
                  </p>
                </div>
              </div>
              </>
              )}
            </div>
          </div>
        </section>

        {/* Events */}
            <section className="mb-10">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                  <BarChart3 size={20} className="text-[#FF0000]" />
                  Recent Events ({createdEvents.length})
                </h2>
                <button
                  onClick={() => onNavigate('allhostevents')}
                  className="flex items-center gap-2 text-sm font-medium text-[#FF0000] hover:text-[#CC0000] transition-colors"
                >
                  See stats
                  <ArrowRight size={16} />
                </button>
              </div>

              {displayedEvents.length > 0 ? (
                <div className="flex flex-col gap-6 w-full overflow-hidden">
                  {displayedEvents.map((event) => (
                    <EventCard
                      key={event.id}
                      event={event}
                      status={getEventStatus(event)}
                      onClick={() => onNavigate('eventdetail', { eventId: event.id, redirectTo: 'dashboard', redirectData: {} })}
                    />
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
                  <div className="p-8 md:p-12 flex flex-col items-center text-center">
                    <div className="w-14 h-14 rounded-2xl bg-red-50 flex items-center justify-center mb-5">
                      <Calendar size={28} className="text-[#FF0000]" />
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2">No Events Yet</h3>
                    <p className="text-gray-500 text-sm mb-6 max-w-sm">
                      {isPendingHost
                        ? 'Your host account is pending approval. Once approved, you can create events.'
                        : 'Create your first event to start managing registrations and tracking engagement.'}
                    </p>
                    {!isPendingHost && (
                      <Button onClick={() => onNavigate('createselection')} className="px-6">
                        <Plus size={20} />
                        Create Event
                      </Button>
                    )}
                  </div>
                </div>
              )}
            </section>

        {/* Recent Comments */}
        {recentComments.length > 0 && (
          <section className="mb-10">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <MessageCircle size={20} className="text-[#FF0000]" />
              Recent Comments
            </h2>

            <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
              <p className="text-gray-500 text-sm mb-4">
                Latest comments from attendees on your events.
              </p>
              {recentComments.map((comment, index) => (
                <div
                  key={comment.id}
                  onClick={() => onNavigate('eventdetail', { eventId: comment.eventId, openComments: true, redirectTo: 'dashboard', redirectData: {} })}
                  className={`flex items-start gap-4 py-4 cursor-pointer hover:bg-gray-50 -mx-6 px-6 transition-colors ${index > 0 ? 'border-t border-gray-100' : ''
                    }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#FF0000] flex items-center justify-center text-white font-bold text-sm flex-shrink-0">
                    {comment.userName.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold text-gray-900">{comment.userName}</span>
                      <span className="text-gray-300">•</span>
                      <span className="text-sm text-gray-500">
                        {new Date(comment.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                    <p className="text-gray-600 text-sm mb-2">{comment.content}</p>
                    <p className="text-xs text-gray-400">
                      on <span className="text-[#FF0000]">{comment.eventTitle}</span>
                    </p>
                  </div>
                  <ChevronRight size={16} className="text-gray-300 flex-shrink-0 mt-3" />
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Event Reports */}
        {eventReports.length > 0 && (
          <section className="mb-10">
            <button
              onClick={() => setShowReportsSection(!showReportsSection)}
              className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2 hover:opacity-80 transition-opacity"
            >
              <Flag size={20} className="text-[#FF0000]" />
              Event Reports
              <span className="bg-red-100 text-red-600 text-sm px-2 py-0.5 rounded-full">
                {eventReports.length}
              </span>
              <span>
                <ChevronDown size={18} className="text-gray-400" />
              </span>
            </button>

            <motion.div
              initial={false}
              animate={{
                height: showReportsSection ? 'auto' : 0,
                opacity: showReportsSection ? 1 : 0,
              }}
              transition={{ duration: 0.3 }}
              className="overflow-hidden"
            >
              <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                <p className="text-gray-500 text-sm mb-4">
                  Reports submitted on your events by attendees.
                </p>
                {eventReports.map((report, index) => (
                  <div
                    key={report.id}
                    className={`flex items-start gap-4 py-4 ${index > 0 ? 'border-t border-gray-100' : ''}`}
                  >
                    <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center flex-shrink-0">
                      <Flag size={18} className="text-red-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-semibold text-gray-900">
                          {report.reported_event?.title || 'Unknown Event'}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                          report.status === 'pending' ? 'text-yellow-600 bg-yellow-100' :
                          report.status === 'reviewed' ? 'text-green-600 bg-green-100' :
                          'text-gray-600 bg-gray-100'
                        }`}>
                          {report.status.charAt(0).toUpperCase() + report.status.slice(1)}
                        </span>
                      </div>
                      <p className="text-gray-600 text-sm mb-1 line-clamp-2">{report.reason}</p>
                      <p className="text-xs text-gray-400">
                        Reported by {report.reporter?.name || 'Anonymous'} &middot;{' '}
                        {new Date(report.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </section>
        )}
      </div>

      {/* Send Message Modal */}
      <AnimatePresence>
        {showMessageModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowMessageModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl shadow-xl overflow-hidden"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Send Message</h2>
                  <p className="text-sm text-gray-500">to {messageEventTitle} registrants</p>
                </div>
                <button
                  onClick={() => setShowMessageModal(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              {messageSent ? (
                <div className="p-12 text-center">
                  <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <CheckCircle size={32} className="text-green-600" />
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900">Message Sent!</h3>
                  <p className="text-gray-500">Your message has been sent to registrants.</p>
                </div>
              ) : (
                <>
                  <div className="p-6 space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Target Audience</label>
                      <select
                        value={messageTarget}
                        onChange={(e) => setMessageTarget(e.target.value as any)}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="all">All Registrants</option>
                        <option value="registered">Confirmed Only</option>
                        <option value="pending">Pending Approval</option>
                        <option value="attended">Checked In</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Subject</label>
                      <input
                        type="text"
                        value={messageSubject}
                        onChange={(e) => setMessageSubject(e.target.value)}
                        placeholder="e.g., Important Update About the Event"
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Message</label>
                      <textarea
                        value={messageBody}
                        onChange={(e) => setMessageBody(e.target.value)}
                        placeholder="Write your message here..."
                        rows={4}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                      />
                    </div>
                  </div>
                  <div className="p-6 pt-0 flex gap-3">
                    <button
                      onClick={() => setShowMessageModal(false)}
                      className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all font-medium"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleSendMessage}
                      disabled={sendingMessage || !messageSubject.trim() || !messageBody.trim()}
                      className="flex-1 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                    >
                      {sendingMessage ? (
                        <>
                          <Loader2 size={18} className="animate-spin" />
                          Sending...
                        </>
                      ) : (
                        <>
                          <Send size={18} />
                          Send Message
                        </>
                      )}
                    </button>
                  </div>
                </>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Agenda Management Modal */}
      <AnimatePresence>
        {showAgendaModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowAgendaModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-xl overflow-hidden max-h-[90vh] flex flex-col"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Manage Schedule</h2>
                  <p className="text-sm text-gray-500">{agendaEventTitle}</p>
                </div>
                <button
                  onClick={() => setShowAgendaModal(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {/* Existing Agenda Items */}
                {loadingAgenda ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 size={24} className="animate-spin text-purple-600" />
                  </div>
                ) : agendaItems.length > 0 ? (
                  <div className="space-y-3 mb-6">
                    <h3 className="text-sm font-medium text-gray-700 mb-3">Current Schedule ({agendaItems.length} items)</h3>
                    {agendaItems.map((item) => (
                      <div key={item.id} className="p-4 rounded-xl bg-purple-50 border border-purple-200 flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-xs px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-medium">
                              {item.session_type || 'session'}
                            </span>
                            <span className="text-xs text-gray-500">
                              {new Date(item.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} - {new Date(item.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                          <p className="font-medium text-gray-900">{item.title}</p>
                          {item.speaker_name && <p className="text-sm text-gray-500">Speaker: {item.speaker_name}</p>}
                          {item.location && <p className="text-xs text-gray-400">Location: {item.location}</p>}
                        </div>
                        <button
                          onClick={() => handleDeleteAgendaItem(item.id)}
                          className="p-2 rounded-lg hover:bg-red-100 text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 mb-6">
                    <ListOrdered size={32} className="mx-auto text-gray-300 mb-2" />
                    <p className="text-gray-500">No schedule items yet</p>
                  </div>
                )}

                {/* Add New Item Form */}
                <div className="border-t border-gray-100 pt-6">
                  <h3 className="text-sm font-medium text-gray-700 mb-4">Add New Item</h3>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="col-span-2">
                      <input
                        type="text"
                        value={newAgendaItem.title}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, title: e.target.value })}
                        placeholder="Session Title *"
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">Start Time *</label>
                      <input
                        type="datetime-local"
                        value={newAgendaItem.start_time}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, start_time: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <label className="block text-xs text-gray-500 mb-1">End Time *</label>
                      <input
                        type="datetime-local"
                        value={newAgendaItem.end_time}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, end_time: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        value={newAgendaItem.speaker_name}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, speaker_name: e.target.value })}
                        placeholder="Speaker Name (optional)"
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div>
                      <input
                        type="text"
                        value={newAgendaItem.location}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, location: e.target.value })}
                        placeholder="Location (optional)"
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                      />
                    </div>
                    <div className="col-span-2">
                      <select
                        value={newAgendaItem.session_type}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, session_type: e.target.value })}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="session">Session</option>
                        <option value="keynote">Keynote</option>
                        <option value="workshop">Workshop</option>
                        <option value="break">Break</option>
                        <option value="networking">Networking</option>
                      </select>
                    </div>
                    <div className="col-span-2">
                      <textarea
                        value={newAgendaItem.description}
                        onChange={(e) => setNewAgendaItem({ ...newAgendaItem, description: e.target.value })}
                        placeholder="Description (optional)"
                        rows={2}
                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="p-6 border-t border-gray-100 flex gap-3">
                <button
                  onClick={() => setShowAgendaModal(false)}
                  className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition-all font-medium"
                >
                  Close
                </button>
                <button
                  onClick={handleAddAgendaItem}
                  disabled={savingAgenda || !newAgendaItem.title.trim() || !newAgendaItem.start_time || !newAgendaItem.end_time}
                  className="flex-1 py-3 rounded-xl bg-purple-600 hover:bg-purple-700 text-white transition-all font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {savingAgenda ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Adding...
                    </>
                  ) : (
                    <>
                      <Plus size={18} />
                      Add Item
                    </>
                  )}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Attendee List Modal */}
      <AnimatePresence>
        {showAttendeeModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowAttendeeModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-bold text-gray-900">Attendee List</h2>
                  <p className="text-sm text-gray-500 mt-1">{attendeeEventTitle}</p>
                </div>
                <button
                  onClick={() => setShowAttendeeModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto">
                {loadingAttendees ? (
                  <div className="p-12 text-center">
                    <Loader2 size={32} className="animate-spin text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-500">Loading attendees...</p>
                  </div>
                ) : attendees.length === 0 ? (
                  <div className="p-12 text-center">
                    <Users size={48} className="text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500">No attendees yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {attendees.map((attendee, index) => {
                      // Handle both direct user data and nested user object
                      const userData = attendee.user || attendee;
                      const userName = userData.name || userData.first_name
                        ? `${userData.first_name || ''} ${userData.last_name || ''}`.trim() || userData.name
                        : 'Unknown';
                      const userEmail = userData.email || attendee.email;
                      const userAvatar = userData.avatar || userData.profile_picture || attendee.avatar || attendee.profile_picture;
                      const userId = userData.id || attendee.id || attendee.user_id;

                      return (
                        <div
                          key={attendee.id || index}
                          className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            {userAvatar ? (
                              <img
                                src={userAvatar}
                                alt={userName}
                                className="w-10 h-10 rounded-full object-cover"
                              />
                            ) : (
                              <div className="w-10 h-10 bg-gradient-to-br from-blue-400 to-blue-500 rounded-full flex items-center justify-center">
                                <Users size={16} className="text-white" />
                              </div>
                            )}
                            <div>
                              <p className="font-medium text-gray-900">{userName}</p>
                              <p className="text-xs text-gray-500">{userEmail}</p>
                            </div>
                          </div>
                          <button
                            onClick={() => {
                              setShowAttendeeModal(false);
                              onNavigate('userprofile', { userId });
                            }}
                            className="text-xs text-blue-600 hover:text-blue-700 font-medium flex items-center gap-1"
                          >
                            View Profile
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Footer */}
              <div className="p-4 border-t border-gray-200 bg-gray-50">
                <div className="flex items-center justify-between">
                  <p className="text-sm text-gray-600">
                    Total: <span className="font-bold">{attendees.length}</span> attendees
                  </p>
                  <button
                    onClick={() => setShowAttendeeModal(false)}
                    className="px-4 py-2 bg-gray-200 hover:bg-gray-300 text-gray-700 font-medium rounded-lg transition-colors"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Review Registration Modal */}
      <AnimatePresence>
        {showReviewModal && reviewingRegistration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowReviewModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl max-h-[90vh] overflow-hidden flex flex-col"
            >
              {/* Header with Close Icon */}
              <div className="p-6 border-b border-gray-200 flex items-center justify-between">
                <h2 className="text-xl font-bold text-gray-900">Review Registration</h2>
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={20} className="text-gray-500" />
                </button>
              </div>

              {/* Content */}
              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {/* User Profile Section */}
                <div className="bg-gray-50 rounded-xl p-6">
                  <div className="flex items-start gap-4">
                    <img
                      src={reviewingRegistration.user_avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(reviewingRegistration.user_name)}&background=random`}
                      alt={reviewingRegistration.user_name}
                      className="w-20 h-20 rounded-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="flex-1">
                      <p className="text-xl font-bold text-gray-900">{reviewingRegistration.user_name}</p>
                      {usernames.get(reviewingRegistration.user_id) && (
                        <p className="text-sm text-gray-500 mb-1">@{usernames.get(reviewingRegistration.user_id)}</p>
                      )}
                      {reviewingRegistration.user_profile?.user_type && (
                        <p className="text-sm text-gray-600 capitalize mb-2">
                          {reviewingRegistration.user_profile.user_type.replace('_', ' ')}
                        </p>
                      )}
                      <button
                        onClick={() => {
                          setShowReviewModal(false);
                          onNavigate('userprofile', { userId: reviewingRegistration.user_id });
                        }}
                        className="text-sm text-[#FF0000] hover:text-[#CC0000] font-semibold flex items-center gap-1"
                      >
                        View Full Profile
                        <ChevronRight size={16} />
                      </button>
                    </div>
                  </div>
                </div>

                {/* Question Responses Section */}
                {reviewingRegistration.has_responses && reviewingRegistration.responses?.length > 0 && (
                  <div className="bg-red-50 rounded-xl p-4">
                    <h3 className="text-sm font-bold text-[#FF0000] uppercase tracking-wider mb-4 flex items-center gap-2">
                      <MessageCircle size={14} />
                      Registration Responses
                    </h3>
                    <div className="space-y-4">
                      {reviewingRegistration.responses.map((response: any, index: number) => (
                        <div key={index} className="bg-white rounded-lg p-4 border border-red-100">
                          <p className="text-sm font-medium text-gray-900 mb-2">
                            {response.question_text}
                          </p>
                          <div className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                            {response.text_response ? (
                              <p>{response.text_response}</p>
                            ) : response.selected_options?.length > 0 ? (
                              <ul className="list-disc list-inside space-y-1">
                                {response.selected_options.map((opt: string, i: number) => (
                                  <li key={i}>{opt}</li>
                                ))}
                              </ul>
                            ) : (
                              <p className="text-gray-400 italic">No response provided</p>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* No responses message */}
                {(!reviewingRegistration.has_responses || reviewingRegistration.responses?.length === 0) && (
                  <div className="bg-gray-50 rounded-xl p-4 text-center">
                    <MessageCircle size={24} className="text-gray-400 mx-auto mb-2" />
                    <p className="text-sm text-gray-500">No registration questions for this event</p>
                  </div>
                )}
              </div>

              {/* Footer with Action Buttons */}
              <div className="p-6 border-t border-gray-200 flex justify-end gap-3">
                <button
                  onClick={() => {
                    openRejectConfirmation(reviewingRegistration.eventId, reviewingRegistration.id);
                    setShowReviewModal(false);
                  }}
                  disabled={processingRegistration === reviewingRegistration.id}
                  className="p-3 rounded-xl bg-red-50 hover:bg-red-100 text-red-600 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Reject"
                >
                  <XCircle size={20} />
                </button>
                <button
                  onClick={() => {
                    handleApprove(reviewingRegistration.eventId, reviewingRegistration.id);
                    setShowReviewModal(false);
                  }}
                  disabled={processingRegistration === reviewingRegistration.id}
                  className="p-3 rounded-xl bg-green-600 hover:bg-green-700 text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  title="Approve"
                >
                  <CheckCircle size={20} />
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Reject Confirmation Modal */}
      <AnimatePresence>
        {showRejectConfirmation && rejectingRegistration && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowRejectConfirmation(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-6 border-b border-gray-200">
                <div className="w-12 h-12 rounded-full bg-red-100 flex items-center justify-center mx-auto mb-4">
                  <XCircle size={24} className="text-red-600" />
                </div>
                <h2 className="text-xl font-bold text-gray-900 text-center">Confirm Rejection</h2>
                <p className="text-sm text-gray-500 text-center mt-2">
                  Are you sure you want to reject this registration? This action cannot be undone.
                </p>
              </div>

              {/* Footer Actions */}
              <div className="p-6 flex gap-3">
                <button
                  onClick={() => setShowRejectConfirmation(false)}
                  className="flex-1 py-3 bg-gray-100 text-gray-700 font-semibold hover:bg-gray-200 transition-all rounded-xl"
                >
                  Cancel
                </button>
                <button
                  onClick={() => rejectingRegistration && handleReject(rejectingRegistration.eventId, rejectingRegistration.registrationId)}
                  className="flex-1 py-3 bg-red-600 text-white font-semibold hover:bg-red-700 transition-all rounded-xl flex items-center justify-center gap-2"
                >
                  <XCircle size={18} />
                  Reject
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
