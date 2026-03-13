import { ReactNode } from "react";

export interface Feature {
  icon: ReactNode;
  title: string;
  description: string;
}

export interface Metric {
  value: number;
  suffix: string;
  label: string;
}

export interface Testimonial {
  id: number;
  name: string;
  role: string;
  image: string;
  quote: string;
}

export interface TicketTier {
  price: string;
  currency: '$' | 'sum';
}

export interface EventItem {
  id: number | string; // Support both number and UUID string from backend
  title: string;
  description?: string;
  date: string;
  startTime?: string;
  registrationDeadlineDate?: string; // Registration deadline date (YYYY-MM-DD), time is always 23:59
  image: string;
  category: string;
  location?: 'Online' | 'Offline';
  locationDetails?: string;
  latitude?: number | null; // For map coordinates
  longitude?: number | null; // For map coordinates
  meetingLink?: string; // For online events
  price?: string | 'FREE';
  duration?: string;
  durationMinutes?: number; // Duration in minutes for backend
  tags?: string[];
  participants?: number;
  views?: number;
  likes?: number;
  comments?: number;
  wishlisted?: number;
  createdAt?: string;
  endDate?: string;
  creatorId?: number | string; // Support both number and UUID string from backend
  creatorName?: string;
  creatorEmail?: string;
  creatorUsername?: string;
  creatorAvatar?: string | null;
  vipGuests?: string[];
  isLiked?: boolean;
  isWishlisted?: boolean;
  isAttending?: boolean;
  registrationStatus?: 'registered' | 'pending' | null;

  // Prize Pool
  prizePoolType?: 'free' | 'paid';
  prizePoolAmount?: string;
  prizePoolCurrency?: '$' | 'sum';

  // Entry Fee / Tickets
  entryType?: 'free' | 'paid';
  ticketPricing?: 'fixed' | 'tiered';
  entryPrice?: string;
  entryCurrency?: '$' | 'sum';
  ticketTiers?: {
    standard?: TicketTier;
    premium?: TicketTier;
    vip?: TicketTier;
  };

  // Prizes for 1st, 2nd, 3rd places
  prizes?: {
    first?: { amount: string; currency: '$' | 'sum' };
    second?: { amount: string; currency: '$' | 'sum' };
    third?: { amount: string; currency: '$' | 'sum' };
  };
  hasCertificate?: boolean;

  // Visibility
  isPublic?: boolean;  // true = public event, false = private (university only)
  universityId?: string;  // UUID of associated university (for private events)

  // Registration approval
  requiresApproval?: boolean;  // true = manual approval needed, false = auto-approve

  // Competition
  isCompetition?: boolean;
  badgeCriteria?: Record<string, { badge_name: string; badge_description?: string; weight: number }>;
  courseId?: string;
}

export interface User {
  id: number | string; // Support both number and UUID string from backend
  name: string;
  firstName?: string;
  lastName?: string;
  username: string;
  email: string;
  avatar?: string;
  profile_picture?: string; // Alias for avatar to match backend/frontend inconsistencies
  bio?: string;
  role?: string;
  company?: string;
  location?: string;
  website?: string;
  interests?: string[];
  eventsAttendedCount?: number;
  createdAt?: string;

  // Blocking and connection status (set when viewing other profiles)
  is_blocked?: boolean;  // Whether current user has blocked this user
  is_connected?: boolean;  // Whether users are connected

  // User type: 'user' for regular users, 'host' for event organizers, 'student', 'unihost', 'uni_admin', 'professor', 'admin', 'superadmin'
  user_type?: 'user' | 'host' | 'student' | 'unihost' | 'uni_admin' | 'professor' | 'recruiter' | 'admin' | 'superadmin';

  // Verification status: 'pending', 'verified', 'rejected'
  verification_status?: 'pending' | 'verified' | 'rejected';

  // Host-specific fields (only used when user_type='host')
  company_name?: string;
  company_logo?: string;
  company_description?: string;

  // Student-specific fields
  year_of_study?: string;  // Freshman, Sophomore, Junior, Senior, Graduate
  gpa?: string;
  major?: string;  // Student's major/field of study
  university?: string; // University name
  university_name?: string;  // University name (from university relationship)
  university_id?: string;  // University UUID
  student_id?: string;

  // Professional fields
  position?: string;
  experience_years?: number;

  // Extended profile fields (stored in profile_data)
  skills?: string[];
  career_goals?: string;
  work_experience?: WorkExperience[];

  // Student affiliation request fields
  university_email?: string;
  affiliation_requested_at?: string;

  // Username/Email change cooldown timestamps
  username_changed_at?: string;
  email_changed_at?: string;
}

export interface WorkExperience {
  id?: string;
  company: string;
  position: string;
  start_date: string;
  end_date?: string;
  is_current?: boolean;
}

export interface Comment {
  id: number | string; // Support both number and UUID string from backend
  userId: number | string; // Support both number and UUID string from backend
  userName: string;
  userAvatar?: string;
  eventId: number | string; // Support both number and UUID string from backend
  content: string;
  createdAt: string;
  isFeedback?: boolean;
}

export interface ConnectionRequest {
  id: number | string;
  fromUserId: number | string;
  fromUser: User;
  toUserId: number | string;
  toUser: User;
  status: 'pending' | 'accepted' | 'rejected';
  createdAt: string;
}

export interface Connection {
  id: number;
  otherId: number | string;
  user: User;
  connectedAt: string;
}

export interface Notification {
  id: number | string;
  type: 'new_event' | 'connection_request' | 'connection_accepted' | 'event_reminder' | 'event_registration' | 'event_like' | 'event_comment' | 'feedback_request' | 'new_comment' | 'event_milestone_likes' | 'event_milestone_registrations' | 'registration_approved' | 'registration_rejected' | 'registration_pending' | 'report_received' | 'new_report' | 'contact_message' | 'host_approved' | 'host_rejected' | 'student_verified';
  title: string;
  message: string;
  relatedId?: number | string;
  relatedUserId?: number | string;
  relatedUser?: User;
  relatedEvent?: Partial<EventItem>;
  isRead: boolean;
  createdAt: string;
}

export interface Attendee {
  id: number;
  user: User;
  eventId: number;
  registeredAt: string;
  connectionStatus?: 'none' | 'pending' | 'connected';
}

// Question types for registration
export type QuestionType = 'short_text' | 'long_text' | 'multiple_choice' | 'multiple_select';

export interface EventQuestion {
  id: string;
  event_id: string;
  question_text: string;
  question_type: QuestionType;
  options?: string[];
  is_required: boolean;
  order: number;
  created_at?: string;
}

export interface QuestionResponse {
  question_id: string;
  text_response?: string;
  selected_options?: string[];
}

export interface RegistrationWithResponses {
  registration_id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  registered_at: string;
  responses: {
    id: string;
    question_id: string;
    question: EventQuestion;
    text_response?: string;
    selected_options?: string[];
    created_at: string;
  }[];
}

export type PageType =
  | 'home'
  | 'allevents'
  | 'organizerevents'
  | 'jobs'
  | 'login'
  | 'signup'
  | 'forgot-password'
  | 'reset-password'
  | 'eventdetail'
  | 'myevents'
  | 'mytickets'
  | 'ticketverify'
  | 'notifications'
  | 'connections'
  | 'createevent'
  | 'createselection'
  | 'editevent'
  | 'profile'
  | 'userprofile'
  | 'searchpeople'
  | 'dashboard'
  | 'allhostevents'
  | 'eventstats'
  | 'contactus'
  | 'aboutus'
  | 'admin'
  | 'admindashboard'
  | 'uniadmindashboard'
  | 'superadmindashboard'
  | 'professordashboard'
  | 'speakerdashboard'
  | 'recruiterdashboard'
  | 'myprofile'
  | 'achievements'
  | 'myuniversity'
  | 'settings'
  | 'notificationpreferences'
  | 'terms'
  | 'jobs'
  | 'myjobs'
  | 'student_affiliation'
  | 'devices';

// Ticket types
export interface Ticket {
  registration_id: string;
  event_id: string;
  event_title: string;
  event_date: string;
  event_location: string;
  event_duration_minutes?: number;
  ticket_type?: string;
  registered_at: string;
  is_attended: boolean;
  attended_at?: string;
  qr_code?: string;
  attendee_name?: string;
  attendee_email?: string;
}

export interface TicketVerification {
  valid: boolean;
  message: string;
  registration_id: string;
  event_id: string;
  event_title: string;
  event_date: string;
  event_location: string;
  attendee_name: string;
  attendee_email: string;
  ticket_type?: string;
  is_attended: boolean;
  attended_at?: string;
  can_check_in: boolean;
}
