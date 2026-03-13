import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Eye, Heart, Bookmark, MessageCircle, Users, Clock, FileText, Edit, Trash2, ChevronRight, X, AlertTriangle, XCircle, CheckCircle, Filter, UserCheck } from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import eventService from '../../../services/eventService';
import ticketService from '../../../services/ticketService';
import { getAvatarUrl } from '../../../services/avatarService';

interface EventStatsProps {
  onNavigate: (page: PageType, data?: any) => void;
  eventId: string;
  redirectTo?: PageType;
  redirectData?: any;
}

type TabType = 'attendees' | 'likes' | 'comments' | 'wishlisted' | 'pending' | 'responses';

export const EventStats: React.FC<EventStatsProps> = ({ onNavigate, eventId, redirectTo, redirectData }) => {
  const { createdEvents } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('attendees');
  const [loading, setLoading] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Data states
  const [likes, setLikes] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [attendees, setAttendees] = useState<any[]>([]);
  const [wishlisted, setWishlisted] = useState<any[]>([]);
  const [pending, setPending] = useState<any[]>([]);
  const [responses, setResponses] = useState<any[]>([]);

  // Pending review modal
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [reviewingRegistration, setReviewingRegistration] = useState<any>(null);
  const [processingRegistration, setProcessingRegistration] = useState<string | null>(null);

  // Responses review modal
  const [showResponseModal, setShowResponseModal] = useState(false);
  const [reviewingResponse, setReviewingResponse] = useState<any>(null);

  // Attendee check-in
  const [showCheckedInOnly, setShowCheckedInOnly] = useState(false);
  const [checkingInId, setCheckingInId] = useState<string | null>(null);

  const event = createdEvents.find(e => String(e.id) === String(eventId));

  const tabs = [
    { key: 'attendees' as TabType, label: 'Attendees', icon: Users, count: attendees.length },
    { key: 'pending' as TabType, label: 'Pending', icon: Clock, count: pending.length },
    { key: 'responses' as TabType, label: 'Joined Responses', icon: FileText, count: responses.length },
    { key: 'likes' as TabType, label: 'Likes', icon: Heart, count: likes.length },
    { key: 'comments' as TabType, label: 'Comments', icon: MessageCircle, count: comments.length },
    { key: 'wishlisted' as TabType, label: 'Wishlisted', icon: Bookmark, count: wishlisted.length },
  ];

  // Fetch ALL data on mount to get correct counts
  useEffect(() => {
    if (!eventId) return;
    const fetchAllCounts = async () => {
      try {
        const [attendeesData, pendingData, responsesData, likesData, commentsData, wishlistedData] = await Promise.allSettled([
          ticketService.getEventAttendees(eventId),
          eventService.getPendingRegistrations(eventId),
          eventService.getRegistrationsWithResponses(eventId),
          eventService.getEventLikes(eventId),
          eventService.getComments(eventId),
          eventService.getEventWishlisted(eventId),
        ]);
        if (attendeesData.status === 'fulfilled') setAttendees(attendeesData.value.attendees || []);
        if (pendingData.status === 'fulfilled') setPending(pendingData.value);
        if (responsesData.status === 'fulfilled') setResponses(responsesData.value);
        if (likesData.status === 'fulfilled') setLikes(likesData.value);
        if (commentsData.status === 'fulfilled') setComments(commentsData.value);
        if (wishlistedData.status === 'fulfilled') setWishlisted(wishlistedData.value);
      } catch (err) {
        console.error('Failed to fetch stats:', err);
      }
    };
    fetchAllCounts();
  }, [eventId]);

  // Refetch current tab data when switching
  useEffect(() => {
    const fetchTabData = async () => {
      if (!eventId) return;
      setLoading(true);
      try {
        switch (activeTab) {
          case 'attendees': {
            const res = await ticketService.getEventAttendees(eventId);
            setAttendees(res.attendees || []);
            break;
          }
          case 'likes':
            setLikes(await eventService.getEventLikes(eventId));
            break;
          case 'comments':
            setComments(await eventService.getComments(eventId));
            break;
          case 'wishlisted':
            setWishlisted(await eventService.getEventWishlisted(eventId));
            break;
          case 'pending':
            setPending(await eventService.getPendingRegistrations(eventId));
            break;
          case 'responses':
            setResponses(await eventService.getRegistrationsWithResponses(eventId));
            break;
        }
      } catch (err) {
        console.error(`Failed to fetch ${activeTab}:`, err);
      } finally {
        setLoading(false);
      }
    };
    fetchTabData();
  }, [activeTab, eventId]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isDeleteModalOpen || showReviewModal || showResponseModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isDeleteModalOpen, showReviewModal, showResponseModal]);

  const handleCheckIn = async (registrationId: string) => {
    setCheckingInId(registrationId);
    try {
      await ticketService.checkInAttendee(registrationId);
      // Update local state to reflect check-in
      setAttendees(prev => prev.map(a =>
        a.registration_id === registrationId
          ? { ...a, is_attended: true, attended_at: new Date().toISOString() }
          : a
      ));
    } catch (err) {
      console.error('Failed to check in attendee:', err);
    } finally {
      setCheckingInId(null);
    }
  };

  const handleApprove = async (registrationId: string) => {
    setProcessingRegistration(registrationId);
    try {
      await eventService.approveRegistration(eventId, registrationId);
      setPending(prev => prev.filter(r => r.id !== registrationId));
      try {
        const res = await ticketService.getEventAttendees(eventId);
        setAttendees(res.attendees || []);
      } catch (_) {}
    } catch (err) {
      console.error('Failed to approve registration:', err);
    } finally {
      setProcessingRegistration(null);
    }
  };

  const handleReject = async (registrationId: string) => {
    setProcessingRegistration(registrationId);
    try {
      await eventService.rejectRegistration(eventId, registrationId);
      setPending(prev => prev.filter(r => r.id !== registrationId));
    } catch (err) {
      console.error('Failed to reject registration:', err);
    } finally {
      setProcessingRegistration(null);
    }
  };

  if (!event) {
    return (
      <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
        <div className="max-w-[1500px] mx-auto px-6">
          <p>Event not found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Event Statistics
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-[#FF0000] mb-3">
            {event.title}
          </h1>
          <p className="text-gray-500 text-base font-medium max-w-xl">
            Detailed analytics and engagement data
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-3 mb-8">
          <button
            onClick={() => onNavigate('eventdetail', { eventId: event.id })}
            className="flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-lg font-medium text-xs md:text-sm uppercase tracking-wide bg-white text-gray-600 border border-gray-300 shadow-sm hover:bg-gray-100 hover:text-gray-700 transition-all duration-200"
          >
            <Eye size={14} className="md:w-4 md:h-4" />
            View Event
          </button>
          <button
            onClick={() => onNavigate('editevent', { eventId: event.id })}
            className="flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-lg font-medium text-xs md:text-sm uppercase tracking-wide bg-white text-gray-600 border border-gray-300 shadow-sm hover:bg-gray-100 hover:text-gray-700 transition-all duration-200"
          >
            <Edit size={14} className="md:w-4 md:h-4" />
            Edit
          </button>
          <button
            onClick={() => setIsDeleteModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 md:px-4 md:py-2 rounded-lg font-medium text-xs md:text-sm uppercase tracking-wide bg-white text-red-600 border border-red-200 shadow-sm hover:bg-red-50 transition-all duration-200"
          >
            <Trash2 size={14} className="md:w-4 md:h-4" />
            Delete
          </button>
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="relative min-w-0 w-full">
            <div className="md:hidden flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse">
              <div className="flex -space-x-1">
                <ChevronRight size={12} />
                <ChevronRight size={12} />
                <ChevronRight size={12} />
              </div>
              <span className="ml-1">Scroll to view more</span>
            </div>
            <div className="overflow-x-auto scrollbar-hide w-full rounded-xl bg-gray-100">
              <div className="flex flex-nowrap p-1 min-w-max">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setActiveTab(tab.key)}
                    className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                      activeTab === tab.key
                        ? 'bg-white text-gray-900 shadow-sm'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    <tab.icon size={16} />
                    {tab.label}
                    <span className={`px-2 py-0.5 rounded-full text-xs ${
                      activeTab === tab.key ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          {loading ? (
            <div className="p-12 text-center">
              <div className="w-8 h-8 border-4 border-[#FF0000] border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-500">Loading...</p>
            </div>
          ) : (
            <>
              {/* Attendees Tab */}
              {activeTab === 'attendees' && (
                <div>
                  {attendees.length > 0 && (
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                      <div className="flex items-center gap-3 text-sm text-gray-500">
                        <span>{attendees.filter(a => a.is_attended).length} checked in</span>
                        <span className="text-gray-300">|</span>
                        <span>{attendees.filter(a => !a.is_attended).length} registered</span>
                      </div>
                      <button
                        onClick={() => setShowCheckedInOnly(prev => !prev)}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                          showCheckedInOnly
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                        }`}
                      >
                        <Filter size={14} />
                        {showCheckedInOnly ? 'Checked In Only' : 'Show All'}
                      </button>
                    </div>
                  )}
                  <div className="divide-y divide-gray-100">
                    {(() => {
                      const filtered = showCheckedInOnly
                        ? attendees.filter(a => a.is_attended)
                        : attendees;
                      return filtered.length > 0 ? (
                        filtered.map((attendee, index) => (
                          <div
                            key={attendee.registration_id || index}
                            onClick={() => onNavigate('userprofile', { userId: attendee.user_id })}
                            className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                          >
                            <div className="flex items-center gap-3">
                              <img
                                src={getAvatarUrl(undefined, attendee.name || 'User')}
                                alt={attendee.name}
                                className="w-12 h-12 rounded-full object-cover"
                                referrerPolicy="no-referrer"
                              />
                              <div>
                                <div className="flex items-center gap-2">
                                  <p className="font-medium text-gray-900">{attendee.name || 'User'}</p>
                                  {attendee.is_attended ? (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-green-50 text-green-700 border border-green-200">
                                      <UserCheck size={11} />
                                      Checked In
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-gray-100 text-gray-500 border border-gray-200">
                                      Registered
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-gray-500">
                                  {attendee.is_attended && attendee.attended_at
                                    ? `Checked in ${new Date(attendee.attended_at).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`
                                    : attendee.registered_at
                                      ? `Registered ${new Date(attendee.registered_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
                                      : ''
                                  }
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {!attendee.is_attended && (
                                <button
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleCheckIn(attendee.registration_id);
                                  }}
                                  disabled={checkingInId === attendee.registration_id}
                                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-green-600 text-white hover:bg-green-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                                  title="Check In"
                                >
                                  {checkingInId === attendee.registration_id ? (
                                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                                  ) : (
                                    <CheckCircle size={14} />
                                  )}
                                  Check In
                                </button>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <EmptyState
                          icon={showCheckedInOnly ? UserCheck : Users}
                          title={showCheckedInOnly ? "No Checked-In Attendees" : "No Attendees Yet"}
                          message={showCheckedInOnly ? "No attendees have been checked in yet." : "No one has registered for this event yet."}
                        />
                      );
                    })()}
                  </div>
                </div>
              )}

              {/* Likes Tab */}
              {activeTab === 'likes' && (
                <div className="divide-y divide-gray-100">
                  {likes.length > 0 ? (
                    likes.map((like, index) => {
                      const userName = like.name || like.user_name || 'User';
                      const userAvatar = like.avatar_url || like.user_avatar;
                      const userId = like.id || like.user_id;
                      const likedAt = like.liked_at || like.created_at;

                      return (
                        <div
                          key={index}
                          onClick={() => onNavigate('userprofile', { userId })}
                          className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={getAvatarUrl(userAvatar, userName)}
                              alt={userName}
                              className="w-12 h-12 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-medium text-gray-900">{userName}</p>
                              {likedAt && (
                                <p className="text-sm text-gray-500">
                                  {new Date(likedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </p>
                              )}
                            </div>
                          </div>
                          <ChevronRight size={20} className="text-gray-400" />
                        </div>
                      );
                    })
                  ) : (
                    <EmptyState icon={Heart} title="No Likes Yet" message="No one has liked this event yet." />
                  )}
                </div>
              )}

              {/* Comments Tab */}
              {activeTab === 'comments' && (
                <div className="divide-y divide-gray-100">
                  {comments.length > 0 ? (
                    comments.map((comment) => (
                      <div key={comment.id} className="p-4 hover:bg-gray-50 transition-colors">
                        <div className="flex items-start gap-3">
                          <img
                            src={getAvatarUrl(comment.userAvatar, comment.userName || 'User')}
                            alt={comment.userName}
                            className="w-10 h-10 rounded-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-2">
                              <button
                                onClick={() => onNavigate('userprofile', { userId: comment.userId })}
                                className="font-medium text-gray-900 hover:text-[#FF0000] transition-colors"
                              >
                                {comment.userName}
                              </button>
                              <button
                                onClick={() => onNavigate('eventdetail', {
                                  eventId: eventId,
                                  openComments: true,
                                  redirectTo: 'eventstats',
                                  redirectData: { eventId }
                                })}
                                className="p-2 hover:bg-gray-100 text-gray-500 rounded-lg transition-colors"
                                title="View in Event"
                              >
                                <Eye size={16} />
                              </button>
                            </div>
                            <p className="text-gray-700">{comment.content}</p>
                          </div>
                        </div>
                      </div>
                    ))
                  ) : (
                    <EmptyState icon={MessageCircle} title="No Comments Yet" message="No one has commented on this event yet." />
                  )}
                </div>
              )}

              {/* Wishlisted Tab */}
              {activeTab === 'wishlisted' && (
                <div className="divide-y divide-gray-100">
                  {wishlisted.length > 0 ? (
                    wishlisted.map((item, index) => {
                      const userName = item.user_name || 'User';
                      const userAvatar = item.user_avatar;
                      const userId = item.user_id;

                      return (
                        <div
                          key={index}
                          onClick={() => onNavigate('userprofile', { userId })}
                          className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={getAvatarUrl(userAvatar, userName)}
                              alt={userName}
                              className="w-12 h-12 rounded-full object-cover"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <p className="font-medium text-gray-900">{userName}</p>
                              {item.created_at && (
                                <p className="text-sm text-gray-500">
                                  {new Date(item.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                </p>
                              )}
                            </div>
                          </div>
                          <ChevronRight size={20} className="text-gray-400" />
                        </div>
                      );
                    })
                  ) : (
                    <EmptyState icon={Bookmark} title="No Wishlists Yet" message="No one has wishlisted this event yet." />
                  )}
                </div>
              )}

              {/* Pending Tab */}
              {activeTab === 'pending' && (
                <div className="divide-y divide-gray-100">
                  {pending.length > 0 ? (
                    pending.map((reg) => {
                      const username = reg.user_username || reg.user_email?.split('@')[0] || '';

                      return (
                        <div
                          key={reg.id}
                          className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors"
                        >
                          <div className="flex items-center gap-3">
                            <img
                              src={getAvatarUrl(reg.user_avatar, reg.user_name || 'User')}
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
                              {username && (
                                <p className="text-xs text-gray-500">@{username}</p>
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
                              onClick={() => handleApprove(reg.id)}
                              disabled={processingRegistration === reg.id}
                              className="p-2 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg transition-colors disabled:opacity-50"
                              title="Approve"
                            >
                              <CheckCircle size={18} />
                            </button>
                            <button
                              onClick={() => handleReject(reg.id)}
                              disabled={processingRegistration === reg.id}
                              className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg transition-colors disabled:opacity-50"
                              title="Reject"
                            >
                              <XCircle size={18} />
                            </button>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <EmptyState icon={Clock} title="No Pending Registrations" message="No pending registration requests for this event." />
                  )}
                </div>
              )}

              {/* Joined Responses Tab */}
              {activeTab === 'responses' && (
                <div className="divide-y divide-gray-100">
                  {responses.length > 0 ? (
                    responses.map((response, index) => (
                      <div
                        key={response.id || response.registration_id || index}
                        onClick={() => {
                          setReviewingResponse(response);
                          setShowResponseModal(true);
                        }}
                        className="p-4 flex items-center justify-between hover:bg-gray-50 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <img
                            src={getAvatarUrl(response.user_avatar, response.user_name || 'User')}
                            alt={response.user_name}
                            className="w-10 h-10 rounded-full object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <p className="font-medium text-gray-900">{response.user_name}</p>
                            <p className="text-xs text-gray-500">
                              {response.responses?.length || 0} response{(response.responses?.length || 0) !== 1 ? 's' : ''}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setReviewingResponse(response);
                            setShowResponseModal(true);
                          }}
                          className="p-2 hover:bg-gray-100 text-gray-500 rounded-lg transition-colors"
                          title="View Responses"
                        >
                          <Eye size={18} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <EmptyState icon={FileText} title="No Responses Yet" message="No approved registration responses yet." />
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Review Registration Modal */}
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
            {/* Header */}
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
                    src={getAvatarUrl(reviewingRegistration.user_avatar, reviewingRegistration.user_name || 'User')}
                    alt={reviewingRegistration.user_name}
                    className="w-20 h-20 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1">
                    <p className="text-xl font-bold text-gray-900">{reviewingRegistration.user_name}</p>
                    {reviewingRegistration.user_username && (
                      <p className="text-sm text-gray-500 mb-1">@{reviewingRegistration.user_username}</p>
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
                  handleReject(reviewingRegistration.id);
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
                  handleApprove(reviewingRegistration.id);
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

      {/* View Responses Modal */}
      {showResponseModal && reviewingResponse && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={() => setShowResponseModal(false)}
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
              <h2 className="text-xl font-bold text-gray-900">Review Registration</h2>
              <button
                onClick={() => setShowResponseModal(false)}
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
                    src={getAvatarUrl(reviewingResponse.user_avatar, reviewingResponse.user_name || 'User')}
                    alt={reviewingResponse.user_name}
                    className="w-20 h-20 rounded-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="flex-1">
                    <p className="text-xl font-bold text-gray-900">{reviewingResponse.user_name}</p>
                    {reviewingResponse.user_username && (
                      <p className="text-sm text-gray-500 mb-1">@{reviewingResponse.user_username}</p>
                    )}
                    <button
                      onClick={() => {
                        setShowResponseModal(false);
                        onNavigate('userprofile', { userId: reviewingResponse.user_id });
                      }}
                      className="text-sm text-[#FF0000] hover:text-[#CC0000] font-semibold flex items-center gap-1 mt-2"
                    >
                      View Full Profile
                      <ChevronRight size={16} />
                    </button>
                  </div>
                </div>
              </div>

              {/* Question Responses Section */}
              {reviewingResponse.responses?.length > 0 && (
                <div className="bg-red-50 rounded-xl p-4">
                  <h3 className="text-sm font-bold text-[#FF0000] uppercase tracking-wider mb-4 flex items-center gap-2">
                    <MessageCircle size={14} />
                    Registration Responses
                  </h3>
                  <div className="space-y-4">
                    {reviewingResponse.responses.map((r: any, idx: number) => (
                      <div key={idx} className="bg-white rounded-lg p-4 border border-red-100">
                        <p className="text-sm font-medium text-gray-900 mb-2">
                          {r.question_text || r.question?.question_text || 'Question'}
                        </p>
                        <div className="text-sm text-gray-700 bg-gray-50 rounded-lg p-3">
                          {r.text_response ? (
                            <p>{r.text_response}</p>
                          ) : r.selected_options?.length > 0 ? (
                            <ul className="list-disc list-inside space-y-1">
                              {r.selected_options.map((opt: string, i: number) => (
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
              {(!reviewingResponse.responses || reviewingResponse.responses.length === 0) && (
                <div className="bg-gray-50 rounded-xl p-4 text-center">
                  <MessageCircle size={24} className="text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-500">No registration questions for this event</p>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}

      {/* Delete Confirmation Modal */}
      {isDeleteModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => setIsDeleteModalOpen(false)}
          />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 md:p-8 z-10">
            <button
              onClick={() => setIsDeleteModalOpen(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={24} />
            </button>
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
              <AlertTriangle size={32} className="text-red-600" />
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
                onClick={() => setIsDeleteModalOpen(false)}
                className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-gray-100 text-gray-700 hover:bg-gray-200 transition-all duration-200"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  console.log('Deleting event:', eventId);
                  setIsDeleteModalOpen(false);
                  if (redirectTo) {
                    onNavigate(redirectTo, redirectData);
                  } else {
                    onNavigate('dashboard');
                  }
                }}
                className="flex-1 px-4 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-red-600 text-white hover:bg-red-700 transition-all duration-200"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Empty state component
const EmptyState: React.FC<{ icon: any; title: string; message: string }> = ({ icon: Icon, title, message }) => (
  <div className="p-8 md:p-12 text-center">
    <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
      <Icon size={32} className="text-gray-300 md:hidden" />
      <Icon size={40} className="text-gray-300 hidden md:block" />
    </div>
    <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">{title}</h3>
    <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">{message}</p>
  </div>
);
