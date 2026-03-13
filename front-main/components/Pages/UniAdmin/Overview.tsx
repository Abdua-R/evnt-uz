import React, { useState } from 'react';
import {
  Users,
  Calendar,
  Clock,
  Building2,
  GraduationCap,
  UserCheck,
  ChevronRight,
  Globe,
  PenSquare,
  Save,
  X,
  Loader2,
  ExternalLink
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import uniAdminService from '../../../services/uniAdminService';
import { UniAdminStats, PendingUsersResponse } from '../../../services/uniAdminService';

interface OverviewProps {
  stats: UniAdminStats | null;
  pendingUsers: PendingUsersResponse | null;
  onNavigate: (page: PageType, data?: any) => void;
  onVerify: (userId: string, action: 'verify' | 'reject') => Promise<void>;
  onRefresh: () => Promise<void>;
  onSwitchTab: (tab: 'users' | 'events' | 'overview', filters?: { role: string; status: string }) => void;
}

const QuickActionCard: React.FC<{
  icon: React.ElementType;
  title: string;
  description: string;
  onClick: () => void;
  badge?: string;
}> = ({ icon: Icon, title, description, onClick, badge }) => (
  <button
    onClick={onClick}
    className="p-6 rounded-2xl bg-white border border-gray-200 hover:border-red-100 hover:bg-red-50 transition-all text-left group shadow-sm"
  >
    <div className="flex items-start justify-between mb-4">
      <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center transition-colors">
        <Icon size={24} className="text-[#FF0000]" />
      </div>
      {badge && (
        <span className="px-2 py-1 rounded-full bg-gray-100 text-gray-600 text-xs font-medium border border-gray-200">
          {badge}
        </span>
      )}
    </div>
    <h3 className="text-lg font-semibold text-gray-900 mb-1 group-hover:text-[#FF0000] transition-colors">
      {title}
    </h3>
    <p className="text-gray-500 text-sm">{description}</p>
    <div className="flex items-center gap-1 mt-4 text-[#FF0000] text-sm font-medium opacity-0 group-hover:opacity-100 transition-opacity">
      Go to {title.toLowerCase()} <ChevronRight size={16} />
    </div>
  </button>
);

export const Overview: React.FC<OverviewProps> = ({ stats, pendingUsers, onNavigate, onVerify, onRefresh, onSwitchTab }) => {
  const { user, refreshUser } = useAuth();

  const universityName = user?.university_name || user?.company || '';
  const emailDomain = user?.email ? user.email.split('@')[1] : '';

  // University Info edit state
  const [isEditingUni, setIsEditingUni] = useState(false);
  const [editName, setEditName] = useState('');
  const [isSavingUni, setIsSavingUni] = useState(false);
  const [uniSaveError, setUniSaveError] = useState('');

  const canEdit = user?.user_type === 'uni_admin' || user?.user_type === 'superadmin';

  const handleStartEdit = () => {
    setEditName(universityName);
    setUniSaveError('');
    setIsEditingUni(true);
  };

  const handleCancelEdit = () => {
    setIsEditingUni(false);
    setEditName('');
    setUniSaveError('');
  };

  const handleSaveUniName = async () => {
    if (!editName.trim()) return;
    setIsSavingUni(true);
    setUniSaveError('');
    try {
      await uniAdminService.updateUniversityName(editName.trim());
      if (refreshUser) await refreshUser();
      setIsEditingUni(false);
    } catch (err: any) {
      setUniSaveError(err?.response?.data?.detail || err?.message || 'Failed to update');
    } finally {
      setIsSavingUni(false);
    }
  };

  const statCards = [
    { label: 'Total Verified Users', value: (stats?.verified_students || 0) + (stats?.verified_hosts || 0) + (stats?.verified_professors || 0), icon: Users, onClick: () => onSwitchTab('users') },
    { label: 'Pending Verifications', value: pendingUsers?.total_pending || 0, icon: Clock, onClick: () => onSwitchTab('users', { role: 'all', status: 'pending' }) },
    { label: 'Total Events', value: stats?.total_events || 0, icon: Calendar, onClick: () => onSwitchTab('events') },
  ];

  return (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statCards.map((stat, index) => (
          <button key={index} onClick={stat.onClick} className="group p-5 rounded-2xl bg-white border border-gray-200 shadow-sm text-left cursor-pointer hover:bg-red-50/50 hover:border-red-100 transition-all">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                <stat.icon size={24} className="text-[#FF0000]" />
              </div>
              <div className="flex-1">
                <p className="text-2xl text-gray-900 font-normal">{stat.value}</p>
                <p className="text-gray-500 text-sm">{stat.label}</p>
              </div>
              <ChevronRight size={18} className="text-gray-300 group-hover:text-[#FF0000] transition-colors" />
            </div>
          </button>
        ))}
      </div>

      {/* University Info */}
      {universityName && (
        <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-xl font-bold text-gray-900 flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center">
                <Building2 size={24} className="text-[#FF0000]" />
              </div>
              University Info
            </h3>
            {canEdit && !isEditingUni && (
              <button
                onClick={handleStartEdit}
                className="p-2.5 rounded-xl text-gray-400 hover:text-[#FF0000] hover:bg-red-50 transition-colors"
                title="Edit"
              >
                <PenSquare size={18} />
              </button>
            )}
            {isEditingUni && (
              <div className="flex items-center gap-2">
                <button
                  onClick={handleCancelEdit}
                  disabled={isSavingUni}
                  className="p-2.5 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors disabled:opacity-50"
                >
                  <X size={18} />
                </button>
                <button
                  onClick={handleSaveUniName}
                  disabled={isSavingUni || !editName.trim()}
                  className="px-4 py-2 rounded-xl bg-[#FF0000] text-white font-medium hover:bg-red-700 transition-colors flex items-center gap-2 text-sm disabled:opacity-50"
                >
                  {isSavingUni ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
                  Save
                </button>
              </div>
            )}
          </div>

          {uniSaveError && (
            <p className="text-[#FF0000] text-sm mb-4">{uniSaveError}</p>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-500 mb-2">University Name</label>
              {isEditingUni ? (
                <input
                  type="text"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  disabled={isSavingUni}
                  className="w-full px-4 py-3 bg-white border border-gray-300 rounded-xl text-gray-900 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000]/20 transition-colors disabled:opacity-50"
                  autoFocus
                />
              ) : (
                <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl">
                  <Building2 size={16} className="text-gray-400 flex-shrink-0" />
                  <span className="text-gray-700 font-medium">{universityName}</span>
                </div>
              )}
            </div>
            <div>
              <label className="block text-sm text-gray-500 mb-2">Email Domain</label>
              <div className="flex items-center gap-3 px-4 py-3 bg-gray-50 border border-gray-200 rounded-xl">
                <Globe size={16} className="text-gray-400 flex-shrink-0" />
                <span className="text-gray-700 font-medium">@{emailDomain}</span>
              </div>
              {isEditingUni && (
                <button
                  onClick={() => onNavigate('contactus')}
                  className="mt-2 text-xs text-[#FF0000] hover:text-red-700 transition-colors flex items-center gap-1 font-medium"
                >
                  <ExternalLink size={12} />
                  Contact us to change the email domain
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Quick Actions */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-3">
          Quick Actions
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <QuickActionCard icon={UserCheck} title="Verify Students" description="Review and verify pending student accounts" onClick={() => onSwitchTab('users', { role: 'student', status: 'pending' })} badge={`${stats?.pending_students || 0} pending`} />
          <QuickActionCard icon={Building2} title="Approve Hosts" description="Review and approve university host accounts" onClick={() => onSwitchTab('users', { role: 'unihost', status: 'pending' })} badge={`${stats?.pending_hosts || 0} pending`} />
          <QuickActionCard icon={GraduationCap} title="Verify Professors" description="Review and verify pending professor accounts" onClick={() => onSwitchTab('users', { role: 'professor', status: 'pending' })} badge={`${stats?.pending_professors || 0} pending`} />
          <QuickActionCard icon={Calendar} title="Manage Events" description="View and manage university events" onClick={() => onSwitchTab('events')} />
        </div>
      </div>
    </div>
  );
};
