import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  ArrowLeft,
  MapPin,
  Users,
  Heart,
  Bookmark,
  Share2,
  MessageCircle,
  Send,
  X,
  UserPlus,
  UserCheck,
  UserMinus,
  Star,
  Eye,
  Trophy,
  Briefcase,
  Clock,
  Edit3,
  Trash2,
  Calendar,
  Tag,
  FileText,
  Upload,
  Plus,
  AlertTriangle,
  ClipboardList,
  Ticket,
  DollarSign,
  Crown,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Video,
  Link2,
  Lock,
  Sparkles,
  ExternalLink,
  Check,
  Medal,
  Loader2,
  User as UserIcon,
  Flag,
  BarChart3,
  Award,
} from 'lucide-react';


import { Button } from '../../UI/Button';
import { GlassCard } from '../../UI/GlassCard';
import { MapView } from '../../UI/MapView';
import { RegistrationForm } from '../../UI/RegistrationForm';
import { EventItem, Comment, Attendee, User, PageType, EventQuestion, QuestionResponse } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import eventService from '../../../services/eventService';
import connectionService from '../../../services/connectionService';
import userService from '../../../services/userService';
import badgeService, { CompetitionResult, PLACEMENT_LABELS, PlacementType } from '../../../services/badgeService';
import { getAvatarUrl } from '../../../services/avatarService';
import { ReportModal } from '../../UI/ReportModal';
import { ExternalLinkModal } from '../../Modals';
import { ToastContainer } from '../../UI/Toast';
import { useToast } from '../../../hooks/useToast';

// Temporary mock users array - will be replaced with API call
const MOCK_USERS: any[] = [];

// Event images by category - consistent with AllEvents
const eventImages: Record<string, string[]> = {
  Technology: [
    'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1505373877841-8d25f7d46678?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1519389950473-47ba0277781c?w=800&h=400&fit=crop',
  ],
  Business: [
    'https://images.unsplash.com/photo-1515187029135-18ee286d815b?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1556761175-5973dc0f32e7?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1552664730-d307ca884978?w=800&h=400&fit=crop',
  ],
  Gaming: [
    'https://images.unsplash.com/photo-1542751371-adc38448a05e?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1511512578047-dfb367046420?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1493711662062-fa541f7f39d9?w=800&h=400&fit=crop',
  ],
  Innovation: [
    'https://images.unsplash.com/photo-1485827404703-89b55fcc595e?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1451187580459-43490279c0fa?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1518770660439-4636190af475?w=800&h=400&fit=crop',
  ],
  Sports: [
    'https://images.unsplash.com/photo-1461896836934-28e4c5a74ffc?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1517649763962-0c623066013b?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?w=800&h=400&fit=crop',
  ],
  Art: [
    'https://images.unsplash.com/photo-1460661419201-fd4cecdf8a8b?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1513364776144-60967b0f800f?w=800&h=400&fit=crop',
    'https://images.unsplash.com/photo-1561214115-f2f134cc4912?w=800&h=400&fit=crop',
  ],
};

// Seeded random for consistent values
const seededRandom = (seed: number): number => {
  const x = Math.sin(seed * 9999) * 10000;
  return x - Math.floor(x);
};

// Get consistent image for event based on ID
const getEventImage = (eventId: number, category: string): string => {
  const categoryImages = eventImages[category] || eventImages.Technology;
  const imageIndex = eventId % categoryImages.length;
  return categoryImages[imageIndex];
};

// Get consistent category based on event ID
const getEventCategory = (eventId: number): string => {
  const categories = ['Technology', 'Business', 'Gaming', 'Innovation', 'Sports', 'Art'];
  const categoryIndex = Math.floor(seededRandom(eventId * 1) * categories.length);
  return categories[categoryIndex];
};

// Format date as "NOV 24, 2024"
const formatDateFull = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }).toUpperCase();
};

// Format date as "Nov 26, 2025"
const formatDate = (dateStr: string): string => {
  const date = new Date(dateStr);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

// Format time as 24h format (e.g., "6:00 PM" → "18:00")
const formatTime = (timeStr: string): string => {
  if (!timeStr) return '';
  const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (match) {
    let hours = parseInt(match[1]);
    const minutes = match[2];
    const period = match[3]?.toUpperCase();
    if (period === 'PM' && hours !== 12) hours += 12;
    if (period === 'AM' && hours === 12) hours = 0;
    return `${String(hours).padStart(2, '0')}:${minutes}`;
  }
  return timeStr;
};

// Parse duration to readable format: X days Y hours Z mins
const formatDuration = (duration: string | undefined, durationMinutes: number | undefined): string => {
  if (durationMinutes) {
    const totalMins = durationMinutes;
    const days = Math.floor(totalMins / (24 * 60));
    const hours = Math.floor((totalMins % (24 * 60)) / 60);
    const mins = totalMins % 60;

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (mins > 0) parts.push(`${mins}m`);

    return parts.length > 0 ? parts.join(' ') : '0 mins';
  }
  if (duration) {
    return duration;
  }
  return '2 hours';
};

interface EventDetailProps {
  eventId: number | string; // Support UUIDs from backend
  onNavigate: (page: PageType, data?: any) => void;
  onLoginRequired?: (action: string, callback: () => void) => void;
  openComments?: boolean;
  openAttendees?: boolean;
  previousPage?: PageType;
  previousPageData?: any;
}

// Generate mock comments
const generateComments = (eventId: number): Comment[] => {
  return [
    {
      id: 1,
      userId: 2,
      userName: 'Sarah Wilson',
      userAvatar: 'https://i.pravatar.cc/150?u=sarahw',
      eventId,
      content: 'This event looks amazing! Can\'t wait to attend.',
      createdAt: '2024-03-10T14:30:00Z',
    },
    {
      id: 2,
      userId: 3,
      userName: 'Mike Chen',
      userAvatar: 'https://i.pravatar.cc/150?u=mikechen',
      eventId,
      content: 'Great lineup of speakers! Already registered.',
      createdAt: '2024-03-09T10:15:00Z',
    },
    {
      id: 3,
      userId: 5,
      userName: 'David Kim',
      userAvatar: 'https://i.pravatar.cc/150?u=davidk',
      eventId,
      content: 'Looking forward to networking with everyone there!',
      createdAt: '2024-03-08T16:45:00Z',
    },
  ];
};

// Generate mock attendees
const generateAttendees = (eventId: number): Attendee[] => {
  return MOCK_USERS.slice(1).map((user, index) => ({
    id: index + 1,
    user,
    eventId,
    registeredAt: new Date(Date.now() - Math.random() * 10000000000).toISOString(),
    connectionStatus: index === 0 ? 'connected' : index === 1 ? 'pending' : 'none',
  }));
};

export const EventDetail: React.FC<EventDetailProps> = ({
  eventId,
  onNavigate,
  onLoginRequired,
  openComments = false,
  openAttendees = false,
  previousPage,
  previousPageData,
}) => {
  const {
    isAuthenticated,
    isHost,
    isAdmin,
    isUniAdmin,
    isSuperAdmin,
    user,
    likedEvents,
    wishlistedEvents,
    attendingEvents,
    toggleLike,
    toggleWishlist,
    toggleAttending,
    getConnectionStatus,
    sendConnectionRequest,
    createdEvents,
  } = useAuth();

  const { toasts, success: showSuccess, error: showError, info: showInfo, removeToast } = useToast();

  // State for event data from backend
  const [event, setEvent] = useState<EventItem | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // State for comments and attendees from backend
  const [comments, setComments] = useState<Comment[]>([]);
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [isLoadingAttendees, setIsLoadingAttendees] = useState(false);
  // Dynamic connection statuses for attendees (fetched from backend)
  const [attendeeConnectionStatuses, setAttendeeConnectionStatuses] = useState<Map<number | string, 'none' | 'pending' | 'connected'>>(new Map());
  // Track which connection requests are currently being sent
  const [sendingConnectionTo, setSendingConnectionTo] = useState<Set<number | string>>(new Set());
  const [selectedUser, setSelectedUser] = useState<User | null>(null);
  const [showCommentsPanel, setShowCommentsPanel] = useState(openComments);
  const [showAttendeesPanel, setShowAttendeesPanel] = useState(false);
  const [showLikesPanel, setShowLikesPanel] = useState(false);
  const [panelComment, setPanelComment] = useState('');
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [isDeletingEvent, setIsDeletingEvent] = useState(false);

  // Registration questions
  const [questions, setQuestions] = useState<EventQuestion[]>([]);
  const [showRegistrationForm, setShowRegistrationForm] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [showTicketDropdown, setShowTicketDropdown] = useState(false);
  const [showRegistrationSuccess, setShowRegistrationSuccess] = useState(false);
  // Registration status: 'registered', 'pending', or null
  const [registrationStatus, setRegistrationStatus] = useState<'registered' | 'pending' | null>(null);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(false);
  const [selectedTicketType, setSelectedTicketType] = useState<'standard' | 'premium' | 'vip' | null>('standard');

  // Guest user matches for clickable profiles
  const [guestUserMatches, setGuestUserMatches] = useState<Map<string, User>>(new Map());
  // Speaker user matches for clickable profiles
  const [speakerUserMatches, setSpeakerUserMatches] = useState<Map<string, User>>(new Map());

  // Competition results
  const [competitionResults, setCompetitionResults] = useState<CompetitionResult[]>([]);
  const [isLoadingResults, setIsLoadingResults] = useState(false);
  const [showRecordResultsModal, setShowRecordResultsModal] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [showExternalLinkModal, setShowExternalLinkModal] = useState(false);
  const [externalLinkUrl, setExternalLinkUrl] = useState('');
  const [resultPlacements, setResultPlacements] = useState<Map<string, PlacementType>>(new Map());
  const [isRecordingResults, setIsRecordingResults] = useState(false);

  // Speakers - fetched from API
  const [speakers, setSpeakers] = useState<any[]>([]);
  const [isLoadingSpeakers, setIsLoadingSpeakers] = useState(false);

  // Agenda - fetched from API
  const [agendaItems, setAgendaItems] = useState<any[]>([]);
  const [isLoadingAgenda, setIsLoadingAgenda] = useState(false);
  const [isAgendaExpanded, setIsAgendaExpanded] = useState(false);

  // Liked by users - fetched from API with connection status
  const [likedByUsers, setLikedByUsers] = useState<{
    id: string;
    name: string;
    username: string;
    avatar_url: string | null;
    liked_at: string | null;
    is_connection: boolean;
    is_current_user?: boolean;
  }[]>([]);
  const [isLoadingLikes, setIsLoadingLikes] = useState(false);

  // Edit form state - initialized when event loads
  const [editFormData, setEditFormData] = useState({
    title: '',
    description: '',
    date: '',
    startTime: '',
    durationHours: '3',
    durationMinutes: '0',
    location: 'Offline' as 'Online' | 'Offline',
    locationDetails: '',
    prizePool: '',
    category: 'Technology',
    specialGuests: [] as string[],
    cardImage: '',
    detailImage: '',
    tags: [] as string[],
  });
  const [newGuest, setNewGuest] = useState('');

  // Check if current user is the creator of this event
  const isEventCreator = event && user && String(event.creatorId) === String(user.id);

  // Check if this is a host viewing their own event (for backward compatibility)
  const isHostEvent = isEventCreator || (event && isHost && createdEvents.some((e: EventItem) => e.id === eventId));

  // Validate eventId is a valid UUID before making any API calls
  const isValidUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(eventId);

  // Fetch event data from backend on mount
  useEffect(() => {
    if (!isValidUUID) {
      setError('Event not found');
      setIsLoading(false);
      return;
    }
    const loadEvent = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const eventData = await eventService.getEvent(eventId);
        setEvent(eventData);

        // Set registration status from backend
        if (eventData.registrationStatus) {
          setRegistrationStatus(eventData.registrationStatus);
        } else if (eventData.isAttending && eventData.requiresApproval) {
          // Fallback: if user is marked as attending on a manual-approval event
          // but no explicit status returned, infer pending
          setRegistrationStatus('pending');
        } else if (eventData.isAttending) {
          setRegistrationStatus('registered');
        }

        // Record view after loading event
        try {
          const newViewCount = await eventService.recordView(eventId);
          setEvent(prev => prev ? { ...prev, views: newViewCount } : prev);
        } catch (viewErr) {
          // Silent fail
          // Don't fail the whole load if view recording fails
        }

        // Load registration questions
        try {
          const questionsData = await eventService.getEventQuestions(eventId);
          setQuestions(questionsData);
        } catch (questionsErr) {
          // Silent fail
        }

        // Fetch fresh creator avatar
        if (eventData.creatorId) {
          try {
            const creatorProfile = await userService.getUser(eventData.creatorId);
            if (creatorProfile.profile_picture) {
              setEvent(prev => prev ? { ...prev, creatorAvatar: creatorProfile.profile_picture } : prev);
            }
          } catch (_) {
            // Silently fail - fallback avatar will be used
          }
        }
      } catch (err: any) {
        // Silent fail — no console output for invalid/missing events
        const msg = err.message;
        setError(typeof msg === 'string' ? msg : 'Event not found');
      } finally {
        setIsLoading(false);
      }
    };
    loadEvent();
  }, [eventId]);

  // Populate editFormData when event loads
  useEffect(() => {
    if (event) {
      setEditFormData({
        title: event.title,
        description: event.description || '',
        date: event.date,
        startTime: event.startTime || '',
        durationHours: event.duration ? event.duration.split(' ')[0] : '3',
        durationMinutes: '0',
        location: event.location || 'Offline',
        locationDetails: event.locationDetails || '',
        prizePool: event.price !== 'FREE' ? event.price || '' : '',
        category: event.category,
        specialGuests: event.vipGuests || [],
        cardImage: event.image,
        detailImage: event.image,
        tags: event.tags || [],
      });
    }
  }, [event]);

  // Fetch comments from backend on page load (not just when panel opens)
  useEffect(() => {
    const loadComments = async () => {
      if (!eventId || !isValidUUID) return;
      setIsLoadingComments(true);
      try {
        const commentsData = await eventService.getComments(eventId);
        setComments(commentsData);
        // Sync event.comments with actual count from backend
        if (event && commentsData.length !== event.comments) {
          setEvent(prev => prev ? { ...prev, comments: commentsData.length } : prev);
        }
      } catch (err) {
        // Silent fail
      } finally {
        setIsLoadingComments(false);
      }
    };
    loadComments();
  }, [eventId]);

  // Fetch likes with connection status from backend on page load
  useEffect(() => {
    const loadLikes = async () => {
      if (!eventId || !isValidUUID) return;
      setIsLoadingLikes(true);
      try {
        const likesData = await eventService.getEventLikes(eventId);
        setLikedByUsers(likesData);
      } catch (err) {
        // Silent fail
      } finally {
        setIsLoadingLikes(false);
      }
    };
    loadLikes();
  }, [eventId]);

  // Fetch competition results
  useEffect(() => {
    const loadResults = async () => {
      if (!eventId || !isValidUUID || !event?.isCompetition) return;
      setIsLoadingResults(true);
      try {
        const results = await badgeService.getEventResults(String(eventId));
        setCompetitionResults(results);
      } catch (err) {
        // Silent fail
      } finally {
        setIsLoadingResults(false);
      }
    };
    loadResults();
  }, [eventId, event?.isCompetition]);

  // Fetch speakers from backend
  useEffect(() => {
    const loadSpeakers = async () => {
      if (!eventId || !isValidUUID) return;
      setIsLoadingSpeakers(true);
      try {
        const speakersData = await eventService.getEventSpeakers(eventId);
        setSpeakers(speakersData);
      } catch (err) {
        // Silent fail
      } finally {
        setIsLoadingSpeakers(false);
      }
    };
    loadSpeakers();
  }, [eventId]);

  // Fetch agenda from backend
  useEffect(() => {
    const loadAgenda = async () => {
      if (!eventId || !isValidUUID) return;
      setIsLoadingAgenda(true);
      try {
        const response = await eventService.getEventAgenda(eventId);
        setAgendaItems(response.items || []);
      } catch (err) {
        // Silent fail
      } finally {
        setIsLoadingAgenda(false);
      }
    };
    loadAgenda();
  }, [eventId]);

  // Fetch attendees from backend when panel opens
  useEffect(() => {
    const loadAttendees = async () => {
      if (showAttendeesPanel && attendees.length === 0) {
        setIsLoadingAttendees(true);
        try {
          const attendeesData = await eventService.getAttendees(eventId);
          setAttendees(attendeesData);

          // Fetch connection status for each attendee from backend
          if (isAuthenticated && attendeesData.length > 0) {
            const statusMap = new Map<number | string, 'none' | 'pending' | 'connected'>();

            // Fetch statuses in parallel
            await Promise.all(
              attendeesData.map(async (attendee) => {
                if (attendee.user.id !== user?.id) {
                  try {
                    const status = await connectionService.getConnectionStatus(attendee.user.id);
                    statusMap.set(attendee.user.id, status);
                  } catch (err) {
                    console.error('[EventDetail] Failed to fetch connection status for user:', attendee.user.id, err);
                    // Fallback to 'none' on error
                    statusMap.set(attendee.user.id, 'none');
                  }
                }
              })
            );

            setAttendeeConnectionStatuses(statusMap);
          }
        } catch (err) {
          console.error('[EventDetail] Failed to load attendees:', err);
        } finally {
          setIsLoadingAttendees(false);
        }
      }
    };
    loadAttendees();
  }, [showAttendeesPanel, eventId, isAuthenticated, user]);

  // Open comments panel if openComments prop changes
  useEffect(() => {
    if (openComments) {
      setShowCommentsPanel(true);
    }
  }, [openComments]);

  // Open attendees panel if openAttendees prop changes
  useEffect(() => {
    if (openAttendees) {
      setShowAttendeesPanel(true);
    }
  }, [openAttendees]);

  // Match VIP guests with users for clickable profiles
  useEffect(() => {
    const matchGuestsWithUsers = async () => {
      if (!event?.vipGuests || event.vipGuests.length === 0) return;

      const matches = new Map<string, User>();

      for (const guestName of event.vipGuests) {
        try {
          // Search by full name first
          let users = await userService.searchUsers(guestName);
          let match = users.find(u =>
            u.name.toLowerCase() === guestName.toLowerCase()
            || u.username?.toLowerCase() === guestName.toLowerCase()
          );

          // If no exact match, try first word of the name
          if (!match && guestName.includes(' ')) {
            const firstName = guestName.split(' ')[0];
            users = await userService.searchUsers(firstName);
            match = users.find(u =>
              u.name.toLowerCase().includes(firstName.toLowerCase())
              || firstName.toLowerCase().includes(u.name.split(' ')[0]?.toLowerCase())
            );
          }

          // If still no match but got single result, use it
          if (!match && users.length === 1) {
            match = users[0];
          }

          if (match) {
            matches.set(guestName, match);
          }
        } catch (err) {
          console.error('[EventDetail] Failed to match guest:', guestName, err);
        }
      }

      setGuestUserMatches(matches);
    };

    matchGuestsWithUsers();
  }, [event?.vipGuests]);

  // Match speakers with users for clickable profiles
  useEffect(() => {
    const matchSpeakersWithUsers = async () => {
      if (!speakers || speakers.length === 0) return;

      const matches = new Map<string, User>();

      for (const eventSpeaker of speakers) {
        const speakerName = eventSpeaker.speaker?.name;
        if (!speakerName) continue;

        try {
          let users = await userService.searchUsers(speakerName);
          let match = users.find(u =>
            u.name.toLowerCase() === speakerName.toLowerCase()
            || u.username?.toLowerCase() === speakerName.toLowerCase()
          );

          if (!match && speakerName.includes(' ')) {
            const firstName = speakerName.split(' ')[0];
            users = await userService.searchUsers(firstName);
            match = users.find(u =>
              u.name.toLowerCase().includes(firstName.toLowerCase())
              || firstName.toLowerCase().includes(u.name.split(' ')[0]?.toLowerCase())
            );
          }

          if (!match && users.length === 1) {
            match = users[0];
          }

          if (match) {
            matches.set(speakerName, match);
          }
        } catch (err) {
          console.error('[EventDetail] Failed to match speaker:', speakerName, err);
        }
      }

      setSpeakerUserMatches(matches);
    };

    matchSpeakersWithUsers();
  }, [speakers]);

  // Lock body scroll when modals are open
  useEffect(() => {
    if (showRegisterModal || showCancelModal || showEditModal || showDeleteModal || showRegistrationSuccess || showCommentsPanel || showAttendeesPanel || showLikesPanel) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showRegisterModal, showCancelModal, showEditModal, showDeleteModal, showRegistrationSuccess, showCommentsPanel, showAttendeesPanel, showLikesPanel]);

  // Handle browser back button to close panels instead of navigating away
  const panelHistoryPushed = useRef(false);
  const closingViaX = useRef(false);

  // When panel opens: push history entry. When panel closes via X: go back to remove it.
  useEffect(() => {
    const anyPanelOpen = showCommentsPanel || showAttendeesPanel || showLikesPanel;

    if (anyPanelOpen && !panelHistoryPushed.current) {
      panelHistoryPushed.current = true;
      window.history.pushState({ panel: 'eventdetail' }, '');
    }

    if (!anyPanelOpen && panelHistoryPushed.current) {
      panelHistoryPushed.current = false;
      closingViaX.current = true;
      window.history.back();
    }
  }, [showCommentsPanel, showAttendeesPanel, showLikesPanel]);

  // Listen for back button press — use capture phase so this fires BEFORE App.tsx's handler
  useEffect(() => {
    const handlePopState = (e: PopStateEvent) => {
      if (closingViaX.current) {
        closingViaX.current = false;
        e.stopImmediatePropagation();
        return;
      }
      if (panelHistoryPushed.current) {
        panelHistoryPushed.current = false;
        e.stopImmediatePropagation();
        setShowCommentsPanel(false);
        setShowAttendeesPanel(false);
        setShowLikesPanel(false);
      }
    };
    window.addEventListener('popstate', handlePopState, true);
    return () => window.removeEventListener('popstate', handlePopState, true);
  }, []);

  const isLiked = event?.isLiked ?? likedEvents.includes(eventId);
  const isWishlisted = event?.isWishlisted ?? wishlistedEvents.includes(eventId);
  const isAttending = event?.isAttending ?? attendingEvents.includes(eventId);

  const getEventStatus = () => {
    if (!event) return { text: 'Loading...', daysLeft: 0, ended: false, registrationClosed: false, deadlineDate: null as Date | null };
    const now = new Date();

    // Helper to parse 12-hour time format (e.g., "6:00 PM") and combine with date
    const parseEventDateTime = (dateStr: string, timeStr?: string): Date => {
      const date = new Date(dateStr + 'T00:00:00');
      if (timeStr) {
        const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (match) {
          let hours = parseInt(match[1]);
          const minutes = parseInt(match[2]);
          const period = match[3]?.toUpperCase();
          if (period === 'PM' && hours !== 12) hours += 12;
          if (period === 'AM' && hours === 12) hours = 0;
          date.setHours(hours, minutes, 0, 0);
        }
      }
      return date;
    };

    // Parse duration string (e.g., "2 Hours", "1h 30m")
    const parseDuration = (durationStr?: string): number => {
      if (!durationStr) return 2 * 60 * 60 * 1000; // Default 2 hours
      const hoursMatch = durationStr.match(/(\d+)\s*h/i);
      const minutesMatch = durationStr.match(/(\d+)\s*m/i);
      const hoursOnlyMatch = durationStr.match(/(\d+)\s*hour/i);
      const hours = hoursMatch ? parseInt(hoursMatch[1]) : (hoursOnlyMatch ? parseInt(hoursOnlyMatch[1]) : 0);
      const minutes = minutesMatch ? parseInt(minutesMatch[1]) : 0;
      return (hours * 60 + minutes) * 60 * 1000 || 2 * 60 * 60 * 1000;
    };

    const eventStartDateTime = parseEventDateTime(event.date, event.startTime);
    const durationMs = parseDuration(event.duration);
    const eventEndDateTime = event.endDate
      ? parseEventDateTime(event.endDate, event.startTime)
      : new Date(eventStartDateTime.getTime() + durationMs);

    if (now > eventEndDateTime) return { text: 'EVENT ENDED', daysLeft: 0, ended: true, registrationClosed: true, deadlineDate: null };
    if (now >= eventStartDateTime && now <= eventEndDateTime) return { text: 'HAPPENING NOW', daysLeft: 0, ended: false, registrationClosed: true, deadlineDate: null };

    // Check if registration deadline has passed
    let registrationClosed = false;
    let deadlineDateObj: Date | null = null;

    if (event.registrationDeadlineDate) {
      deadlineDateObj = new Date(event.registrationDeadlineDate + 'T23:59:59');
      if (now >= deadlineDateObj) {
        registrationClosed = true;
      }
    }

    // If registration is closed, countdown to event start
    if (registrationClosed) {
      const msLeft = eventStartDateTime.getTime() - now.getTime();
      const hoursLeft = msLeft / (1000 * 60 * 60);
      const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));

      if (hoursLeft < 24 && hoursLeft > 0) {
        const hours = Math.floor(hoursLeft);
        const minutes = Math.floor((hoursLeft - hours) * 60);
        return { text: `${hours}h ${minutes}m left`, daysLeft: 0, ended: false, registrationClosed: true, deadlineDate: eventStartDateTime };
      }
      const remainingHours = Math.floor((msLeft / (1000 * 60 * 60)) % 24);
      if (remainingHours > 0) {
        return { text: `${daysLeft}d ${remainingHours}h left`, daysLeft, ended: false, registrationClosed: true, deadlineDate: eventStartDateTime };
      }
      return { text: `${daysLeft}d left`, daysLeft, ended: false, registrationClosed: true, deadlineDate: eventStartDateTime };
    }

    // Registration is open - show "Registration Deadline" with deadline date
    if (deadlineDateObj) {
      return { text: 'Registration Deadline', daysLeft: 0, ended: false, registrationClosed: false, deadlineDate: deadlineDateObj };
    }

    // No deadline set - countdown to event start
    const msLeft = eventStartDateTime.getTime() - now.getTime();
    const hoursLeft = msLeft / (1000 * 60 * 60);
    const daysLeft = Math.ceil(msLeft / (1000 * 60 * 60 * 24));

    if (hoursLeft < 24 && hoursLeft > 0) {
      const hours = Math.floor(hoursLeft);
      const minutes = Math.floor((hoursLeft - hours) * 60);
      if (hours > 0) {
        return { text: `${hours}h ${minutes}m left`, daysLeft: 0, ended: false, registrationClosed: false, deadlineDate: eventStartDateTime };
      }
      return { text: `${minutes}m left`, daysLeft: 0, ended: false, registrationClosed: false, deadlineDate: eventStartDateTime };
    }
    const remainingHours = Math.floor((msLeft / (1000 * 60 * 60)) % 24);
    if (remainingHours > 0) {
      return { text: `${daysLeft}d ${remainingHours}h left`, daysLeft, ended: false, registrationClosed: false, deadlineDate: eventStartDateTime };
    }
    return { text: `${daysLeft}d left`, daysLeft, ended: false, registrationClosed: false, deadlineDate: eventStartDateTime };
  };

  // Check if meeting link should be visible (15 min before start, during event, or for creator/admin)
  const isMeetingLinkVisible = useMemo(() => {
    if (!event || event.location !== 'Online') return false;
    if (!(event.meetingLink || event.locationDetails?.includes('http'))) return false;
    if (isEventCreator || isAdmin) return true;
    if (!isAttending) return false;

    const now = new Date();
    const parseDateTime = (dateStr: string, timeStr?: string): Date => {
      const date = new Date(dateStr + 'T00:00:00');
      if (timeStr) {
        const match = timeStr.match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
        if (match) {
          let hours = parseInt(match[1]);
          const minutes = parseInt(match[2]);
          const period = match[3]?.toUpperCase();
          if (period === 'PM' && hours !== 12) hours += 12;
          if (period === 'AM' && hours === 12) hours = 0;
          date.setHours(hours, minutes, 0, 0);
        }
      }
      return date;
    };
    const eventStart = parseDateTime(event.date, event.startTime);
    const fifteenMinBefore = new Date(eventStart.getTime() - 15 * 60 * 1000);
    return now >= fifteenMinBefore;
  }, [event, isEventCreator, isAdmin, isAttending]);

  const handleLike = async () => {
    if (!isAuthenticated) {
      onLoginRequired?.('like this event', () => handleLike());
      return;
    }
    if (!event) return;

    // Get current state from event data (source of truth)
    const wasLiked = event.isLiked || false;
    const previousLikeCount = event.likes || 0;

    try {
      // Update UI immediately (optimistic)
      setEvent({
        ...event,
        likes: wasLiked ? previousLikeCount - 1 : previousLikeCount + 1,
        isLiked: !wasLiked,
      });

      // Sync with backend
      if (wasLiked) {
        await eventService.unlikeEvent(eventId);
      } else {
        await eventService.likeEvent(eventId);
      }

      // Update AuthContext after successful backend sync
      toggleLike(eventId);

      // Refetch likes to update connections list
      try {
        const likesData = await eventService.getEventLikes(eventId);
        setLikedByUsers(likesData);
      } catch (likesErr) {
        console.error('[EventDetail] Failed to refetch likes:', likesErr);
      }
    } catch (err) {
      console.error('[EventDetail] Failed to toggle like:', err);
      // Revert optimistic update on error
      setEvent({
        ...event,
        likes: previousLikeCount,
        isLiked: wasLiked,
      });
    }
  };

  const handleWishlist = async () => {
    if (!isAuthenticated) {
      onLoginRequired?.('add to wishlist', () => handleWishlist());
      return;
    }
    if (!event) return;

    // Get current state from event data (source of truth)
    const wasWishlisted = event.isWishlisted || false;
    const previousWishlistCount = event.wishlisted || 0;

    try {
      // Update UI immediately (optimistic)
      setEvent({
        ...event,
        wishlisted: wasWishlisted ? previousWishlistCount - 1 : previousWishlistCount + 1,
        isWishlisted: !wasWishlisted,
      });

      // Sync with backend
      if (wasWishlisted) {
        await eventService.removeFromWishlist(eventId);
      } else {
        await eventService.addToWishlist(eventId);
      }

      // Update AuthContext after successful backend sync
      toggleWishlist(eventId);
    } catch (err) {
      console.error('[EventDetail] Failed to toggle wishlist:', err);
      // Revert optimistic update on error
      setEvent({
        ...event,
        wishlisted: previousWishlistCount,
        isWishlisted: wasWishlisted,
      });
    }
  };

  const handleAttend = () => {
    if (!isAuthenticated) {
      onLoginRequired?.('register for this event', () => toggleAttending(eventId));
      return;
    }
    // Show appropriate modal based on current registration status
    if (isAttending) {
      setShowCancelModal(true);
    } else if (questions.length > 0) {
      // Skip confirmation modal, go directly to registration form
      setShowRegistrationForm(true);
    } else {
      setShowRegisterModal(true);
    }
  };

  const handleConfirmRegistration = async () => {
    if (!event) return;

    // If there are questions, show the registration form
    if (questions.length > 0) {
      setShowRegisterModal(false);
      setShowRegistrationForm(true);
      return;
    }

    // No questions - proceed with simple registration
    const previousParticipantCount = event.participants || 0;

    // Optimistic update — immediately show registered state
    setShowRegisterModal(false);
    setEvent({
      ...event,
      participants: previousParticipantCount + 1,
      isAttending: true,
    });
    toggleAttending(eventId);

    try {
      const result = await eventService.registerForEvent(eventId);
      setRegistrationStatus(result.status);

      if (result.status === 'pending') {
        // Pending approval - revert count increment
        setEvent(prev => prev ? {
          ...prev,
          participants: previousParticipantCount,
        } : prev);
      }

      setShowRegistrationSuccess(true);
    } catch (err: any) {
      console.error('[EventDetail] Failed to register for event:', err);
      const rawMsg = err?.message;
      const errorMessage = typeof rawMsg === 'string' ? rawMsg : (err?.detail?.detail || 'Failed to register. Please try again.');
      if (typeof errorMessage === 'string' && errorMessage.toLowerCase().includes('already registered')) {
        showInfo('You are already registered for this event.');
      } else {
        // Rollback optimistic update
        setEvent({
          ...event,
          participants: previousParticipantCount,
          isAttending: false,
        });
        toggleAttending(eventId);
        showError(errorMessage);
      }
    }
  };

  const handleRegistrationWithResponses = async (responses: QuestionResponse[]) => {
    if (!event) return;

    const previousParticipantCount = event.participants || 0;
    setIsRegistering(true);

    // Optimistic update — immediately show registered state
    setEvent({
      ...event,
      participants: previousParticipantCount + 1,
      isAttending: true,
    });
    setShowRegistrationForm(false);
    toggleAttending(eventId);

    try {
      const result = await eventService.registerWithResponses(eventId, responses);
      setRegistrationStatus(result.status);

      if (result.status === 'pending') {
        // Pending approval - revert count increment
        setEvent(prev => prev ? {
          ...prev,
          participants: previousParticipantCount,
        } : prev);
      }

      setShowRegistrationSuccess(true);
    } catch (err: any) {
      console.error('[EventDetail] Failed to register with responses:', err);
      const rawMsg2 = err?.message;
      const errorMessage = typeof rawMsg2 === 'string' ? rawMsg2 : (err?.detail?.detail || 'Failed to register. Please try again.');
      if (typeof errorMessage === 'string' && errorMessage.toLowerCase().includes('already registered')) {
        showInfo('You are already registered for this event.');
      } else {
        // Rollback optimistic update
        setEvent({
          ...event,
          participants: previousParticipantCount,
          isAttending: false,
        });
        toggleAttending(eventId);
        showError(errorMessage);
      }
    } finally {
      setIsRegistering(false);
    }
  };

  const handleCancelRegistration = async () => {
    if (!event) return;

    const previousParticipantCount = event.participants || 0;
    const wasPending = registrationStatus === 'pending';

    try {
      // Update UI immediately (optimistic)
      setEvent({
        ...event,
        // Only decrement if was fully registered (not pending)
        participants: wasPending ? previousParticipantCount : Math.max(0, previousParticipantCount - 1),
        isAttending: false,
      });
      setShowCancelModal(false);
      setRegistrationStatus(null); // Reset registration status

      // Sync with backend
      await eventService.unregisterFromEvent(eventId);

      // Update AuthContext after successful backend sync
      toggleAttending(eventId);
    } catch (err) {
      console.error('[EventDetail] Failed to unregister from event:', err);
      // Revert optimistic update on error
      setEvent({
        ...event,
        participants: previousParticipantCount,
        isAttending: true,
      });
      setRegistrationStatus(wasPending ? 'pending' : 'registered');
      setShowCancelModal(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;

    // Copy link to clipboard directly
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        showSuccess('Link copied to clipboard!');
        return;
      } catch {
        // Clipboard API failed, fall through to legacy method
      }
    }

    // Legacy fallback for HTTP (using execCommand)
    try {
      const textArea = document.createElement('textarea');
      textArea.value = url;
      textArea.style.position = 'fixed';
      textArea.style.left = '-9999px';
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      showSuccess('Link copied to clipboard!');
    } catch {
      // Last resort: show the URL for manual copying
      prompt('Copy this link:', url);
    }
  };

  const handleAddComment = async (content: string) => {
    if (!isAuthenticated || !user || !content.trim()) return;

    // Optimistic update - create temporary comment
    const tempComment: Comment = {
      id: Date.now(), // Temporary ID
      userId: user.id,
      userName: user.name,
      userAvatar: user.avatar,
      eventId: typeof eventId === 'string' ? eventId : eventId,
      content,
      createdAt: new Date().toISOString(),
    };

    try {
      // Add comment to UI immediately
      setComments(prev => [tempComment, ...prev]);

      // Sync with backend
      const savedComment = await eventService.addComment(eventId, content);

      // Replace temporary comment with real one from backend
      setComments(prev =>
        prev.map(c => c.id === tempComment.id ? savedComment : c)
      );

      // Update comment count in event
      if (event) {
        setEvent({
          ...event,
          comments: (event.comments || 0) + 1,
        });
      }
    } catch (err) {
      console.error('[EventDetail] Failed to add comment:', err);
      // Remove temporary comment on error
      setComments(prev => prev.filter(c => c.id !== tempComment.id));
    }
  };

  const handleDeleteComment = async (commentId: number | string) => {
    if (!isAuthenticated || !user) return;

    // Store comment for potential rollback
    const commentToDelete = comments.find(c => c.id === commentId);
    if (!commentToDelete) return;

    try {
      // Optimistic update - remove comment from UI immediately
      setComments(prev => prev.filter(c => c.id !== commentId));

      // Sync with backend
      await eventService.deleteComment(eventId, commentId);

      // Update comment count in event
      if (event) {
        setEvent({
          ...event,
          comments: Math.max((event.comments || 0) - 1, 0),
        });
      }
    } catch (err: any) {
      console.error('[EventDetail] Failed to delete comment:', err);
      // Restore comment on error
      setComments(prev => [...prev, commentToDelete]);
      showError(err.message || 'Failed to delete comment');
    }
  };

  // Check if user can delete a comment (comment owner or event host)
  const canDeleteComment = (comment: Comment): boolean => {
    if (!isAuthenticated || !user) return false;
    const isCommentOwner = String(comment.userId) === String(user.id);
    const isEventHost = String(event?.creatorId) === String(user.id);
    return isCommentOwner || isEventHost || isSuperAdmin;
  };

  const handleConnect = async (userId: number | string) => {
    if (!isAuthenticated) {
      onLoginRequired?.('connect with this user', () => handleConnect(userId));
      return;
    }

    // Set loading state
    setSendingConnectionTo(prev => new Set(prev).add(userId));

    try {
      await sendConnectionRequest(userId);
      // Update local status to pending after successful request
      setAttendeeConnectionStatuses(prev => {
        const newMap = new Map(prev);
        newMap.set(userId, 'pending');
        return newMap;
      });
    } catch (error) {
      console.error('[EventDetail] Failed to send connection request:', error);
    } finally {
      // Remove loading state
      setSendingConnectionTo(prev => {
        const newSet = new Set(prev);
        newSet.delete(userId);
        return newSet;
      });
    }
  };

  const handleViewProfile = (userToView: User) => {
    if (!isAuthenticated) {
      onLoginRequired?.('view profiles', () => onNavigate('userprofile', { userId: userToView.id }));
      return;
    }
    // Navigate to full profile page instead of modal
    onNavigate('userprofile', { userId: userToView.id });
  };

  const handleDeleteEvent = async () => {
    if (!event) return;

    setIsDeletingEvent(true);
    try {
      await eventService.deleteEvent(eventId);
      // Navigate back after successful deletion
      const redirectTo = (event as any).redirectTo || 'allevents';
      onNavigate(redirectTo);
    } catch (err: any) {
      console.error('[EventDetail] Failed to delete event:', err);
      showError(err.message || 'Failed to delete event');
      setIsDeletingEvent(false);
    }
  };

  const handleRecordResults = async () => {
    if (!eventId || resultPlacements.size === 0) return;
    setIsRecordingResults(true);
    try {
      const results = Array.from(resultPlacements.entries()).map(([userId, placement]) => ({
        user_id: userId,
        placement,
      }));
      const recorded = await badgeService.recordResults(String(eventId), results);
      setCompetitionResults(recorded);
      setShowRecordResultsModal(false);
      setResultPlacements(new Map());
    } catch (err: any) {
      console.error('[EventDetail] Failed to record results:', err);
      showError(err.message || 'Failed to record results');
    } finally {
      setIsRecordingResults(false);
    }
  };

  const handleDeleteResult = async (resultId: string) => {
    if (!eventId) return;
    try {
      await badgeService.deleteResult(String(eventId), resultId);
      setCompetitionResults(prev => prev.filter(r => r.id !== resultId));
    } catch (err: any) {
      console.error('[EventDetail] Failed to delete result:', err);
    }
  };

  // Loading state
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex flex-col items-center justify-center py-20">
          <div className="w-16 h-16 border-4 border-gray-300 border-t-black rounded-full animate-spin mb-4"></div>
          <p className="text-gray-500">Loading event details...</p>
        </div>
      </div>
    );
  }

  // Error state
  if (error || !event) {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <div className="flex flex-col items-center justify-center py-20 max-w-md w-full">
          <h2 className="text-2xl font-bold mb-2 text-gray-900">Event Not Found</h2>
          <p className="text-gray-500 mb-8 text-center">No event specified.</p>
          <button
            onClick={() => onNavigate('allevents')}
            className="px-6 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-[#FF0000] text-white hover:bg-red-700 transition-all"
          >
            Browse Events
          </button>
        </div>
      </div>
    );
  }

  const status = getEventStatus();

  // Get ticket price for selected tier or fixed price
  const getSelectedPrice = () => {
    if (event.entryType === 'free') return null;
    if (event.ticketPricing === 'fixed' && event.entryPrice) {
      return { price: event.entryPrice, currency: event.entryCurrency || 'USD' };
    }
    if (event.ticketPricing === 'tiered' && event.ticketTiers && selectedTicketType) {
      const tier = event.ticketTiers[selectedTicketType];
      if (tier?.price) {
        return { price: tier.price, currency: event.entryCurrency || 'USD' };
      }
    }
    return null;
  };

  const selectedPrice = getSelectedPrice();

  return (
    <div className={`min-h-screen text-gray-900 ${!isAuthenticated ? 'pt-20 md:pt-28' : 'pt-2 md:pt-12'} pb-12`}>
      {/* THE DOSSIER LAYOUT */}
      <div className="max-w-[1500px] mx-auto px-6 md:px-4">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* Main Content Area (Left) */}
          <div className="flex-1">
            {/* Cinematic Hero with overlay buttons */}
            <div
              className="relative w-full"
            >
              <img
                src={event.image}
                alt={event.title}
                className="w-full aspect-[2/1] object-cover rounded-2xl"
              />

              {/* Back Button - On Image */}
              <button
                onClick={() => previousPage ? onNavigate(previousPage, previousPageData) : onNavigate('allevents')}
                className="absolute top-4 left-4 flex items-center gap-2 px-3 py-2 bg-black/30 backdrop-blur-sm text-white rounded-full hover:bg-black/50 transition-all"
              >
                <ArrowLeft size={18} />
                <span className="text-sm font-medium hidden md:inline">Back</span>
              </button>

              {/* Share & Save Buttons - On Image Top Right */}
              <div className="absolute top-4 right-4 flex items-center gap-2">
                <button
                  onClick={handleShare}
                  className="p-2.5 bg-black/30 backdrop-blur-sm text-white rounded-full hover:bg-black/50 transition-all"
                >
                  <Share2 size={18} />
                </button>
                <button
                  onClick={handleWishlist}
                  className={`p-2.5 backdrop-blur-sm rounded-full transition-all ${isWishlisted ? 'bg-yellow-500 text-white' : 'bg-black/30 text-white hover:bg-black/50'
                    }`}
                >
                  <Bookmark size={18} fill={isWishlisted ? 'currentColor' : 'none'} />
                </button>
                {isAuthenticated && !isEventCreator && (
                  <button
                    onClick={() => setShowReportModal(true)}
                    className="p-2.5 bg-black/30 backdrop-blur-sm text-white rounded-full hover:bg-red-600/70 transition-all"
                    title="Report event"
                  >
                    <Flag size={18} />
                  </button>
                )}
              </div>

              {/* Stats Overlay - Desktop: On Image, Mobile: Hidden here */}
              <div className="hidden md:flex absolute bottom-6 left-1/2 -translate-x-1/2 items-center gap-5 px-6 py-3 bg-black/50 backdrop-blur-md rounded-full">
                <div className="flex items-center gap-2 text-white/80">
                  <Eye size={18} />
                  <span className="text-base font-bold font-mono">{event.views || 0}</span>
                </div>
                <div className="w-px h-5 bg-white/30" />
                <button
                  onClick={handleLike}
                  className={`flex items-center gap-2 ${event.isLiked ? 'text-[#FF0000]' : 'text-white/80 hover:text-[#FF0000]'} transition-colors`}
                >
                  <Heart size={18} fill={event.isLiked ? 'currentColor' : 'none'} />
                  <span className="text-base font-bold font-mono">{event.likes || 0}</span>
                </button>
                <div className="w-px h-5 bg-white/30" />
                <button
                  onClick={() => isAuthenticated ? setShowCommentsPanel(true) : onLoginRequired?.('view comments', () => setShowCommentsPanel(true))}
                  className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
                >
                  <MessageCircle size={18} />
                  <span className="text-base font-bold font-mono">{comments.length || event.comments || 0}</span>
                </button>
                <div className="w-px h-5 bg-white/30" />
                <button
                  onClick={() => isAuthenticated ? setShowAttendeesPanel(true) : onLoginRequired?.('view attendees', () => setShowAttendeesPanel(true))}
                  className="flex items-center gap-2 text-white/80 hover:text-white transition-colors"
                >
                  <Users size={18} />
                  <span className="text-base font-bold font-mono">{event.participants || 0}</span>
                </button>
              </div>
            </div>

            {/* Mobile Stats Bar - Below Image (larger icons/font for mobile) */}
            <div className="md:hidden flex items-center justify-center gap-5 py-4 border-b border-gray-200">
              <div className="flex items-center gap-2 text-gray-500">
                <Eye size={20} />
                <span className="text-sm font-bold font-mono">{event.views || 0}</span>
              </div>
              <div className="w-px h-5 bg-gray-300" />
              <button
                onClick={handleLike}
                className={`flex items-center gap-2 ${event.isLiked ? 'text-[#FF0000]' : 'text-gray-500 hover:text-[#FF0000]'} transition-colors`}
              >
                <Heart size={20} fill={event.isLiked ? 'currentColor' : 'none'} />
                <span className="text-sm font-bold font-mono">{event.likes || 0}</span>
              </button>
              <div className="w-px h-5 bg-gray-300" />
              <button
                onClick={() => isAuthenticated ? setShowCommentsPanel(true) : onLoginRequired?.('view comments', () => setShowCommentsPanel(true))}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <MessageCircle size={20} />
                <span className="text-sm font-bold font-mono">{comments.length || event.comments || 0}</span>
              </button>
              <div className="w-px h-5 bg-gray-300" />
              <button
                onClick={() => isAuthenticated ? setShowAttendeesPanel(true) : onLoginRequired?.('view attendees', () => setShowAttendeesPanel(true))}
                className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors"
              >
                <Users size={20} />
                <span className="text-sm font-bold font-mono">{event.participants || 0}</span>
              </button>
            </div>

            {/* Host Action Buttons - After stats, before scroll hint */}
            {isHostEvent && (
              <div className="px-4 md:px-0 mt-4 md:mt-6 space-y-2">
                <div className="flex gap-2 md:gap-3">
                  <button
                    onClick={() => onNavigate('editevent', { eventId: event.id })}
                    className="flex-1 py-2 md:py-3 bg-gray-100 border border-gray-300 text-gray-700 font-semibold text-xs md:text-sm uppercase tracking-wider hover:bg-gray-200 hover:border-gray-400 transition-all flex items-center justify-center gap-1.5 md:gap-2 rounded-lg"
                  >
                    <Edit3 size={14} className="md:w-[18px] md:h-[18px]" />
                    Edit
                  </button>
                  <button
                    onClick={() => setShowDeleteModal(true)}
                    className="glow-button relative overflow-hidden flex-1 py-2 md:py-3 bg-transparent border border-[#FF0000] text-[#FF0000] font-semibold text-xs md:text-sm uppercase tracking-wider hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)] transition-all flex items-center justify-center gap-1.5 md:gap-2 rounded-lg"
                  >
                    <Trash2 size={14} className="md:w-[18px] md:h-[18px]" />
                    Delete
                  </button>
                </div>
                <button
                  onClick={() => onNavigate('eventstats', { eventId: event.id, redirectTo: 'eventdetail', redirectData: { eventId: event.id } })}
                  className="w-full flex items-center justify-center gap-1.5 py-2 text-xs text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <BarChart3 size={13} />
                  <span>View event statistics and responses</span>
                </button>
              </div>
            )}

            {/* Content Section */}
            <div className="py-8">
              {/* Typography Engine - Title */}
              <h1
                className="text-3xl md:text-4xl lg:text-5xl font-black text-[#FF0000] uppercase tracking-tight leading-[0.95] mb-8 text-center md:text-left"
              >
                {event.title}
              </h1>

              {/* Mobile Data Grid - Horizontal Scroller */}
              <div className="lg:hidden mb-8">
                {/* Scroll hint - top right of the block */}
                <div className="flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse px-1">
                  <div className="flex -space-x-1">
                    <ChevronRight size={12} />
                    <ChevronRight size={12} />
                    <ChevronRight size={12} />
                  </div>
                  <span className="ml-1">Scroll to view more</span>
                </div>
                <div className="overflow-x-auto scrollbar-hide">
                  <div className="flex gap-6 min-w-max pb-4 px-1">
                    {event.registrationDeadlineDate && (
                      <>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-[#FF0000] tracking-widest">REG. DEADLINE</span>
                          <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatDateFull(event.registrationDeadlineDate)}</span>
                        </div>
                        <div className="w-px bg-gray-200" />
                      </>
                    )}
                    {event.prizePoolType === 'paid' && event.prizePoolAmount && (
                      <>
                        <div className="flex flex-col">
                          <span className="text-[10px] font-bold text-amber-600 tracking-widest flex items-center gap-1">
                            <Trophy size={10} />
                            PRIZE POOL
                          </span>
                          <span className="text-sm font-bold text-amber-600 whitespace-nowrap font-mono">
                            {event.prizePoolCurrency === 'sum'
                              ? `${Number(event.prizePoolAmount).toLocaleString('ru-RU')} sum`
                              : `$${Number(event.prizePoolAmount).toLocaleString()}`
                            }
                          </span>
                        </div>
                        <div className="w-px bg-gray-200" />
                      </>
                    )}
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-gray-400 tracking-widest">START DATE</span>
                      <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatDateFull(event.date)}</span>
                    </div>
                    <div className="w-px bg-gray-200" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-gray-400 tracking-widest">START TIME</span>
                      <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatTime(event.startTime || '09:00 AM')}</span>
                    </div>
                    <div className="w-px bg-gray-200" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-gray-400 tracking-widest">DURATION</span>
                      <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{formatDuration(event.duration, event.durationMinutes)}</span>
                    </div>
                    <div className="w-px bg-gray-200" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-gray-400 tracking-widest">FORMAT</span>
                      <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{event.location === 'Online' ? 'ONLINE' : 'OFFLINE'}</span>
                    </div>
                    <div className="w-px bg-gray-200" />
                    <div className="flex flex-col">
                      <span className="text-[10px] font-bold text-gray-400 tracking-widest">CATEGORY</span>
                      <span className="text-sm font-bold text-gray-900 whitespace-nowrap">{event.category?.toUpperCase() || 'GENERAL'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Full Description - Expandable */}
              <div
                className="mb-16"
              >
                <div className={`${!isDescriptionExpanded ? 'max-h-[400px] overflow-hidden relative' : ''}`}>
                  <div className="text-gray-600 leading-relaxed max-w-none">
                    <ReactMarkdown
                      remarkPlugins={[remarkGfm]}
                      components={{
                        h1: ({ children }) => <h1 className="text-2xl font-bold text-gray-900 mb-4 mt-2 border-b border-gray-200 pb-2">{children}</h1>,
                        h2: ({ children }) => <h2 className="text-xl font-bold text-gray-900 mb-3 mt-4">{children}</h2>,
                        h3: ({ children }) => <h3 className="text-lg font-semibold text-gray-900 mb-2 mt-3">{children}</h3>,
                        h4: ({ children }) => <h4 className="text-base font-semibold text-gray-800 mb-2 mt-2">{children}</h4>,
                        p: ({ children }) => <p className="text-gray-700 mb-3 leading-relaxed">{children}</p>,
                        a: ({ href, children }) => <a href={href} className="text-[#FF0000] hover:underline" target="_blank" rel="noopener noreferrer">{children}</a>,
                        strong: ({ children }) => <strong className="font-bold text-gray-900">{children}</strong>,
                        em: ({ children }) => <em className="italic text-gray-700">{children}</em>,
                        code: ({ className, children }) => {
                          const isBlock = className?.includes('language-');
                          if (isBlock) {
                            return (
                              <code className="block bg-gray-900 text-gray-100 rounded-lg p-4 my-3 overflow-x-auto text-sm font-mono whitespace-pre">
                                {children}
                              </code>
                            );
                          }
                          return <code className="bg-gray-100 text-[#FF0000] px-1.5 py-0.5 rounded text-sm font-mono">{children}</code>;
                        },
                        pre: ({ children }) => <pre className="my-3">{children}</pre>,
                        ul: ({ children }) => <ul className="list-disc list-inside text-gray-700 mb-3 space-y-1 ml-2">{children}</ul>,
                        ol: ({ children }) => <ol className="list-decimal list-inside text-gray-700 mb-3 space-y-1 ml-2">{children}</ol>,
                        li: ({ children, className }) => {
                          if (className?.includes('task-list-item')) {
                            return <li className="list-none flex items-start gap-2">{children}</li>;
                          }
                          return <li className="text-gray-700">{children}</li>;
                        },
                        blockquote: ({ children }) => (
                          <blockquote className="border-l-4 border-[#FF0000] pl-4 py-2 my-3 bg-gray-50 rounded-r-lg italic text-gray-600">
                            {children}
                          </blockquote>
                        ),
                        hr: () => <hr className="my-6 border-gray-200" />,
                        table: ({ children }) => (
                          <div className="overflow-x-auto my-4">
                            <table className="min-w-full border-collapse border border-gray-200 rounded-lg overflow-hidden">
                              {children}
                            </table>
                          </div>
                        ),
                        thead: ({ children }) => <thead className="bg-gray-100">{children}</thead>,
                        tbody: ({ children }) => <tbody className="divide-y divide-gray-200">{children}</tbody>,
                        tr: ({ children }) => <tr className="hover:bg-gray-50">{children}</tr>,
                        th: ({ children }) => <th className="px-4 py-2 text-left text-sm font-semibold text-gray-900 border border-gray-200">{children}</th>,
                        td: ({ children }) => <td className="px-4 py-2 text-sm text-gray-700 border border-gray-200">{children}</td>,
                        img: ({ src, alt }) => (
                          <img src={src} alt={alt} className="max-w-full h-auto rounded-lg my-3" />
                        ),
                        del: ({ children }) => <del className="line-through text-gray-500">{children}</del>,
                      }}
                    >
                      {event.description || ''}
                    </ReactMarkdown>
                  </div>
                  {!isDescriptionExpanded && event.description && event.description.length > 300 && (
                    <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-blue-50/50 to-transparent" />
                  )}
                </div>
                {event.description && event.description.length > 300 && (
                  <button
                    onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
                    className="mt-4 text-xs font-bold text-gray-500 hover:text-black uppercase tracking-widest flex items-center gap-2 transition-colors"
                  >
                    {isDescriptionExpanded ? (
                      <>
                        <ChevronUp size={14} />
                        Show less
                      </>
                    ) : (
                      <>
                        <ChevronDown size={14} />
                        Read full description
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Online Meeting Info */}
              {event.location === 'Online' && (
                <div className="mb-16">
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-6 pb-2 border-b border-gray-300">
                    VIRTUAL EVENT
                  </h2>
                  <div className="relative overflow-hidden bg-white border border-gray-100 rounded-2xl shadow-sm p-6 md:p-8">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-blue-50 rounded-full blur-3xl -mr-16 -mt-16 opacity-50"></div>
                    <div className="relative flex flex-col md:flex-row items-start md:items-center gap-6">
                      <div className="w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl bg-blue-600 flex items-center justify-center flex-shrink-0 shadow-lg shadow-blue-600/20">
                        <Video size={18} className="text-white md:hidden" />
                        <Video size={24} className="text-white hidden md:block" />
                      </div>
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900 mb-2">This is an online event</h3>
                        <p className="text-gray-500 mb-4 text-sm leading-relaxed">
                          Join from anywhere. The meeting link will be available to registered attendees starting 15 minutes before the event.
                        </p>
                        {isMeetingLinkVisible ? (
                          <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                            <div className="text-[10px] font-bold text-blue-400 uppercase tracking-wider mb-2">MEETING LINK</div>
                            <button
                              onClick={() => {
                                const link = event.meetingLink || event.locationDetails || '';
                                setExternalLinkUrl(link);
                                setShowExternalLinkModal(true);
                              }}
                              className="flex items-center gap-2 text-blue-700 font-medium hover:text-blue-800 transition-colors break-all text-left"
                            >
                              <Link2 size={16} className="flex-shrink-0" />
                              {event.meetingLink || event.locationDetails}
                              <ExternalLink size={14} className="flex-shrink-0" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-sm text-gray-400 italic bg-gray-50 px-4 py-3 rounded-xl border border-gray-100">
                            <Lock size={14} />
                            <span>{isAttending ? 'Link available 15 min before event' : 'Register to get the meeting link'}</span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Event Agenda (Moved from bottom) */}
              {agendaItems.length > 0 && (
                <div
                  className="mb-16"
                >
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-6 pb-2 border-b border-gray-300">
                    AGENDA
                  </h2>
                  <div className="relative border-l-2 border-red-200 ml-3 space-y-8 pl-8 py-2">
                    {agendaItems.slice(0, isAgendaExpanded ? agendaItems.length : 3).map((item, i) => (
                      <div key={item.id || i} className="relative group">
                        {/* Timeline Dot */}
                        <div className="absolute -left-[41px] top-1.5 w-6 h-6 rounded-full border-4 border-white shadow-sm flex items-center justify-center transition-all group-hover:scale-110 bg-[#FF0000]">
                          <div className="w-1.5 h-1.5 bg-white rounded-full"></div>
                        </div>

                        {/* Content Card */}
                        <div className="p-5 bg-white border border-gray-100 rounded-2xl shadow-sm hover:shadow-md hover:border-gray-200 transition-all">
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-3">
                            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide bg-red-50 text-[#FF0000] border border-red-100">
                              {item.title || item.session_type?.charAt(0).toUpperCase() + item.session_type?.slice(1)}
                            </span>
                            <div className="flex items-center gap-2 text-xs font-medium text-gray-400">
                              <Clock size={12} />
                              <span>
                                {new Date(item.start_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                {' - '}
                                {new Date(item.end_time).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                              </span>
                            </div>
                          </div>

                          {item.description && (
                            <p className="text-sm text-gray-500 leading-relaxed mb-3">{item.description}</p>
                          )}

                          {(item.speaker_name || item.speaker?.name) && (
                            <div className="flex items-center gap-3 mt-3 pt-3 border-t border-gray-50">
                              {item.speaker?.photo_url ? (
                                <img
                                  src={item.speaker.photo_url}
                                  alt={item.speaker.name}
                                  className="w-6 h-6 rounded-full object-cover"
                                />
                              ) : (
                                <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center">
                                  <UserIcon size={12} className="text-gray-400" />
                                </div>
                              )}
                              <span className="text-xs font-medium text-gray-700">
                                {item.speaker?.name || item.speaker_name}
                              </span>
                            </div>
                          )}

                          {item.location && (
                            <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-2">
                              <MapPin size={12} />
                              <span>{item.location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                  {agendaItems.length > 3 && (
                    <button
                      onClick={() => setIsAgendaExpanded(!isAgendaExpanded)}
                      className="mt-4 flex items-center gap-2 text-sm font-semibold text-[#FF0000] hover:text-red-700 transition-colors mx-auto"
                    >
                      {isAgendaExpanded ? 'Show less' : `Show full`}
                      <ChevronDown size={16} className={`transition-transform ${isAgendaExpanded ? 'rotate-180' : ''}`} />
                    </button>
                  )}
                </div>
              )}

              {/* Mobile VIP Guests */}
              {event.vipGuests && event.vipGuests.length > 0 && (
                <div className="lg:hidden mb-16">
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-6 pb-2 border-b border-gray-300">
                    VIP GUESTS
                  </h2>
                  <div className="space-y-3">
                    {event.vipGuests.map((guest, i) => {
                      const matchedUser = guestUserMatches.get(guest);
                      const isClickable = !!matchedUser;
                      return (
                        <div
                          key={i}
                          onClick={() => isClickable && onNavigate('userprofile', { userId: matchedUser.id })}
                          className={`flex items-center gap-3 p-3 rounded-xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 ${isClickable ? 'cursor-pointer hover:border-amber-400 hover:shadow-md transition-all' : ''}`}
                        >
                          {matchedUser ? (
                            <img
                              src={getAvatarUrl(matchedUser.avatar || matchedUser.profile_picture, guest)}
                              alt={guest}
                              className="w-10 h-10 rounded-full object-cover shadow-md border-2 border-amber-300"
                            />
                          ) : (
                            <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-yellow-500 rounded-full flex items-center justify-center shadow-md">
                              <Star size={16} className="text-white" fill="white" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-gray-900">{guest}</span>
                          </div>
                          {isClickable && (
                            <ExternalLink size={14} className="text-amber-500 flex-shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Mobile Speakers - shown after VIP Guests on <768px */}
              {speakers.length > 0 && (
                <div className="lg:hidden mb-16">
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-6 pb-2 border-b border-gray-300">
                    SPEAKERS
                  </h2>
                  <div className="space-y-3">
                    {speakers.map((eventSpeaker, i) => {
                      const speakerName = eventSpeaker.speaker?.name || 'Speaker';
                      const matchedUser = speakerUserMatches.get(speakerName);
                      const speakerUserId = matchedUser?.id || eventSpeaker.speaker?.user_id;
                      const isClickable = !!speakerUserId;
                      return (
                        <div
                          key={eventSpeaker.id || i}
                          onClick={() => isClickable && onNavigate('userprofile', { userId: speakerUserId })}
                          className={`flex items-center gap-3 p-3 rounded-xl bg-gray-50 border border-gray-200 ${isClickable ? 'cursor-pointer hover:border-gray-400 hover:shadow-md transition-all' : ''}`}
                        >
                          {matchedUser ? (
                            <img
                              src={getAvatarUrl(matchedUser.avatar || matchedUser.profile_picture, speakerName)}
                              alt={speakerName}
                              className="w-10 h-10 rounded-full object-cover shadow-md border-2 border-gray-300"
                            />
                          ) : (
                            <img
                              src={getAvatarUrl(eventSpeaker.speaker?.photo_url, speakerName)}
                              alt={speakerName}
                              className="w-10 h-10 rounded-full object-cover shadow-md border-2 border-gray-300"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="font-semibold text-gray-900">{speakerName}</span>
                          </div>
                          {isClickable && (
                            <ExternalLink size={14} className="text-gray-400 flex-shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Winners Podium / Prizes Section */}
              {event.prizes && (event.prizes.first || event.prizes.second || event.prizes.third) && (
                <div
                  className="mb-16"
                >
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-8 pb-2 border-b border-gray-300">
                    PRIZE FUND
                  </h2>
                  <div className="space-y-0 divide-y divide-gray-300">
                    {/* 1st Place */}
                    {event.prizes.first && event.prizes.first.amount && (
                      <div className="flex items-end gap-6 md:gap-10 py-8 md:py-12">
                        <div className="text-6xl md:text-8xl font-bold text-transparent select-none" style={{ WebkitTextStroke: '1.5px #ef4444' }}>
                          01
                        </div>
                        <div className="flex-1 pb-1 md:pb-2">
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 uppercase tracking-wide">
                            {event.prizes.first.amount}
                          </h3>
                        </div>
                      </div>
                    )}
                    {/* 2nd Place */}
                    {event.prizes.second && event.prizes.second.amount && (
                      <div className="flex items-end gap-6 md:gap-10 py-8 md:py-12">
                        <div className="text-6xl md:text-8xl font-bold text-transparent select-none" style={{ WebkitTextStroke: '1.5px #ef4444' }}>
                          02
                        </div>
                        <div className="flex-1 pb-1 md:pb-2">
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 uppercase tracking-wide">
                            {event.prizes.second.amount}
                          </h3>
                        </div>
                      </div>
                    )}
                    {/* 3rd Place */}
                    {event.prizes.third && event.prizes.third.amount && (
                      <div className="flex items-end gap-6 md:gap-10 py-8 md:py-12">
                        <div className="text-6xl md:text-8xl font-bold text-transparent select-none" style={{ WebkitTextStroke: '1.5px #ef4444' }}>
                          03
                        </div>
                        <div className="flex-1 pb-1 md:pb-2">
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 uppercase tracking-wide">
                            {event.prizes.third.amount}
                          </h3>
                        </div>
                      </div>
                    )}
                    {/* Certificate info - after 3rd place */}
                    {event.hasCertificate && (
                      <div className="flex items-end gap-6 md:gap-10 py-8 md:py-12">
                        <div className="text-6xl md:text-8xl font-bold text-transparent select-none flex items-end justify-center w-[72px] md:w-[96px]" style={{ WebkitTextStroke: '1.5px #ef4444' }}>
                          <Award size={60} className="md:w-[76px] md:h-[76px] text-[#ef4444]" strokeWidth={0.7} />
                        </div>
                        <div className="flex-1 pb-1 md:pb-2">
                          <h3 className="text-lg md:text-xl font-bold text-gray-900 uppercase tracking-wide">
                            All participants will receive a certificate
                          </h3>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* The Blueprint Map */}
              {event.location === 'Offline' && event.locationDetails && (
                <div
                  className="mb-12"
                >
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-4 pb-2 border-b border-gray-300">
                    LOCATION
                  </h2>
                  <div className="flex items-center gap-3 mb-4">
                    <MapPin size={18} className="text-[#FF0000]" />
                    <span className="text-base font-medium text-gray-900">{event.locationDetails}</span>
                  </div>
                  <div className="border border-gray-200 rounded-xl overflow-hidden h-[350px] hover:shadow-lg transition-all duration-300">
                    <MapView
                      address={event.locationDetails}
                      latitude={event.latitude}
                      longitude={event.longitude}
                    />
                  </div>
                </div>
              )}

              {/* Organized By */}
              <div
                className="mb-16"
              >
                <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-6 pb-2 border-b border-gray-300">
                  ORGANIZED BY
                </h2>
                <div
                  className="flex items-center gap-4 p-4 cursor-pointer group border-2 border-gray-300 rounded-2xl hover:border-gray-400 hover:shadow-md transition-all duration-300"
                  onClick={() => event.creatorId && handleViewProfile({
                    id: event.creatorId as number,
                    name: event.creatorName || 'Unknown',
                    email: event.creatorEmail || '',
                    username: event.creatorUsername || '',
                  } as User)}
                >
                  <img
                    src={getAvatarUrl(isEventCreator ? (user?.profile_picture || event.creatorAvatar) : event.creatorAvatar, event.creatorName || 'User')}
                    alt="Organizer"
                    className="w-14 h-14 rounded-full object-cover group-hover:opacity-80 transition-opacity"
                  />
                  <div>
                    <h3 className="font-bold text-gray-900 group-hover:underline">{event.creatorName || 'Unknown'}</h3>
                    {event.creatorUsername && (
                      <p className="text-sm text-gray-500">@{event.creatorUsername}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Tags */}
              {event.tags && event.tags.length > 0 && (
                <div
                  className="mb-16"
                >
                  <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] mb-4 pb-2 border-b border-gray-300">
                    TAGS
                  </h2>
                  <div className="flex flex-wrap gap-2">
                    {event.tags.map((tag, i) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 border border-gray-300 text-gray-700 text-xs font-medium hover:bg-gray-100 transition-colors"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Competition Results Section */}
              {event.isCompetition && (
                <div
                  className="mb-16"
                >
                  <div className="flex items-center justify-between mb-4 pb-2 border-b border-gray-300">
                    <h2 className="text-sm font-bold text-gray-600 uppercase tracking-[0.15em] flex items-center gap-2">
                      COMPETITION RESULTS
                    </h2>
                    {isAuthenticated && String(event.creatorId) === String(user?.id) && (
                      <button
                        onClick={() => setShowRecordResultsModal(true)}
                        className="text-xs font-medium text-blue-600 hover:text-blue-700 flex items-center gap-1"
                      >
                        <Plus size={14} />
                        Record Results
                      </button>
                    )}
                  </div>

                  {isLoadingResults ? (
                    <div className="flex items-center justify-center py-8">
                      <Loader2 size={24} className="text-gray-400 animate-spin" />
                    </div>
                  ) : competitionResults.length > 0 ? (
                    <div className="space-y-2">
                      {competitionResults.map((result) => {
                        const placementLabel = PLACEMENT_LABELS[result.placement as PlacementType] || result.placement;
                        const isTop3 = ['1st_place', '2nd_place', '3rd_place'].includes(result.placement);
                        const placementColor = result.placement === '1st_place' ? 'text-yellow-600 bg-yellow-50 border-yellow-200'
                          : result.placement === '2nd_place' ? 'text-gray-500 bg-gray-50 border-gray-200'
                            : result.placement === '3rd_place' ? 'text-amber-700 bg-amber-50 border-amber-200'
                              : 'text-gray-600 bg-gray-50 border-gray-200';

                        return (
                          <div
                            key={result.id}
                            className={`flex items-center justify-between p-3 rounded-xl border ${isTop3 ? placementColor : 'border-gray-200 bg-white'}`}
                          >
                            <div className="flex items-center gap-3">
                              {isTop3 && <Trophy size={16} className={result.placement === '1st_place' ? 'text-yellow-500' : result.placement === '2nd_place' ? 'text-gray-400' : 'text-amber-600'} />}
                              <div>
                                <p className="font-medium text-sm text-gray-900">{result.user_name}</p>
                                <p className="text-xs text-gray-500">{result.user_email}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className={`text-xs font-semibold px-2 py-1 rounded-full ${placementColor}`}>
                                {placementLabel}
                              </span>
                              {isAuthenticated && String(event.creatorId) === String(user?.id) && (
                                <button
                                  onClick={() => handleDeleteResult(result.id)}
                                  className="text-gray-400 hover:text-red-500 transition-colors"
                                >
                                  <Trash2 size={14} />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-center text-gray-500 py-8 text-sm">
                      No results recorded yet.
                      {isAuthenticated && String(event.creatorId) === String(user?.id) && (
                        <> Click "Record Results" to add placements.</>
                      )}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* THE ASIDE PANEL (Right) - Static block */}
          <aside
            className="hidden lg:block lg:w-[280px] xl:w-[340px] lg:flex-shrink-0 self-start"
          >
            <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden">
              {/* Days Left Counter */}
              <div className={`lg:p-3 xl:p-6 text-center ${status.text === 'HAPPENING NOW' ? 'bg-black' : status.ended ? 'bg-gray-600' : 'bg-black'} text-white`}>
                {status.text === 'Registration Deadline' ? (
                  <>
                    <div className="lg:text-[11px] xl:text-sm font-medium tracking-wide text-white/80">
                      Registration Deadline
                    </div>
                    {status.deadlineDate && (
                      <div className="lg:text-sm xl:text-lg font-bold mt-1">
                        {status.deadlineDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at {status.deadlineDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}
                      </div>
                    )}
                  </>
                ) : (
                  <>
                    <div className="lg:text-lg xl:text-2xl font-bold tracking-wide">
                      {status.text === 'HAPPENING NOW' ? 'ONGOING' : status.text}
                    </div>
                    {status.deadlineDate && !status.ended && (
                      <div className="lg:text-[10px] xl:text-xs text-white/60 mt-1.5">
                        {status.deadlineDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })} at {status.deadlineDate.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: false })}
                      </div>
                    )}
                  </>
                )}
              </div>

              {/* Prize Pool - immediately after registration deadline */}
              {event.prizePoolType === 'paid' && event.prizePoolAmount && (
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-5 bg-gradient-to-b from-amber-50/50 to-yellow-50/30 border-b border-gray-200">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-amber-600 tracking-widest lg:mb-1 xl:mb-2 flex items-center gap-2">
                    <Trophy size={12} />
                    PRIZE POOL
                  </div>
                  <div className="lg:text-xl xl:text-3xl font-bold font-mono text-amber-600">
                    {event.prizePoolCurrency === 'sum'
                      ? `${Number(event.prizePoolAmount).toLocaleString('ru-RU')} sum`
                      : `$${Number(event.prizePoolAmount).toLocaleString()}`
                    }
                  </div>
                </div>
              )}

              {/* Event Details - Data Grid with thin lines */}
              <div className="divide-y divide-gray-300">
                {/* Date */}
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest mb-0.5">START DATE</div>
                  <div className="lg:text-xs xl:text-base font-bold text-gray-900">{formatDateFull(event.date)}</div>
                </div>

                {/* Start Time */}
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest mb-0.5">START TIME</div>
                  <div className="lg:text-xs xl:text-base font-bold text-gray-900">{formatTime(event.startTime || '09:00 AM')}</div>
                </div>

                {/* Duration */}
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest mb-0.5">DURATION</div>
                  <div className="lg:text-xs xl:text-base font-bold text-gray-900">{formatDuration(event.duration, event.durationMinutes)}</div>
                </div>

                {/* Format */}
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest mb-0.5">FORMAT</div>
                  <div className="lg:text-xs xl:text-base font-bold text-gray-900">{event.location === 'Online' ? 'ONLINE' : 'OFFLINE'}</div>
                </div>

                {/* Category */}
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest mb-0.5">CATEGORY</div>
                  <div className="lg:text-xs xl:text-base font-bold text-gray-900">{event.category?.toUpperCase() || 'GENERAL'}</div>
                </div>



                {/* Ticket Price - inside divide-y, hidden when registration closed */}
                {!status.registrationClosed && (
                  <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                    <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest mb-0.5">TICKET PRICE</div>
                    <div className="lg:text-xs xl:text-base font-bold text-gray-900">
                      {event.entryType === 'free'
                        ? 'FREE'
                        : event.ticketPricing === 'tiered'
                          ? selectedPrice
                            ? selectedPrice.currency === 'sum'
                              ? `${Number(selectedPrice.price).toLocaleString('ru-RU')} sum`
                              : `$${Number(selectedPrice.price).toLocaleString()}`
                            : 'Select a tier'
                          : event.entryCurrency === 'sum'
                            ? `${Number(event.entryPrice || 0).toLocaleString('ru-RU')} sum`
                            : `$${Number(event.entryPrice || 0).toLocaleString()}`
                      }
                    </div>
                  </div>
                )}
              </div>

              {/* Ticket Selection for Tiered Pricing - hidden when registration closed */}
              {!status.registrationClosed && event.entryType === 'paid' && event.ticketPricing === 'tiered' && event.ticketTiers && (
                <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-400 tracking-widest lg:mb-2 xl:mb-4">TICKET TYPE</div>
                  <div className="flex border border-gray-200 rounded-lg overflow-hidden">
                    {event.ticketTiers.standard?.price && (
                      <button
                        onClick={() => setSelectedTicketType('standard')}
                        className={`flex-1 lg:py-1.5 xl:py-3 lg:text-[11px] xl:text-sm font-semibold transition-all border-r border-gray-200 ${selectedTicketType === 'standard'
                          ? 'bg-red-50 text-[#FF0000] border-r-red-200'
                          : 'bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        Standard
                      </button>
                    )}
                    {event.ticketTiers.premium?.price && (
                      <button
                        onClick={() => setSelectedTicketType('premium')}
                        className={`flex-1 lg:py-1.5 xl:py-3 lg:text-[11px] xl:text-sm font-semibold transition-all border-r border-gray-200 ${selectedTicketType === 'premium'
                          ? 'bg-red-50 text-[#FF0000] border-r-red-200'
                          : 'bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        Premium
                      </button>
                    )}
                    {event.ticketTiers.vip?.price && (
                      <button
                        onClick={() => setSelectedTicketType('vip')}
                        className={`flex-1 lg:py-1.5 xl:py-3 lg:text-[11px] xl:text-sm font-semibold transition-all ${selectedTicketType === 'vip'
                          ? 'bg-red-50 text-[#FF0000]'
                          : 'bg-white text-gray-700 hover:bg-gray-50'
                          }`}
                      >
                        VIP
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Action Button */}
              <div className="lg:px-3 lg:py-2.5 xl:px-6 xl:py-4">
                {isHostEvent ? (
                  <div className="w-full lg:py-2.5 xl:py-4 bg-gray-100 text-gray-500 font-bold uppercase tracking-wider lg:text-[11px] xl:text-sm text-center rounded-xl">
                    Your Event
                  </div>
                ) : isUniAdmin ? (
                  <div className="w-full lg:py-2.5 xl:py-4 bg-gray-100 text-gray-500 font-bold uppercase tracking-wider lg:text-[11px] xl:text-sm text-center">
                    Viewing as Admin
                  </div>
                ) : (
                  <button
                    onClick={registrationStatus === 'pending' ? undefined : ((!status.ended && !status.registrationClosed) || isAttending ? handleAttend : undefined)}
                    disabled={registrationStatus === 'pending' || status.ended || status.registrationClosed || (event.ticketPricing === 'tiered' && event.ticketTiers && !selectedTicketType)}
                    className={`glow-button relative w-full lg:py-1.5 xl:py-2.5 rounded-lg font-semibold lg:text-[11px] xl:text-xs uppercase tracking-wider transition-all duration-200 overflow-hidden ${registrationStatus === 'pending'
                      ? 'bg-yellow-500 text-white cursor-not-allowed border border-yellow-500'
                      : isAttending
                        ? 'bg-green-600 text-white hover:bg-green-700 border border-green-600'
                        : status.ended
                          ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-200'
                          : status.registrationClosed
                            ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-200'
                            : (event.ticketPricing === 'tiered' && event.ticketTiers && !selectedTicketType)
                              ? 'bg-gray-200 text-gray-400 cursor-not-allowed border border-gray-200'
                              : 'bg-transparent text-[#FF0000] border border-[#FF0000] hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)]'
                      }`}
                  >
                    {registrationStatus === 'pending'
                      ? <span className="flex items-center justify-center gap-1.5"><Clock size={14} /> PENDING APPROVAL</span>
                      : isAttending
                        ? <span className="flex items-center justify-center gap-1.5"><Check size={14} /> REGISTERED</span>
                        : status.ended
                          ? 'EVENT ENDED'
                          : status.registrationClosed
                            ? 'REGISTRATION CLOSED'
                            : 'JOIN EVENT'}
                  </button>
                )}

              </div>

              {/* VIP Guests */}
              {event.vipGuests && event.vipGuests.length > 0 && (
                <div className="lg:p-3 xl:p-6 border-t border-gray-200 bg-gradient-to-b from-amber-50/50 to-yellow-50/30">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-amber-600 tracking-widest lg:mb-2 xl:mb-4 flex items-center gap-2">
                    <Crown size={12} className="text-amber-500" />
                    VIP GUESTS
                  </div>
                  <div className="lg:space-y-1.5 xl:space-y-3">
                    {event.vipGuests.map((guest, i) => {
                      const matchedUser = guestUserMatches.get(guest);
                      const isClickable = !!matchedUser;

                      return (
                        <div
                          key={i}
                          onClick={() => isClickable && onNavigate('userprofile', { userId: matchedUser.id })}
                          className={`flex items-center lg:gap-1.5 xl:gap-3 lg:p-1.5 xl:p-3 rounded-xl bg-gradient-to-r from-amber-50 to-yellow-50 border border-amber-200 ${isClickable ? 'cursor-pointer hover:border-amber-400 hover:shadow-md transition-all' : ''
                            }`}
                        >
                          {matchedUser ? (
                            <img
                              src={getAvatarUrl(matchedUser.avatar || matchedUser.profile_picture, guest)}
                              alt={guest}
                              className="lg:w-7 lg:h-7 xl:w-10 xl:h-10 rounded-full object-cover shadow-md border-2 border-amber-300"
                            />
                          ) : (
                            <div className="lg:w-7 lg:h-7 xl:w-10 xl:h-10 bg-gradient-to-br from-amber-400 to-yellow-500 rounded-full flex items-center justify-center shadow-md">
                              <Star size={16} className="text-white" fill="white" />
                            </div>
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="lg:text-xs xl:text-base font-semibold text-gray-900">{guest}</span>
                          </div>
                          {isClickable && (
                            <ExternalLink size={14} className="text-amber-500 flex-shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Speakers from API */}
              {speakers.length > 0 && (
                <div className="lg:p-3 xl:p-6 border-t border-gray-200">
                  <div className="lg:text-[9px] xl:text-[10px] font-bold text-gray-500 tracking-widest lg:mb-2 xl:mb-4 flex items-center gap-2">
                    <Users size={12} className="text-gray-400" />
                    SPEAKERS
                  </div>
                  <div className="lg:space-y-1.5 xl:space-y-3">
                    {speakers.map((eventSpeaker, i) => {
                      const speakerName = eventSpeaker.speaker?.name || 'Speaker';
                      const matchedUser = speakerUserMatches.get(speakerName);
                      const speakerUserId = matchedUser?.id || eventSpeaker.speaker?.user_id;
                      const isClickable = !!speakerUserId;
                      return (
                        <div
                          key={eventSpeaker.id || i}
                          onClick={() => isClickable && onNavigate('userprofile', { userId: speakerUserId })}
                          className={`flex items-center lg:gap-1.5 xl:gap-3 lg:p-1.5 xl:p-3 rounded-xl bg-gray-50 border border-gray-200 ${isClickable ? 'cursor-pointer hover:border-gray-400 hover:shadow-md transition-all' : ''}`}
                        >
                          {matchedUser ? (
                            <img
                              src={getAvatarUrl(matchedUser.avatar || matchedUser.profile_picture, speakerName)}
                              alt={speakerName}
                              className="lg:w-7 lg:h-7 xl:w-10 xl:h-10 rounded-full object-cover shadow-md border-2 border-gray-300"
                            />
                          ) : (
                            <img
                              src={getAvatarUrl(eventSpeaker.speaker?.photo_url, speakerName)}
                              alt={speakerName}
                              className="lg:w-7 lg:h-7 xl:w-10 xl:h-10 rounded-full object-cover shadow-md border-2 border-gray-300"
                            />
                          )}
                          <div className="flex-1 min-w-0">
                            <span className="lg:text-xs xl:text-base font-semibold text-gray-900">{speakerName}</span>
                          </div>
                          {isClickable && (
                            <ExternalLink size={14} className="text-gray-400 flex-shrink-0" />
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}



            </div>
          </aside>
        </div>
      </div>

      {/* Mobile Bottom Bar - Ticket info + Registration button */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-black border-t border-white/10 safe-area-pb">
        <div className="flex items-center justify-between px-3 py-2">
          {/* Left side - Ticket price + tier selector */}
          <div className="flex flex-col">
            {!status.registrationClosed && !status.ended ? (
              <>
                {event.entryType === 'paid' && event.ticketPricing === 'tiered' && event.ticketTiers ? (
                  <div className="relative">
                    <button
                      onClick={() => setShowTicketDropdown(!showTicketDropdown)}
                      className="flex items-center gap-1"
                    >
                      <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">
                        {selectedTicketType ? selectedTicketType.toUpperCase() : 'SELECT TIER'}
                      </span>
                      <ChevronDown size={10} className={`text-gray-500 transition-transform ${showTicketDropdown ? 'rotate-180' : ''}`} />
                    </button>
                    <span className="text-sm font-bold text-white">
                      {selectedPrice
                        ? selectedPrice.currency === 'sum'
                          ? `${Number(selectedPrice.price).toLocaleString('ru-RU')} sum`
                          : `$${Number(selectedPrice.price).toLocaleString()}`
                        : 'Select tier'}
                    </span>
                    {/* Dropdown opening upward */}
                    {showTicketDropdown && (
                      <>
                        <div className="fixed inset-0 z-40" onClick={() => setShowTicketDropdown(false)} />
                        <div className="absolute bottom-full left-0 mb-2 bg-black/95 backdrop-blur-sm rounded-xl shadow-2xl border border-white/10 overflow-hidden z-50 min-w-[140px]">
                          {event.ticketTiers.standard?.price && (
                            <button
                              onClick={() => { setSelectedTicketType('standard'); setShowTicketDropdown(false); }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold transition-all border-b border-white/10 ${selectedTicketType === 'standard' ? 'bg-[#FF0000]/20 text-[#FF0000]' : 'text-gray-300 hover:bg-white/10'}`}
                            >
                              Standard
                            </button>
                          )}
                          {event.ticketTiers.premium?.price && (
                            <button
                              onClick={() => { setSelectedTicketType('premium'); setShowTicketDropdown(false); }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold transition-all border-b border-white/10 ${selectedTicketType === 'premium' ? 'bg-[#FF0000]/20 text-[#FF0000]' : 'text-gray-300 hover:bg-white/10'}`}
                            >
                              Premium
                            </button>
                          )}
                          {event.ticketTiers.vip?.price && (
                            <button
                              onClick={() => { setSelectedTicketType('vip'); setShowTicketDropdown(false); }}
                              className={`w-full px-3.5 py-2.5 text-left text-xs font-semibold transition-all ${selectedTicketType === 'vip' ? 'bg-[#FF0000]/20 text-[#FF0000]' : 'text-gray-300 hover:bg-white/10'}`}
                            >
                              VIP
                            </button>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ) : (
                  <>
                    <span className="text-[9px] font-bold text-gray-500 uppercase tracking-wider">Ticket Price</span>
                    <span className="text-sm font-bold text-white">
                      {event.entryType === 'free'
                        ? 'FREE'
                        : event.entryCurrency === 'sum'
                          ? `${Number(event.entryPrice || 0).toLocaleString('ru-RU')} sum`
                          : `$${Number(event.entryPrice || 0).toLocaleString()}`
                      }
                    </span>
                  </>
                )}
              </>
            ) : (
              <span className="text-xs font-semibold text-gray-500">
                {status.registrationClosed ? 'Registration closed' : 'Event ended'}
              </span>
            )}
          </div>

          {/* Right side - Action button */}
          {isHostEvent ? (
            <button
              disabled
              className="px-5 py-2 text-[10px] font-bold uppercase tracking-wide rounded-lg bg-gray-200 text-gray-400 cursor-not-allowed"
            >
              Join Event
            </button>
          ) : isUniAdmin ? (
            <span className="text-[10px] font-bold text-gray-400 uppercase">Viewing as Admin</span>
          ) : (
            <button
              onClick={registrationStatus === 'pending' ? undefined : ((!status.ended && !status.registrationClosed) || isAttending ? handleAttend : undefined)}
              disabled={registrationStatus === 'pending' || status.ended || status.registrationClosed || (event.ticketPricing === 'tiered' && event.ticketTiers && !selectedTicketType)}
              className={`px-5 py-2 text-[10px] font-bold uppercase tracking-wide rounded-lg transition-all ${registrationStatus === 'pending'
                ? 'bg-yellow-500 text-white cursor-not-allowed'
                : isAttending
                  ? 'bg-green-600 text-white'
                  : status.ended
                    ? 'bg-gray-200 text-gray-400'
                    : status.registrationClosed
                      ? 'bg-gray-200 text-gray-400'
                      : (event.ticketPricing === 'tiered' && event.ticketTiers && !selectedTicketType)
                        ? 'bg-gray-200 text-gray-400'
                        : 'bg-[#FF0000] text-white hover:bg-[#CC0000]'
                }`}
            >
              {registrationStatus === 'pending'
                ? <span className="flex items-center gap-1"><Clock size={12} /> Pending</span>
                : isAttending
                  ? <span className="flex items-center gap-1"><Check size={12} /> Registered</span>
                  : status.ended
                    ? 'Ended'
                    : status.registrationClosed
                      ? 'Closed'
                      : 'Join Event'}
            </button>
          )}
        </div>
      </div>

      {/* Attendees Slide-in Panel */}
      <AnimatePresence>
        {showAttendeesPanel && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200]"
              onClick={() => setShowAttendeesPanel(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-white z-[200] flex flex-col shadow-2xl">
            <div className="p-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Attendees ({attendees.length})</h2>
              <button
                onClick={() => setShowAttendeesPanel(false)}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
              {attendees.length > 0 ? (
                [...attendees].sort((a, b) => {
                  const statusA = attendeeConnectionStatuses.get(a.user.id) || getConnectionStatus(a.user.id);
                  const statusB = attendeeConnectionStatuses.get(b.user.id) || getConnectionStatus(b.user.id);
                  const priority = (s: string) => s === 'connected' ? 0 : s === 'pending' ? 1 : 2;
                  return priority(statusA) - priority(statusB);
                }).map((attendee) => {
                  const connStatus = attendeeConnectionStatuses.get(attendee.user.id) || getConnectionStatus(attendee.user.id);
                  return (
                    <div
                      key={attendee.id}
                      className="flex items-center gap-3 p-3 rounded-xl border border-gray-100 bg-gray-50 hover:bg-gray-100 transition-all"
                    >
                      <img
                        src={getAvatarUrl(attendee.user.avatar, attendee.user.name)}
                        alt={attendee.user.name}
                        className="w-10 h-10 rounded-full object-cover cursor-pointer"
                        onClick={() => handleViewProfile(attendee.user)}
                      />
                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-semibold text-gray-900 truncate cursor-pointer hover:text-black transition-colors text-sm"
                          onClick={() => handleViewProfile(attendee.user)}
                        >
                          {attendee.user.name}
                        </h3>
                        <p className="text-xs text-gray-500 truncate">
                          {attendee.user.role} {attendee.user.company && `at ${attendee.user.company}`}
                        </p>
                      </div>
                      {attendee.user.id !== user?.id && (
                        sendingConnectionTo.has(attendee.user.id) ? (
                          <span className="p-2 rounded-lg bg-gray-50 text-gray-400">
                            <Loader2 size={16} className="animate-spin" />
                          </span>
                        ) : connStatus === 'connected' ? (
                          <span className="p-2 rounded-lg bg-green-50 text-green-600 border border-green-200">
                            <UserCheck size={16} />
                          </span>
                        ) : connStatus === 'pending' ? (
                          <span className="p-2 rounded-lg bg-yellow-50 text-yellow-600 border border-yellow-200">
                            <Clock size={16} />
                          </span>
                        ) : (
                          <button
                            onClick={() => handleConnect(attendee.user.id)}
                            className="p-2 rounded-lg bg-green-50 text-green-600 border border-green-600 hover:bg-green-600 hover:text-white transition-all shadow-sm"
                            title="Connect"
                          >
                            <UserPlus size={16} />
                          </button>
                        )
                      )}
                    </div>
                  );
                })
              ) : (
                <div className="text-center py-12">
                  <Users size={32} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500 font-medium">No attendees yet</p>
                </div>
              )}
            </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Comments Slide-in Panel */}
      <AnimatePresence>
        {showCommentsPanel && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200]"
              onClick={() => setShowCommentsPanel(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed inset-y-0 right-0 w-full max-w-md bg-white z-[200] flex flex-col shadow-2xl"
              style={{ height: '100dvh' }}
            >
            <div className="p-6 flex items-center justify-between flex-shrink-0">
              <h2 className="text-lg font-bold text-gray-900">Comments ({comments.length})</h2>
              <button
                onClick={() => setShowCommentsPanel(false)}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-4 min-h-0">
              {comments.length > 0 ? (
                [...comments].sort((a, b) => {
                  const connA = getConnectionStatus(a.userId);
                  const connB = getConnectionStatus(b.userId);
                  const priority = (s: string) => s === 'connected' ? 0 : s === 'pending' ? 1 : 2;
                  if (priority(connA) !== priority(connB)) return priority(connA) - priority(connB);
                  return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
                }).map((comment) => (
                  <div key={comment.id} className="flex gap-3">
                    <img
                      src={getAvatarUrl(comment.userAvatar, comment.userName)}
                      alt={comment.userName}
                      className="w-10 h-10 rounded-full object-cover flex-shrink-0 cursor-pointer"
                      onClick={() => handleViewProfile({ id: comment.userId, name: comment.userName, username: '', email: '' } as User)}
                    />
                    <div className="flex-1 bg-gray-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 mb-2">
                        <span
                          className="font-semibold text-gray-900 text-sm cursor-pointer hover:underline"
                          onClick={() => handleViewProfile({ id: comment.userId, name: comment.userName, username: '', email: '' } as User)}
                        >{comment.userName}</span>
                        <span className="text-xs text-gray-400">
                          {new Date(comment.createdAt).toLocaleDateString()}
                        </span>
                        {canDeleteComment(comment) && (
                          <button
                            onClick={() => handleDeleteComment(comment.id)}
                            className="ml-auto p-1 rounded-lg hover:bg-gray-200 text-gray-400 hover:text-red-500 transition-all"
                            title="Delete comment"
                          >
                            <Trash2 size={14} />
                          </button>
                        )}
                      </div>
                      <p className="text-gray-600 text-sm">{comment.content}</p>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <MessageCircle size={32} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500 font-medium">No comments yet</p>
                  <p className="text-gray-400 text-sm mt-1">Be the first to comment!</p>
                </div>
              )}
            </div>
            {!isHostEvent && (
              <div className="p-4 border-t border-gray-100 flex-shrink-0 safe-area-pb">
                {isAuthenticated ? (
                  <div className="flex gap-3">
                    <input
                      type="text"
                      value={panelComment}
                      onChange={(e) => setPanelComment(e.target.value)}
                      placeholder="Write a comment..."
                      className="flex-1 bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-red-200 transition-all"
                      style={{ fontSize: '16px' }}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && panelComment.trim()) {
                          handleAddComment(panelComment);
                          setPanelComment('');
                        }
                      }}
                    />
                    <button
                      onClick={() => {
                        if (panelComment.trim()) {
                          handleAddComment(panelComment);
                          setPanelComment('');
                        }
                      }}
                      disabled={!panelComment.trim()}
                      className="px-4 py-3 rounded-xl bg-[#FF0000] text-white hover:bg-red-700 transition-all disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed"
                    >
                      <Send size={18} />
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => onLoginRequired?.('post a comment', () => { })}
                    className="w-full py-3 rounded-xl bg-gray-100 text-gray-500 hover:bg-gray-200 transition-all font-medium"
                  >
                    Log in to comment
                  </button>
                )}
              </div>
            )}
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Likes Panel */}
      <AnimatePresence>
        {showLikesPanel && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[200]"
              onClick={() => setShowLikesPanel(false)}
            />
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed top-0 right-0 h-full w-full max-w-md bg-white z-[200] flex flex-col shadow-2xl">
            <div className="p-6 flex items-center justify-between">
              <h2 className="text-lg font-bold text-gray-900">Likes ({likedByUsers.length})</h2>
              <button
                onClick={() => setShowLikesPanel(false)}
                className="p-2 rounded-xl hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
              >
                <X size={20} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6 space-y-3">
              {likedByUsers.length > 0 ? (
                likedByUsers.map((likedUser) => (
                  <div
                    key={likedUser.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${likedUser.is_current_user
                      ? 'border-green-200 bg-green-50'
                      : likedUser.is_connection
                        ? 'border-red-100 bg-red-50'
                        : 'border-gray-100 bg-gray-50'
                      }`}
                  >
                    <img
                      src={getAvatarUrl(likedUser.avatar_url, likedUser.name)}
                      alt={likedUser.name}
                      className="w-10 h-10 rounded-full object-cover"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold text-gray-900 truncate text-sm">
                          {likedUser.is_current_user ? 'You' : likedUser.name}
                        </h3>
                        {likedUser.is_current_user && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-green-500 text-white uppercase">
                            You
                          </span>
                        )}
                        {!likedUser.is_current_user && likedUser.is_connection && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-[#FF0000] text-white uppercase">
                            Connected
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-gray-500 truncate">@{likedUser.username}</p>
                    </div>
                    <Heart size={16} className={likedUser.is_current_user ? 'text-green-500' : likedUser.is_connection ? 'text-[#FF0000]' : 'text-gray-400'} fill="currentColor" />
                  </div>
                ))
              ) : (
                <div className="text-center py-12">
                  <Heart size={32} className="mx-auto mb-3 text-gray-300" />
                  <p className="text-gray-500 font-medium">No likes yet</p>
                </div>
              )}
            </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Registration Confirmation Modal */}
      {showRegisterModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowRegisterModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 z-10">
            <button onClick={() => setShowRegisterModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={24} />
            </button>

            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
              <Check size={32} className="text-[#FF0000]" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Confirm Registration</h2>
            <p className="text-gray-500 text-center text-sm mb-6">You're about to register for this event</p>

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl mb-6">
              <img src={event.image} alt={event.title} className="w-14 h-14 rounded-xl object-cover" />
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 truncate">{event.title}</h3>
                <p className="text-xs text-gray-500">{formatDate(event.date)} • {formatTime(event.startTime || '09:00 AM')}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowRegisterModal(false)}
                className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmRegistration}
                className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-[#FF0000] text-white hover:bg-red-700 transition-all duration-200"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Registration Form (with questions) */}
      <AnimatePresence>
        {showRegistrationForm && event && (
          <RegistrationForm
            questions={questions}
            eventTitle={event.title}
            onSubmit={handleRegistrationWithResponses}
            onCancel={() => setShowRegistrationForm(false)}
            isSubmitting={isRegistering}
          />
        )}
      </AnimatePresence>

      {/* Registration Success Modal */}
      {showRegistrationSuccess && event && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowRegistrationSuccess(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 z-10">
            <button onClick={() => setShowRegistrationSuccess(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={24} />
            </button>

            {registrationStatus === 'pending' ? (
              <>
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-yellow-50 flex items-center justify-center">
                  <Clock size={32} className="text-yellow-500" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Pending Approval</h2>
                <p className="text-gray-500 text-center text-sm mb-6">Your registration is waiting for organizer approval</p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 flex items-center justify-center">
                  <Check size={32} className="text-green-500" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">You're In!</h2>
                <p className="text-gray-500 text-center text-sm mb-6">Successfully registered for this event</p>
              </>
            )}

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl mb-4">
              <img src={event.image} alt={event.title} className="w-14 h-14 rounded-xl object-cover" />
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 truncate">{event.title}</h3>
                <p className="text-xs text-gray-500">{formatDate(event.date)} • {formatTime(event.startTime || '09:00 AM')}</p>
              </div>
            </div>

            {registrationStatus === 'pending' && (
              <div className="p-3 bg-yellow-50 rounded-xl mb-4">
                <p className="text-sm text-yellow-700">You'll receive a notification when the organizer reviews your registration.</p>
              </div>
            )}

            {registrationStatus !== 'pending' && event.location === 'Online' && (
              <div className="p-3 bg-blue-50 rounded-xl mb-4">
                <p className="text-sm text-blue-700">The meeting link will be available 15 minutes before the event starts.</p>
              </div>
            )}

            <button
              onClick={() => setShowRegistrationSuccess(false)}
              className="w-full px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-black text-white hover:bg-gray-800 transition-all duration-200"
            >
              Got it
            </button>
          </div>
        </div>
      )}

      {/* Cancel Registration Modal */}
      {showCancelModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowCancelModal(false)} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 z-10">
            <button onClick={() => setShowCancelModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors">
              <X size={24} />
            </button>

            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
              <AlertTriangle size={32} className="text-[#FF0000]" />
            </div>

            <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Cancel Registration?</h2>
            <p className="text-gray-500 text-center text-sm mb-6">Are you sure you want to cancel your registration for this event?</p>

            <div className="flex items-center gap-4 p-4 bg-gray-50 rounded-xl mb-6">
              <img src={event.image} alt={event.title} className="w-14 h-14 rounded-xl object-cover" />
              <div className="min-w-0">
                <h3 className="font-bold text-gray-900 truncate">{event.title}</h3>
                <p className="text-xs text-gray-500">{formatDate(event.date)} • {formatTime(event.startTime || '09:00 AM')}</p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowCancelModal(false)}
                className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all duration-200"
              >
                No, Keep It
              </button>
              <button
                onClick={handleCancelRegistration}
                className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-[#FF0000] text-white hover:bg-red-700 transition-all duration-200"
              >
                Yes, Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Event Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={!isDeletingEvent ? () => setShowDeleteModal(false) : undefined}
          />

          {/* Modal */}
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 z-10">
            {!isDeletingEvent && (
              <button
                onClick={() => setShowDeleteModal(false)}
                className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X size={24} />
              </button>
            )}

            {isDeletingEvent ? (
              <>
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
                  <Loader2 size={32} className="text-[#FF0000] animate-spin" />
                </div>
                <h2 className="text-2xl font-bold text-gray-900 text-center mb-3">
                  Deleting Event...
                </h2>
                <p className="text-gray-500 text-center">
                  Please wait while we delete this event.
                </p>
              </>
            ) : (
              <>
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
                  <AlertTriangle size={32} className="text-[#FF0000]" />
                </div>

                <h2 className="text-2xl font-bold text-gray-900 text-center mb-3">
                  Delete Event?
                </h2>

                <p className="text-gray-600 text-center mb-6">
                  Are you sure you want to delete "<span className="font-semibold text-[#FF0000]">{event.title}</span>"?
                  All data will be permanently erased and cannot be recovered.
                </p>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={() => setShowDeleteModal(false)}
                    className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all duration-200"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteEvent}
                    className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-[#FF0000] text-white hover:bg-red-700 transition-all duration-200"
                  >
                    Delete
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {/* Record Results Modal */}
      <AnimatePresence>
        {showRecordResultsModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4"
            onClick={() => setShowRecordResultsModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg bg-white rounded-2xl shadow-2xl max-h-[80vh] overflow-hidden flex flex-col"
            >
              <div className="p-6 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
                    <Medal size={22} className="text-amber-500" />
                    Record Competition Results
                  </h2>
                  <button onClick={() => setShowRecordResultsModal(false)} className="text-gray-400 hover:text-gray-600">
                    <X size={20} />
                  </button>
                </div>
                <p className="text-sm text-gray-500 mt-1">Select placement for each attendee</p>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {attendees.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Users size={32} className="mx-auto mb-2 text-gray-300" />
                    <p className="text-sm">No attendees to record results for.</p>
                    <p className="text-xs mt-1">Open the Attendees panel first to load registrants.</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {attendees.map((attendee) => (
                      <div key={attendee.id} className="flex items-center justify-between gap-3 p-3 rounded-xl border border-gray-200 hover:border-gray-300 transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={attendee.user.avatar || `https://ui-avatars.com/api/?name=${encodeURIComponent(attendee.user.name)}&background=random`}
                            alt={attendee.user.name}
                            className="w-8 h-8 rounded-full object-cover"
                          />
                          <span className="text-sm font-medium text-gray-900 truncate">{attendee.user.name}</span>
                        </div>
                        <select
                          value={resultPlacements.get(String(attendee.id)) || ''}
                          onChange={(e) => {
                            const val = e.target.value as PlacementType;
                            setResultPlacements(prev => {
                              const next = new Map(prev);
                              if (val) {
                                next.set(String(attendee.id), val);
                              } else {
                                next.delete(String(attendee.id));
                              }
                              return next;
                            });
                          }}
                          className="text-sm border border-gray-200 rounded-lg px-3 py-1.5 bg-white focus:outline-none focus:border-blue-400"
                        >
                          <option value="">-- None --</option>
                          {Object.entries(PLACEMENT_LABELS).map(([key, label]) => (
                            <option key={key} value={key}>{label}</option>
                          ))}
                        </select>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="p-6 border-t border-gray-200 flex gap-3">
                <button
                  onClick={() => setShowRecordResultsModal(false)}
                  className="flex-1 py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-xl hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleRecordResults}
                  disabled={resultPlacements.size === 0 || isRecordingResults}
                  className="flex-1 py-3 bg-amber-600 text-white font-medium rounded-xl hover:bg-amber-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isRecordingResults ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    <Trophy size={18} />
                  )}
                  Save Results ({resultPlacements.size})
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Glow Button Styles */}
      <style>{`
        .glow-button::before {
          content: '';
          display: block;
          width: 0px;
          height: 86%;
          position: absolute;
          top: 7%;
          left: 0%;
          opacity: 0;
          background: #fff;
          box-shadow: 0 0 50px 30px #fff;
          transform: skewX(-20deg);
        }

        .glow-button:hover::before {
          animation: buttonShine 0.5s linear;
        }

        @keyframes buttonShine {
          from {
            opacity: 0;
            left: 0%;
          }
          50% {
            opacity: 1;
          }
          to {
            opacity: 0;
            left: 100%;
          }
        }
      `}</style>

      {/* Report Modal */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportType="event"
        targetId={String(eventId)}
        targetName={event?.title || 'Event'}
      />
      <ToastContainer toasts={toasts} onClose={removeToast} />

      {/* External Link Modal */}
      <ExternalLinkModal
        isOpen={showExternalLinkModal}
        onClose={() => setShowExternalLinkModal(false)}
        url={externalLinkUrl}
      />
    </div>
  );
};

export default EventDetail;
