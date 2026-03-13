import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar,
  Clock,
  MapPin,
  Trophy,
  Users,
  Tag,
  ArrowLeft,
  ArrowRight,
  Upload,
  X,
  Plus,
  Loader2,
  ClipboardList,
  Check,
  Ticket,
  DollarSign,
  ChevronDown,
  Award,
  Medal,
  AlertCircle,
  Globe,
  Lock,
  CalendarClock,
  Search,
  UserCircle,
  ListOrdered,
  Trash2,
  GripVertical,
} from 'lucide-react';
import { Button } from '../../UI/Button';
import { MapPicker } from '../../UI/MapPicker';
import { QuestionBuilder } from '../../UI/QuestionBuilder';
import { CustomDatePicker } from '../../UI/CustomDatePicker';
import { CustomTimePicker } from '../../UI/CustomTimePicker';
import { CustomCategoryPicker } from '../../UI/CustomCategoryPicker';
import { CustomTagPicker } from '../../UI/CustomTagPicker';
import { MarkdownEditor } from '../../UI/MarkdownEditor';
import { EventItem, PageType, QuestionType, User } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import eventService from '../../../services/eventService';
import tagService, { Tag as TagType } from '../../../services/tagService';
import userService from '../../../services/userService';
import { getAvatarUrl } from '../../../services/avatarService';
import { getServerTime, ServerTime } from '../../../services/timeService';

interface QuestionData {
  id: string;
  question_text: string;
  question_type: QuestionType;
  options: string[];
  is_required: boolean;
  order: number;
}

interface CreateEventProps {
  onNavigate: (page: PageType, data?: any) => void;
  editEvent?: EventItem;
}

interface TicketTier {
  price: string;
}

interface SpecialGuest {
  id?: string | number; // User ID if registered user
  name: string;
  avatar?: string;
  source?: 'guest' | 'speaker'; // Track where the guest was added from
}

interface AgendaItem {
  id: string; // Temporary client-side ID
  title: string;
  description?: string;
  start_time: string; // HH:MM format
  end_time?: string; // HH:MM format
  speaker_name?: string;
  order: number;
}

interface FormData {
  title: string;
  description: string;
  date: string;
  startTime: string;
  registrationDeadlineDate: string;
  durationDays: string;
  durationHours: string;
  durationMinutes: string;
  location: 'Online' | 'Offline';
  locationDetails: string;
  latitude: number | null;
  longitude: number | null;
  // Global currency for step 4
  currency: '$' | 'sum';
  // Prize pool
  prizePoolType: 'free' | 'paid';
  prizePoolAmount: string;
  // Prize places (optional)
  hasFirstPlace: boolean;
  hasSecondPlace: boolean;
  hasThirdPlace: boolean;
  prizeFirst: string;
  prizeSecond: string;
  prizeThird: string;
  hasCertificate: boolean;
  // Entry fee
  entryType: 'free' | 'paid';
  ticketPricing: 'fixed' | 'tiered';
  entryPrice: string;
  tickets: {
    standard: TicketTier;
    premium: TicketTier;
    vip: TicketTier;
  };
  category: string;
  specialGuests: SpecialGuest[];
  coverImage: string;
  tags: string[];
  // Visibility (only for unihost)
  isPublic: boolean;
  // Registration approval
  requiresApproval: boolean;
  // Competition event
  isCompetition: boolean;
  // Event agenda/schedule
  agendaItems: AgendaItem[];
}

interface FormErrors {
  title?: string;
  description?: string;
  coverImage?: string;
  date?: string;
  startTime?: string;
  registrationDeadlineDate?: string;
  duration?: string;
  location?: string;
  locationDetails?: string;
  category?: string;
  tags?: string;
  prizePool?: string;
  entryFee?: string;
}

const TOTAL_STEPS = 4;

const CATEGORIES = ['TECHNOLOGY', 'BUSINESS', 'GAMING', 'INNOVATION', 'SPORTS', 'ART', 'OTHER'];

// Default tags if API fails
const DEFAULT_TAGS = [
  'Networking', 'Workshop', 'Conference', 'Seminar', 'Hackathon',
  'Competition', 'Meetup', 'Webinar', 'Exhibition', 'Tournament',
  'Career', 'Learning', 'Social', 'Virtual', 'Hybrid'
];

// Session storage key for form persistence
const FORM_STORAGE_KEY = 'createEvent_formData';
const STEP_STORAGE_KEY = 'createEvent_currentStep';
const QUESTIONS_STORAGE_KEY = 'createEvent_questions';

export const CreateEvent: React.FC<CreateEventProps> = ({ onNavigate, editEvent }) => {
  const { addCreatedEvent, user, isHost, isPendingHost } = useAuth();
  const isEditMode = !!editEvent;

  // Helper to parse duration from minutes
  const parseDuration = (durationMinutes?: number) => {
    if (!durationMinutes) return { days: '0', hours: '2', minutes: '0' };
    const days = Math.floor(durationMinutes / (24 * 60));
    const remainingAfterDays = durationMinutes % (24 * 60);
    const hours = Math.floor(remainingAfterDays / 60);
    const minutes = remainingAfterDays % 60;
    return { days: days.toString(), hours: hours.toString(), minutes: minutes.toString() };
  };

  const initialDuration = editEvent ? parseDuration(editEvent.durationMinutes) : { days: '0', hours: '2', minutes: '0' };

  // Helper to get initial form data (from sessionStorage or defaults)
  const getInitialFormData = (): FormData => {
    // Don't restore from session if in edit mode
    if (editEvent) {
      return {
        title: editEvent.title || '',
        description: editEvent.description || '',
        date: editEvent.date || '',
        startTime: editEvent.startTime || '',
        registrationDeadlineDate: editEvent.registrationDeadlineDate || '',
        durationDays: initialDuration.days,
        durationHours: initialDuration.hours,
        durationMinutes: initialDuration.minutes,
        location: editEvent.location || 'Offline',
        locationDetails: editEvent.locationDetails || '',
        latitude: editEvent.latitude || null,
        longitude: editEvent.longitude || null,
        currency: editEvent.entryCurrency || 'sum',
        prizePoolType: editEvent.prizePoolType || 'free',
        prizePoolAmount: editEvent.prizePoolAmount || '',
        hasFirstPlace: !!(editEvent.prizes?.first?.amount),
        hasSecondPlace: !!(editEvent.prizes?.second?.amount),
        hasThirdPlace: !!(editEvent.prizes?.third?.amount),
        prizeFirst: editEvent.prizes?.first?.amount || '',
        prizeSecond: editEvent.prizes?.second?.amount || '',
        prizeThird: editEvent.prizes?.third?.amount || '',
        hasCertificate: editEvent.hasCertificate || false,
        entryType: editEvent.entryType || 'free',
        ticketPricing: editEvent.ticketPricing || 'fixed',
        entryPrice: editEvent.entryPrice || '',
        tickets: {
          standard: { price: editEvent.ticketTiers?.standard?.price || '' },
          premium: { price: editEvent.ticketTiers?.premium?.price || '' },
          vip: { price: editEvent.ticketTiers?.vip?.price || '' },
        },
        category: editEvent.category || 'TECHNOLOGY',
        specialGuests: (editEvent.vipGuests || []).map(name => ({ name })),
        coverImage: editEvent.image || '',
        tags: editEvent.tags || [],
        isPublic: editEvent.isPublic !== false,
        requiresApproval: editEvent.requiresApproval || false,
        isCompetition: editEvent.isCompetition || false,
        agendaItems: [], // Agenda items are loaded separately in edit mode
      };
    }

    // Try to restore from sessionStorage
    try {
      const savedData = sessionStorage.getItem(FORM_STORAGE_KEY);
      if (savedData) {
        const parsed = JSON.parse(savedData);
        return parsed;
      }
    } catch (e) {
      console.error('[CreateEvent] Failed to restore form data:', e);
    }

    // Return defaults
    return {
      title: '',
      description: '',
      date: '',
      startTime: '',
      registrationDeadlineDate: '',
      durationDays: '0',
      durationHours: '2',
      durationMinutes: '0',
      location: 'Offline',
      locationDetails: '',
      latitude: null,
      longitude: null,
      currency: 'sum',
      prizePoolType: 'free',
      prizePoolAmount: '',
      hasFirstPlace: false,
      hasSecondPlace: false,
      hasThirdPlace: false,
      prizeFirst: '',
      prizeSecond: '',
      prizeThird: '',
      hasCertificate: false,
      entryType: 'free',
      ticketPricing: 'fixed',
      entryPrice: '',
      tickets: {
        standard: { price: '' },
        premium: { price: '' },
        vip: { price: '' },
      },
      category: 'TECHNOLOGY',
      specialGuests: [],
      coverImage: '',
      tags: [],
      isPublic: true,
      requiresApproval: false,
      isCompetition: false,
      agendaItems: [],
    };
  };

  // Helper to get initial step (from sessionStorage or 1)
  const getInitialStep = (): number => {
    if (editEvent) return 1;
    try {
      const savedStep = sessionStorage.getItem(STEP_STORAGE_KEY);
      if (savedStep) {
        const step = parseInt(savedStep, 10);
        if (step >= 1 && step <= TOTAL_STEPS) return step;
      }
    } catch (e) {
      console.error('[CreateEvent] Failed to restore step:', e);
    }
    return 1;
  };

  const [formData, setFormData] = useState<FormData>(getInitialFormData);

  const [errors, setErrors] = useState<FormErrors>({});
  const [newGuest, setNewGuest] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isSubmittingRef = useRef(false);
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [currentStep, setCurrentStep] = useState(getInitialStep);

  // Guest search state
  const [searchedUsers, setSearchedUsers] = useState<User[]>([]);
  const [isSearchingUsers, setIsSearchingUsers] = useState(false);
  const [showGuestDropdown, setShowGuestDropdown] = useState(false);

  // Speakers from API
  const [availableSpeakers, setAvailableSpeakers] = useState<any[]>([]);
  const [showSpeakersDropdown, setShowSpeakersDropdown] = useState(false);
  const [isLoadingSpeakers, setIsLoadingSpeakers] = useState(false);
  const [speakerSearch, setSpeakerSearch] = useState('');
  const guestSearchRef = useRef<HTMLDivElement>(null);


  // Registration questions state
  const [askQuestions, setAskQuestions] = useState(false);
  const [questions, setQuestions] = useState<QuestionData[]>([]);

  // Tags from backend
  const [availableTags, setAvailableTags] = useState<string[]>(DEFAULT_TAGS);
  const [isLoadingTags, setIsLoadingTags] = useState(true);

  // Currency dropdown state
  const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);
  const currencyDropdownRef = useRef<HTMLDivElement>(null);

  // Save form data to sessionStorage when it changes (only for create mode)
  useEffect(() => {
    if (!isEditMode) {
      try {
        sessionStorage.setItem(FORM_STORAGE_KEY, JSON.stringify(formData));
      } catch (e) {
        console.error('[CreateEvent] Failed to save form data:', e);
      }
    }
  }, [formData, isEditMode]);

  // Save current step to sessionStorage (only for create mode)
  useEffect(() => {
    if (!isEditMode) {
      try {
        sessionStorage.setItem(STEP_STORAGE_KEY, currentStep.toString());
      } catch (e) {
        console.error('[CreateEvent] Failed to save step:', e);
      }
    }
  }, [currentStep, isEditMode]);

  // Save questions to sessionStorage (only for create mode)
  useEffect(() => {
    if (!isEditMode && questions.length > 0) {
      try {
        sessionStorage.setItem(QUESTIONS_STORAGE_KEY, JSON.stringify({ askQuestions, questions }));
      } catch (e) {
        console.error('[CreateEvent] Failed to save questions:', e);
      }
    }
  }, [questions, askQuestions, isEditMode]);

  // Restore questions from sessionStorage on mount
  useEffect(() => {
    if (!isEditMode) {
      try {
        const savedQuestions = sessionStorage.getItem(QUESTIONS_STORAGE_KEY);
        if (savedQuestions) {
          const parsed = JSON.parse(savedQuestions);
          setAskQuestions(parsed.askQuestions || false);
          setQuestions(parsed.questions || []);
        }
      } catch (e) {
        console.error('[CreateEvent] Failed to restore questions:', e);
      }
    }
  }, [isEditMode]);

  // Helper to clear session storage
  const clearFormStorage = () => {
    try {
      sessionStorage.removeItem(FORM_STORAGE_KEY);
      sessionStorage.removeItem(STEP_STORAGE_KEY);
      sessionStorage.removeItem(QUESTIONS_STORAGE_KEY);
    } catch (e) {
      console.error('[CreateEvent] Failed to clear session storage:', e);
    }
  };

  // Server time for validation (Tashkent timezone)
  const [serverTime, setServerTime] = useState<{ date: string; time: string } | null>(null);

  // Fetch server time on mount and periodically refresh
  useEffect(() => {
    const fetchServerTime = async () => {
      try {
        const time = await getServerTime();
        setServerTime({ date: time.date, time: time.time });
      } catch (error) {
        console.error('[CreateEvent] Failed to fetch server time:', error);
      }
    };
    fetchServerTime();
    // Refresh every minute
    const interval = setInterval(fetchServerTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Fetch available speakers
  useEffect(() => {
    const fetchSpeakers = async () => {
      setIsLoadingSpeakers(true);
      try {
        const speakers = await eventService.getSpeakers();
        setAvailableSpeakers(speakers);
      } catch (error) {
        console.error('[CreateEvent] Failed to fetch speakers:', error);
      } finally {
        setIsLoadingSpeakers(false);
      }
    };
    fetchSpeakers();
  }, []);

  // Close currency dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (currencyDropdownRef.current && !currencyDropdownRef.current.contains(e.target as Node)) {
        setShowCurrencyDropdown(false);
      }
      if (guestSearchRef.current && !guestSearchRef.current.contains(e.target as Node)) {
        setShowGuestDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Search users when guest input changes
  useEffect(() => {
    const searchUsers = async () => {
      if (newGuest.trim().length < 2) {
        setSearchedUsers([]);
        setShowGuestDropdown(false);
        return;
      }

      setIsSearchingUsers(true);
      try {
        const users = await userService.searchUsers(newGuest.trim());
        // Filter out users already added as guests and admins
        const filteredUsers = users.filter(
          user => !formData.specialGuests.some(g => g.id === user.id)
            && !['admin', 'superadmin', 'uni_admin'].includes(user.user_type || '')
        );
        setSearchedUsers(filteredUsers.slice(0, 5)); // Limit to 5 results
        setShowGuestDropdown(filteredUsers.length > 0);
      } catch (error) {
        console.error('[CreateEvent] Failed to search users:', error);
        setSearchedUsers([]);
      } finally {
        setIsSearchingUsers(false);
      }
    };

    const debounceTimer = setTimeout(searchUsers, 300);
    return () => clearTimeout(debounceTimer);
  }, [newGuest, formData.specialGuests]);

  // Fetch tags from backend on mount
  useEffect(() => {
    const fetchTags = async () => {
      try {
        setIsLoadingTags(true);
        const tags = await tagService.getTags({ limit: 200, sort_by: 'name' });
        if (tags && tags.length > 0) {
          // Extract tag names and merge with defaults to ensure we have fallback
          const tagNames = tags.map(t => t.name);
          setAvailableTags(tagNames);
        }
      } catch (error) {
        console.error('[CreateEvent] Failed to fetch tags:', error);
        // Keep DEFAULT_TAGS as fallback
      } finally {
        setIsLoadingTags(false);
      }
    };
    fetchTags();
  }, []);

  // Load agenda items in edit mode
  useEffect(() => {
    if (isEditMode && editEvent?.id) {
      const loadAgenda = async () => {
        try {
          const result = await eventService.getEventAgenda(editEvent.id);
          if (result.items && result.items.length > 0) {
            const mapped: AgendaItem[] = result.items.map((item: any, idx: number) => ({
              id: item.id?.toString() || `agenda-${idx}`,
              title: item.title || '',
              description: item.description || '',
              start_time: item.start_time ? new Date(item.start_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : '',
              end_time: item.end_time ? new Date(item.end_time).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false }) : '',
              speaker_name: item.speaker_name || '',
              order: item.order ?? idx,
            }));
            setFormData(prev => ({ ...prev, agendaItems: mapped }));
          }
        } catch (error) {
          console.error('[CreateEvent] Failed to load agenda items:', error);
        }
      };
      loadAgenda();
    }
  }, [isEditMode, editEvent?.id]);

  // Load registration questions in edit mode
  useEffect(() => {
    if (isEditMode && editEvent?.id) {
      const loadQuestions = async () => {
        try {
          const existingQuestions = await eventService.getEventQuestions(editEvent.id);
          if (existingQuestions && existingQuestions.length > 0) {
            const mapped: QuestionData[] = existingQuestions.map((q: any, idx: number) => ({
              id: q.id?.toString() || `q-${idx}`,
              question_text: q.question_text || '',
              question_type: q.question_type || 'short_text',
              options: q.options || [],
              is_required: q.is_required ?? false,
              order: q.order ?? idx,
            }));
            setAskQuestions(true);
            setQuestions(mapped);
          }
        } catch (error) {
          console.error('[CreateEvent] Failed to load questions:', error);
        }
      };
      loadQuestions();
    }
  }, [isEditMode, editEvent?.id]);

  // File input ref
  const coverImageInputRef = useRef<HTMLInputElement>(null);

  // Helper to get full image URL for preview
  const getImagePreviewUrl = (imagePath: string): string => {
    if (!imagePath) return '';
    if (imagePath.startsWith('http://') || imagePath.startsWith('https://')) {
      return imagePath;
    }
    // For local uploads, construct full URL
    const baseUrl = import.meta.env.VITE_API_BASE_URL?.replace('/api', '') || 'http://localhost:8000';
    return `${baseUrl}${imagePath}`;
  };

  // Format number with spaces for sum currency (e.g., 1200000 -> 1 200 000)
  const formatSumAmount = (value: string): string => {
    const numericValue = value.replace(/\D/g, '');
    return numericValue.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  };

  // Parse formatted sum amount back to plain number
  const parseSumAmount = (value: string): string => {
    return value.replace(/\s/g, '');
  };

  // Handle price input with formatting based on global currency
  const handlePriceChange = (field: keyof FormData, value: string) => {
    if (formData.currency === 'sum') {
      const cleanValue = parseSumAmount(value);
      if (/^\d*$/.test(cleanValue)) {
        handleInputChange(field, cleanValue);
      }
    } else {
      // For $ - allow digits, dots, and commas
      if (/^[\d.,]*$/.test(value)) {
        handleInputChange(field, value);
      }
    }
  };

  // Format price display based on global currency
  const formatPrice = (value: string): string => {
    if (formData.currency === 'sum') {
      return formatSumAmount(value);
    }
    return value;
  };

  // Step-based validation
  const validateStep = (step: number): boolean => {
    const newErrors: FormErrors = {};

    if (step === 1) {
      if (!formData.title.trim()) {
        newErrors.title = 'Title is required';
      } else if (formData.title.length > 100) {
        newErrors.title = 'Title must be 100 characters or less';
      }

      if (!formData.description.trim()) {
        newErrors.description = 'Description is required';
      } else if (formData.description.length < 20) {
        newErrors.description = 'Description must be at least 20 characters';
      }

      if (!formData.coverImage) {
        newErrors.coverImage = 'Cover image is required';
      }
    }

    if (step === 2) {
      if (!formData.date) {
        newErrors.date = 'Start date is required';
      } else {
        const selectedDate = new Date(formData.date + 'T00:00:00');
        const today = new Date();
        const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        if (selectedDate < todayDateOnly) {
          newErrors.date = 'Date cannot be in the past';
        } else if (selectedDate.getTime() === todayDateOnly.getTime() && formData.startTime) {
          const [hours, minutes] = formData.startTime.split(':').map(Number);
          const eventDateTime = new Date(selectedDate);
          eventDateTime.setHours(hours, minutes, 0, 0);
          if (eventDateTime <= today) {
            newErrors.startTime = 'Start time must be in the future';
          }
        }
      }

      if (!formData.startTime) {
        newErrors.startTime = 'Start time is required';
      }

      // Registration deadline validation
      if (!formData.registrationDeadlineDate) {
        newErrors.registrationDeadlineDate = 'Registration deadline is required';
      } else {
        const deadlineDate = new Date(formData.registrationDeadlineDate + 'T00:00:00');
        const today = new Date();
        const todayDateOnly = new Date(today.getFullYear(), today.getMonth(), today.getDate());

        if (deadlineDate < todayDateOnly) {
          newErrors.registrationDeadlineDate = 'Registration deadline cannot be in the past';
        } else if (formData.date) {
          // Must be at least 1 day before event start
          const maxDeadline = new Date(formData.date + 'T00:00:00');
          maxDeadline.setDate(maxDeadline.getDate() - 1);
          if (deadlineDate > maxDeadline) {
            newErrors.registrationDeadlineDate = 'Registration deadline must be at least 1 day before the event';
          }
        }
      }

      const totalDuration =
        (parseInt(formData.durationDays) || 0) * 24 * 60 +
        (parseInt(formData.durationHours) || 0) * 60 +
        (parseInt(formData.durationMinutes) || 0);
      if (totalDuration === 0) {
        newErrors.duration = 'Duration is required';
      }
      if (!formData.location) {
        newErrors.location = 'Event format is required';
      }
      if (formData.location === 'Offline' && !formData.locationDetails.trim()) {
        newErrors.locationDetails = 'Address is required';
      }
      if (formData.location === 'Online') {
        if (!formData.locationDetails.trim()) {
          newErrors.locationDetails = 'Meeting link is required';
        } else {
          // Validate URL format
          const urlPattern = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/i;
          if (!urlPattern.test(formData.locationDetails.trim())) {
            newErrors.locationDetails = 'Please enter a valid URL (e.g., https://zoom.us/j/123456)';
          }
        }
      }
    }

    if (step === 3) {
      // Category validation
      if (!formData.category) {
        newErrors.category = 'Category is required';
      }
      // Tags are optional - no validation needed

      // Prize pool validation
      if (!formData.prizePoolType) {
        newErrors.prizePool = 'Prize pool type is required';
      }
      if (formData.prizePoolType === 'paid' && !formData.prizePoolAmount.trim()) {
        newErrors.prizePool = 'Prize amount is required';
      }
      // Entry fee validation
      if (!formData.entryType) {
        newErrors.entryFee = 'Entry type is required';
      }
      if (formData.entryType === 'paid') {
        if (formData.ticketPricing === 'fixed' && !formData.entryPrice.trim()) {
          newErrors.entryFee = 'Entry price is required';
        }
        if (formData.ticketPricing === 'tiered') {
          if (!formData.tickets.standard.price.trim() || !formData.tickets.premium.price.trim() || !formData.tickets.vip.price.trim()) {
            newErrors.entryFee = 'All ticket prices are required';
          }
        }
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const isStepValid = (step: number): boolean => {
    if (step === 1) {
      return !!(
        formData.title.trim() &&
        formData.title.length <= 100 &&
        formData.description.trim() &&
        formData.description.length >= 20 &&
        formData.coverImage
      );
    }
    if (step === 2) {
      if (!formData.location || !formData.locationDetails.trim()) return false;
      if (formData.location === 'Online') {
        const urlPattern = /^(https?:\/\/)?([\w-]+\.)+[\w-]+(\/[\w-./?%&=]*)?$/i;
        return urlPattern.test(formData.locationDetails.trim());
      }
      return true;
    }
    if (step === 3) {
      // Category validation (tags are optional)
      if (!formData.category) return false;

      // Prize pool validation
      if (!formData.prizePoolType) return false;
      if (formData.prizePoolType === 'paid' && !formData.prizePoolAmount.trim()) return false;

      // Entry fee validation
      if (!formData.entryType) return false;
      if (formData.entryType === 'paid') {
        if (formData.ticketPricing === 'fixed' && !formData.entryPrice.trim()) return false;
        if (formData.ticketPricing === 'tiered') {
          if (!formData.tickets.standard.price.trim() || !formData.tickets.premium.price.trim() || !formData.tickets.vip.price.trim()) {
            return false;
          }
        }
      }
      return true;
    }
    return true;
  };

  const handleNextStep = (e?: React.MouseEvent) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (validateStep(currentStep)) {
      setCurrentStep(prev => Math.min(prev + 1, TOTAL_STEPS));
    }
  };

  const handlePrevStep = () => {
    setCurrentStep(prev => Math.max(prev - 1, 1));
  };

  const getDurationString = (): string => {
    const days = parseInt(formData.durationDays) || 0;
    const hours = parseInt(formData.durationHours) || 0;
    const minutes = parseInt(formData.durationMinutes) || 0;

    const parts: string[] = [];
    if (days > 0) parts.push(`${days}d`);
    if (hours > 0) parts.push(`${hours}h`);
    if (minutes > 0) parts.push(`${minutes}m`);

    return parts.length > 0 ? parts.join(' ') : '2h';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Prevent duplicate submissions via ref (state updates are async)
    if (isSubmittingRef.current) return;

    // Only allow submission from the final step
    if (currentStep !== TOTAL_STEPS) {
      console.log('[CreateEvent] Submission blocked - not on final step');
      return;
    }

    // Validate all steps before submitting
    for (let step = 1; step <= TOTAL_STEPS; step++) {
      if (!validateStep(step)) {
        setCurrentStep(step);
        return;
      }
    }

    isSubmittingRef.current = true;
    setIsSubmitting(true);

    try {
      // Save any new custom tags to backend
      const newTags = formData.tags.filter(tag => !availableTags.includes(tag));
      if (newTags.length > 0) {
        try {
          console.log('[CreateEvent] Saving new tags to backend:', newTags);
          await tagService.createTagsBulk(newTags);
          // Update local available tags state
          setAvailableTags(prev => [...prev, ...newTags]);
        } catch (tagError) {
          console.error('[CreateEvent] Failed to save new tags (continuing anyway):', tagError);
          // Don't block event creation if tag saving fails
        }
      }

      // Prepare event data for backend
      const imageToUse = formData.coverImage || undefined;

      // Calculate duration in minutes for backend
      const durationMinutes =
        (parseInt(formData.durationDays) || 0) * 24 * 60 +
        (parseInt(formData.durationHours) || 0) * 60 +
        (parseInt(formData.durationMinutes) || 0);

      // Build registration deadline - set to 23:59:59 on the selected date
      const registrationDeadline = `${formData.registrationDeadlineDate}T23:59:59`;

      const eventData = {
        title: formData.title,
        description: formData.description,
        date: formData.date,
        startTime: formData.startTime,
        registrationDeadline,
        duration: getDurationString(),
        durationMinutes: durationMinutes || 120, // Default 2 hours
        location: formData.location,
        locationDetails: formData.locationDetails,
        // For online events, use locationDetails as meeting link
        meetingLink: formData.location === 'Online' ? formData.locationDetails : undefined,
        latitude: formData.latitude,
        longitude: formData.longitude,
        // Prize Pool (use global currency)
        prizePoolType: formData.prizePoolType,
        prizePoolAmount: formData.prizePoolAmount,
        prizePoolCurrency: formData.currency,
        // Prizes for 1st, 2nd, 3rd places
        prizes: {
          first: formData.hasFirstPlace ? { amount: formData.prizeFirst, currency: formData.currency } : undefined,
          second: formData.hasSecondPlace ? { amount: formData.prizeSecond, currency: formData.currency } : undefined,
          third: formData.hasThirdPlace ? { amount: formData.prizeThird, currency: formData.currency } : undefined,
        },
        hasCertificate: formData.hasCertificate,
        // Entry Fee / Tickets (use global currency)
        entryType: formData.entryType,
        ticketPricing: formData.ticketPricing,
        entryPrice: formData.entryPrice,
        entryCurrency: formData.currency,
        tickets: {
          standard: { price: formData.tickets.standard.price, currency: formData.currency },
          premium: { price: formData.tickets.premium.price, currency: formData.currency },
          vip: { price: formData.tickets.vip.price, currency: formData.currency },
        },
        // Other fields
        category: formData.category,
        vipGuests: formData.specialGuests.filter(g => g.source !== 'speaker').map(g => g.name),
        image: imageToUse,
        tags: formData.tags.map(t => `#${t}`),
        // Visibility (only unihost can create private events)
        isPublic: formData.isPublic,
        // Registration approval
        requiresApproval: formData.requiresApproval,
        // Competition event
        isCompetition: formData.isCompetition,
      };



      // Call backend API to create or update event
      let resultEvent;
      if (isEditMode && editEvent) {
        resultEvent = await eventService.updateEvent(editEvent.id, eventData);
        console.log('[CreateEvent] Event updated successfully:', resultEvent);
      } else {
        resultEvent = await eventService.createEvent(eventData);
        console.log('[CreateEvent] Event created successfully:', resultEvent);
      }
      const createdEvent = resultEvent;

      // Handle questions: delete old ones in edit mode, then add new ones
      if (isEditMode && editEvent) {
        // Delete existing questions first
        try {
          const existingQuestions = await eventService.getEventQuestions(createdEvent.id);
          for (const q of existingQuestions) {
            await eventService.deleteQuestion(createdEvent.id, q.id);
          }
        } catch (err) {
          console.error('[CreateEvent] Failed to delete old questions:', err);
        }
      }
      if (askQuestions && questions.length > 0) {
        console.log('[CreateEvent] Adding questions...');
        for (const question of questions) {
          if (question.question_text.trim()) {
            await eventService.addQuestion(createdEvent.id, {
              question_text: question.question_text,
              question_type: question.question_type,
              options: question.options.filter(o => o.trim() !== ''),
              is_required: question.is_required,
              order: question.order,
            });
          }
        }
        console.log('[CreateEvent] Questions added successfully');
      }

      // Add agenda items if any
      if (formData.agendaItems.length > 0) {
        console.log('[CreateEvent] Adding agenda items...');
        // Combine event date with agenda times to create full datetime strings
        const eventDate = formData.date; // YYYY-MM-DD format
        for (const item of formData.agendaItems) {
          // Convert HH:MM to full ISO datetime using event date
          const startDateTime = `${eventDate}T${item.start_time}:00`;
          const endDateTime = item.end_time ? `${eventDate}T${item.end_time}:00` : undefined;

          await eventService.createAgendaItem(createdEvent.id, {
            title: item.title,
            description: item.description,
            start_time: startDateTime,
            end_time: endDateTime,
            speaker_name: item.speaker_name,
            order: item.order,
          });
        }
        console.log('[CreateEvent] Agenda items added successfully');
      }

      // Add speakers selected from speakers dropdown
      const speakerGuests = formData.specialGuests.filter(g => g.source === 'speaker' && g.id);
      if (speakerGuests.length > 0) {
        console.log('[CreateEvent] Adding speakers...');
        for (const speaker of speakerGuests) {
          try {
            await eventService.addSpeakerToEvent(createdEvent.id, String(speaker.id));
          } catch (err) {
            console.error('[CreateEvent] Failed to add speaker:', speaker.name, err);
          }
        }
        console.log('[CreateEvent] Speakers added successfully');
      }

      // Add to AuthContext
      addCreatedEvent(createdEvent);

      // Clear session storage after successful creation
      clearFormStorage();

      // Navigate to the created event detail page
      onNavigate('eventdetail', { eventId: createdEvent.id, redirectTo: 'myevents', redirectData: {} });
    } catch (error: any) {
      console.error('[CreateEvent] Failed to create event:', error);
      alert(`Failed to create event: ${error.message || 'Unknown error'}`);
    } finally {
      isSubmittingRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleInputChange = (field: keyof FormData, value: any) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      // If event date changes, clear deadline if it's now invalid (must be at least 1 day before)
      if (field === 'date' && prev.registrationDeadlineDate && value) {
        const maxDeadline = new Date(value + 'T00:00:00');
        maxDeadline.setDate(maxDeadline.getDate() - 1);
        const currentDeadline = new Date(prev.registrationDeadlineDate + 'T00:00:00');
        if (currentDeadline > maxDeadline) {
          updated.registrationDeadlineDate = '';
        }
      }
      return updated;
    });
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }));
    }
  };

  // Special handler for duration fields with auto-conversion
  const handleDurationChange = (field: 'durationDays' | 'durationHours' | 'durationMinutes', value: string) => {
    let numValue = parseInt(value) || 0;
    if (numValue < 0) numValue = 0;

    setFormData(prev => {
      let days = parseInt(prev.durationDays) || 0;
      let hours = parseInt(prev.durationHours) || 0;
      let minutes = parseInt(prev.durationMinutes) || 0;

      if (field === 'durationMinutes') {
        minutes = numValue;
        // Convert 60+ minutes to hours
        if (minutes >= 60) {
          hours += Math.floor(minutes / 60);
          minutes = minutes % 60;
        }
      } else if (field === 'durationHours') {
        hours = numValue;
        // Convert 24+ hours to days
        if (hours >= 24) {
          days += Math.floor(hours / 24);
          hours = hours % 24;
        }
      } else if (field === 'durationDays') {
        days = numValue;
      }

      // Cap days at 30
      if (days > 30) days = 30;

      return {
        ...prev,
        durationDays: days.toString(),
        durationHours: hours.toString(),
        durationMinutes: minutes.toString(),
      };
    });

    if (errors.duration) {
      setErrors(prev => ({ ...prev, duration: undefined }));
    }
  };

  const addSpecialGuest = (guest?: SpecialGuest) => {
    if (guest) {
      // Adding a selected user from search or speakers
      if (!formData.specialGuests.some(g => g.id === guest.id || g.name === guest.name)) {
        setFormData(prev => ({
          ...prev,
          specialGuests: [...prev.specialGuests, { ...guest, source: guest.source || 'guest' }],
        }));
      }
    } else if (newGuest.trim()) {
      // Adding manual guest name
      if (!formData.specialGuests.some(g => g.name === newGuest.trim())) {
        setFormData(prev => ({
          ...prev,
          specialGuests: [...prev.specialGuests, { name: newGuest.trim(), source: 'guest' }],
        }));
      }
    }
    setNewGuest('');
    setShowGuestDropdown(false);
    setSearchedUsers([]);
  };

  const removeSpecialGuest = (guestToRemove: SpecialGuest) => {
    setFormData(prev => ({
      ...prev,
      specialGuests: prev.specialGuests.filter(g =>
        g.id ? g.id !== guestToRemove.id : g.name !== guestToRemove.name
      ),
    }));
  };

  const handleCoverImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Please upload a valid image file (JPG, PNG, or WebP)');
      return;
    }

    // Validate file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be less than 5MB');
      return;
    }

    setIsUploadingImage(true);
    try {
      const imageUrl = await eventService.uploadImage(file);
      handleInputChange('coverImage', imageUrl);
    } catch (error: any) {
      console.error('[CreateEvent] Failed to upload cover image:', error);
      alert(`Failed to upload image: ${error.message || 'Unknown error'}`);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const stepTitles = [
    'Basic Info',
    'Schedule & Location',
    'Category, Tickets & Guests',
    'Questions'
  ];

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1000px] mx-auto px-6">
        {/* Pending Host Notice */}
        {isPendingHost && (
          <div
            className="p-6 rounded-2xl bg-yellow-50 border border-yellow-200"
          >
            <div className="flex items-start gap-4">
              <div className="p-3 rounded-full bg-yellow-100">
                <AlertCircle size={24} className="text-yellow-600" />
              </div>
              <div className="flex-1">
                <h2 className="text-xl font-semibold text-yellow-700 mb-2">
                  Host Account Pending Approval
                </h2>
                <p className="text-gray-600 mb-4">
                  Your host account is currently pending approval from an administrator.
                  Once approved, you'll receive a notification and will be able to create events.
                </p>
                <p className="text-gray-500 text-sm">
                  In the meantime, you can browse events, connect with others, and update your profile.
                </p>
                <div className="mt-4 flex gap-3">
                  <button
                    onClick={() => onNavigate('allevents')}
                    className="px-4 py-2 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-700 transition-colors text-sm"
                  >
                    Browse Events
                  </button>
                  <button
                    onClick={() => onNavigate('profile')}
                    className="px-4 py-2 rounded-lg bg-yellow-100 hover:bg-yellow-200 text-yellow-700 transition-colors text-sm"
                  >
                    View Profile
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Header */}
        {!isPendingHost && (
        <div
          className="mb-8"
        >
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              {isEditMode ? 'Edit Event' : 'Create Event'}
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            {isEditMode ? 'Edit' : 'New'} <span className="text-[#FF0000]">Event</span>
          </h1>
          <p className="text-gray-500 text-base font-medium">
            Step {currentStep} of {TOTAL_STEPS}: {stepTitles[currentStep - 1]}
          </p>
        </div>
        )}

        {/* Step Indicator */}
        {!isPendingHost && (
        <div className="flex items-center justify-center gap-2 mb-8">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => i + 1).map((step) => (
            <div key={step} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-all ${
                  step < currentStep
                    ? 'bg-green-500 text-white'
                    : step === currentStep
                    ? 'bg-[#FF0000] text-white'
                    : 'bg-gray-100 text-gray-400'
                }`}
              >
                {step < currentStep ? <Check size={18} /> : step}
              </div>
              {step < TOTAL_STEPS && (
                <div
                  className={`w-8 h-1 mx-1 rounded ${
                    step < currentStep ? 'bg-green-500' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          ))}
        </div>
        )}

        {/* Form */}
        {!isPendingHost && (
        <form
          onSubmit={handleSubmit}
          onKeyDown={(e) => {
            // Prevent form submission on Enter key except when on the last step
            if (e.key === 'Enter' && currentStep < TOTAL_STEPS) {
              e.preventDefault();
            }
          }}
          className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 md:p-8"
        >
          <AnimatePresence mode="wait">
            {/* Step 1: Basic Info */}
            {currentStep === 1 && (
              <motion.div
                key="step1"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Title */}
                <div className="createevent-field">
                  <label className="createevent-label required">Event Title</label>
                  <input
                    type="text"
                    value={formData.title}
                    onChange={(e) => handleInputChange('title', e.target.value)}
                    placeholder="Enter event title"
                    className="createevent-input"
                    maxLength={100}
                  />
                  {errors.title && <p className="createevent-error">{errors.title}</p>}
                  <p className="createevent-hint">{formData.title.length}/100 characters</p>
                </div>

                {/* Description */}
                <div className="createevent-field">
                  <label className="createevent-label required">Description</label>
                  <MarkdownEditor
                    value={formData.description}
                    onChange={(value) => handleInputChange('description', value)}
                    placeholder="Describe your event in detail... (Supports Markdown)"
                    minLength={20}
                    rows={12}
                    error={errors.description}
                  />
                </div>

                {/* Cover Image Upload */}
                <div className="createevent-field">
                  <label className="createevent-label required">Cover Image</label>
                  <input
                    ref={coverImageInputRef}
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleCoverImageUpload}
                    className="hidden"
                  />
                  {formData.coverImage ? (
                    <div className="relative">
                      <img
                        src={getImagePreviewUrl(formData.coverImage)}
                        alt="Cover preview"
                        className="w-full aspect-[2/1] object-cover rounded-xl border border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => handleInputChange('coverImage', '')}
                        className="absolute top-2 right-2 p-2 rounded-full bg-gray-900/70 hover:bg-gray-900 text-white transition-colors"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  ) : (
                    <div
                      onClick={() => !isUploadingImage && coverImageInputRef.current?.click()}
                      className={`createevent-image-upload aspect-[2/1] cursor-pointer ${isUploadingImage ? 'opacity-50 cursor-wait' : ''} ${errors.coverImage ? 'border-red-500' : ''}`}
                    >
                      {isUploadingImage ? (
                        <>
                          <Loader2 size={32} className="mx-auto mb-2 text-[#FF0000] animate-spin" />
                          <p className="text-gray-500 text-sm mb-1">Uploading...</p>
                        </>
                      ) : (
                        <>
                          <Upload size={32} className="mx-auto mb-2 text-gray-400" />
                          <p className="text-gray-500 text-sm mb-1">Click to upload cover image</p>
                          <p className="text-xs text-gray-400">JPG, PNG, WebP (max 5MB) - Recommended: 1200x600</p>
                        </>
                      )}
                    </div>
                  )}
                  {errors.coverImage && <p className="createevent-error">{errors.coverImage}</p>}
                </div>


                {/* Registration Approval Toggle */}
                <div className="createevent-field">
                  <label className="createevent-label">Registration Approval</label>
                  <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                    <button
                      type="button"
                      onClick={() => handleInputChange('requiresApproval', false)}
                      className={`w-full sm:flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-3 ${
                        !formData.requiresApproval
                          ? 'bg-red-50 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <Check size={18} className="md:w-[22px] md:h-[22px]" />
                      <div className="text-left">
                        <span className="font-medium block text-sm md:text-base">Auto-Approve</span>
                        <span className="text-[10px] md:text-xs text-gray-500">Instant registration</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('requiresApproval', true)}
                      className={`w-full sm:flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-3 ${
                        formData.requiresApproval
                          ? 'bg-red-50 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <ClipboardList size={18} className="md:w-[22px] md:h-[22px]" />
                      <div className="text-left">
                        <span className="font-medium block text-sm md:text-base">Manual Approval</span>
                        <span className="text-[10px] md:text-xs text-gray-500">Review each request</span>
                      </div>
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {formData.requiresApproval
                      ? 'You will need to approve each registration request before attendees are confirmed.'
                      : 'Registrations will be automatically confirmed (subject to capacity).'}
                  </p>
                </div>

                {/* Competition Event Toggle */}
                <div className="createevent-field">
                  <label className="createevent-label">Competition Event</label>
                  <div className="flex flex-col sm:flex-row gap-3 md:gap-4">
                    <button
                      type="button"
                      onClick={() => handleInputChange('isCompetition', false)}
                      className={`w-full sm:flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-3 ${
                        !formData.isCompetition
                          ? 'bg-red-50 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <Calendar size={18} className="md:w-[22px] md:h-[22px]" />
                      <div className="text-left">
                        <span className="font-medium block text-sm md:text-base">Regular Event</span>
                        <span className="text-[10px] md:text-xs text-gray-500">Standard event</span>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('isCompetition', true)}
                      className={`w-full sm:flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-3 ${
                        formData.isCompetition
                          ? 'bg-red-50 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <Trophy size={18} className="md:w-[22px] md:h-[22px]" />
                      <div className="text-left">
                        <span className="font-medium block text-sm md:text-base">Competition</span>
                        <span className="text-[10px] md:text-xs text-gray-500">Record placements</span>
                      </div>
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-2">
                    {formData.isCompetition
                      ? 'You can record competition results and placements after the event.'
                      : 'Standard event without competition results tracking.'}
                  </p>
                </div>
              </motion.div>
            )}

            {/* Step 2: Schedule & Location */}
            {currentStep === 2 && (
              <motion.div
                key="step2"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Date & Time Row */}
                <div className="createevent-row">
                  <div className="createevent-field">
                    <label className="createevent-label required">Start Date</label>
                    <CustomDatePicker
                      value={formData.date}
                      onChange={(date) => {
                        handleInputChange('date', date);
                        if (date !== formData.date) {
                          handleInputChange('startTime', '');
                        }
                      }}
                      placeholder="Select start date"
                      serverDate={serverTime?.date}
                    />
                    {errors.date && <p className="createevent-error">{errors.date}</p>}
                  </div>

                  <div className="createevent-field">
                    <label className="createevent-label required">Start Time</label>
                    <CustomTimePicker
                      value={formData.startTime}
                      onChange={(time) => handleInputChange('startTime', time)}
                      placeholder="Select start time"
                      selectedDate={formData.date}
                      serverDate={serverTime?.date}
                      serverTime={serverTime?.time}
                    />
                    {errors.startTime && <p className="createevent-error">{errors.startTime}</p>}
                  </div>
                </div>

                {/* Registration Deadline */}
                <div className="createevent-field">
                  <label className="createevent-label required">
                    Registration Deadline
                  </label>
                  <CustomDatePicker
                    value={formData.registrationDeadlineDate}
                    onChange={(date) => handleInputChange('registrationDeadlineDate', date)}
                    placeholder="Select deadline date"
                    serverDate={serverTime?.date}
                    maxDate={formData.date ? (() => {
                      const d = new Date(formData.date + 'T00:00:00');
                      d.setDate(d.getDate() - 1);
                      return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
                    })() : undefined}
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Registration will close at 23:59 on the selected date.
                    {formData.date
                      ? ` You can select any date from today up to ${(() => {
                          const d = new Date(formData.date + 'T00:00:00');
                          d.setDate(d.getDate() - 1);
                          return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
                        })()} (1 day before the event).`
                      : ' Please select an event date first.'}
                  </p>
                  {formData.registrationDeadlineDate && (
                    <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                      <Check size={12} />
                      Registration closes on {formData.registrationDeadlineDate} at 23:59
                    </p>
                  )}
                  {errors.registrationDeadlineDate && <p className="createevent-error">{errors.registrationDeadlineDate}</p>}
                </div>

                {/* Duration */}
                <div className="createevent-field">
                  <label className="createevent-label required">Duration</label>
                  <div className="flex gap-4">
                    <div className="flex-1">
                      <input
                        type="number"
                        min="0"
                        max="30"
                        value={formData.durationDays}
                        onChange={(e) => handleDurationChange('durationDays', e.target.value)}
                        className="createevent-input text-center"
                        placeholder="0"
                      />
                      <p className="text-xs text-gray-500 text-center mt-1">Days</p>
                    </div>
                    <div className="flex-1">
                      <input
                        type="number"
                        min="0"
                        max="23"
                        value={formData.durationHours}
                        onChange={(e) => handleDurationChange('durationHours', e.target.value)}
                        className="createevent-input text-center"
                        placeholder="0"
                      />
                      <p className="text-xs text-gray-500 text-center mt-1">Hours</p>
                    </div>
                    <div className="flex-1">
                      <input
                        type="number"
                        min="0"
                        max="59"
                        value={formData.durationMinutes}
                        onChange={(e) => handleDurationChange('durationMinutes', e.target.value)}
                        className="createevent-input text-center"
                        placeholder="0"
                      />
                      <p className="text-xs text-gray-500 text-center mt-1">Minutes</p>
                    </div>
                  </div>
                  <p className="text-xs text-gray-400 mt-2">
                    Max 30 days. Values auto-convert: 60 min → 1 hour, 24 hours → 1 day.
                  </p>
                  {errors.duration && <p className="createevent-error">{errors.duration}</p>}
                </div>

                {/* Event Agenda/Schedule */}
                <div className="createevent-field">
                  <label className="createevent-label">
                    Event Agenda (Optional)
                  </label>
                  <p className="text-xs text-gray-500 mb-3">
                    Add schedule items to help attendees know what to expect
                  </p>

                  {formData.agendaItems.length > 0 && (
                    <div className="space-y-3 mb-4">
                      {formData.agendaItems.map((item, index) => (
                        <div
                          key={item.id}
                          className="bg-gray-50 border border-gray-200 rounded-xl p-4 relative group"
                        >
                          <div className="flex items-start gap-3">
                            <div className="text-gray-400 mt-1 cursor-move">
                              <GripVertical size={16} />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1">
                                <span className="text-sm font-medium text-[#FF0000]">
                                  {item.start_time}
                                  {item.end_time && ` - ${item.end_time}`}
                                </span>
                              </div>
                              <h4 className="font-medium text-gray-900 truncate">{item.title}</h4>
                              {item.description && (
                                <p className="text-sm text-gray-600 mt-1 line-clamp-2">{item.description}</p>
                              )}
                              {item.speaker_name && (
                                <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                                  <UserCircle size={14} />
                                  {item.speaker_name}
                                </p>
                              )}
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                const newItems = formData.agendaItems.filter((_, i) => i !== index);
                                handleInputChange('agendaItems', newItems.map((item, i) => ({ ...item, order: i })));
                              }}
                              className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors opacity-0 group-hover:opacity-100"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="border border-dashed border-gray-300 rounded-xl p-4 bg-white">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">From</label>
                        <input
                          type="time"
                          id="agenda-start-time"
                          className="createevent-input text-sm w-full"
                          placeholder="09:00"
                        />
                      </div>
                      <div>
                        <label className="text-xs text-gray-500 mb-1 block">To</label>
                        <input
                          type="time"
                          id="agenda-end-time"
                          className="createevent-input text-sm w-full"
                          placeholder="10:00"
                        />
                      </div>
                    </div>
                    <div className="mb-3">
                      <label className="text-xs text-gray-500 mb-1 block">Session Title</label>
                      <input
                        type="text"
                        id="agenda-title"
                        className="createevent-input text-sm"
                        placeholder="e.g., Opening Ceremony, Keynote Speech"
                        maxLength={100}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="text-xs text-gray-500 mb-1 block">Description (Optional)</label>
                      <textarea
                        id="agenda-description"
                        className="createevent-input text-sm resize-none"
                        placeholder="Brief description of this session"
                        rows={2}
                        maxLength={300}
                      />
                    </div>
                    <div className="mb-3">
                      <label className="text-xs text-gray-500 mb-1 block">Speaker Name (Optional)</label>
                      <input
                        type="text"
                        id="agenda-speaker"
                        className="createevent-input text-sm"
                        placeholder="e.g., John Doe"
                        maxLength={100}
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const startTime = (document.getElementById('agenda-start-time') as HTMLInputElement)?.value;
                        const endTime = (document.getElementById('agenda-end-time') as HTMLInputElement)?.value;
                        const title = (document.getElementById('agenda-title') as HTMLInputElement)?.value;
                        const description = (document.getElementById('agenda-description') as HTMLTextAreaElement)?.value;
                        const speaker = (document.getElementById('agenda-speaker') as HTMLInputElement)?.value;

                        if (!startTime || !endTime || !title) {
                          alert('Please enter start time, end time, and title');
                          return;
                        }

                        const newItem: AgendaItem = {
                          id: `temp-${Date.now()}`,
                          title: title.trim(),
                          description: description?.trim() || undefined,
                          start_time: startTime,
                          end_time: endTime,
                          speaker_name: speaker?.trim() || undefined,
                          order: formData.agendaItems.length,
                        };

                        handleInputChange('agendaItems', [...formData.agendaItems, newItem]);

                        (document.getElementById('agenda-start-time') as HTMLInputElement).value = '';
                        (document.getElementById('agenda-end-time') as HTMLInputElement).value = '';
                        (document.getElementById('agenda-title') as HTMLInputElement).value = '';
                        (document.getElementById('agenda-description') as HTMLTextAreaElement).value = '';
                        (document.getElementById('agenda-speaker') as HTMLInputElement).value = '';
                      }}
                      className="w-full py-2 md:py-2.5 rounded-lg border border-[#FF0000] text-[#FF0000] hover:bg-[#FF0000]/5 transition-colors flex items-center justify-center gap-1.5 md:gap-2 text-xs md:text-sm font-medium"
                    >
                      <Plus size={16} className="md:w-[18px] md:h-[18px]" />
                      Add to Agenda
                    </button>
                  </div>

                  {formData.agendaItems.length > 0 && (
                    <p className="text-xs text-green-600 mt-2 flex items-center gap-1">
                      <Check size={12} />
                      {formData.agendaItems.length} agenda item{formData.agendaItems.length > 1 ? 's' : ''} added
                    </p>
                  )}
                </div>

                {/* Event Format */}
                <div className="createevent-field">
                  <label className="createevent-label required">Event Format</label>
                  <div className="flex gap-4">
                    <button
                      type="button"
                      onClick={() => handleInputChange('location', 'Offline')}
                      className={`flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-3 ${formData.location === 'Offline'
                        ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                        }`}
                    >
                      <MapPin size={18} className="md:w-[22px] md:h-[22px]" />
                      <span className="font-medium text-sm md:text-base">In-Person</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('location', 'Online')}
                      className={`flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-3 ${formData.location === 'Online'
                        ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                        : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                        }`}
                    >
                      <Users size={18} className="md:w-[22px] md:h-[22px]" />
                      <span className="font-medium text-sm md:text-base">Online</span>
                    </button>
                  </div>
                  {errors.location && <p className="createevent-error">{errors.location}</p>}
                </div>

                {/* Location Details */}
                <div className="createevent-field">
                  <label className="createevent-label required">
                    {formData.location === 'Online' ? 'Meeting Link / Platform' : 'Address'}
                  </label>
                  {formData.location === 'Online' ? (
                    <input
                      type="text"
                      value={formData.locationDetails}
                      onChange={(e) => handleInputChange('locationDetails', e.target.value)}
                      placeholder="e.g., https://zoom.us/j/123456789"
                      className="createevent-input"
                    />
                  ) : (
                    <MapPicker
                      value={{
                        address: formData.locationDetails,
                        latitude: formData.latitude,
                        longitude: formData.longitude,
                      }}
                      onChange={(location) => {
                        setFormData(prev => ({
                          ...prev,
                          locationDetails: location.address,
                          latitude: location.latitude,
                          longitude: location.longitude,
                        }));
                      }}
                      placeholder="Search for Address..."
                    />
                  )}
                  {errors.locationDetails && <p className="createevent-error">{errors.locationDetails}</p>}
                </div>
              </motion.div>
            )}

            {/* Step 3: Category, Tags, Tickets & Guests */}
            {currentStep === 3 && (
              <motion.div
                key="step3"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                {/* Category */}
                <div className="createevent-field">
                  <label className="createevent-label required">Category</label>
                  <CustomCategoryPicker
                    value={formData.category}
                    onChange={(category) => handleInputChange('category', category)}
                    categories={CATEGORIES}
                    placeholder="Select or search category..."
                    onRequestCategory={() => onNavigate('contactus')}
                  />
                  {errors.category && <p className="createevent-error">{errors.category}</p>}
                </div>

                {/* Tags Selection - Optional */}
                <div className="createevent-field">
                  <label className="createevent-label">Tags (Optional, up to 3)</label>
                  {isLoadingTags ? (
                    <div className="flex items-center gap-2 py-4 text-gray-500">
                      <Loader2 size={18} className="animate-spin" />
                      <span>Loading tags...</span>
                    </div>
                  ) : (
                    <CustomTagPicker
                      selectedTags={formData.tags}
                      onChange={(tags) => handleInputChange('tags', tags)}
                      availableTags={availableTags}
                      maxTags={3}
                      placeholder="Search or add tags..."
                      allowCustom={true}
                      onCreateTag={async (tagName) => {
                        // Save custom tag to database
                        await tagService.createTag(tagName);
                        // Refresh available tags
                        const tags = await tagService.getTags({ limit: 200, sort_by: 'name' });
                        setAvailableTags(tags.map(t => t.name));
                      }}
                    />
                  )}
                </div>

                {/* Divider between Category/Tags and Tickets sections */}
                <div className="my-6 border-t border-gray-200"></div>

                {/* Currency Dropdown - Top Right above all content */}
                <div className="flex justify-end mb-4" ref={currencyDropdownRef}>
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                      className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 border border-gray-200 text-gray-700 text-sm font-medium transition-all"
                    >
                      {formData.currency === 'sum' ? 'UZS (sum)' : 'USD ($)'}
                      <ChevronDown size={14} className={`transition-transform ${showCurrencyDropdown ? 'rotate-180' : ''}`} />
                    </button>

                    {showCurrencyDropdown && (
                      <div className="absolute top-full right-0 mt-1 w-32 bg-white border border-gray-200 rounded-xl shadow-lg py-1 z-50">
                        <button
                          type="button"
                          onClick={() => {
                            handleInputChange('currency', 'sum');
                            setShowCurrencyDropdown(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2 transition-colors ${
                            formData.currency === 'sum' ? 'text-[#FF0000]' : 'text-gray-700'
                          }`}
                        >
                          {formData.currency === 'sum' && <Check size={14} />}
                          <span className={formData.currency === 'sum' ? '' : 'ml-5'}>UZS (sum)</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            handleInputChange('currency', '$');
                            setShowCurrencyDropdown(false);
                          }}
                          className={`w-full px-3 py-2 text-left text-sm hover:bg-gray-100 flex items-center gap-2 transition-colors ${
                            formData.currency === '$' ? 'text-[#FF0000]' : 'text-gray-700'
                          }`}
                        >
                          {formData.currency === '$' && <Check size={14} />}
                          <span className={formData.currency === '$' ? '' : 'ml-5'}>USD ($)</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>

                {/* Prize Pool */}
                <div className="createevent-field">
                  <label className="createevent-label required">Prize Pool</label>
                  <div className="flex gap-3 md:gap-4 mb-3">
                    <button
                      type="button"
                      onClick={() => handleInputChange('prizePoolType', 'free')}
                      className={`flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-2 ${
                        formData.prizePoolType === 'free'
                          ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <Users size={16} className="md:w-[18px] md:h-[18px]" />
                      <span className="text-sm md:text-base font-medium">No Prize</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('prizePoolType', 'paid')}
                      className={`flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 md:gap-2 ${
                        formData.prizePoolType === 'paid'
                          ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <Trophy size={16} className="md:w-[18px] md:h-[18px]" />
                      <span className="text-sm md:text-base font-medium">With Prize</span>
                    </button>
                  </div>

                  {/* Prize Details - Only show when With Prize is selected */}
                  {formData.prizePoolType === 'paid' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="p-5 rounded-2xl bg-gray-50 border border-gray-200"
                    >
                      {/* Total Prize */}
                      <div className="mb-5">
                        <label className="text-sm text-gray-600 mb-2 block">Total Prize</label>
                        <div className="relative">
                          <input
                            type="text"
                            value={formatPrice(formData.prizePoolAmount)}
                            onChange={(e) => handlePriceChange('prizePoolAmount', e.target.value)}
                            placeholder={formData.currency === 'sum' ? 'e.g., 1000000' : 'e.g., 5000'}
                            className={`createevent-input ${formData.currency === 'sum' ? 'pr-[70px]' : 'pr-10'}`}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
                            {formData.currency === '$' ? '$' : 'UZS'}
                          </span>
                        </div>
                      </div>

                      {/* Prize Places */}
                      <div className="space-y-3 mb-5">
                        <p className="text-sm text-gray-500 mb-2">Prize Distribution (Optional)</p>

                        {/* 1st Place */}
                        <div className={`p-3 rounded-xl border transition-all ${
                          formData.hasFirstPlace
                            ? 'bg-yellow-50 border-yellow-300'
                            : 'bg-white border-gray-200'
                        }`}>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleInputChange('hasFirstPlace', !formData.hasFirstPlace)}
                              className={`w-5 h-5 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                formData.hasFirstPlace
                                  ? 'bg-yellow-500 border-2 border-yellow-500'
                                  : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400'
                              }`}
                            >
                              {formData.hasFirstPlace && <Check size={12} className="text-white" />}
                            </button>
                            <div className="flex items-center gap-2">
                              <Trophy size={18} className="text-yellow-500" />
                              <span className="text-sm font-medium text-gray-900">1st Place</span>
                            </div>
                          </div>
                          {formData.hasFirstPlace && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mt-3 ml-8"
                            >
                              <input
                                type="text"
                                value={formData.prizeFirst}
                                onChange={(e) => handleInputChange('prizeFirst', e.target.value)}
                                placeholder="Enter prize (e.g., $500 or MacBook Pro)"
                                className="w-full py-2.5 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-yellow-500"
                              />
                            </motion.div>
                          )}
                        </div>

                        {/* 2nd Place */}
                        <div className={`p-3 rounded-xl border transition-all ${
                          formData.hasSecondPlace
                            ? 'bg-gray-100 border-gray-400'
                            : 'bg-white border-gray-200'
                        }`}>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleInputChange('hasSecondPlace', !formData.hasSecondPlace)}
                              className={`w-5 h-5 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                formData.hasSecondPlace
                                  ? 'bg-gray-500 border-2 border-gray-500'
                                  : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400'
                              }`}
                            >
                              {formData.hasSecondPlace && <Check size={12} className="text-white" />}
                            </button>
                            <div className="flex items-center gap-2">
                              <Medal size={18} className="text-gray-500" />
                              <span className="text-sm font-medium text-gray-900">2nd Place</span>
                            </div>
                          </div>
                          {formData.hasSecondPlace && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mt-3 ml-8"
                            >
                              <input
                                type="text"
                                value={formData.prizeSecond}
                                onChange={(e) => handleInputChange('prizeSecond', e.target.value)}
                                placeholder="Enter prize (e.g., $300 or iPad)"
                                className="w-full py-2.5 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-gray-500"
                              />
                            </motion.div>
                          )}
                        </div>

                        {/* 3rd Place */}
                        <div className={`p-3 rounded-xl border transition-all ${
                          formData.hasThirdPlace
                            ? 'bg-orange-50 border-orange-300'
                            : 'bg-white border-gray-200'
                        }`}>
                          <div className="flex items-center gap-3">
                            <button
                              type="button"
                              onClick={() => handleInputChange('hasThirdPlace', !formData.hasThirdPlace)}
                              className={`w-5 h-5 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                                formData.hasThirdPlace
                                  ? 'bg-orange-600 border-2 border-orange-600'
                                  : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400'
                              }`}
                            >
                              {formData.hasThirdPlace && <Check size={12} className="text-white" />}
                            </button>
                            <div className="flex items-center gap-2">
                              <Award size={18} className="text-orange-600" />
                              <span className="text-sm font-medium text-gray-900">3rd Place</span>
                            </div>
                          </div>
                          {formData.hasThirdPlace && (
                            <motion.div
                              initial={{ opacity: 0, height: 0 }}
                              animate={{ opacity: 1, height: 'auto' }}
                              className="mt-3 ml-8"
                            >
                              <input
                                type="text"
                                value={formData.prizeThird}
                                onChange={(e) => handleInputChange('prizeThird', e.target.value)}
                                placeholder="Enter prize (e.g., $100 or AirPods)"
                                className="w-full py-2.5 px-4 rounded-lg bg-white border border-gray-200 text-gray-900 text-sm placeholder-gray-400 focus:outline-none focus:border-orange-500"
                              />
                            </motion.div>
                          )}
                        </div>
                      </div>

                      {/* Participation Certificate */}
                      <div className={`p-3 rounded-xl border transition-all ${
                        formData.hasCertificate
                          ? 'bg-blue-50 border-blue-300'
                          : 'bg-white border-gray-200'
                      }`}>
                        <div className="flex items-center gap-3">
                          <button
                            type="button"
                            onClick={() => handleInputChange('hasCertificate', !formData.hasCertificate)}
                            className={`w-5 h-5 rounded flex items-center justify-center transition-all flex-shrink-0 ${
                              formData.hasCertificate
                                ? 'bg-blue-500 border-2 border-blue-500'
                                : 'bg-gray-100 border-2 border-gray-300 hover:border-gray-400'
                            }`}
                          >
                            {formData.hasCertificate && <Check size={12} className="text-white" />}
                          </button>
                          <div className="flex items-center gap-2 flex-1">
                            <ClipboardList size={18} className="text-blue-500" />
                            <div>
                              <span className="text-sm font-medium text-gray-900">Participation Certificate</span>
                              <p className="text-xs text-gray-500">All participants will receive a certificate</p>
                            </div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}
                  {errors.prizePool && <p className="createevent-error">{errors.prizePool}</p>}
                </div>

                {/* Entry Fee */}
                <div className="createevent-field">
                  <label className="createevent-label required">Event Entry</label>
                  <div className="flex gap-3 md:gap-4 mb-3">
                    <button
                      type="button"
                      onClick={() => handleInputChange('entryType', 'free')}
                      className={`flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 ${
                        formData.entryType === 'free'
                          ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <Ticket size={16} className="md:w-[18px] md:h-[18px]" />
                      <span className="text-sm md:text-base font-medium">Free Entry</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleInputChange('entryType', 'paid')}
                      className={`flex-1 py-3 md:py-4 rounded-xl border transition-all flex items-center justify-center gap-2 ${
                        formData.entryType === 'paid'
                          ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                          : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      <DollarSign size={16} className="md:w-[18px] md:h-[18px]" />
                      <span className="text-sm md:text-base font-medium">Paid Entry</span>
                    </button>
                  </div>

                  {formData.entryType === 'paid' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="space-y-4"
                    >
                      {/* Pricing Type */}
                      <div className="flex gap-3 md:gap-4">
                        <button
                          type="button"
                          onClick={() => handleInputChange('ticketPricing', 'fixed')}
                          className={`flex-1 py-2.5 md:py-3 rounded-xl border text-xs md:text-sm font-medium transition-all ${
                            formData.ticketPricing === 'fixed'
                              ? 'bg-gray-100 border-gray-400 text-gray-900'
                              : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          Fixed Price
                        </button>
                        <button
                          type="button"
                          onClick={() => handleInputChange('ticketPricing', 'tiered')}
                          className={`flex-1 py-2.5 md:py-3 rounded-xl border text-xs md:text-sm font-medium transition-all ${
                            formData.ticketPricing === 'tiered'
                              ? 'bg-gray-100 border-gray-400 text-gray-900'
                              : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                          }`}
                        >
                          Ticket Types
                        </button>
                      </div>

                      {/* Fixed Price */}
                      {formData.ticketPricing === 'fixed' && (
                        <div className="relative">
                          <input
                            type="text"
                            value={formatPrice(formData.entryPrice)}
                            onChange={(e) => handlePriceChange('entryPrice', e.target.value)}
                            placeholder={formData.currency === 'sum' ? 'e.g., 50000' : 'e.g., 25'}
                            className={`createevent-input ${formData.currency === 'sum' ? 'pr-[70px]' : 'pr-10'}`}
                          />
                          <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium">
                            {formData.currency === '$' ? '$' : 'UZS'}
                          </span>
                        </div>
                      )}

                      {/* Tiered Tickets */}
                      {formData.ticketPricing === 'tiered' && (
                        <div className="space-y-2.5 md:space-y-3">
                          {/* Standard Ticket */}
                          <div className="p-3 md:p-4 rounded-xl bg-gray-50 border border-gray-200">
                            <p className="font-medium text-gray-900 mb-2 md:mb-3 text-sm md:text-base">Standard</p>
                            <div className="relative">
                              <input
                                type="text"
                                value={formatPrice(formData.tickets.standard.price)}
                                onChange={(e) => {
                                  const val = formData.currency === 'sum' ? parseSumAmount(e.target.value) : e.target.value;
                                  setFormData(prev => ({
                                    ...prev,
                                    tickets: { ...prev.tickets, standard: { price: val } }
                                  }));
                                }}
                                placeholder="Price"
                                className={`createevent-input text-xs md:text-sm py-2 md:py-2.5 ${formData.currency === 'sum' ? 'pr-[70px]' : 'pr-10'}`}
                              />
                              <span className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-xs md:text-sm">
                                {formData.currency === '$' ? '$' : 'UZS'}
                              </span>
                            </div>
                          </div>

                          {/* Premium Ticket */}
                          <div className="p-3 md:p-4 rounded-xl bg-blue-50 border border-blue-200">
                            <p className="font-medium text-gray-900 mb-2 md:mb-3 text-sm md:text-base">Premium</p>
                            <div className="relative">
                              <input
                                type="text"
                                value={formatPrice(formData.tickets.premium.price)}
                                onChange={(e) => {
                                  const val = formData.currency === 'sum' ? parseSumAmount(e.target.value) : e.target.value;
                                  setFormData(prev => ({
                                    ...prev,
                                    tickets: { ...prev.tickets, premium: { price: val } }
                                  }));
                                }}
                                placeholder="Price"
                                className={`createevent-input text-xs md:text-sm py-2 md:py-2.5 ${formData.currency === 'sum' ? 'pr-[70px]' : 'pr-10'}`}
                              />
                              <span className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-xs md:text-sm">
                                {formData.currency === '$' ? '$' : 'UZS'}
                              </span>
                            </div>
                          </div>

                          {/* VIP Ticket */}
                          <div className="p-3 md:p-4 rounded-xl bg-yellow-50 border border-yellow-300">
                            <p className="font-medium text-gray-900 mb-2 md:mb-3 text-sm md:text-base">VIP</p>
                            <div className="relative">
                              <input
                                type="text"
                                value={formatPrice(formData.tickets.vip.price)}
                                onChange={(e) => {
                                  const val = formData.currency === 'sum' ? parseSumAmount(e.target.value) : e.target.value;
                                  setFormData(prev => ({
                                    ...prev,
                                    tickets: { ...prev.tickets, vip: { price: val } }
                                  }));
                                }}
                                placeholder="Price"
                                className={`createevent-input text-xs md:text-sm py-2 md:py-2.5 ${formData.currency === 'sum' ? 'pr-[70px]' : 'pr-10'}`}
                              />
                              <span className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-xs md:text-sm">
                                {formData.currency === '$' ? '$' : 'UZS'}
                              </span>
                            </div>
                          </div>
                        </div>
                      )}
                    </motion.div>
                  )}
                  {errors.entryFee && <p className="createevent-error">{errors.entryFee}</p>}
                </div>

                {/* Special Guests */}
                <div className="createevent-field">
                  <label className="createevent-label">Special Guests (Optional)</label>
                  <div ref={guestSearchRef}>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="text"
                          value={newGuest}
                          onChange={(e) => setNewGuest(e.target.value)}
                          onFocus={() => {
                            if (searchedUsers.length > 0) setShowGuestDropdown(true);
                          }}
                          onKeyPress={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              addSpecialGuest();
                            }
                          }}
                          placeholder="Search users or add guest name..."
                          className="createevent-input pl-9 md:pl-11 flex-1 w-full text-xs md:text-sm py-2 md:py-2.5"
                        />
                        {isSearchingUsers && (
                          <Loader2 size={14} className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 text-gray-400 animate-spin md:w-4 md:h-4" />
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => addSpecialGuest()}
                        className="px-3 md:px-4 py-2 md:py-2.5 rounded-xl bg-yellow-50 border border-yellow-400 text-yellow-600 hover:bg-yellow-100 hover:border-yellow-500 transition-colors"
                      >
                        <Plus size={18} className="md:w-5 md:h-5" />
                      </button>
                    </div>

                    {/* User Search Dropdown - inline like speakers */}
                    <AnimatePresence>
                      {showGuestDropdown && searchedUsers.length > 0 && (
                        <motion.div
                          initial={{ opacity: 0, height: 0 }}
                          animate={{ opacity: 1, height: 'auto' }}
                          exit={{ opacity: 0, height: 0 }}
                          className="mt-2 bg-gray-50 border border-gray-200 rounded-xl overflow-hidden"
                        >
                          <div className="max-h-48 overflow-y-auto">
                            {searchedUsers.map((user) => (
                              <button
                                key={user.id}
                                type="button"
                                onClick={() => addSpecialGuest({
                                  id: user.id,
                                  name: user.name,
                                  avatar: user.avatar,
                                  source: 'guest',
                                })}
                                className="w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-gray-100 transition-colors"
                              >
                                <img
                                  src={getAvatarUrl(user.avatar || user.profile_picture, user.name)}
                                  alt={user.name}
                                  className="w-8 h-8 rounded-full object-cover"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-900 truncate">{user.name}</p>
                                  {user.username && (
                                    <p className="text-xs text-gray-500 truncate">@{user.username}</p>
                                  )}
                                </div>
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Selected Guests (only guest-sourced) */}
                  {formData.specialGuests.filter(g => g.source !== 'speaker').length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {formData.specialGuests.filter(g => g.source !== 'speaker').map((guest, i) => (
                        <span
                          key={guest.id || i}
                          className="px-3 py-1.5 rounded-full bg-yellow-100 border border-yellow-300 text-yellow-700 text-sm flex items-center gap-2"
                        >
                          {guest.avatar ? (
                            <img src={guest.avatar} alt={guest.name} className="w-5 h-5 rounded-full object-cover" />
                          ) : guest.id ? (
                            <UserCircle size={16} className="text-yellow-600" />
                          ) : null}
                          {guest.name}
                          <button
                            type="button"
                            onClick={() => removeSpecialGuest(guest)}
                            className="hover:text-yellow-900 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                {/* Select from Speakers */}
                <div className="createevent-field">
                  <label className="createevent-label">Select from Speakers</label>
                  <div className="relative">
                    <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                    <input
                      type="text"
                      value={speakerSearch}
                      onChange={(e) => {
                        setSpeakerSearch(e.target.value);
                        setShowSpeakersDropdown(true);
                      }}
                      onFocus={() => setShowSpeakersDropdown(true)}
                      placeholder="Search speakers by name..."
                      className="createevent-input pl-9 md:pl-10 w-full text-xs md:text-sm py-2 md:py-2.5"
                    />
                    {isLoadingSpeakers && (
                      <Loader2 size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 animate-spin" />
                    )}
                  </div>
                  <AnimatePresence>
                    {showSpeakersDropdown && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="mt-2 bg-gray-50 border border-gray-200 rounded-xl overflow-hidden"
                      >
                        <div className="max-h-48 overflow-y-auto">
                          {(() => {
                            const filtered = availableSpeakers.filter(s =>
                              !speakerSearch || s.name?.toLowerCase().includes(speakerSearch.toLowerCase()) ||
                              s.title?.toLowerCase().includes(speakerSearch.toLowerCase()) ||
                              s.company?.toLowerCase().includes(speakerSearch.toLowerCase())
                            );
                            if (filtered.length === 0) {
                              return (
                                <div className="px-4 py-6 text-center text-sm text-gray-400">
                                  {availableSpeakers.length === 0 ? 'No speakers available' : 'No speakers match your search'}
                                </div>
                              );
                            }
                            return filtered.map((speaker) => (
                              <button
                                key={speaker.id}
                                type="button"
                                onClick={() => {
                                  addSpecialGuest({
                                    id: speaker.id,
                                    name: speaker.name,
                                    avatar: speaker.photo_url,
                                    source: 'speaker',
                                  });
                                  setSpeakerSearch('');
                                  setShowSpeakersDropdown(false);
                                }}
                                disabled={formData.specialGuests.some(g => g.id === speaker.id)}
                                className="w-full px-4 py-2.5 text-left flex items-center gap-3 hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <img
                                  src={getAvatarUrl(speaker.photo_url, speaker.name)}
                                  alt={speaker.name}
                                  className="w-8 h-8 rounded-full object-cover"
                                />
                                <div className="flex-1 min-w-0">
                                  <p className="text-sm font-medium text-gray-900 truncate">{speaker.name}</p>
                                  {speaker.title && (
                                    <p className="text-xs text-gray-500 truncate">{speaker.title}{speaker.company ? ` @ ${speaker.company}` : ''}</p>
                                  )}
                                </div>
                                {formData.specialGuests.some(g => g.id === speaker.id) && (
                                  <Check size={16} className="text-green-500" />
                                )}
                              </button>
                            ));
                          })()}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>

                  {/* Selected Speakers (only speaker-sourced) */}
                  {formData.specialGuests.filter(g => g.source === 'speaker').length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3">
                      {formData.specialGuests.filter(g => g.source === 'speaker').map((guest, i) => (
                        <span
                          key={guest.id || i}
                          className="px-3 py-1.5 rounded-full bg-blue-100 border border-blue-300 text-blue-700 text-sm flex items-center gap-2"
                        >
                          {guest.avatar ? (
                            <img src={getAvatarUrl(guest.avatar, guest.name)} alt={guest.name} className="w-5 h-5 rounded-full object-cover" />
                          ) : (
                            <UserCircle size={16} className="text-blue-600" />
                          )}
                          {guest.name}
                          <button
                            type="button"
                            onClick={() => removeSpecialGuest(guest)}
                            className="hover:text-blue-900 transition-colors"
                          >
                            <X size={14} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* Step 4: Registration Questions */}
            {currentStep === 4 && (
              <motion.div
                key="step4"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ duration: 0.3 }}
              >
                <div className="createevent-field">
                  <div
                    className="flex items-center justify-between cursor-pointer p-3 sm:p-4 rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-colors"
                    onClick={() => setAskQuestions(!askQuestions)}
                  >
                    <div className="flex items-center gap-2 sm:gap-3">
                      <ClipboardList size={20} className="sm:w-6 sm:h-6 text-[#FF0000]" />
                      <div>
                        <label className="createevent-label mb-0 cursor-pointer text-base sm:text-lg">Registration Questions</label>
                        <p className="text-gray-500 text-xs sm:text-sm mt-0.5">
                          Ask additional questions from people who register
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      className={`w-12 h-6 sm:w-14 sm:h-7 rounded-full transition-colors relative ${askQuestions ? 'bg-[#FF0000]' : 'bg-gray-300'
                        }`}
                    >
                      <div
                        className={`absolute top-0.5 sm:top-1 w-5 h-5 rounded-full bg-white shadow transition-transform ${askQuestions ? 'left-6 sm:left-8' : 'left-0.5 sm:left-1'
                          }`}
                      />
                    </button>
                  </div>

                  {askQuestions && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mt-4"
                    >
                      <QuestionBuilder
                        questions={questions}
                        onChange={setQuestions}
                        disabled={isSubmitting}
                      />
                    </motion.div>
                  )}
                </div>

                {/* Event Visibility - Only for unihost */}
                {user?.user_type === 'unihost' && (
                  <div className="createevent-field mt-6">
                    <label className="createevent-label">Event Visibility</label>
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => handleInputChange('isPublic', true)}
                        className={`flex-1 py-4 rounded-xl border transition-all flex items-center justify-center gap-3 ${
                          formData.isPublic
                            ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                            : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                        }`}
                      >
                        <Globe size={22} />
                        <div className="text-left">
                          <span className="font-medium block">Public</span>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleInputChange('isPublic', false)}
                        className={`flex-1 py-4 rounded-xl border transition-all flex items-center justify-center gap-3 ${
                          !formData.isPublic
                            ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                            : 'bg-gray-50 border-gray-200 text-gray-500 hover:bg-gray-100'
                        }`}
                      >
                        <Lock size={22} />
                        <div className="text-left">
                          <span className="font-medium block">University Only</span>
                        </div>
                      </button>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {formData.isPublic
                        ? 'This event will be visible to everyone.'
                        : 'Only verified members of your university can view and register for this event.'}
                    </p>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Navigation Buttons */}
          <div className="pt-6 border-t border-gray-200 mt-6 flex gap-4">
            {currentStep > 1 && (
              <Button
                type="button"
                onClick={handlePrevStep}
                variant="secondary"
                className="flex-1 py-2.5 md:py-3 text-sm md:text-base"
              >
                <ArrowLeft size={16} className="md:w-[18px] md:h-[18px]" />
                Back
              </Button>
            )}
            {currentStep < TOTAL_STEPS ? (
              <Button
                type="button"
                onClick={handleNextStep}
                disabled={!isStepValid(currentStep)}
                className={`flex-1 py-2.5 md:py-3 text-sm md:text-base ${!isStepValid(currentStep) ? 'opacity-50 cursor-not-allowed' : ''}`}
              >
                Next
                <ArrowRight size={16} className="md:w-[18px] md:h-[18px]" />
              </Button>
            ) : (
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 py-2.5 md:py-3 text-sm md:text-base"
              >
                {isSubmitting ? (isEditMode ? 'Updating...' : 'Publishing...') : (isEditMode ? 'Update Event' : 'Publish Event')}
              </Button>
            )}
          </div>
        </form>
        )}
      </div>
    </div>
  );
};
