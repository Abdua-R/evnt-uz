import React, { useState, useEffect } from 'react';
import {
  Mail,
  Calendar,
  MapPin,
  Mic,
  MessageSquare,
  CheckCircle,
  XCircle,
  Clock,
  Loader2,
  User,
  Briefcase,
  Building2,
  FileText,
  Globe,
  Save,
  ChevronRight,
  Inbox,
  CalendarCheck,
} from 'lucide-react';
import speakerService, {
  SpeakerProfile,
  SpeakerInvitation,
  SpeakerEvent,
} from '../../../services/speakerService';

interface SpeakerDashboardProps {
  onNavigate: (page: string, data?: any) => void;
}

type TabType = 'invitations' | 'myevents' | 'profile';

export const SpeakerDashboard: React.FC<SpeakerDashboardProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<TabType>('invitations');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Data state
  const [invitations, setInvitations] = useState<SpeakerInvitation[]>([]);
  const [events, setEvents] = useState<SpeakerEvent[]>([]);
  const [profile, setProfile] = useState<SpeakerProfile | null>(null);

  // Load initial data
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [invitationsData, eventsData, profileData] = await Promise.all([
        speakerService.getMyInvitations(),
        speakerService.getMyEvents(),
        speakerService.getMyProfile(),
      ]);
      setInvitations(invitationsData);
      setEvents(eventsData);
      setProfile(profileData);
    } catch (err: any) {
      console.error('Failed to load speaker data:', err);
      setError(err.message || 'Failed to load speaker data');
    } finally {
      setIsLoading(false);
    }
  };

  const tabs = [
    { id: 'invitations' as TabType, label: 'Invitations', icon: Mail },
    { id: 'myevents' as TabType, label: 'Events', icon: CalendarCheck },
    { id: 'profile' as TabType, label: 'Profile', icon: User },
  ];

  const pendingCount = invitations.filter((inv) => inv.invitation_status === 'pending').length;

  return (
    <div className="min-h-screen pt-20 pb-12 text-gray-900">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-blue-100 flex items-center justify-center">
              <Mic size={24} className="text-blue-600" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">Speaker Dashboard</h1>
              <p className="text-gray-500 text-sm">
                Manage your invitations, events, and speaker profile
              </p>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-8 overflow-x-auto pb-2">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${
                activeTab === tab.id
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/25'
                  : 'bg-white text-gray-600 hover:bg-gray-100 border border-gray-200'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
              {tab.id === 'invitations' && pendingCount > 0 && (
                <span className={`ml-1 px-2 py-0.5 rounded-full text-xs font-bold ${
                  activeTab === tab.id
                    ? 'bg-white/20 text-white'
                    : 'bg-yellow-100 text-yellow-700'
                }`}>
                  {pendingCount}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-2 text-red-500 hover:text-red-700 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Content */}
        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <Loader2 size={32} className="text-blue-600 animate-spin" />
          </div>
        ) : (
            <div>
              {activeTab === 'invitations' && (
                <InvitationsTab
                  invitations={invitations}
                  setInvitations={setInvitations}
                  onRefresh={loadData}
                />
              )}
              {activeTab === 'myevents' && (
                <EventsTab events={events} onNavigate={onNavigate} />
              )}
              {activeTab === 'profile' && (
                <ProfileTab profile={profile} setProfile={setProfile} />
              )}
            </div>
        )}
      </div>
    </div>
  );
};

// ============================================================
// Invitations Tab
// ============================================================
interface InvitationsTabProps {
  invitations: SpeakerInvitation[];
  setInvitations: React.Dispatch<React.SetStateAction<SpeakerInvitation[]>>;
  onRefresh: () => Promise<void>;
}

const InvitationsTab: React.FC<InvitationsTabProps> = ({
  invitations,
  setInvitations,
  onRefresh,
}) => {
  const [respondingId, setRespondingId] = useState<string | null>(null);

  const handleRespond = async (invitationId: string, action: 'accept' | 'decline') => {
    setRespondingId(invitationId);
    try {
      await speakerService.respondToInvitation(invitationId, action);
      // Update local state optimistically
      setInvitations((prev) =>
        prev.map((inv) =>
          inv.id === invitationId
            ? {
                ...inv,
                invitation_status: action === 'accept' ? 'accepted' : 'declined',
                responded_at: new Date().toISOString(),
              }
            : inv
        )
      );
    } catch (err: any) {
      console.error('Failed to respond to invitation:', err);
      // Reload on error to get fresh state
      await onRefresh();
    } finally {
      setRespondingId(null);
    }
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'TBD';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'accepted':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-700 text-xs font-medium">
            <CheckCircle size={12} />
            Accepted
          </span>
        );
      case 'declined':
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-red-100 text-red-700 text-xs font-medium">
            <XCircle size={12} />
            Declined
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-yellow-100 text-yellow-700 text-xs font-medium">
            <Clock size={12} />
            Pending
          </span>
        );
    }
  };

  // Sort: pending first, then by date
  const sortedInvitations = [...invitations].sort((a, b) => {
    if (a.invitation_status === 'pending' && b.invitation_status !== 'pending') return -1;
    if (a.invitation_status !== 'pending' && b.invitation_status === 'pending') return 1;
    return new Date(b.invited_at).getTime() - new Date(a.invited_at).getTime();
  });

  if (invitations.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
        <Inbox size={48} className="mx-auto mb-4 text-gray-300" />
        <h3 className="text-lg font-semibold text-gray-700 mb-2">No invitations yet</h3>
        <p className="text-gray-500 text-sm">
          When event organizers invite you to speak, their invitations will appear here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {sortedInvitations.map((invitation) => (
        <div
          key={invitation.id}
          className="bg-white rounded-xl border border-gray-200 shadow-sm p-6 transition-all hover:shadow-md"
        >
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
            {/* Invitation Details */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-3">
                <h3 className="text-lg font-semibold text-gray-900 truncate">
                  {invitation.event_title}
                </h3>
                {getStatusBadge(invitation.invitation_status)}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-3">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={14} className="text-gray-400 flex-shrink-0" />
                  <span>{formatDate(invitation.event_date)}</span>
                </div>
                {invitation.event_location && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">{invitation.event_location}</span>
                  </div>
                )}
                {invitation.role && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mic size={14} className="text-gray-400 flex-shrink-0" />
                    <span>Role: {invitation.role}</span>
                  </div>
                )}
                {invitation.topic && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FileText size={14} className="text-gray-400 flex-shrink-0" />
                    <span className="truncate">Topic: {invitation.topic}</span>
                  </div>
                )}
              </div>

              {invitation.invitation_message && (
                <div className="bg-blue-50 rounded-lg p-3 mb-3">
                  <div className="flex items-start gap-2">
                    <MessageSquare size={14} className="text-blue-400 mt-0.5 flex-shrink-0" />
                    <p className="text-sm text-gray-700">{invitation.invitation_message}</p>
                  </div>
                </div>
              )}

              <p className="text-xs text-gray-400">
                Invited on {formatDate(invitation.invited_at)}
                {invitation.responded_at && (
                  <span> &middot; Responded on {formatDate(invitation.responded_at)}</span>
                )}
              </p>
            </div>

            {/* Action Buttons - only for pending */}
            {invitation.invitation_status === 'pending' && (
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => handleRespond(invitation.id, 'decline')}
                  disabled={respondingId === invitation.id}
                  className="px-4 py-2.5 rounded-xl bg-red-100 hover:bg-red-200 text-red-700 font-medium text-sm transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {respondingId === invitation.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <XCircle size={16} />
                  )}
                  Decline
                </button>
                <button
                  onClick={() => handleRespond(invitation.id, 'accept')}
                  disabled={respondingId === invitation.id}
                  className="px-4 py-2.5 rounded-xl bg-green-600 hover:bg-green-700 text-white font-medium text-sm transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {respondingId === invitation.id ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <CheckCircle size={16} />
                  )}
                  Accept
                </button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

// ============================================================
// Events Tab
// ============================================================
interface EventsTabProps {
  events: SpeakerEvent[];
  onNavigate: (page: string, data?: any) => void;
}

const EventsTab: React.FC<EventsTabProps> = ({ events, onNavigate }) => {
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'TBD';
    return new Date(dateStr).toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  if (events.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-12 text-center">
        <CalendarCheck size={48} className="mx-auto mb-4 text-gray-300" />
        <h3 className="text-lg font-semibold text-gray-700 mb-2">
          You haven't been confirmed for any events yet
        </h3>
        <p className="text-gray-500 text-sm">
          Once you accept an invitation and the organizer confirms, your events will show up here.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {events.map((event) => (
        <button
          key={event.id}
          onClick={() => onNavigate('eventdetail', { eventId: event.event_id, redirectTo: 'speakerdashboard', redirectData: {} })}
          className="w-full bg-white rounded-xl border border-gray-200 shadow-sm p-6 text-left transition-all hover:shadow-md hover:border-blue-200 group"
        >
          <div className="flex items-center justify-between">
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-gray-900 group-hover:text-blue-600 transition-colors truncate">
                {event.event_title}
              </h3>
              <div className="flex flex-wrap items-center gap-4 mt-2">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={14} className="text-gray-400" />
                  <span>{formatDate(event.event_date)}</span>
                </div>
                {event.event_location && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <MapPin size={14} className="text-gray-400" />
                    <span className="truncate max-w-[200px]">{event.event_location}</span>
                  </div>
                )}
                {event.role && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Mic size={14} className="text-gray-400" />
                    <span>{event.role}</span>
                  </div>
                )}
                {event.topic && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <FileText size={14} className="text-gray-400" />
                    <span className="truncate max-w-[200px]">{event.topic}</span>
                  </div>
                )}
              </div>
            </div>
            <ChevronRight
              size={20}
              className="text-gray-300 group-hover:text-blue-600 transition-colors flex-shrink-0 ml-4"
            />
          </div>
        </button>
      ))}
    </div>
  );
};

// ============================================================
// Profile Tab
// ============================================================
interface ProfileTabProps {
  profile: SpeakerProfile | null;
  setProfile: React.Dispatch<React.SetStateAction<SpeakerProfile | null>>;
}

const ProfileTab: React.FC<ProfileTabProps> = ({ profile, setProfile }) => {
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    title: '',
    company: '',
    bio: '',
    linkedin_url: '',
    twitter_url: '',
    website_url: '',
  });

  // Populate form when profile loads
  useEffect(() => {
    if (profile) {
      setFormData({
        name: profile.name || '',
        title: profile.title || '',
        company: profile.company || '',
        bio: profile.bio || '',
        linkedin_url: profile.linkedin_url || '',
        twitter_url: profile.twitter_url || '',
        website_url: profile.website_url || '',
      });
    }
  }, [profile]);

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleSave = async () => {
    setIsSaving(true);
    setSaveMessage(null);
    try {
      const updated = await speakerService.updateMyProfile(formData);
      setProfile(updated);
      setSaveMessage({ type: 'success', text: 'Profile saved successfully!' });
      setTimeout(() => setSaveMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to update profile:', err);
      setSaveMessage({ type: 'error', text: err.message || 'Failed to save profile' });
      setTimeout(() => setSaveMessage(null), 5000);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-6">
      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-semibold text-gray-900">Speaker Profile</h3>
        <div className="flex items-center gap-3">
          {saveMessage && (
            <span
              className={`text-sm font-medium ${
                saveMessage.type === 'success' ? 'text-green-600' : 'text-red-600'
              }`}
            >
              {saveMessage.text}
            </span>
          )}
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="px-5 py-2.5 rounded-xl bg-blue-600 text-white font-medium hover:bg-blue-700 transition-colors flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <Loader2 size={16} className="animate-spin" />
            ) : (
              <Save size={16} />
            )}
            Save Profile
          </button>
        </div>
      </div>

      <div className="space-y-6">
        {/* Basic Info */}
        <div className="pb-6 border-b border-gray-100">
          <h4 className="text-gray-700 font-medium mb-4 flex items-center gap-2">
            <User size={18} className="text-blue-600" />
            Basic Information
          </h4>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">Full Name</label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => handleChange('name', e.target.value)}
                placeholder="Your full name"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">Title</label>
              <input
                type="text"
                value={formData.title}
                onChange={(e) => handleChange('title', e.target.value)}
                placeholder="e.g. Senior Software Engineer"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
              />
            </div>
          </div>
        </div>

        {/* Professional Info */}
        <div className="pb-6 border-b border-gray-100">
          <h4 className="text-gray-700 font-medium mb-4 flex items-center gap-2">
            <Briefcase size={18} className="text-blue-600" />
            Professional Details
          </h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">Company / Organization</label>
              <input
                type="text"
                value={formData.company}
                onChange={(e) => handleChange('company', e.target.value)}
                placeholder="e.g. Acme Corp"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">Bio</label>
              <textarea
                value={formData.bio}
                onChange={(e) => handleChange('bio', e.target.value)}
                placeholder="Tell organizers about your background and expertise..."
                rows={4}
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors resize-none"
              />
            </div>
          </div>
        </div>

        {/* Social Links */}
        <div>
          <h4 className="text-gray-700 font-medium mb-4 flex items-center gap-2">
            <Globe size={18} className="text-blue-600" />
            Social Links
          </h4>
          <div className="space-y-4">
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">LinkedIn URL</label>
              <input
                type="url"
                value={formData.linkedin_url}
                onChange={(e) => handleChange('linkedin_url', e.target.value)}
                placeholder="https://linkedin.com/in/yourprofile"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">Twitter URL</label>
              <input
                type="url"
                value={formData.twitter_url}
                onChange={(e) => handleChange('twitter_url', e.target.value)}
                placeholder="https://twitter.com/yourhandle"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-1.5">Website URL</label>
              <input
                type="url"
                value={formData.website_url}
                onChange={(e) => handleChange('website_url', e.target.value)}
                placeholder="https://yourwebsite.com"
                className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:ring-1 focus:ring-blue-400 transition-colors"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
