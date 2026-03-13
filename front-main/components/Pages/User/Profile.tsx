import React, { useState, useEffect, useMemo } from 'react';
import {
  User,
  Trophy,
  Activity,
  Briefcase,
  Loader2,
  GraduationCap,
  Flag,
  MapPin,
  Globe,
  RefreshCw,
  UserPlus,
  UserCheck,
  Clock,
  Ban,
  Award,
  Building2,
  Calendar,
  Star,
  X,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { PageType, User as UserType } from '../../../types';
import { getAvatarUrl } from '../../../services/avatarService';
import { ReportModal } from '../../UI/ReportModal';
import { ExternalLinkModal } from '../../Modals';
import userService from '../../../services/userService';
import connectionService from '../../../services/connectionService';
import badgeService, { Badge } from '../../../services/badgeService';
import { WorkExperienceSection } from '../../UI/WorkExperienceSection';
import { useAuth } from '../../../context/AuthContext';

interface ProfileProps {
  onNavigate: (page: PageType, data?: any) => void;
  userId: number | string;
}

export const Profile: React.FC<ProfileProps> = ({ onNavigate, userId }) => {
  const { isUniAdmin } = useAuth();
  const [profileUser, setProfileUser] = useState<UserType | null>(null);
  const [isLoadingProfile, setIsLoadingProfile] = useState(true);
  const [activeTab, setActiveTab] = useState<'events' | 'info' | 'achievements' | 'soon'>('info');
  const [showReportModal, setShowReportModal] = useState(false);

  // Connection state
  const [connectionStatus, setConnectionStatus] = useState<'none' | 'pending' | 'connected'>('none');
  const [isConnecting, setIsConnecting] = useState(false);

  // Block state
  const [isBlocked, setIsBlocked] = useState(false);
  const [isBlockProcessing, setIsBlockProcessing] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);

  // Badges state
  const [badges, setBadges] = useState<Badge[]>([]);

  // Events & Jobs state (for organizations)
  const [organizerEvents, setOrganizerEvents] = useState<any[]>([]);
  const [organizerJobs, setOrganizerJobs] = useState<any[]>([]);
  const [isLoadingOrganizerContent, setIsLoadingOrganizerContent] = useState(false);

  // Avatar preview modal
  const [showAvatarPreview, setShowAvatarPreview] = useState(false);

  // External link modal
  const [showExternalLinkModal, setShowExternalLinkModal] = useState(false);
  const [externalLinkUrl, setExternalLinkUrl] = useState('');

  // Lock body scroll when modal is open
  useEffect(() => {
    if (showAvatarPreview || showReportModal || showBlockConfirm || showExternalLinkModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [showAvatarPreview, showReportModal, showBlockConfirm, showExternalLinkModal]);

  // Fetch target user data
  useEffect(() => {
    if (!userId) return;
    setIsLoadingProfile(true);

    Promise.all([
      userService.getUser(userId),
      connectionService.getConnectionStatus(userId),
      badgeService.getUserBadges(String(userId)),
    ])
      .then(([userData, connStatus, userBadges]) => {
        setProfileUser(userData);
        setConnectionStatus(connStatus);
        setIsBlocked(userData.is_blocked || false);
        setBadges(userBadges);

        // Set initial tab based on user type
        const isOrg = userData.user_type === 'host' || userData.user_type === 'unihost' || userData.user_type === 'recruiter';
        setActiveTab(isOrg ? 'events' : 'info');

        // Fetch events and jobs for organizations
        if (isOrg) {
          setIsLoadingOrganizerContent(true);
          const apiBaseUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
          Promise.all([
            fetch(`${apiBaseUrl}/events?creator_id=${userId}&limit=4`)
              .then(res => res.json())
              .then(data => data.success && data.data ? data.data : [])
              .catch(() => []),
            fetch(`${apiBaseUrl}/jobs?creator_id=${userId}&limit=4`)
              .then(res => res.json())
              .then(data => data.success && data.data ? data.data : [])
              .catch(() => []),
          ])
            .then(([eventsData, jobsData]) => {
              setOrganizerEvents(Array.isArray(eventsData) ? eventsData : []);
              setOrganizerJobs(Array.isArray(jobsData) ? jobsData : []);
            })
            .catch(err => console.error('Failed to load organizer content:', err))
            .finally(() => setIsLoadingOrganizerContent(false));
        }
      })
      .catch(err => console.error('Failed to load user profile:', err))
      .finally(() => setIsLoadingProfile(false));
  }, [userId]);

  // Sort events by status and date (newest first: live, upcoming, ended)
  const sortedOrganizerEvents = useMemo(() => {
    if (!organizerEvents.length) return [];

    return [...organizerEvents].sort((a, b) => {
      const now = new Date();

      // Helper function to get event status
      const getStatus = (event: any) => {
        let startDateTime: Date;
        if (event.startTime) {
          const [datePart] = event.date_time.split('T');
          const dateStr = `${datePart} ${event.startTime}`;
          startDateTime = new Date(dateStr);
          if (isNaN(startDateTime.getTime())) {
            startDateTime = new Date(event.date_time);
          }
        } else {
          startDateTime = new Date(event.date_time);
        }

        const durationMinutes = event.durationMinutes || 120;
        const endDateTime = new Date(startDateTime.getTime() + durationMinutes * 60 * 1000);

        if (now < startDateTime) return 'upcoming';
        else if (now >= startDateTime && now <= endDateTime) return 'live';
        else return 'ended';
      };

      const statusA = getStatus(a);
      const statusB = getStatus(b);
      const dateA = new Date(a.date_time);
      const dateB = new Date(b.date_time);

      // Priority: live > upcoming > ended
      const statusPriority: { [key: string]: number } = {
        'live': 0,
        'upcoming': 1,
        'ended': 2
      };

      if (statusPriority[statusA] !== statusPriority[statusB]) {
        return statusPriority[statusA] - statusPriority[statusB];
      }

      // Within same status: newest first
      return dateB.getTime() - dateA.getTime();
    });
  }, [organizerEvents]);

  const handleConnect = async () => {
    if (!userId) return;
    setIsConnecting(true);
    try {
      if (connectionStatus === 'connected') {
        await connectionService.deleteConnection(userId);
        setConnectionStatus('none');
      } else if (connectionStatus === 'none') {
        await connectionService.sendConnectionRequest(userId);
        setConnectionStatus('pending');
      }
    } catch (err) {
      console.error('Connection action failed:', err);
    } finally {
      setIsConnecting(false);
    }
  };

  const handleBlock = async () => {
    if (!userId) return;
    setIsBlockProcessing(true);
    try {
      if (isBlocked) {
        await userService.unblockUser(String(userId));
        setIsBlocked(false);
      } else {
        await userService.blockUser(String(userId));
        setIsBlocked(true);
      }
    } catch (err) {
      console.error('Block action failed:', err);
    } finally {
      setIsBlockProcessing(false);
      setShowBlockConfirm(false);
    }
  };

  // Badge type display helpers
  const getBadgeIcon = (type: string) => {
    switch (type) {
      case 'best_student': return <Star size={18} className="text-yellow-500" />;
      case 'competition': return <Trophy size={18} className="text-purple-500" />;
      default: return <Award size={18} className="text-blue-500" />;
    }
  };

  const getBadgeTypeLabel = (type: string) => {
    switch (type) {
      case 'best_student': return 'Best Student';
      case 'competition': return 'Competition';
      default: return 'Achievement';
    }
  };

  // Loading state
  if (isLoadingProfile) {
    return (
      <div className="min-h-screen bg-transparent pt-5 md:pt-16 pb-12">
        <div className="max-w-[1500px] mx-auto px-6 flex items-center justify-center py-20">
          <RefreshCw size={32} className="text-[#FF0000] animate-spin" />
        </div>
      </div>
    );
  }

  if (!profileUser) {
    return (
      <div className="min-h-screen bg-transparent pt-5 md:pt-16 pb-12">
        <div className="max-w-[1500px] mx-auto px-6 text-center py-20">
          <User size={48} className="mx-auto mb-4 text-gray-300" />
          <p className="text-gray-500 font-medium">User not found</p>
        </div>
      </div>
    );
  }

  const userTypeLabel = profileUser.user_type === 'student' ? 'Student'
    : profileUser.user_type === 'host' ? 'Host'
    : profileUser.user_type === 'unihost' ? 'University Host'
    : profileUser.user_type === 'professor' ? 'Professor'
    : profileUser.user_type === 'recruiter' ? 'Recruiter'
    : 'User';

  return (
    <div className="min-h-screen bg-transparent pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Profile Card */}
        <div className="mb-6 p-6 rounded-3xl bg-white border border-gray-100 shadow-sm">
          <div className="flex flex-col md:flex-row items-center gap-5">
            {/* Avatar — clickable to open preview */}
            <div
              className="w-28 h-28 rounded-full p-1 bg-white border-2 border-gray-100 flex-shrink-0 cursor-pointer hover:border-gray-300 transition-colors"
              onClick={() => setShowAvatarPreview(true)}
            >
              <div className="w-full h-full rounded-full bg-gray-50 overflow-hidden">
                <img
                  src={getAvatarUrl(profileUser.profile_picture, profileUser.name || 'User')}
                  alt={profileUser.name}
                  className="w-full h-full object-cover"
                />
              </div>
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0 text-center md:text-left">
              <div className="flex flex-col md:flex-row md:items-center gap-2 mb-1">
                <h2 className="text-2xl font-bold text-gray-900">{profileUser.name}</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs font-medium self-center">{userTypeLabel}</span>
              </div>
              <p className="text-gray-500 font-medium">@{profileUser.username}</p>
            </div>

            {/* Action Buttons — hidden for uni_admin */}
            {!isUniAdmin && (
              <div className="flex items-center gap-2 flex-shrink-0">
                {/* Connection Button */}
                <button
                  onClick={handleConnect}
                  disabled={isConnecting || connectionStatus === 'pending'}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all disabled:opacity-50 ${
                    connectionStatus === 'connected'
                      ? 'bg-green-50 text-green-600 border border-green-200'
                      : connectionStatus === 'pending'
                      ? 'bg-yellow-50 text-yellow-600 border border-yellow-200'
                      : 'bg-green-50 text-green-600 border border-green-600 hover:bg-green-600 hover:text-white shadow-sm'
                  }`}
                >
                  {isConnecting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : connectionStatus === 'connected' ? (
                    <UserCheck size={16} />
                  ) : connectionStatus === 'pending' ? (
                    <Clock size={16} />
                  ) : (
                    <UserPlus size={16} />
                  )}
                  <span className="hidden sm:inline">
                    {isConnecting ? 'Processing...'
                      : connectionStatus === 'connected' ? 'Connected'
                      : connectionStatus === 'pending' ? 'Pending'
                      : 'Connect'}
                  </span>
                </button>

                {/* Block */}
                <button
                  onClick={() => setShowBlockConfirm(true)}
                  className={`p-2.5 rounded-xl transition-colors ${
                    isBlocked
                      ? 'bg-red-50 text-red-500 border border-red-200'
                      : 'text-gray-400 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                  title={isBlocked ? 'Unblock user' : 'Block user'}
                >
                  <Ban size={18} />
                </button>

                {/* Report */}
                <button
                  onClick={() => setShowReportModal(true)}
                  className="p-2.5 rounded-xl text-gray-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                  title="Report user"
                >
                  <Flag size={18} />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tabs */}
        <div className="overflow-x-auto scrollbar-hide w-full md:w-auto rounded-xl bg-gray-100 mb-6">
          <div className="flex flex-nowrap p-1 min-w-max">
            {/* Events & Jobs tab - only for organizations */}
            {(profileUser.user_type === 'host' || profileUser.user_type === 'unihost' || profileUser.user_type === 'recruiter') && (
              <button
                onClick={() => setActiveTab('events')}
                className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  activeTab === 'events'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <Calendar size={16} />
                Events & Jobs
              </button>
            )}
            <button
              onClick={() => setActiveTab('info')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'info'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <User size={16} />
              Information
            </button>
            <button
              onClick={() => setActiveTab('achievements')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'achievements'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Trophy size={16} />
              Achievements
              {badges.length > 0 && (
                <span className={`px-2 py-0.5 rounded-full text-xs ${
                  activeTab === 'achievements' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                }`}>{badges.length}</span>
              )}
            </button>
            <button
              onClick={() => setActiveTab('soon')}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                activeTab === 'soon'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Sparkles size={16} />
              Soon
            </button>
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'events' && (
          <div className="space-y-6">
            {/* Events Section */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <Calendar size={20} className="text-gray-400" />
                  Recent Events
                </h3>
                {organizerEvents.length > 0 && (
                  <button
                    onClick={() => onNavigate('organizerevents', { organizerId: userId, organizerName: profileUser.company_name || profileUser.name })}
                    className="text-sm text-[#FF0000] hover:underline font-medium"
                  >
                    See All
                  </button>
                )}
              </div>
              {isLoadingOrganizerContent ? (
                <div className="text-center py-8">
                  <Loader2 size={32} className="text-gray-400 animate-spin mx-auto" />
                </div>
              ) : sortedOrganizerEvents.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {sortedOrganizerEvents.slice(0, 4).map((event) => (
                    <div
                      key={event.id}
                      onClick={() => onNavigate('eventdetail', {
                        eventId: event.id,
                        redirectTo: 'userprofile',
                        redirectData: { userId, tab: 'events' }
                      })}
                      className="border border-gray-100 rounded-xl p-4 hover:shadow-md transition-all cursor-pointer"
                    >
                      <h4 className="font-semibold text-gray-900 mb-2 line-clamp-2">{event.title}</h4>
                      <p className="text-sm text-gray-500 mb-2 line-clamp-2">{event.description}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <Calendar size={14} />
                        <span>{new Date(event.date_time).toLocaleDateString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Calendar size={48} className="mx-auto mb-3 text-gray-300" />
                  <p>No events yet</p>
                </div>
              )}
            </div>

            {/* Jobs Section */}
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-semibold text-gray-900 flex items-center gap-2">
                  <Briefcase size={20} className="text-gray-400" />
                  Recent Jobs
                </h3>
                {organizerJobs.length > 4 && (
                  <button
                    onClick={() => onNavigate('jobs')}
                    className="text-sm text-[#FF0000] hover:underline font-medium"
                  >
                    See All
                  </button>
                )}
              </div>
              {isLoadingOrganizerContent ? (
                <div className="text-center py-8">
                  <Loader2 size={32} className="text-gray-400 animate-spin mx-auto" />
                </div>
              ) : organizerJobs.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {organizerJobs.slice(0, 4).map((job) => (
                    <div
                      key={job.id}
                      onClick={() => onNavigate('jobs')}
                      className="border border-gray-100 rounded-xl p-4 hover:shadow-md transition-all cursor-pointer"
                    >
                      <h4 className="font-semibold text-gray-900 mb-2 line-clamp-2">{job.title}</h4>
                      <p className="text-sm text-gray-500 mb-2 line-clamp-2">{job.description}</p>
                      <div className="flex items-center gap-2 text-xs text-gray-400">
                        <Briefcase size={14} />
                        <span>{job.job_type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-gray-500">
                  <Briefcase size={48} className="mx-auto mb-3 text-gray-300" />
                  <p>No jobs yet</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'info' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm divide-y divide-gray-100">
            {/* Organization Info - First for organizations */}
            {(profileUser.user_type === 'host' || profileUser.user_type === 'unihost' || profileUser.user_type === 'recruiter') && (profileUser.company_name || profileUser.company_description) && (
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Building2 size={18} className="text-gray-400" />
                  Organization
                </h3>
                <div className="space-y-4">
                  {profileUser.company_name && (
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Organization Name</p>
                      <p className="text-gray-900 text-sm font-medium">{profileUser.company_name}</p>
                    </div>
                  )}
                  {profileUser.company_description && (
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">About</p>
                      <p className="text-gray-600 text-sm leading-relaxed">{profileUser.company_description}</p>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Professional / Education Info - First for regular users */}
            {profileUser.user_type !== 'host' && profileUser.user_type !== 'unihost' && profileUser.user_type !== 'recruiter' && (profileUser.position || profileUser.company || profileUser.major || profileUser.university_name || profileUser.year_of_study || (profileUser.experience_years != null && profileUser.experience_years > 0)) && (
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  {profileUser.user_type === 'student' ? <GraduationCap size={18} className="text-gray-400" /> : <Briefcase size={18} className="text-gray-400" />}
                  {profileUser.user_type === 'student' ? 'Education' : 'Professional'}
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {profileUser.position && (
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Position</p>
                        <p className="text-gray-900 text-sm">{profileUser.position}</p>
                      </div>
                    )}
                    {(profileUser.company || profileUser.company_name) && (
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Company</p>
                        <p className="text-gray-900 text-sm">{profileUser.company_name || profileUser.company}</p>
                      </div>
                    )}
                    {profileUser.experience_years != null && profileUser.experience_years > 0 && (
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Experience</p>
                        <p className="text-gray-900 text-sm">{profileUser.experience_years} year{profileUser.experience_years !== 1 ? 's' : ''}</p>
                      </div>
                    )}
                    {profileUser.university_name && (
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">University</p>
                        <p className="text-gray-900 text-sm">{profileUser.university_name}</p>
                      </div>
                    )}
                    {profileUser.major && (
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Major</p>
                        <p className="text-gray-900 text-sm">{profileUser.major}</p>
                      </div>
                    )}
                    {profileUser.year_of_study && (
                      <div>
                        <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Year of Study</p>
                        <p className="text-gray-900 text-sm">{profileUser.year_of_study}</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* About - Second for regular users */}
            {profileUser.bio && profileUser.user_type !== 'host' && profileUser.user_type !== 'unihost' && profileUser.user_type !== 'recruiter' && (
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <User size={18} className="text-gray-400" />
                  About
                </h3>
                <p className="text-gray-600 text-sm leading-relaxed">{profileUser.bio}</p>
              </div>
            )}

            {/* Location & Contact - Third for regular users, Second for organizations */}
            {(profileUser.location || profileUser.website) && (
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <MapPin size={18} className="text-gray-400" />
                  Location & Contact
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {profileUser.location && (
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Location</p>
                      <p className="text-gray-900 text-sm flex items-center gap-1.5"><MapPin size={14} className="text-gray-400" />{profileUser.location}</p>
                    </div>
                  )}
                  {profileUser.website && (
                    <div>
                      <p className="text-xs text-gray-400 uppercase tracking-wider font-medium mb-1">Website</p>
                      <button
                        onClick={() => {
                          setExternalLinkUrl(profileUser.website!);
                          setShowExternalLinkModal(true);
                        }}
                        className="text-[#FF0000] text-sm flex items-center gap-1.5 hover:underline transition-all"
                      >
                        <Globe size={14} className="text-[#FF0000]" />
                        {profileUser.website}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Skills */}
            {profileUser.skills && profileUser.skills.length > 0 && (
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Star size={18} className="text-gray-400" />
                  Skills
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profileUser.skills.map((skill, idx) => (
                    <span key={idx} className="px-3 py-1.5 rounded-full bg-gray-100 text-gray-700 text-sm">{skill}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Interests */}
            {profileUser.interests && profileUser.interests.length > 0 && (
              <div className="p-6">
                <h3 className="text-base font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Award size={18} className="text-gray-400" />
                  Interests
                </h3>
                <div className="flex flex-wrap gap-2">
                  {profileUser.interests.map((interest, idx) => (
                    <span key={idx} className="px-3 py-1.5 rounded-full bg-red-50 text-[#FF0000] text-sm font-medium">{interest}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Work Experience */}
            <WorkExperienceSection
              userId={String(userId)}
              isOwnProfile={false}
              embeddedStyle={true}
            />
          </div>
        )}

        {activeTab === 'achievements' && (
          <div className="space-y-4">
            {badges.length > 0 ? (
              badges.map((badge) => (
                <div key={badge.id} className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-gray-50 flex items-center justify-center flex-shrink-0">
                    {getBadgeIcon(badge.type)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="text-gray-900 font-semibold text-sm">{badge.name}</h4>
                      <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs">{getBadgeTypeLabel(badge.type)}</span>
                    </div>
                    {badge.description && (
                      <p className="text-gray-500 text-sm mb-2">{badge.description}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-gray-400">
                      {badge.event_title && (
                        <span className="flex items-center gap-1"><Calendar size={12} />{badge.event_title}</span>
                      )}
                      {badge.course_name && (
                        <span className="flex items-center gap-1"><GraduationCap size={12} />{badge.course_name}</span>
                      )}
                      {badge.awarded_by_name && (
                        <span className="flex items-center gap-1"><User size={12} />By {badge.awarded_by_name}</span>
                      )}
                      <span className="flex items-center gap-1">
                        <Clock size={12} />
                        {new Date(badge.awarded_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                  <Trophy size={32} className="text-gray-300 md:hidden" />
                  <Trophy size={40} className="text-gray-300 hidden md:block" />
                </div>
                <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Achievements Yet</h3>
                <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
                  Badges and awards you earn will appear here. Keep participating to unlock achievements!
                </p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'soon' && (
          <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
            <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
              <Sparkles size={32} className="text-gray-300 md:hidden" />
              <Sparkles size={40} className="text-gray-300 hidden md:block" />
            </div>
            <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Coming Soon</h3>
            <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
              New features are on the way! We're working on exciting updates to make profiles even more interactive and informative. Stay tuned!
            </p>
          </div>
        )}
      </div>

      {/* Avatar Preview Modal */}
      <AnimatePresence>
        {showAvatarPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            onClick={() => setShowAvatarPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 shadow-xl p-6 text-center relative"
            >
              <button
                onClick={() => setShowAvatarPreview(false)}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-900"
              >
                <X size={20} />
              </button>

              <div className="w-32 h-32 rounded-full mx-auto mb-4 border-2 border-gray-100 overflow-hidden">
                <img
                  src={getAvatarUrl(profileUser.profile_picture, profileUser.name || 'User')}
                  alt={profileUser.name}
                  className="w-full h-full object-cover"
                />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-1">{profileUser.name}</h3>
              <p className="text-gray-500 text-sm mb-1">@{profileUser.username}</p>
              <span className="inline-block px-2.5 py-0.5 rounded-full bg-gray-100 text-gray-500 text-xs font-medium">{userTypeLabel}</span>

              {profileUser.bio && (
                <p className="text-gray-500 text-sm mt-3 line-clamp-3">{profileUser.bio}</p>
              )}

              <div className="flex flex-wrap items-center justify-center gap-3 mt-3 text-xs text-gray-400">
                {profileUser.location && (
                  <span className="flex items-center gap-1"><MapPin size={12} />{profileUser.location}</span>
                )}
                {(profileUser.company || profileUser.company_name) && (
                  <span className="flex items-center gap-1"><Building2 size={12} />{profileUser.company_name || profileUser.company}</span>
                )}
              </div>

              <button
                onClick={() => setShowAvatarPreview(false)}
                className="mt-5 w-full py-2.5 rounded-xl bg-gray-100 text-gray-700 font-medium hover:bg-gray-200 transition-colors text-sm"
              >
                Close
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Block Confirmation Modal */}
      <AnimatePresence>
        {showBlockConfirm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/40 backdrop-blur-sm z-[100] flex items-center justify-center p-4"
            onClick={() => !isBlockProcessing && setShowBlockConfirm(false)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-sm bg-white rounded-2xl border border-gray-200 shadow-xl p-6 text-center relative"
            >
              <button
                onClick={() => setShowBlockConfirm(false)}
                disabled={isBlockProcessing}
                className="absolute top-4 right-4 p-2 rounded-full hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-900 disabled:opacity-50"
              >
                <X size={20} />
              </button>

              <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <Ban size={32} className="text-[#FF0000]" />
              </div>

              <h3 className="text-xl font-bold text-gray-900 mb-2">
                {isBlocked ? 'Unblock User' : 'Block User'}
              </h3>
              <p className="text-gray-500 text-sm mb-1">{profileUser.name}</p>
              <p className="text-gray-400 text-sm mb-6">
                {isBlocked
                  ? 'Are you sure you want to unblock this user? They will be able to see your profile and send you connection requests again.'
                  : 'Are you sure you want to block this user? They won\'t be able to see your profile or send you connection requests.'}
              </p>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowBlockConfirm(false)}
                  disabled={isBlockProcessing}
                  className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBlock}
                  disabled={isBlockProcessing}
                  className={`flex-1 px-4 py-2.5 rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2 ${
                    isBlocked
                      ? 'bg-green-50 text-green-600 border border-green-600 hover:bg-green-600 hover:text-white'
                      : 'bg-[#FF0000] text-white hover:bg-red-600'
                  }`}
                >
                  {isBlockProcessing ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : null}
                  {isBlockProcessing
                    ? 'Processing...'
                    : isBlocked ? 'Unblock' : 'Block'}
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Report Modal */}
      <ReportModal
        isOpen={showReportModal}
        onClose={() => setShowReportModal(false)}
        reportType="user"
        targetId={String(userId)}
        targetName={profileUser.name || 'User'}
      />

      {/* External Link Modal */}
      <ExternalLinkModal
        isOpen={showExternalLinkModal}
        onClose={() => setShowExternalLinkModal(false)}
        url={externalLinkUrl}
      />
    </div>
  );
};
