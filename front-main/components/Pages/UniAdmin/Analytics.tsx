import React, { useState, useEffect, useMemo } from 'react';
import {
  Users,
  Calendar,
  UserCheck,
  Eye,
  Heart,
  MessageCircle,
  Bookmark,
  TrendingUp,
  UserPlus,
  BarChart3,
  RefreshCw,
  ChevronRight,
  Activity,
  Globe,
  Lock
} from 'lucide-react';
import { PageType } from '../../../types';
import uniAdminService, { AnalyticsData } from '../../../services/uniAdminService';

type ChartTab = 'views' | 'likes' | 'comments' | 'attendees' | 'event_creation' | 'user_growth';

const chartTabsList: { key: ChartTab; label: string; icon: React.ElementType }[] = [
  { key: 'views', label: 'Views', icon: Eye },
  { key: 'likes', label: 'Likes', icon: Heart },
  { key: 'comments', label: 'Comments', icon: MessageCircle },
  { key: 'attendees', label: 'Attendees', icon: UserCheck },
  { key: 'event_creation', label: 'Events', icon: Calendar },
  { key: 'user_growth', label: 'Users', icon: UserPlus },
];

const AnalyticsChart: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ChartTab>('views');
  const [chartData, setChartData] = useState<AnalyticsData | null>(null);
  const [chartLoading, setChartLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setChartLoading(true);
      try {
        const data = await uniAdminService.getAnalytics(7);
        if (!cancelled) setChartData(data);
      } catch (err) {
        console.error('Failed to load chart data:', err);
      } finally {
        if (!cancelled) setChartLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const getData = (tab: ChartTab): { date: string; count: number }[] => {
    if (!chartData) return [];
    switch (tab) {
      case 'views': return chartData.view_trend ?? [];
      case 'likes': return chartData.like_trend ?? [];
      case 'comments': return chartData.comment_trend ?? [];
      case 'attendees': return chartData.registration_trend ?? [];
      case 'event_creation': return chartData.event_creation ?? [];
      case 'user_growth': return chartData.user_growth ?? [];
      default: return [];
    }
  };

  const data = getData(activeTab);
  const maxValue = useMemo(() => Math.max(...data.map(d => d.count), 1), [data]);
  const total = useMemo(() => data.reduce((a, b) => a + b.count, 0), [data]);
  const peakIdx = useMemo(() => {
    let idx = 0;
    for (let i = 1; i < data.length; i++) {
      if (data[i].count > data[idx].count) idx = i;
    }
    return idx;
  }, [data]);

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
      <h4 className="text-gray-900 font-semibold mb-4 flex items-center gap-2">
        <Activity size={18} className="text-[#FF0000]" />
        Weekly Analytics
      </h4>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {chartTabsList.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium text-sm transition-all whitespace-nowrap ${
              activeTab === tab.key
                ? 'bg-[#FF0000] text-white'
                : 'text-gray-500 hover:bg-gray-100'
            }`}
          >
            <tab.icon size={16} />
            {tab.label}
          </button>
        ))}
      </div>

      {chartLoading ? (
        <div className="flex items-center justify-center py-16">
          <RefreshCw size={24} className="text-[#FF0000] animate-spin" />
        </div>
      ) : data.length > 0 ? (
        <>
          {/* Bar Chart */}
          <div className="flex items-end gap-2 sm:gap-3 h-48 mb-2">
            {data.map((item, i) => {
              const heightPct = maxValue > 0 ? (item.count / maxValue) * 100 : 0;
              const isMax = item.count === data[peakIdx].count && item.count > 0;
              return (
                <div key={i} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group">
                  <span className={`text-xs font-semibold tabular-nums opacity-0 group-hover:opacity-100 transition-opacity ${isMax ? 'text-[#FF0000]' : 'text-gray-500'}`}>
                    {item.count}
                  </span>
                  <div
                    className={`w-full rounded-lg transition-all duration-300 ${isMax ? 'bg-[#FF0000]' : 'bg-red-100 group-hover:bg-red-200'}`}
                    style={{ height: `${Math.max(heightPct, 2)}%` }}
                  />
                  <span className="text-[11px] text-gray-400 font-medium">{days[i] || ''}</span>
                </div>
              );
            })}
          </div>

          {/* Summary */}
          <div className="flex gap-6 mt-4 pt-4 border-t border-gray-100">
            <div>
              <p className="text-gray-400 text-xs">Total This Week</p>
              <p className="text-xl font-bold text-[#FF0000]">{total.toLocaleString()}</p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Daily Average</p>
              <p className="text-xl font-bold text-gray-900">
                {Math.round(total / 7).toLocaleString()}
              </p>
            </div>
            <div>
              <p className="text-gray-400 text-xs">Peak Day</p>
              <p className="text-xl font-bold text-gray-900">
                {days[peakIdx] || '-'}
              </p>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center py-12 text-gray-400">
          <BarChart3 size={32} className="mx-auto mb-2 opacity-50" />
          <p className="text-sm">No data available</p>
        </div>
      )}
    </div>
  );
};

interface AnalyticsProps {
  onNavigate: (page: PageType, data?: any) => void;
  onSwitchTab: (tab: 'users' | 'events' | 'overview', filters?: { role: string; status: string }) => void;
}

export const Analytics: React.FC<AnalyticsProps> = ({ onNavigate, onSwitchTab }) => {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const data = await uniAdminService.getAnalytics(7);
        setAnalytics(data);
      } catch (err) {
        console.error('Failed to load analytics:', err);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const verifiedTypeLabels: Record<string, string> = { student: 'Students', unihost: 'University Hosts', professor: 'Professors' };
  const verifiedTypeColors: Record<string, string> = { student: 'from-gray-500 to-gray-400', unihost: 'from-gray-500 to-gray-400', professor: 'from-gray-500 to-gray-400' };
  const verifiedTypeOrder = ['student', 'unihost', 'professor'];

  if (isLoading) return <div className="flex items-center justify-center py-20"><RefreshCw size={32} className="text-[#FF0000] animate-spin" /></div>;
  if (!analytics) return <div className="text-center py-12 text-gray-400"><BarChart3 size={48} className="mx-auto mb-4 opacity-50" /><p>Failed to load analytics</p></div>;

  // Filter user type distribution to only verified types
  const filteredDistribution = verifiedTypeOrder
    .map(type => ({ type, count: analytics.user_type_distribution[type] || 0 }))
    .filter(item => item.count > 0);
  const totalVerifiedTypes = filteredDistribution.reduce((a, b) => a + b.count, 0) || 1;

  // Event visibility
  const publicCount = analytics.event_visibility?.public ?? 0;
  const privateCount = analytics.event_visibility?.private ?? 0;
  const totalEvents = publicCount + privateCount || 1;
  const publicPct = (publicCount / totalEvents) * 100;
  const privatePct = (privateCount / totalEvents) * 100;

  const s = analytics.summary;
  const statCards: { label: string; value: number; icon: React.ElementType; onClick?: () => void }[] = [
    { label: 'Total Verified Users', value: s.total_verified_users ?? 0, icon: Users, onClick: () => onSwitchTab('users', { role: 'all', status: 'verified' }) },
    { label: 'Total Events', value: s.total_events ?? 0, icon: Calendar, onClick: () => onSwitchTab('events') },
    { label: 'Total Views', value: s.total_views ?? 0, icon: Eye },
    { label: 'Total Attendees', value: s.total_registrations ?? 0, icon: UserCheck },
    { label: 'Total Likes', value: s.total_likes ?? 0, icon: Heart },
    { label: 'Total Comments', value: s.total_comments ?? 0, icon: MessageCircle },
    { label: 'Total Wishlisted', value: s.total_wishlisted ?? 0, icon: Bookmark },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
        <TrendingUp size={20} className="text-[#FF0000]" />
        University Analytics
      </h3>

      {/* Summary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, idx) => {
          const isClickable = !!stat.onClick;
          const Tag = isClickable ? 'button' : 'div';
          return (
            <Tag
              key={idx}
              onClick={stat.onClick}
              className={`group p-5 rounded-2xl bg-white border border-gray-200 shadow-sm text-left ${isClickable ? 'cursor-pointer hover:bg-red-50/50 hover:border-red-100 transition-all' : ''}`}
            >
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                  <stat.icon size={24} className="text-[#FF0000]" />
                </div>
                <div className="flex-1">
                  <p className="text-2xl text-gray-900 font-normal">{stat.value.toLocaleString()}</p>
                  <p className="text-gray-500 text-sm">{stat.label}</p>
                </div>
                {isClickable && <ChevronRight size={18} className="text-gray-300 group-hover:text-[#FF0000] transition-colors" />}
              </div>
            </Tag>
          );
        })}
      </div>

      {/* User Type Distribution (Verified Only) */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h4 className="text-gray-900 font-semibold mb-4 flex items-center gap-2">
          <Users size={18} className="text-[#FF0000]" />
          User Type Distribution
        </h4>
        {filteredDistribution.length > 0 ? (
          <div className="space-y-3">
            {filteredDistribution.map(({ type, count }) => {
              const pct = (count / totalVerifiedTypes) * 100;
              return (
                <div key={type}>
                  <div className="flex items-center justify-between text-sm mb-1">
                    <span className="text-gray-700">{verifiedTypeLabels[type] || type}</span>
                    <span className="text-gray-500">{count} ({pct.toFixed(1)}%)</span>
                  </div>
                  <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                    <div className={`h-full bg-gradient-to-r ${verifiedTypeColors[type] || 'from-gray-500 to-gray-400'} rounded-full transition-all duration-500`} style={{ width: `${Math.max(pct, 1)}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-6 text-gray-400">
            <p className="text-sm">No verified users yet</p>
          </div>
        )}
      </div>

      {/* Tabbed Analytics Chart (independent data) */}
      <AnalyticsChart />

      {/* Event Visibility */}
      <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
        <h4 className="text-gray-900 font-semibold mb-4 flex items-center gap-2">
          <BarChart3 size={18} className="text-[#FF0000]" />
          Event Visibility
        </h4>
        {(publicCount > 0 || privateCount > 0) ? (
          <div className="space-y-4">
            {/* Bars */}
            <div className="flex items-end gap-4 sm:gap-6 h-40">
              {/* Public */}
              <div className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-sm font-semibold text-gray-900">{publicCount}</span>
                <div
                  className="w-full rounded-lg bg-gray-400 transition-all duration-500"
                  style={{ height: `${Math.max(publicPct, 4)}%` }}
                />
                <div className="flex items-center gap-1.5 mt-1">
                  <Globe size={14} className="text-gray-500" />
                  <span className="text-xs text-gray-600 font-medium">Public</span>
                </div>
              </div>
              {/* Private */}
              <div className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                <span className="text-sm font-semibold text-gray-900">{privateCount}</span>
                <div
                  className="w-full rounded-lg bg-gray-300 transition-all duration-500"
                  style={{ height: `${Math.max(privatePct, 4)}%` }}
                />
                <div className="flex items-center gap-1.5 mt-1">
                  <Lock size={14} className="text-gray-500" />
                  <span className="text-xs text-gray-600 font-medium">Private</span>
                </div>
              </div>
            </div>

            {/* Summary */}
            <div className="flex gap-6 pt-4 border-t border-gray-100">
              <div>
                <p className="text-gray-400 text-xs">Public Events</p>
                <p className="text-lg font-bold text-gray-900">{publicPct.toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Private Events</p>
                <p className="text-lg font-bold text-gray-900">{privatePct.toFixed(0)}%</p>
              </div>
              <div>
                <p className="text-gray-400 text-xs">Total</p>
                <p className="text-lg font-bold text-gray-900">{publicCount + privateCount}</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="text-center py-6 text-gray-400">
            <BarChart3 size={32} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">No events yet</p>
          </div>
        )}
      </div>
    </div>
  );
};
