import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Download,
  Users,
  Eye,
  TrendingUp,
  Calendar,
  ChartLine,
  Loader2,
  CheckCircle,
  XCircle,
  PieChart,
  BarChart3,
} from 'lucide-react';
import eventService from '../../services/eventService';

interface EventAnalyticsModalProps {
  isOpen: boolean;
  onClose: () => void;
  eventId: string | number;
  eventTitle: string;
}

interface TimeSeriesData {
  date: string;
  count: number;
  cumulative: number;
}

interface AttendanceStats {
  total_registered: number;
  attended: number;
  not_attended: number;
  cancelled: number;
  attendance_rate: number;
  capacity: number | null;
  capacity_filled_rate: number | null;
}

interface Demographics {
  total_registrants: number;
  user_type_distribution: Record<string, number>;
  university_distribution: Record<string, number> | null;
  question_responses: Array<{
    question_id: string;
    question_text: string;
    question_type: string;
    total_responses: number;
    option_counts: Record<string, number>;
  }> | null;
}

interface StatsSummary {
  total_views: number;
  total_registrations: number;
  total_attended: number;
  total_likes: number;
  capacity: number | null;
  capacity_percentage: number | null;
}

export const EventAnalyticsModal: React.FC<EventAnalyticsModalProps> = ({
  isOpen,
  onClose,
  eventId,
  eventTitle,
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'registrations' | 'demographics'>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data states
  const [summary, setSummary] = useState<StatsSummary | null>(null);
  const [registrationData, setRegistrationData] = useState<TimeSeriesData[]>([]);
  const [viewsData, setViewsData] = useState<TimeSeriesData[]>([]);
  const [attendance, setAttendance] = useState<AttendanceStats | null>(null);
  const [demographics, setDemographics] = useState<Demographics | null>(null);
  const [engagementFunnel, setEngagementFunnel] = useState<{
    view_to_register_rate: number;
    register_to_attend_rate: number;
  } | null>(null);

  // Load data when modal opens
  useEffect(() => {
    if (isOpen) {
      loadAnalytics();
    }
  }, [isOpen, eventId]);

  const loadAnalytics = async () => {
    setIsLoading(true);
    setError(null);

    try {
      // Load all data in parallel
      const [summaryRes, registrationsRes, viewsRes, attendanceRes, demographicsRes] = await Promise.all([
        eventService.getStatsSummary(eventId),
        eventService.getRegistrationsOverTime(eventId, 30),
        eventService.getViewsOverTime(eventId, 30),
        eventService.getAttendanceStats(eventId),
        eventService.getDemographics(eventId),
      ]);

      setSummary(summaryRes.summary);
      setEngagementFunnel(summaryRes.engagement_funnel);
      setRegistrationData(registrationsRes.data);
      setViewsData(viewsRes.data);
      setAttendance(attendanceRes);
      setDemographics(demographicsRes);
    } catch (err: any) {
      console.error('Failed to load analytics:', err);
      setError(err.message || 'Failed to load analytics');
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const blob = await eventService.exportRegistrationsCSV(eventId, true);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${eventTitle.replace(/\s+/g, '_')}_registrations.csv`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export registrations');
    } finally {
      setIsExporting(false);
    }
  };

  // Get max value for chart scaling
  const getMaxValue = (data: TimeSeriesData[]) => {
    return Math.max(...data.map(d => d.count), 1);
  };

  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/60 backdrop-blur-md z-50 flex items-center justify-center p-4"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl max-h-[90vh] bg-[#0A0A0A] border border-white/10 rounded-2xl overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between p-6 border-b border-white/10 flex-shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-pink/20 to-brand-purple/20 flex items-center justify-center">
                  <ChartLine size={20} className="text-brand-pink" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">Event Analytics</h2>
                  <p className="text-sm text-white/50">{eventTitle}</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <button
                  onClick={handleExportCSV}
                  disabled={isExporting}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white/70 hover:bg-white/10 transition-all disabled:opacity-50"
                >
                  {isExporting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Download size={16} />
                  )}
                  Export CSV
                </button>
                <button
                  onClick={onClose}
                  className="p-2 rounded-lg hover:bg-white/10 transition-colors"
                >
                  <X size={20} className="text-white/50" />
                </button>
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-1 px-6 pt-4 border-b border-white/5 flex-shrink-0">
              {[
                { id: 'overview', label: 'Overview', icon: TrendingUp },
                { id: 'registrations', label: 'Registrations', icon: Users },
                { id: 'demographics', label: 'Demographics', icon: PieChart },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-2 px-4 py-3 text-sm font-medium rounded-t-xl transition-all ${
                    activeTab === tab.id
                      ? 'bg-white/5 text-white border-b-2 border-brand-pink'
                      : 'text-white/50 hover:text-white/70'
                  }`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-6">
              {isLoading ? (
                <div className="flex items-center justify-center h-64">
                  <Loader2 size={40} className="text-brand-pink animate-spin" />
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center h-64 text-red-400">
                  <XCircle size={48} className="mb-4" />
                  <p>{error}</p>
                </div>
              ) : (
                <>
                  {/* Overview Tab */}
                  {activeTab === 'overview' && summary && (
                    <div className="space-y-6">
                      {/* Summary Cards */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Eye size={16} className="text-blue-400" />
                            <span className="text-sm text-white/50">Views</span>
                          </div>
                          <p className="text-2xl font-bold text-white">{summary.total_views}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <Users size={16} className="text-green-400" />
                            <span className="text-sm text-white/50">Registrations</span>
                          </div>
                          <p className="text-2xl font-bold text-white">{summary.total_registrations}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <CheckCircle size={16} className="text-emerald-400" />
                            <span className="text-sm text-white/50">Attended</span>
                          </div>
                          <p className="text-2xl font-bold text-white">{summary.total_attended}</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center gap-2 mb-2">
                            <TrendingUp size={16} className="text-pink-400" />
                            <span className="text-sm text-white/50">Conversion</span>
                          </div>
                          <p className="text-2xl font-bold text-white">
                            {engagementFunnel?.view_to_register_rate || 0}%
                          </p>
                        </div>
                      </div>

                      {/* Capacity Progress */}
                      {summary.capacity && (
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <div className="flex items-center justify-between mb-3">
                            <span className="text-sm text-white/70">Capacity Filled</span>
                            <span className="text-sm text-white/50">
                              {summary.total_registrations} / {summary.capacity}
                            </span>
                          </div>
                          <div className="h-3 bg-white/10 rounded-full overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-brand-pink to-brand-purple rounded-full transition-all"
                              style={{ width: `${Math.min(summary.capacity_percentage || 0, 100)}%` }}
                            />
                          </div>
                          <p className="text-right text-sm text-white/50 mt-2">
                            {summary.capacity_percentage?.toFixed(1)}% filled
                          </p>
                        </div>
                      )}

                      {/* Engagement Funnel */}
                      {engagementFunnel && (
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <h3 className="text-lg font-semibold text-white mb-4">Engagement Funnel</h3>
                          <div className="space-y-4">
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-white/70">View to Register</span>
                                <span className="text-white">{engagementFunnel.view_to_register_rate}%</span>
                              </div>
                              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-blue-500 rounded-full"
                                  style={{ width: `${Math.min(engagementFunnel.view_to_register_rate, 100)}%` }}
                                />
                              </div>
                            </div>
                            <div>
                              <div className="flex justify-between text-sm mb-1">
                                <span className="text-white/70">Register to Attend</span>
                                <span className="text-white">{engagementFunnel.register_to_attend_rate}%</span>
                              </div>
                              <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-green-500 rounded-full"
                                  style={{ width: `${Math.min(engagementFunnel.register_to_attend_rate, 100)}%` }}
                                />
                              </div>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Attendance Stats */}
                      {attendance && (
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <h3 className="text-lg font-semibold text-white mb-4">Attendance Summary</h3>
                          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="text-center p-3 rounded-lg bg-white/5">
                              <p className="text-2xl font-bold text-white">{attendance.total_registered}</p>
                              <p className="text-xs text-white/50">Registered</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-emerald-500/10">
                              <p className="text-2xl font-bold text-emerald-400">{attendance.attended}</p>
                              <p className="text-xs text-white/50">Attended</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-yellow-500/10">
                              <p className="text-2xl font-bold text-yellow-400">{attendance.not_attended}</p>
                              <p className="text-xs text-white/50">No-show</p>
                            </div>
                            <div className="text-center p-3 rounded-lg bg-red-500/10">
                              <p className="text-2xl font-bold text-red-400">{attendance.cancelled}</p>
                              <p className="text-xs text-white/50">Cancelled</p>
                            </div>
                          </div>
                          <div className="mt-4 text-center">
                            <p className="text-3xl font-bold bg-gradient-to-r from-emerald-400 to-green-400 bg-clip-text text-transparent">
                              {attendance.attendance_rate}%
                            </p>
                            <p className="text-sm text-white/50">Attendance Rate</p>
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Registrations Tab */}
                  {activeTab === 'registrations' && (
                    <div className="space-y-6">
                      {/* Registrations Over Time Chart */}
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                          <BarChart3 size={18} className="text-brand-pink" />
                          Registrations Over Time (Last 30 Days)
                        </h3>
                        <div className="h-48 flex items-end gap-1">
                          {registrationData.map((item, idx) => {
                            const maxVal = getMaxValue(registrationData);
                            const height = (item.count / maxVal) * 100;
                            return (
                              <div
                                key={idx}
                                className="flex-1 flex flex-col items-center group relative"
                              >
                                <div
                                  className="w-full bg-gradient-to-t from-brand-pink to-brand-purple rounded-t opacity-80 hover:opacity-100 transition-opacity min-h-[2px]"
                                  style={{ height: `${Math.max(height, 2)}%` }}
                                />
                                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/90 text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none">
                                  {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: {item.count}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-between text-xs text-white/40 mt-2">
                          <span>{registrationData[0]?.date}</span>
                          <span>{registrationData[registrationData.length - 1]?.date}</span>
                        </div>
                      </div>

                      {/* Views Over Time Chart */}
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                          <Eye size={18} className="text-blue-400" />
                          Views Over Time (Last 30 Days)
                        </h3>
                        <div className="h-48 flex items-end gap-1">
                          {viewsData.map((item, idx) => {
                            const maxVal = getMaxValue(viewsData);
                            const height = (item.count / maxVal) * 100;
                            return (
                              <div
                                key={idx}
                                className="flex-1 flex flex-col items-center group relative"
                              >
                                <div
                                  className="w-full bg-gradient-to-t from-blue-500 to-cyan-400 rounded-t opacity-80 hover:opacity-100 transition-opacity min-h-[2px]"
                                  style={{ height: `${Math.max(height, 2)}%` }}
                                />
                                <div className="absolute bottom-full mb-2 opacity-0 group-hover:opacity-100 transition-opacity bg-black/90 text-white text-xs px-2 py-1 rounded whitespace-nowrap pointer-events-none">
                                  {new Date(item.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}: {item.count}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <div className="flex justify-between text-xs text-white/40 mt-2">
                          <span>{viewsData[0]?.date}</span>
                          <span>{viewsData[viewsData.length - 1]?.date}</span>
                        </div>
                      </div>

                      {/* Cumulative Stats */}
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                          <p className="text-3xl font-bold text-brand-pink">
                            {registrationData[registrationData.length - 1]?.cumulative || 0}
                          </p>
                          <p className="text-sm text-white/50">Total Registrations</p>
                        </div>
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5 text-center">
                          <p className="text-3xl font-bold text-blue-400">
                            {viewsData[viewsData.length - 1]?.cumulative || 0}
                          </p>
                          <p className="text-sm text-white/50">Total Views</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Demographics Tab */}
                  {activeTab === 'demographics' && demographics && (
                    <div className="space-y-6">
                      <div className="text-center mb-4">
                        <p className="text-3xl font-bold text-white">{demographics.total_registrants}</p>
                        <p className="text-sm text-white/50">Total Registrants</p>
                      </div>

                      {/* User Type Distribution */}
                      <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                        <h3 className="text-lg font-semibold text-white mb-4">User Type Distribution</h3>
                        <div className="space-y-3">
                          {Object.entries(demographics.user_type_distribution).map(([type, count]) => {
                            const percentage = (count / demographics.total_registrants) * 100;
                            return (
                              <div key={type}>
                                <div className="flex justify-between text-sm mb-1">
                                  <span className="text-white/70 capitalize">{type.replace('_', ' ')}</span>
                                  <span className="text-white">{count} ({percentage.toFixed(1)}%)</span>
                                </div>
                                <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                  <div
                                    className="h-full bg-gradient-to-r from-brand-pink to-brand-purple rounded-full"
                                    style={{ width: `${percentage}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      {/* University Distribution */}
                      {demographics.university_distribution && Object.keys(demographics.university_distribution).length > 0 && (
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <h3 className="text-lg font-semibold text-white mb-4">University Distribution</h3>
                          <div className="space-y-3">
                            {Object.entries(demographics.university_distribution)
                              .sort(([, a], [, b]) => b - a)
                              .slice(0, 5)
                              .map(([uni, count]) => {
                                const percentage = (count / demographics.total_registrants) * 100;
                                return (
                                  <div key={uni}>
                                    <div className="flex justify-between text-sm mb-1">
                                      <span className="text-white/70">{uni}</span>
                                      <span className="text-white">{count}</span>
                                    </div>
                                    <div className="h-2 bg-white/10 rounded-full overflow-hidden">
                                      <div
                                        className="h-full bg-gradient-to-r from-blue-500 to-cyan-400 rounded-full"
                                        style={{ width: `${percentage}%` }}
                                      />
                                    </div>
                                  </div>
                                );
                              })}
                          </div>
                        </div>
                      )}

                      {/* Question Response Analytics */}
                      {demographics.question_responses && demographics.question_responses.length > 0 && (
                        <div className="p-4 rounded-xl bg-white/[0.02] border border-white/5">
                          <h3 className="text-lg font-semibold text-white mb-4">Registration Questions</h3>
                          <div className="space-y-6">
                            {demographics.question_responses.map((q) => (
                              <div key={q.question_id} className="space-y-2">
                                <p className="text-sm text-white/70">{q.question_text}</p>
                                <p className="text-xs text-white/40">{q.total_responses} responses</p>
                                <div className="space-y-2">
                                  {Object.entries(q.option_counts)
                                    .sort(([, a], [, b]) => b - a)
                                    .map(([option, count]) => {
                                      const pct = q.total_responses > 0 ? (count / q.total_responses) * 100 : 0;
                                      return (
                                        <div key={option}>
                                          <div className="flex justify-between text-xs mb-1">
                                            <span className="text-white/60">{option}</span>
                                            <span className="text-white/80">{count} ({pct.toFixed(0)}%)</span>
                                          </div>
                                          <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                                            <div
                                              className="h-full bg-emerald-500 rounded-full"
                                              style={{ width: `${pct}%` }}
                                            />
                                          </div>
                                        </div>
                                      );
                                    })}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
