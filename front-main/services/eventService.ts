/**
 * Event service
 * Handles all event-related API calls
 */

import { api } from './api';
import { EventItem, Comment, Attendee, EventQuestion, QuestionResponse, RegistrationWithResponses } from '../types';

export interface EventFilters {
  search?: string;
  category?: string;
  date_from?: string;
  date_to?: string;
  location?: 'Online' | 'Offline';
  skip?: number;
  limit?: number;
  creator_id?: string;
}

export interface EventResponse {
  id: string; // UUID from backend
  title: string;
  description?: string;
  category?: string; // Event category from backend
  image_url?: string; // Backend uses image_url, not picture_url
  date_time: string;
  registration_deadline?: string; // Registration deadline
  duration_minutes?: number; // Event duration in minutes
  end_date?: string;
  location?: string;
  latitude?: number | null; // For map coordinates
  longitude?: number | null; // For map coordinates

  // Prize Pool
  prize_pool_type?: string; // 'free' or 'paid'
  prize_pool_amount?: number;
  prize_pool_currency?: string; // '$' or 'sum'

  // Entry Fee / Tickets
  entry_type?: string; // 'free' or 'paid'
  ticket_pricing?: string; // 'fixed' or 'tiered'
  entry_price?: number;
  entry_currency?: string; // '$' or 'sum'
  ticket_tiers?: TicketTiers;

  // Prizes for 1st, 2nd, 3rd places
  prizes?: {
    first?: { amount: string; currency: string };
    second?: { amount: string; currency: string };
    third?: { amount: string; currency: string };
  };
  has_certificate?: boolean;

  // Meeting link for online events
  meeting_link?: string;

  // Legacy
  price?: number;
  capacity?: number;
  creator: { // Backend returns creator object
    id: string;
    name: string;
    email: string;
    username?: string;
    profile_picture?: string;
  };
  vip_guests?: string[];
  created_at: string;
  updated_at: string;
  status: string;
  is_public: boolean;
  is_competition?: boolean;
  university_id?: string;  // UUID of associated university

  // Engagement metrics from backend
  like_count?: number; // Backend uses singular form
  comments_count?: number;
  registration_count?: number; // Backend uses singular form
  wishlist_count?: number; // Backend uses singular form
  view_count?: number; // Backend tracks views

  // User-specific flags
  user_has_liked?: boolean; // Backend uses user_has_ prefix
  user_has_wishlisted?: boolean;
  is_wishlisted?: boolean; // Legacy field
  user_is_registered?: boolean;
  user_registration_status?: string | null; // 'registered', 'pending', or null

  // Tags
  tags?: string[]; // Array of tag names
}

export interface TicketTier {
  price: string;
  currency: '$' | 'sum';
}

export interface TicketTiers {
  standard?: TicketTier;
  premium?: TicketTier;
  vip?: TicketTier;
}

export interface CreateEventRequest {
  title: string;
  description?: string;
  category?: string; // Event category
  image_url?: string; // Backend uses image_url
  date_time: string;
  registration_deadline?: string; // Registration deadline
  duration_minutes?: number; // Event duration in minutes
  end_date?: string;
  location?: string;
  latitude?: number | null; // For map coordinates
  longitude?: number | null; // For map coordinates

  // Prize Pool
  prize_pool_type?: 'free' | 'paid';
  prize_pool_amount?: number;
  prize_pool_currency?: '$' | 'sum';

  // Entry Fee / Tickets
  entry_type?: 'free' | 'paid';
  ticket_pricing?: 'fixed' | 'tiered';
  entry_price?: number;
  entry_currency?: '$' | 'sum';
  ticket_tiers?: TicketTiers;

  // Prizes for 1st, 2nd, 3rd places
  prizes?: {
    first?: { amount: string; currency: '$' | 'sum' };
    second?: { amount: string; currency: '$' | 'sum' };
    third?: { amount: string; currency: '$' | 'sum' };
  };
  has_certificate?: boolean;

  // Meeting link for online events
  meeting_link?: string;

  // Legacy
  price?: number;
  capacity?: number;
  vip_guests?: string[];

  // Visibility
  is_public?: boolean;

  // Registration approval
  requires_approval?: boolean;

  // Competition
  is_competition?: boolean;

  // Tags
  tags?: string[];
}

export interface CommentResponse {
  id: string; // UUID from backend
  event_id: string;
  content: string;
  created_at: string;
  updated_at: string;
  author: {
    id: string;
    name: string;
    email: string;
    profile_picture?: string | null;
  };
}

/**
 * Get the base URL for the backend server (for serving uploaded images)
 */
const getBackendBaseUrl = (): string => {
  return import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';
};

// Default placeholder image for events without uploaded images
const DEFAULT_EVENT_IMAGE = 'https://images.unsplash.com/photo-1540575467063-178a50c2df87?w=800&h=400&fit=crop';

/**
 * Convert image_url to full URL if it's a local path
 */
const resolveImageUrl = (imageUrl: string | null | undefined): string => {
  if (!imageUrl) return DEFAULT_EVENT_IMAGE;

  // If it's already a full URL (http/https), return as-is
  if (imageUrl.startsWith('http://') || imageUrl.startsWith('https://')) {
    return imageUrl;
  }

  // If it's a local path (starts with /uploads/), prepend backend base URL
  if (imageUrl.startsWith('/uploads/')) {
    return `${getBackendBaseUrl()}${imageUrl}`;
  }

  return imageUrl;
};

/**
 * Format duration in minutes to human-readable string
 */
const formatDuration = (minutes: number): string => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours > 0 && mins > 0) {
    return `${hours}h ${mins}m`;
  } else if (hours > 0) {
    return `${hours} Hour${hours > 1 ? 's' : ''}`;
  } else {
    return `${mins} Minutes`;
  }
};

/**
 * Map backend event response to frontend EventItem
 */
const mapEventResponse = (event: EventResponse): EventItem => {
  // Extract date and time from datetime string
  const dateTime = new Date(event.date_time);
  // Use local date parts (not toISOString which converts to UTC and can shift the date near midnight)
  const date = `${dateTime.getFullYear()}-${String(dateTime.getMonth() + 1).padStart(2, '0')}-${String(dateTime.getDate()).padStart(2, '0')}`;
  const startTime = dateTime.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });

  // Extract registration deadline date (time is always 23:59)
  let registrationDeadlineDate = '';
  if (event.registration_deadline) {
    const deadlineDateTime = new Date(event.registration_deadline);
    // Use local date parts to avoid UTC timezone shift
    const dlYear = deadlineDateTime.getFullYear();
    const dlMonth = String(deadlineDateTime.getMonth() + 1).padStart(2, '0');
    const dlDay = String(deadlineDateTime.getDate()).padStart(2, '0');
    registrationDeadlineDate = `${dlYear}-${dlMonth}-${dlDay}`;
  }

  // Use category from backend (uppercase), with fallback to 'TECHNOLOGY'
  const category = event.category?.toUpperCase() || 'TECHNOLOGY';

  // Resolve image URL - no fallback, just return undefined if no image
  const imageUrl = resolveImageUrl(event.image_url);

  return {
    id: event.id, // Keep UUID as string (types now support string | number)
    title: event.title,
    description: event.description || '',
    date,
    startTime,
    registrationDeadlineDate,
    image: imageUrl,
    category,
    location: event.location?.includes('http') ? 'Online' : 'Offline',
    locationDetails: event.location,
    latitude: event.latitude,
    longitude: event.longitude,
    meetingLink: event.meeting_link || (event.location?.includes('http') ? event.location : ''),
    price: event.price ? `$${event.price}` : 'FREE',
    duration: formatDuration(event.duration_minutes || 120),
    participants: event.registration_count || 0,
    likes: event.like_count || 0,
    comments: event.comments_count || 0,
    wishlisted: event.wishlist_count || 0,
    views: event.view_count || 0,
    createdAt: event.created_at,
    endDate: event.end_date || (event.date_time && event.duration_minutes
      ? new Date(new Date(event.date_time).getTime() + event.duration_minutes * 60000).toISOString()
      : undefined),
    creatorId: event.creator?.id || '', // Keep UUID as string
    creatorName: event.creator?.name || '',
    creatorEmail: event.creator?.email || '',
    creatorUsername: event.creator?.username || '',
    creatorAvatar: event.creator?.profile_picture || null,
    vipGuests: event.vip_guests,
    isLiked: event.user_has_liked,
    isWishlisted: event.user_has_wishlisted,
    isAttending: event.user_is_registered,
    registrationStatus: event.user_registration_status || null,
    tags: event.tags || [],
    // Prize Pool
    prizePoolType: event.prize_pool_type as 'free' | 'paid' || 'free',
    prizePoolAmount: event.prize_pool_amount?.toString() || '',
    prizePoolCurrency: (event.prize_pool_currency || '$') as '$' | 'sum',
    // Entry Fee / Tickets
    entryType: event.entry_type as 'free' | 'paid' || 'free',
    ticketPricing: event.ticket_pricing as 'fixed' | 'tiered' || 'fixed',
    entryPrice: event.entry_price?.toString() || '',
    entryCurrency: (event.entry_currency || '$') as '$' | 'sum',
    ticketTiers: event.ticket_tiers ? {
      standard: event.ticket_tiers.standard,
      premium: event.ticket_tiers.premium,
      vip: event.ticket_tiers.vip,
    } : undefined,
    // Prizes for 1st, 2nd, 3rd places
    prizes: event.prizes ? {
      first: event.prizes.first ? { amount: event.prizes.first.amount, currency: (event.prizes.first.currency || '$') as '$' | 'sum' } : undefined,
      second: event.prizes.second ? { amount: event.prizes.second.amount, currency: (event.prizes.second.currency || '$') as '$' | 'sum' } : undefined,
      third: event.prizes.third ? { amount: event.prizes.third.amount, currency: (event.prizes.third.currency || '$') as '$' | 'sum' } : undefined,
    } : undefined,
    durationMinutes: event.duration_minutes || 120,
    hasCertificate: event.has_certificate || false,
    // Visibility
    isPublic: event.is_public !== false, // Default to true if not specified
    requiresApproval: event.requires_approval || false,
    // Competition
    isCompetition: event.is_competition || false,
    universityId: event.university_id,
  };
};

/**
 * Convert 12-hour time format (e.g., "3:00 PM") to 24-hour format (e.g., "15:00")
 */
const convertTo24Hour = (time12h: string): string => {
  if (!time12h) return '00:00';

  // If already in 24-hour format (no AM/PM), return as-is
  if (!time12h.toLowerCase().includes('am') && !time12h.toLowerCase().includes('pm')) {
    return time12h;
  }

  const [time, modifier] = time12h.split(' ');
  let [hours, minutes] = time.split(':').map(Number);

  if (modifier?.toLowerCase() === 'pm' && hours !== 12) {
    hours += 12;
  } else if (modifier?.toLowerCase() === 'am' && hours === 12) {
    hours = 0;
  }

  return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}`;
};

// Extended event data type for create/update with pricing fields
interface ExtendedEventData extends Partial<EventItem> {
  latitude?: number | null;
  longitude?: number | null;
  registrationDeadline?: string; // Registration deadline ISO string
  // Prize Pool
  prizePoolType?: 'free' | 'paid';
  prizePoolAmount?: string;
  prizePoolCurrency?: '$' | 'sum';
  // Entry Fee / Tickets
  entryType?: 'free' | 'paid';
  ticketPricing?: 'fixed' | 'tiered';
  entryPrice?: string;
  entryCurrency?: '$' | 'sum';
  tickets?: {
    standard: { price: string; currency: '$' | 'sum' };
    premium: { price: string; currency: '$' | 'sum' };
    vip: { price: string; currency: '$' | 'sum' };
  };
  // Visibility
  isPublic?: boolean;
  // Registration approval
  requiresApproval?: boolean;
}

/**
 * Map frontend EventItem to backend create/update request
 */
const mapEventToRequest = (event: ExtendedEventData): Partial<CreateEventRequest> => {
  let dateTime: string | undefined;
  if (event.date) {
    const time24 = convertTo24Hour(event.startTime || '00:00');
    dateTime = `${event.date}T${time24}:00`;
  }

  // Build ticket tiers if tiered pricing is selected
  let ticketTiers: TicketTiers | undefined;
  if (event.ticketPricing === 'tiered' && event.tickets) {
    ticketTiers = {
      standard: event.tickets.standard,
      premium: event.tickets.premium,
      vip: event.tickets.vip,
    };
  }

  return {
    title: event.title,
    description: event.description,
    category: event.category?.toUpperCase(), // Backend expects uppercase category
    image_url: event.image, // Backend uses image_url
    date_time: dateTime,
    registration_deadline: event.registrationDeadline, // Registration deadline
    duration_minutes: event.durationMinutes || 120, // Default 2 hours
    end_date: event.endDate,
    location: event.locationDetails,
    latitude: event.latitude,
    longitude: event.longitude,
    // Prize Pool
    prize_pool_type: event.prizePoolType || 'free',
    prize_pool_amount: event.prizePoolType === 'paid' && event.prizePoolAmount
      ? parseFloat(event.prizePoolAmount.replace(/\s/g, ''))
      : undefined,
    prize_pool_currency: event.prizePoolCurrency || '$',
    // Entry Fee / Tickets
    entry_type: event.entryType || 'free',
    ticket_pricing: event.entryType === 'paid' ? (event.ticketPricing || 'fixed') : undefined,
    entry_price: event.entryType === 'paid' && event.ticketPricing === 'fixed' && event.entryPrice
      ? parseFloat(event.entryPrice.replace(/\s/g, ''))
      : undefined,
    entry_currency: event.entryCurrency || '$',
    ticket_tiers: ticketTiers,
    // Prizes for 1st, 2nd, 3rd places
    prizes: event.prizes,
    has_certificate: event.hasCertificate || false,
    // Meeting link for online events
    meeting_link: event.meetingLink,
    // Legacy price (for backward compatibility - use prize pool)
    price: event.prizePoolType === 'paid' && event.prizePoolAmount
      ? parseFloat(event.prizePoolAmount.replace(/\s/g, ''))
      : undefined,
    capacity: event.participants,
    vip_guests: event.vipGuests,
    // Visibility (default to true if not specified)
    is_public: event.isPublic !== false,
    // Registration approval (default to false)
    requires_approval: event.requiresApproval === true,
    // Competition
    is_competition: event.isCompetition === true,
    // Tags
    tags: event.tags,
  };
};

const eventService = {
  /**
   * Upload event image
   * Returns the relative path of the uploaded image (e.g., /uploads/event_covers/xxx.jpg)
   */
  async uploadImage(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);

    const response: any = await api.postFormData('/events/upload-image', formData);
    // Backend returns { success: true, message: "...", image_url: "/uploads/event_covers/..." }
    // Return just the path, not full URL - we'll construct full URL when displaying
    return response.image_url;
  },

  /**
   * Get all events with optional filters
   */
  async getEvents(filters?: EventFilters): Promise<EventItem[]> {
    const params: any = {};

    if (filters?.search) params.search = filters.search;
    if (filters?.date_from) params.date_from = filters.date_from;
    if (filters?.date_to) params.date_to = filters.date_to;
    if (filters?.skip !== undefined) params.skip = filters.skip;
    if (filters?.limit !== undefined) params.limit = filters.limit;
    if (filters?.creator_id) params.creator_id = filters.creator_id;

    // Backend returns {success: true, data: [...], meta: {...}}
    const response: any = await api.get('/events/', params); // Note trailing slash
    const mappedEvents = response.data.map(mapEventResponse);
    console.log('[eventService] Mapped events:', mappedEvents.slice(0, 2)); // Log first 2 events
    return mappedEvents;
  },

  /**
   * Get single event by ID
   */
  async getEvent(id: number | string): Promise<EventItem> {
    const response: any = await api.get(`/events/${id}`);
    // Backend returns {success: true, data: {...}}
    return mapEventResponse(response.data);
  },

  /**
   * Create new event
   */
  async createEvent(event: Partial<EventItem>): Promise<EventItem> {
    const request = mapEventToRequest(event);
    const response: any = await api.post('/events', request);
    // Backend returns {success: true, data: {...}}
    return mapEventResponse(response.data);
  },

  /**
   * Update existing event
   */
  async updateEvent(id: number | string, event: Partial<EventItem>): Promise<EventItem> {
    const request = mapEventToRequest(event);
    const response: any = await api.put(`/events/${id}`, request);
    // Backend returns {success: true, data: {...}}
    return mapEventResponse(response.data);
  },

  /**
   * Delete event
   */
  async deleteEvent(id: number | string): Promise<void> {
    await api.delete(`/events/${id}`);
  },

  /**
   * Deactivate event (hide from public but preserve data)
   */
  async deactivateEvent(id: number | string): Promise<void> {
    await api.post(`/events/${id}/deactivate`);
  },

  /**
   * Like an event
   */
  async likeEvent(eventId: number | string): Promise<void> {
    await api.post(`/events/${eventId}/like`);
  },

  /**
   * Unlike an event
   */
  async unlikeEvent(eventId: number | string): Promise<void> {
    await api.delete(`/events/${eventId}/like`);
  },

  /**
   * Get users who liked an event with connection status
   */
  async getEventLikes(eventId: number | string): Promise<{
    id: string;
    name: string;
    username: string;
    avatar_url: string | null;
    liked_at: string | null;
    is_connection: boolean;
    is_current_user?: boolean;
  }[]> {
    const response: any = await api.get(`/events/${eventId}/likes`);
    return response.data || [];
  },

  /**
   * Record a view for an event
   */
  async recordView(eventId: number | string): Promise<number> {
    const response: any = await api.post(`/events/${eventId}/view`);
    return response.view_count;
  },

  /**
   * Add event to wishlist
   */
  async addToWishlist(eventId: number | string): Promise<void> {
    await api.post(`/events/${eventId}/wishlist`);
  },

  /**
   * Remove event from wishlist
   */
  async removeFromWishlist(eventId: number | string): Promise<void> {
    await api.delete(`/events/${eventId}/wishlist`);
  },

  /**
   * Get users who wishlisted an event
   */
  async getEventWishlisted(eventId: number | string): Promise<any[]> {
    const response: any = await api.get(`/events/${eventId}/wishlisted`);
    return response.data || [];
  },

  /**
   * Register for event
   * Returns { status: 'registered' | 'pending', requires_approval: boolean }
   */
  async registerForEvent(eventId: number | string): Promise<{ status: 'registered' | 'pending'; requires_approval: boolean }> {
    const response: any = await api.post(`/events/${eventId}/register`);
    return response.data || { status: 'registered', requires_approval: false };
  },

  /**
   * Unregister from event
   */
  async unregisterFromEvent(eventId: number | string): Promise<void> {
    await api.delete(`/events/${eventId}/register`);
  },

  /**
   * Get event comments
   */
  async getComments(eventId: number | string): Promise<Comment[]> {
    const response: any = await api.get(`/events/${eventId}/comments`);
    // Backend returns {success: true, data: [...]}
    return response.data.map((comment: CommentResponse) => ({
      id: comment.id,
      userId: comment.author.id,
      userName: comment.author.name,
      userAvatar: comment.author.profile_picture || undefined,
      eventId: typeof eventId === 'string' ? eventId : comment.event_id,
      content: comment.content,
      createdAt: comment.created_at,
    }));
  },

  /**
   * Add comment to event
   */
  async addComment(eventId: number | string, content: string): Promise<Comment> {
    const response: any = await api.post(`/events/${eventId}/comments`, { content });
    // Backend returns {success: true, data: {...}}
    const comment: CommentResponse = response.data;
    return {
      id: comment.id,
      userId: comment.author.id,
      userName: comment.author.name,
      userAvatar: comment.author.profile_picture || undefined,
      eventId: typeof eventId === 'string' ? eventId : comment.event_id,
      content: comment.content,
      createdAt: comment.created_at,
    };
  },

  /**
   * Delete comment (only comment owner or event host can delete)
   */
  async deleteComment(eventId: number | string, commentId: number | string): Promise<void> {
    await api.delete(`/events/${eventId}/comments/${commentId}`);
  },

  /**
   * Get event attendees
   */
  async getAttendees(eventId: number | string): Promise<Attendee[]> {
    const response: any = await api.get(`/events/${eventId}/attendees`);
    // Backend returns {success: true, data: [...]}
    return response.data.map((attendee: any) => ({
      id: attendee.id,
      user: {
        id: attendee.id,
        name: attendee.name,
        username: attendee.email?.split('@')[0] || attendee.name.toLowerCase().replace(/\s+/g, ''),
        email: attendee.email,
        avatar: attendee.profile_picture,
        bio: '',
        role: '',
        company: '',
        location: '',
      },
      eventId: typeof eventId === 'string' ? eventId : eventId,
      registeredAt: attendee.created_at || new Date().toISOString(),
      connectionStatus: 'none', // Will be determined by frontend
    }));
  },

  /**
   * Get events the user is registered for
   */
  async getMyRegisteredEvents(): Promise<EventItem[]> {
    const response: any = await api.get('/users/me/events');
    // Backend returns {success: true, data: [...]}
    return response.data.map(mapEventResponse);
  },

  /**
   * Get events the user has liked
   */
  async getMyLikedEvents(): Promise<EventItem[]> {
    const response: any = await api.get('/users/me/liked');
    // Backend returns {success: true, data: [...]}
    return response.data.map(mapEventResponse);
  },

  /**
   * Get events the user has wishlisted
   */
  async getMyWishlistedEvents(): Promise<EventItem[]> {
    const response: any = await api.get('/users/me/wishlist');
    // Backend returns {success: true, data: [...]}
    return response.data.map(mapEventResponse);
  },

  // === Registration Questions ===

  /**
   * Get registration questions for an event
   */
  async getEventQuestions(eventId: number | string): Promise<EventQuestion[]> {
    const response: any = await api.get(`/events/${eventId}/questions`);
    return response.data || [];
  },

  /**
   * Add a question to an event (creator only)
   */
  async addQuestion(eventId: number | string, question: Omit<EventQuestion, 'id' | 'event_id' | 'created_at'>): Promise<EventQuestion> {
    const response: any = await api.post(`/events/${eventId}/questions`, question);
    return response.data;
  },

  /**
   * Delete a question from an event (creator only)
   */
  async deleteQuestion(eventId: number | string, questionId: string): Promise<void> {
    await api.delete(`/events/${eventId}/questions/${questionId}`);
  },

  /**
   * Register for event with question responses
   */
  async registerWithResponses(eventId: number | string, responses: QuestionResponse[]): Promise<{ status: 'registered' | 'pending'; requires_approval: boolean }> {
    const response: any = await api.post(`/events/${eventId}/register-with-responses`, responses);
    return response.data || { status: 'registered', requires_approval: false };
  },

  /**
   * Get all registrations with responses (creator only)
   */
  async getRegistrationsWithResponses(eventId: number | string): Promise<RegistrationWithResponses[]> {
    const response: any = await api.get(`/events/${eventId}/registrations-with-responses`);
    return response.data || [];
  },

  // === Speakers ===

  /**
   * Get all available speakers
   */
  async getSpeakers(): Promise<any[]> {
    const response: any = await api.get('/speakers');
    return response.speakers || response.data || [];
  },

  /**
   * Get speakers for an event
   */
  async getEventSpeakers(eventId: number | string): Promise<any[]> {
    const response: any = await api.get(`/speakers/event/${eventId}`);
    return response || [];
  },

  /**
   * Add speaker to event
   */
  async addSpeakerToEvent(eventId: number | string, userId: string, role?: string, topic?: string): Promise<any> {
    const response: any = await api.post(`/speakers/event/${eventId}`, {
      user_id: userId,
      role,
      topic,
    });
    return response;
  },

  /**
   * Remove speaker from event
   */
  async removeSpeakerFromEvent(eventId: number | string, speakerId: string): Promise<void> {
    await api.delete(`/speakers/event/${eventId}/${speakerId}`);
  },

  // === Event Agenda ===

  /**
   * Get event agenda/schedule
   */
  async getEventAgenda(eventId: number | string): Promise<{ items: any[]; count: number }> {
    const response: any = await api.get(`/events/${eventId}/agenda`);
    return { items: response.items || [], count: response.count || 0 };
  },

  /**
   * Create agenda item
   */
  async createAgendaItem(eventId: number | string, data: {
    title: string;
    description?: string;
    start_time: string;
    end_time: string;
    speaker_id?: string;
    speaker_name?: string;
    location?: string;
    order?: number;
    session_type?: string;
  }): Promise<any> {
    const response: any = await api.post(`/events/${eventId}/agenda`, data);
    return response.data || response;
  },

  /**
   * Update agenda item
   */
  async updateAgendaItem(eventId: number | string, itemId: string, data: any): Promise<any> {
    const response: any = await api.put(`/events/${eventId}/agenda/${itemId}`, data);
    return response.data || response;
  },

  /**
   * Delete agenda item
   */
  async deleteAgendaItem(eventId: number | string, itemId: string): Promise<void> {
    await api.delete(`/events/${eventId}/agenda/${itemId}`);
  },

  // === Registration Approval ===

  /**
   * Get pending registrations for an event (organizer only)
   */
  async getPendingRegistrations(eventId: number | string): Promise<any[]> {
    const response: any = await api.get(`/events/${eventId}/pending-registrations`);
    return response.data || [];
  },

  /**
   * Approve a pending registration
   */
  async approveRegistration(eventId: number | string, registrationId: string): Promise<void> {
    await api.post(`/events/${eventId}/registrations/${registrationId}/approve`);
  },

  /**
   * Reject a pending registration
   */
  async rejectRegistration(eventId: number | string, registrationId: string, reason?: string): Promise<void> {
    const params = reason ? `?reason=${encodeURIComponent(reason)}` : '';
    await api.post(`/events/${eventId}/registrations/${registrationId}/reject${params}`);
  },

  /**
   * Get host analytics (per-day time series for all host's events)
   */
  async getHostAnalytics(days: number = 7): Promise<{
    view_trend: { date: string; count: number }[];
    like_trend: { date: string; count: number }[];
    comment_trend: { date: string; count: number }[];
    registration_trend: { date: string; count: number }[];
  }> {
    return await api.get(`/events/host-analytics?days=${days}`);
  },
};

export default eventService;
export { mapEventResponse, mapEventToRequest };
