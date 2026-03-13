import React, { useState, useEffect } from 'react';
import {
  Users,
  Calendar,
  Settings,
  BarChart3,
  Shield,
  Bell,
  Search,
  CheckCircle,
  XCircle,
  Clock,
  Building2,
  GraduationCap,
  UserCheck,
  ChevronRight,
  RefreshCw,
  User,
  Mail,
  Globe,
  Trash2,
  ToggleLeft,
  ToggleRight,
  Crown,
  AlertTriangle,
  UserCog,
  Flag
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import superAdminService, { PlatformStats, SuperAdminUser, UserListResponse, University, UniversitiesResponse } from '../../../services/superAdminService';
import reportService, { ReportItem } from '../../../services/reportService';

interface SuperAdminDashboardProps {
  onNavigate: (page: PageType, data?: any) => void;
}

type TabType = 'overview' | 'users' | 'universities' | 'settings' | 'analytics' | 'reports';

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({ onNavigate }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<TabType>('overview');
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [pendingUsers, setPendingUsers] = useState<UserListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Fetch data on mount
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [statsData, pendingData] = await Promise.all([
        superAdminService.getStats(),
        superAdminService.getPendingUsers()
      ]);
      setStats(statsData);
      setPendingUsers(pendingData);
    } catch (err: any) {
      console.error('Failed to load super admin data:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyUser = async (userId: string, action: 'verify' | 'reject', reason?: string) => {
    try {
      await superAdminService.verifyUser(userId, action, reason);
      // Reload data after action
      await loadData();
    } catch (err: any) {
      console.error('Failed to verify/reject user:', err);
      setError(err.message || 'Action failed');
    }
  };

  const tabs = [
    { id: 'overview' as TabType, label: 'Overview', icon: BarChart3 },
    { id: 'users' as TabType, label: 'Users', icon: Users },
    { id: 'universities' as TabType, label: 'Universities', icon: Building2 },
    { id: 'settings' as TabType, label: 'Settings', icon: Settings },
    { id: 'analytics' as TabType, label: 'Analytics', icon: BarChart3 },
    { id: 'reports' as TabType, label: 'Reports', icon: Flag },
  ];

  return (
    <div className="min-h-screen pt-20 pb-12 text-gray-900">
      <div className="container mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-yellow-500/20 to-orange-500/20 flex items-center justify-center">
              <Crown size={24} className="text-yellow-500" />
            </div>
            <div>
              <h1 className="text-3xl font-bold text-white">Super Admin</h1>
              <p className="text-white/50 text-sm">Platform Administrator - {user?.email}</p>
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
                  ? 'bg-yellow-500 text-black shadow-lg shadow-yellow-500/25'
                  : 'bg-white/5 text-white/60 hover:bg-white/10 hover:text-white'
              }`}
            >
              <tab.icon size={18} />
              {tab.label}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-red-500/20 border border-red-500/30 text-red-400">
            {error}
            <button
              onClick={() => setError(null)}
              className="ml-2 text-red-300 hover:text-red-200 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <RefreshCw size={32} className="text-yellow-500 animate-spin" />
          </div>
        ) : (
          <div>
            {activeTab === 'overview' && (
              <OverviewTab
                stats={stats}
                pendingUsers={pendingUsers}
                onNavigate={onNavigate}
                onVerify={handleVerifyUser}
                onRefresh={loadData}
              />
            )}
            {activeTab === 'users' && (
              <UsersTab
                pendingUsers={pendingUsers}
                onVerify={handleVerifyUser}
                onRefresh={loadData}
                onNavigate={onNavigate}
              />
            )}
            {activeTab === 'universities' && <UniversitiesTab onNavigate={onNavigate} />}
            {activeTab === 'settings' && <SettingsTab />}
            {activeTab === 'analytics' && <AnalyticsTab stats={stats} />}
            {activeTab === 'reports' && <ReportsTab />}
          </div>
        )}
      </div>
    </div>
  );
};

// Overview Tab
interface OverviewTabProps {
  stats: PlatformStats | null;
  pendingUsers: UserListResponse | null;
  onNavigate: (page: PageType, data?: any) => void;
  onVerify: (userId: string, action: 'verify' | 'reject', reason?: string) => Promise<void>;
  onRefresh: () => Promise<void>;
}

const OverviewTab: React.FC<OverviewTabProps> = ({ stats, pendingUsers, onNavigate, onVerify, onRefresh }) => {
  const totalPending = (stats?.pending_hosts || 0) + (stats?.pending_students || 0) + (stats?.pending_uni_admins || 0);

  const statCards = [
    {
      label: 'Total Users',
      value: stats?.total_users || 0,
      icon: Users,
      color: 'from-blue-500/20 to-blue-600/20',
      iconColor: 'text-blue-400'
    },
    {
      label: 'Active Users',
      value: stats?.active_users || 0,
      icon: UserCheck,
      color: 'from-green-500/20 to-emerald-500/20',
      iconColor: 'text-green-400'
    },
    {
      label: 'Total Events',
      value: stats?.total_events || 0,
      icon: Calendar,
      color: 'from-purple-500/20 to-pink-500/20',
      iconColor: 'text-purple-400'
    },
    {
      label: 'Universities',
      value: stats?.total_universities || 0,
      icon: Building2,
      color: 'from-indigo-500/20 to-blue-500/20',
      iconColor: 'text-indigo-400'
    },
    {
      label: 'Pending Approvals',
      value: totalPending,
      icon: Clock,
      color: 'from-yellow-500/20 to-orange-500/20',
      iconColor: 'text-yellow-400'
    },
    {
      label: 'Verified Users',
      value: stats?.verified_users || 0,
      icon: CheckCircle,
      color: 'from-teal-500/20 to-cyan-500/20',
      iconColor: 'text-teal-400'
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {statCards.map((stat, index) => (
          <div
            key={index}
            className={`p-6 rounded-2xl bg-gradient-to-br ${stat.color} border border-white/10`}
          >
            <div className="flex items-center justify-between mb-4">
              <stat.icon size={24} className={stat.iconColor} />
            </div>
            <p className="text-3xl font-bold text-white mb-1">{stat.value}</p>
            <p className="text-white/50 text-sm">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Pending Verifications Summary */}
      {totalPending > 0 && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-white">Pending Approvals</h2>
            <button
              onClick={onRefresh}
              className="flex items-center gap-2 text-white/50 hover:text-white transition-colors"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* Pending Hosts */}
            {(stats?.pending_hosts || 0) > 0 && (
              <div className="p-4 rounded-xl bg-orange-500/10 border border-orange-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <Building2 size={20} className="text-orange-400" />
                  <span className="text-white font-medium">Pending Hosts</span>
                </div>
                <p className="text-2xl font-bold text-orange-400">{stats?.pending_hosts || 0}</p>
                <p className="text-white/40 text-sm">Event organizers awaiting approval</p>
              </div>
            )}

            {/* Pending Students */}
            {(stats?.pending_students || 0) > 0 && (
              <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <GraduationCap size={20} className="text-blue-400" />
                  <span className="text-white font-medium">Pending Students</span>
                </div>
                <p className="text-2xl font-bold text-blue-400">{stats?.pending_students || 0}</p>
                <p className="text-white/40 text-sm">Students awaiting verification</p>
              </div>
            )}

            {/* Pending Uni Admins */}
            {(stats?.pending_uni_admins || 0) > 0 && (
              <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30">
                <div className="flex items-center gap-2 mb-2">
                  <Shield size={20} className="text-purple-400" />
                  <span className="text-white font-medium">Pending Uni Admins</span>
                </div>
                <p className="text-2xl font-bold text-purple-400">{stats?.pending_uni_admins || 0}</p>
                <p className="text-white/40 text-sm">University admins awaiting approval</p>
              </div>
            )}
          </div>

          {/* Recent Pending Users List */}
          {pendingUsers && pendingUsers.users.length > 0 && (
            <div className="mt-6 bg-white/5 rounded-2xl border border-white/10">
              <div className="p-4 border-b border-white/10">
                <h3 className="text-white font-medium">Recent Pending Users</h3>
              </div>
              <div className="divide-y divide-white/5">
                {pendingUsers.users.slice(0, 5).map(user => (
                  <PendingUserCard key={user.id} user={user} onVerify={onVerify} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <QuickActionCard
            icon={UserCheck}
            title="Approve Hosts"
            description="Review and approve pending event organizer accounts"
            onClick={() => {}}
            badge={stats?.pending_hosts ? `${stats.pending_hosts} pending` : undefined}
          />
          <QuickActionCard
            icon={GraduationCap}
            title="Verify Students"
            description="Review and verify pending student accounts"
            onClick={() => {}}
            badge={stats?.pending_students ? `${stats.pending_students} pending` : undefined}
          />
          <QuickActionCard
            icon={Building2}
            title="Manage Universities"
            description="View and manage registered universities"
            onClick={() => {}}
            badge={`${stats?.total_universities || 0} universities`}
          />
          <QuickActionCard
            icon={UserCog}
            title="Manage Users"
            description="View, edit, and manage all platform users"
            onClick={() => {}}
          />
          <QuickActionCard
            icon={Calendar}
            title="View All Events"
            description="Browse and manage all events on the platform"
            onClick={() => onNavigate('allevents')}
          />
          <QuickActionCard
            icon={Shield}
            title="Assign Uni Admins"
            description="Assign users as university administrators"
            onClick={() => {}}
          />
        </div>
      </div>

      {/* Recent Activity */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">Recent Activity</h2>
        <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
          <div className="text-center py-8 text-white/40">
            <Bell size={48} className="mx-auto mb-4 opacity-50" />
            <p>No recent activity</p>
            <p className="text-sm">Activity will appear here as users register and events are created</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Pending User Card Component
const PendingUserCard: React.FC<{
  user: SuperAdminUser;
  onVerify: (userId: string, action: 'verify' | 'reject', reason?: string) => Promise<void>;
}> = ({ user, onVerify }) => {
  const [isLoading, setIsLoading] = useState(false);

  const handleAction = async (action: 'verify' | 'reject') => {
    setIsLoading(true);
    try {
      await onVerify(user.id, action);
    } finally {
      setIsLoading(false);
    }
  };

  const getUserTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'host': 'Event Host',
      'student': 'Student',
      'unihost': 'University Host',
      'uni_admin': 'University Admin',
      'user': 'Regular User'
    };
    return labels[type] || type;
  };

  const getUserTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      'host': 'text-orange-400 bg-orange-500/20',
      'student': 'text-blue-400 bg-blue-500/20',
      'unihost': 'text-purple-400 bg-purple-500/20',
      'uni_admin': 'text-yellow-400 bg-yellow-500/20',
      'user': 'text-gray-400 bg-gray-500/20'
    };
    return colors[type] || 'text-gray-400 bg-gray-500/20';
  };

  return (
    <div className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center">
          <User size={20} className="text-white/40" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <p className="text-white font-medium">{user.name || user.first_name || 'Unknown'}</p>
            <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getUserTypeColor(user.user_type)}`}>
              {getUserTypeLabel(user.user_type)}
            </span>
          </div>
          <p className="text-white/40 text-sm flex items-center gap-1">
            <Mail size={12} />
            {user.email}
          </p>
          {user.company_name && (
            <p className="text-white/30 text-xs">{user.company_name}</p>
          )}
          {user.university_name && (
            <p className="text-white/30 text-xs flex items-center gap-1">
              <Building2 size={10} />
              {user.university_name}
            </p>
          )}
        </div>
      </div>
      <div className="flex items-center gap-2">
        <button
          onClick={() => handleAction('reject')}
          disabled={isLoading}
          className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
        >
          <XCircle size={18} />
        </button>
        <button
          onClick={() => handleAction('verify')}
          disabled={isLoading}
          className="p-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors disabled:opacity-50"
        >
          <CheckCircle size={18} />
        </button>
      </div>
    </div>
  );
};

// Quick Action Card Component
const QuickActionCard: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
  badge?: string;
}> = ({ icon: Icon, title, description, onClick, badge }) => (
  <button
    onClick={onClick}
    className="p-6 rounded-2xl bg-white/5 border border-white/10 hover:bg-white/10 hover:border-white/20 transition-all text-left group"
  >
    <div className="flex items-start justify-between mb-4">
      <div className="w-12 h-12 rounded-xl bg-yellow-500/20 flex items-center justify-center">
        <Icon size={24} className="text-yellow-500" />
      </div>
      {badge && (
        <span className="px-2 py-1 rounded-full bg-yellow-500/20 text-yellow-400 text-xs font-medium">
          {badge}
        </span>
      )}
    </div>
    <h3 className="text-lg font-semibold text-white mb-1 group-hover:text-yellow-500 transition-colors">
      {title}
    </h3>
    <p className="text-white/50 text-sm">{description}</p>
    <div className="flex items-center gap-1 mt-4 text-yellow-500 text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
      Go to {title.toLowerCase()} <ChevronRight size={16} />
    </div>
  </button>
);

// Users Tab
interface UsersTabProps {
  pendingUsers: UserListResponse | null;
  onVerify: (userId: string, action: 'verify' | 'reject', reason?: string) => Promise<void>;
  onRefresh: () => Promise<void>;
  onNavigate: (page: PageType, data?: any) => void;
}

const UsersTab: React.FC<UsersTabProps> = ({ pendingUsers, onVerify, onRefresh, onNavigate }) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filterRole, setFilterRole] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [allUsers, setAllUsers] = useState<UserListResponse | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [processingUserId, setProcessingUserId] = useState<string | null>(null);

  useEffect(() => {
    loadAllUsers();
  }, [filterRole, filterStatus, searchQuery]);

  const loadAllUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const data = await superAdminService.getUsers({
        user_type: filterRole !== 'all' ? filterRole : undefined,
        verification_status: filterStatus !== 'all' ? filterStatus : undefined,
        search: searchQuery || undefined,
        limit: 100
      });
      setAllUsers(data);
    } catch (err) {
      console.error('Failed to load users:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const handleVerify = async (userId: string, action: 'verify' | 'reject') => {
    setProcessingUserId(userId);
    try {
      await onVerify(userId, action);
      await loadAllUsers();
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleToggleActive = async (userId: string) => {
    setProcessingUserId(userId);
    try {
      await superAdminService.toggleUserActive(userId);
      await loadAllUsers();
    } catch (err) {
      console.error('Failed to toggle user active status:', err);
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!confirm('Are you sure you want to delete this user? This action cannot be undone.')) {
      return;
    }
    setProcessingUserId(userId);
    try {
      await superAdminService.deleteUser(userId);
      await loadAllUsers();
    } catch (err) {
      console.error('Failed to delete user:', err);
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleUserClick = (userId: string) => {
    onNavigate('userprofile', { userId });
  };

  const handleRefresh = async () => {
    await Promise.all([onRefresh(), loadAllUsers()]);
  };

  const getUserTypeLabel = (type: string) => {
    const labels: Record<string, string> = {
      'host': 'Host',
      'student': 'Student',
      'unihost': 'Uni Host',
      'uni_admin': 'Uni Admin',
      'super_admin': 'Super Admin',
      'user': 'User'
    };
    return labels[type] || type;
  };

  const getUserTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      'host': 'text-orange-400 bg-orange-500/20',
      'student': 'text-blue-400 bg-blue-500/20',
      'unihost': 'text-purple-400 bg-purple-500/20',
      'uni_admin': 'text-yellow-400 bg-yellow-500/20',
      'super_admin': 'text-red-400 bg-red-500/20',
      'user': 'text-gray-400 bg-gray-500/20'
    };
    return colors[type] || 'text-gray-400 bg-gray-500/20';
  };

  const getStatusBadge = (status: string, emailVerified: boolean) => {
    if (!emailVerified) {
      return <span className="px-2 py-0.5 rounded-full text-xs font-medium text-red-400 bg-red-500/20">Email Not Verified</span>;
    }
    const badges: Record<string, { color: string; label: string }> = {
      'verified': { color: 'text-green-400 bg-green-500/20', label: 'Verified' },
      'pending': { color: 'text-yellow-400 bg-yellow-500/20', label: 'Pending' },
      'rejected': { color: 'text-red-400 bg-red-500/20', label: 'Rejected' }
    };
    const badge = badges[status] || { color: 'text-gray-400 bg-gray-500/20', label: status };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>{badge.label}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            placeholder="Search users by name, email, or username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-yellow-500/50"
          />
        </div>
        <select
          value={filterRole}
          onChange={(e) => setFilterRole(e.target.value)}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-yellow-500/50"
        >
          <option value="all">All Roles</option>
          <option value="user">Regular Users</option>
          <option value="host">Hosts</option>
          <option value="student">Students</option>
          <option value="unihost">University Hosts</option>
          <option value="uni_admin">University Admins</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-yellow-500/50"
        >
          <option value="all">All Status</option>
          <option value="verified">Verified</option>
          <option value="pending">Pending</option>
          <option value="rejected">Rejected</option>
        </select>
        <button
          onClick={handleRefresh}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors flex items-center gap-2"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* Users Summary */}
      <div className="flex gap-4 text-sm text-white/60">
        <span>Total: {allUsers?.total || 0}</span>
        <span>Pending: {allUsers?.pending_count || 0}</span>
      </div>

      {/* Users List */}
      <div className="bg-white/5 rounded-2xl border border-white/10">
        <div className="p-6 border-b border-white/10">
          <h3 className="text-lg font-semibold text-white">All Users</h3>
          <p className="text-white/50 text-sm">{allUsers?.users.length || 0} users found</p>
        </div>

        {isLoadingUsers ? (
          <div className="p-8 flex justify-center">
            <RefreshCw size={24} className="text-yellow-500 animate-spin" />
          </div>
        ) : allUsers && allUsers.users.length > 0 ? (
          <div className="divide-y divide-white/5">
            {allUsers.users.map(user => (
              <div
                key={user.id}
                className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors"
              >
                <div
                  className="flex items-center gap-4 flex-grow cursor-pointer"
                  onClick={() => handleUserClick(user.id)}
                >
                  <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                    <User size={24} className="text-white/40" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <p className="text-white font-medium hover:text-yellow-500 transition-colors">
                        {user.name || `${user.first_name || ''} ${user.last_name || ''}`.trim() || 'Unknown'}
                      </p>
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${getUserTypeColor(user.user_type)}`}>
                        {getUserTypeLabel(user.user_type)}
                      </span>
                      {getStatusBadge(user.verification_status, user.email_verified)}
                      {!user.is_active && (
                        <span className="px-2 py-0.5 rounded-full text-xs font-medium text-gray-400 bg-gray-500/20">
                          Inactive
                        </span>
                      )}
                    </div>
                    <p className="text-white/40 text-sm">{user.email}</p>
                    <div className="flex gap-4 text-white/30 text-xs">
                      {user.username && <span>@{user.username}</span>}
                      {user.university_name && (
                        <span className="flex items-center gap-1">
                          <Building2 size={10} />
                          {user.university_name}
                        </span>
                      )}
                      {user.company_name && <span>{user.company_name}</span>}
                      <span>Joined: {new Date(user.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-2">
                  {user.verification_status === 'pending' && (
                    <>
                      <button
                        onClick={() => handleVerify(user.id, 'reject')}
                        disabled={processingUserId === user.id}
                        className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                        title="Reject"
                      >
                        <XCircle size={16} />
                      </button>
                      <button
                        onClick={() => handleVerify(user.id, 'verify')}
                        disabled={processingUserId === user.id}
                        className="p-2 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors disabled:opacity-50"
                        title="Approve"
                      >
                        <CheckCircle size={16} />
                      </button>
                    </>
                  )}

                  {/* Toggle Active */}
                  <button
                    onClick={() => handleToggleActive(user.id)}
                    disabled={processingUserId === user.id || user.user_type === 'super_admin'}
                    className={`p-2 rounded-lg transition-colors disabled:opacity-50 ${
                      user.is_active
                        ? 'bg-green-500/20 text-green-400 hover:bg-green-500/30'
                        : 'bg-gray-500/20 text-gray-400 hover:bg-gray-500/30'
                    }`}
                    title={user.is_active ? 'Deactivate' : 'Activate'}
                  >
                    {user.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                  </button>

                  {/* Delete */}
                  <button
                    onClick={() => handleDeleteUser(user.id)}
                    disabled={processingUserId === user.id || user.user_type === 'super_admin'}
                    className="p-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-colors disabled:opacity-50"
                    title="Delete User"
                  >
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-white/40">
            <Users size={48} className="mx-auto mb-4 opacity-50" />
            <p>No users found</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Universities Tab
interface UniversitiesTabProps {
  onNavigate: (page: PageType, data?: any) => void;
}

const UniversitiesTab: React.FC<UniversitiesTabProps> = ({ onNavigate }) => {
  const [universities, setUniversities] = useState<UniversitiesResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadUniversities();
  }, []);

  const loadUniversities = async () => {
    setIsLoading(true);
    try {
      const data = await superAdminService.getUniversities();
      setUniversities(data);
    } catch (err) {
      console.error('Failed to load universities:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const filteredUniversities = (universities?.universities || []).filter(uni => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      return uni.name.toLowerCase().includes(query) || uni.domain.toLowerCase().includes(query);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Search */}
      <div className="flex flex-col sm:flex-row gap-4">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            placeholder="Search universities by name or domain..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white placeholder-white/40 focus:outline-none focus:border-yellow-500/50"
          />
        </div>
        <button
          onClick={loadUniversities}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors flex items-center gap-2"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* Universities List */}
      <div className="bg-white/5 rounded-2xl border border-white/10">
        <div className="p-6 border-b border-white/10">
          <h3 className="text-lg font-semibold text-white">Registered Universities</h3>
          <p className="text-white/50 text-sm">{universities?.total || 0} universities</p>
        </div>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <RefreshCw size={24} className="text-yellow-500 animate-spin" />
          </div>
        ) : filteredUniversities.length > 0 ? (
          <div className="divide-y divide-white/5">
            {filteredUniversities.map(uni => (
              <div key={uni.id} className="p-4 flex items-center justify-between hover:bg-white/5 transition-colors">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-indigo-500/20 flex items-center justify-center">
                    <Building2 size={24} className="text-indigo-400" />
                  </div>
                  <div>
                    <p className="text-white font-medium">{uni.name}</p>
                    <div className="flex items-center gap-4 text-white/40 text-sm">
                      <span className="flex items-center gap-1">
                        <Globe size={12} />
                        {uni.domain}
                      </span>
                      <span className="flex items-center gap-1">
                        <Shield size={12} />
                        {uni.admin_count} admins
                      </span>
                      <span className="flex items-center gap-1">
                        <Users size={12} />
                        {uni.user_count} users
                      </span>
                    </div>
                    <p className="text-white/30 text-xs">
                      Created: {new Date(uni.created_at).toLocaleDateString()}
                    </p>
                  </div>
                </div>
                <ChevronRight size={20} className="text-white/30" />
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-white/40">
            <Building2 size={48} className="mx-auto mb-4 opacity-50" />
            <p>No universities found</p>
          </div>
        )}
      </div>
    </div>
  );
};

// Settings Tab
const SettingsTab: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Platform Settings</h3>

        <div className="space-y-6">
          {/* Registration Settings */}
          <div className="pb-6 border-b border-white/10">
            <h4 className="text-white font-medium mb-4">Registration Settings</h4>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded bg-white/10 border-white/20" />
                <span className="text-white/80">Require email verification for all users</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded bg-white/10 border-white/20" />
                <span className="text-white/80">Require admin approval for hosts</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded bg-white/10 border-white/20" />
                <span className="text-white/80">Require admin approval for students</span>
              </label>
            </div>
          </div>

          {/* Notification Settings */}
          <div className="pb-6 border-b border-white/10">
            <h4 className="text-white font-medium mb-4">Notification Settings</h4>
            <div className="space-y-4">
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded bg-white/10 border-white/20" />
                <span className="text-white/80">Send email on new user registration</span>
              </label>
              <label className="flex items-center gap-3 cursor-pointer">
                <input type="checkbox" defaultChecked className="w-5 h-5 rounded bg-white/10 border-white/20" />
                <span className="text-white/80">Send email on pending approval requests</span>
              </label>
            </div>
          </div>

          {/* Coming Soon */}
          <div className="text-center py-4 text-white/40">
            <Settings size={24} className="mx-auto mb-2 opacity-50" />
            <p className="text-sm">More settings coming soon</p>
          </div>
        </div>
      </div>
    </div>
  );
};

// Analytics Tab
interface AnalyticsTabProps {
  stats: PlatformStats | null;
}

const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ stats }) => {
  return (
    <div className="space-y-6">
      {/* User Distribution */}
      <div className="bg-white/5 rounded-2xl border border-white/10 p-6">
        <h3 className="text-lg font-semibold text-white mb-4">Platform Overview</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/30">
            <p className="text-blue-400 text-sm">Total Users</p>
            <p className="text-2xl font-bold text-white">{stats?.total_users || 0}</p>
          </div>
          <div className="p-4 rounded-xl bg-green-500/10 border border-green-500/30">
            <p className="text-green-400 text-sm">Active Users</p>
            <p className="text-2xl font-bold text-white">{stats?.active_users || 0}</p>
          </div>
          <div className="p-4 rounded-xl bg-purple-500/10 border border-purple-500/30">
            <p className="text-purple-400 text-sm">Total Events</p>
            <p className="text-2xl font-bold text-white">{stats?.total_events || 0}</p>
          </div>
          <div className="p-4 rounded-xl bg-indigo-500/10 border border-indigo-500/30">
            <p className="text-indigo-400 text-sm">Universities</p>
            <p className="text-2xl font-bold text-white">{stats?.total_universities || 0}</p>
          </div>
        </div>

        <div className="text-center py-8 text-white/40">
          <BarChart3 size={48} className="mx-auto mb-4 opacity-50" />
          <p>Detailed analytics coming soon</p>
          <p className="text-sm">Track user engagement, event metrics, and platform growth</p>
        </div>
      </div>
    </div>
  );
};

// Reports Tab
const ReportsTab: React.FC = () => {
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const loadReports = async () => {
    setIsLoading(true);
    try {
      const data = await reportService.getAdminReports({
        report_type: filterType !== 'all' ? filterType : undefined,
        status: filterStatus !== 'all' ? filterStatus : undefined,
      });
      setReports(data.reports);
      setTotal(data.total);
    } catch (err) {
      console.error('Failed to load reports:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReports();
  }, [filterType, filterStatus]);

  const handleStatusUpdate = async (reportId: string, status: 'reviewed' | 'dismissed') => {
    setProcessingId(reportId);
    try {
      await reportService.updateReportStatus(reportId, status);
      await loadReports();
    } catch (err) {
      console.error('Failed to update report status:', err);
    } finally {
      setProcessingId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    const badges: Record<string, { color: string; label: string }> = {
      pending: { color: 'text-yellow-400 bg-yellow-500/20', label: 'Pending' },
      reviewed: { color: 'text-green-400 bg-green-500/20', label: 'Reviewed' },
      dismissed: { color: 'text-gray-400 bg-gray-500/20', label: 'Dismissed' },
    };
    const badge = badges[status] || { color: 'text-gray-400 bg-gray-500/20', label: status };
    return <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${badge.color}`}>{badge.label}</span>;
  };

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-4">
        <select
          value={filterType}
          onChange={(e) => setFilterType(e.target.value)}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-yellow-500/50"
        >
          <option value="all">All Types</option>
          <option value="event">Event Reports</option>
          <option value="user">User Reports</option>
          <option value="contact">Contact Messages</option>
        </select>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white focus:outline-none focus:border-yellow-500/50"
        >
          <option value="all">All Status</option>
          <option value="pending">Pending</option>
          <option value="reviewed">Reviewed</option>
          <option value="dismissed">Dismissed</option>
        </select>
        <button
          onClick={loadReports}
          className="px-4 py-3 bg-white/5 border border-white/10 rounded-xl text-white hover:bg-white/10 transition-colors flex items-center gap-2"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      <div className="text-sm text-white/60">Total: {total}</div>

      {/* Reports List */}
      <div className="bg-white/5 rounded-2xl border border-white/10">
        <div className="p-6 border-b border-white/10">
          <h3 className="text-lg font-semibold text-white flex items-center gap-2">
            <Flag size={20} className="text-yellow-500" />
            Reports
          </h3>
          <p className="text-white/50 text-sm">{reports.length} reports found</p>
        </div>

        {isLoading ? (
          <div className="p-8 flex justify-center">
            <RefreshCw size={24} className="text-yellow-500 animate-spin" />
          </div>
        ) : reports.length > 0 ? (
          <div className="divide-y divide-white/5">
            {reports.map((report) => (
              <div key={report.id} className="p-4 hover:bg-white/5 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${
                        report.report_type === 'event' ? 'text-purple-400 bg-purple-500/20'
                        : report.report_type === 'contact' ? 'text-emerald-400 bg-emerald-500/20'
                        : 'text-blue-400 bg-blue-500/20'
                      }`}>
                        {report.report_type === 'event' ? 'Event' : report.report_type === 'contact' ? 'Contact' : 'User'}
                      </span>
                      {getStatusBadge(report.status)}
                    </div>
                    {report.report_type === 'contact' ? (
                      <>
                        <p className="text-white text-sm mb-1">
                          <span className="text-white/60">From</span>{' '}
                          <span className="font-medium">{report.contact_name || report.reporter?.name || 'Unknown'}</span>
                          <span className="text-white/40 mx-1">·</span>
                          <span className="text-emerald-400 text-xs">{report.contact_email}</span>
                        </p>
                        {report.subject && (
                          <p className="text-white/70 text-sm font-medium mb-0.5">{report.subject}</p>
                        )}
                        <p className="text-white/50 text-sm">{report.reason}</p>
                      </>
                    ) : (
                      <>
                        <p className="text-white text-sm mb-1">
                          <span className="text-white/60">Reported by</span>{' '}
                          <span className="font-medium">{report.reporter?.name || 'Unknown'}</span>
                          <span className="text-white/40 mx-1">&rarr;</span>
                          {report.report_type === 'event' ? (
                            <span className="font-medium text-purple-400">{report.reported_event?.title || 'Unknown Event'}</span>
                          ) : (
                            <span className="font-medium text-blue-400">{report.reported_user?.name || 'Unknown User'}</span>
                          )}
                        </p>
                        <p className="text-white/50 text-sm truncate">{report.reason}</p>
                      </>
                    )}
                    <p className="text-white/30 text-xs mt-1">
                      {new Date(report.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                  {report.status === 'pending' && (
                    <div className="flex items-center gap-2 ml-4">
                      <button
                        onClick={() => handleStatusUpdate(report.id, 'reviewed')}
                        disabled={processingId === report.id}
                        className="px-3 py-1.5 rounded-lg bg-green-500/20 text-green-400 hover:bg-green-500/30 transition-colors text-xs font-medium disabled:opacity-50"
                      >
                        Mark Reviewed
                      </button>
                      <button
                        onClick={() => handleStatusUpdate(report.id, 'dismissed')}
                        disabled={processingId === report.id}
                        className="px-3 py-1.5 rounded-lg bg-gray-500/20 text-gray-400 hover:bg-gray-500/30 transition-colors text-xs font-medium disabled:opacity-50"
                      >
                        Dismiss
                      </button>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-8 text-center text-white/40">
            <Flag size={48} className="mx-auto mb-4 opacity-50" />
            <p>No reports found</p>
          </div>
        )}
      </div>
    </div>
  );
};
