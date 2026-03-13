import React, { useState, useEffect } from 'react';
import {
  Users as UsersIcon,
  Search,
  CheckCircle,
  XCircle,
  Building2,
  GraduationCap,
  ChevronRight,
  RefreshCw,
  UserMinus,
  AlertTriangle
} from 'lucide-react';
import { PageType } from '../../../types';
import uniAdminService, { PendingUser, PendingUsersResponse, UniversityUser, UniversityUsersResponse } from '../../../services/uniAdminService';

interface UsersProps {
  pendingUsers: PendingUsersResponse | null;
  onVerify: (userId: string, action: 'verify' | 'reject') => Promise<void>;
  onRefresh: () => Promise<void>;
  onNavigate: (page: PageType, data?: any) => void;
  initialRole?: string;
  initialStatus?: string;
}

const getSubTabsFromUrl = () => {
  const params = new URLSearchParams(window.location.search);
  const mt = params.get('mainTab');
  const vt = params.get('verifiedTab');
  const pt = params.get('pendingTab');
  return {
    mainTab: (mt === 'verified' || mt === 'pending') ? mt : null,
    verifiedTab: (vt === 'students' || vt === 'hosts' || vt === 'professors') ? vt : null,
    pendingTab: (pt === 'students' || pt === 'hosts' || pt === 'professors') ? pt : null,
  };
};

export const Users: React.FC<UsersProps> = ({ pendingUsers, onVerify, onRefresh, onNavigate, initialRole = 'all', initialStatus = 'all' }) => {
  const urlTabs = getSubTabsFromUrl();
  const [searchQuery, setSearchQuery] = useState('');
  const [mainTab, setMainTabRaw] = useState<'verified' | 'pending'>((urlTabs.mainTab ?? (initialStatus === 'pending' ? 'pending' : 'verified')) as 'verified' | 'pending');
  const [activeTab, setActiveTabRaw] = useState<'students' | 'hosts' | 'professors'>((urlTabs.verifiedTab ?? 'students') as 'students' | 'hosts' | 'professors');
  const [pendingTab, setPendingTabRaw] = useState<'students' | 'hosts' | 'professors'>((urlTabs.pendingTab ?? 'students') as 'students' | 'hosts' | 'professors');

  // Sync sub-tab state to URL (replaceState, no history push)
  const syncTabsToUrl = (mt: string, vt: string, pt: string) => {
    const params = new URLSearchParams(window.location.search);
    params.set('tab', 'users');
    params.set('mainTab', mt);
    params.set('verifiedTab', vt);
    params.set('pendingTab', pt);
    window.history.replaceState({}, '', `/uniadmindashboard?${params.toString()}`);
  };

  const setMainTab = (v: 'verified' | 'pending') => {
    setMainTabRaw(v);
    syncTabsToUrl(v, activeTab, pendingTab);
  };
  const setActiveTab = (v: 'students' | 'hosts' | 'professors') => {
    setActiveTabRaw(v);
    syncTabsToUrl(mainTab, v, pendingTab);
  };
  const setPendingTab = (v: 'students' | 'hosts' | 'professors') => {
    setPendingTabRaw(v);
    syncTabsToUrl(mainTab, activeTab, v);
  };

  const [verifiedUsers, setVerifiedUsers] = useState<UniversityUsersResponse | null>(null);
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [processingUserId, setProcessingUserId] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  // ... (keep creating handleVerify, handleUserClick, loadVerifiedUsers, etc.)

  const handleVerify = async (userId: string, action: 'verify' | 'reject') => {
    setProcessingUserId(userId);
    try {
      await onVerify(userId, action);
    } finally {
      setProcessingUserId(null);
    }
  };

  const handleUserClick = (userId: string) => {
    onNavigate('userprofile', { userId });
  };

  useEffect(() => {
    loadVerifiedUsers();
  }, []);

  useEffect(() => {
    // Only apply initialRole/initialStatus when explicitly set (from QuickAction cards),
    // skip when URL already has sub-tab params (returning via back button)
    if (urlTabs.mainTab) return;
    if (initialRole === 'student') { setActiveTab('students'); setPendingTab('students'); }
    if (initialRole === 'unihost') { setActiveTab('hosts'); setPendingTab('hosts'); }
    if (initialRole === 'professor') { setActiveTab('professors'); setPendingTab('professors'); }
    if (initialStatus === 'pending') setMainTab('pending');
    else if (initialStatus !== 'all') setMainTab('verified');
  }, [initialRole, initialStatus]);

  const loadVerifiedUsers = async () => {
    setIsLoadingUsers(true);
    try {
      const data = await uniAdminService.getUsers();
      setVerifiedUsers(data);
    } catch (err) {
      console.error('Failed to load verified users:', err);
    } finally {
      setIsLoadingUsers(false);
    }
  };

  const handleRefresh = async () => {
    await Promise.all([onRefresh(), loadVerifiedUsers()]);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const toggleSelectAll = (ids: string[]) => {
    setSelectedIds(prev => {
      const allSelected = ids.every(id => prev.has(id));
      const next = new Set(prev);
      if (allSelected) {
        ids.forEach(id => next.delete(id));
      } else {
        ids.forEach(id => next.add(id));
      }
      return next;
    });
  };

  const handleBulkAction = async (action: 'verify' | 'reject') => {
    if (selectedIds.size === 0) return;
    setIsBulkProcessing(true);
    try {
      if (action === 'verify') {
        await uniAdminService.bulkVerify(Array.from(selectedIds));
      } else {
        await uniAdminService.bulkReject(Array.from(selectedIds));
      }
      setSelectedIds(new Set());
      await handleRefresh();
    } catch (err: any) {
      console.error('Bulk action failed:', err);
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const filteredStudents = (verifiedUsers?.students || []).filter(user => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!user.name.toLowerCase().includes(query) && !user.email.toLowerCase().includes(query) && !(user.username || '').toLowerCase().includes(query)) return false;
    }
    return true;
  });

  const filteredHosts = (verifiedUsers?.hosts || []).filter(user => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!user.name.toLowerCase().includes(query) && !user.email.toLowerCase().includes(query) && !(user.username || '').toLowerCase().includes(query) && !(user.company_name || '').toLowerCase().includes(query)) return false;
    }
    return true;
  });

  const filteredProfessors = (verifiedUsers?.professors || []).filter(user => {
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      if (!user.name.toLowerCase().includes(query) && !user.email.toLowerCase().includes(query) && !(user.username || '').toLowerCase().includes(query)) return false;
    }
    return true;
  });

  const totalPending = pendingUsers?.total_pending || 0;
  const totalVerified = verifiedUsers?.total || 0;

  const [unverifyingId, setUnverifyingId] = useState<string | null>(null);
  const [unverifyModal, setUnverifyModal] = useState<{ userId: string; userName: string } | null>(null);

  // Lock body scroll when modal is open
  useEffect(() => {
    if (unverifyModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [unverifyModal]);

  const handleUnverify = async (userId: string) => {
    setUnverifyModal(null);
    setUnverifyingId(userId);
    try {
      await uniAdminService.unverifyUser(userId);
      await handleRefresh();
    } catch (err: any) {
      console.error('Failed to unverify user:', err);
    } finally {
      setUnverifyingId(null);
    }
  };

  const VerifiedUserRow = ({ user }: { user: UniversityUser }) => (
    <div key={user.id} className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4 min-w-0">
        <img
          src={user.profile_picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
          alt={user.name}
          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
          referrerPolicy="no-referrer"
        />
        <div className="min-w-0">
          <button
            onClick={() => handleUserClick(user.id)}
            className="text-gray-900 font-medium hover:text-[#FF0000] transition-colors text-left truncate block max-w-full"
          >
            {user.name}
          </button>
          <p className="text-gray-400 text-sm truncate">{user.email}</p>
        </div>
      </div>
      <button
        onClick={() => setUnverifyModal({ userId: user.id, userName: user.name })}
        disabled={unverifyingId === user.id}
        className="p-2 rounded-lg text-gray-300 hover:bg-red-50 hover:text-red-500 transition-colors disabled:opacity-50 flex-shrink-0 ml-2"
        title="Remove from university"
      >
        {unverifyingId === user.id ? <RefreshCw size={16} className="animate-spin" /> : <UserMinus size={16} />}
      </button>
    </div>
  );

  const PendingRow = ({ user }: { user: PendingUser }) => (
    <div key={user.id} className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4 min-w-0">
        <input
          type="checkbox"
          checked={selectedIds.has(user.id)}
          onChange={() => toggleSelect(user.id)}
          className="w-4 h-4 rounded bg-gray-100 border-gray-300 accent-[#FF0000] flex-shrink-0"
        />
        <img
          src={user.profile_picture || `https://ui-avatars.com/api/?name=${encodeURIComponent(user.name)}&background=random`}
          alt={user.name}
          className="w-10 h-10 rounded-full object-cover flex-shrink-0"
          referrerPolicy="no-referrer"
        />
        <div className="min-w-0">
          <button
            onClick={() => handleUserClick(user.id)}
            className="text-gray-900 font-medium hover:text-[#FF0000] transition-colors text-left truncate block max-w-full"
          >
            {user.name}
          </button>
          <p className="text-gray-400 text-sm truncate">{user.email}</p>
        </div>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0 ml-2">
        <button
          onClick={() => handleVerify(user.id, 'reject')}
          disabled={processingUserId === user.id}
          className="p-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processingUserId === user.id ? <RefreshCw size={16} className="animate-spin" /> : <XCircle size={16} />}
        </button>
        <button
          onClick={() => handleVerify(user.id, 'verify')}
          disabled={processingUserId === user.id}
          className="p-2 rounded-lg bg-green-50 text-green-500 hover:bg-green-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {processingUserId === user.id ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle size={16} />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Search and Refresh */}
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="text"
            placeholder="Search users by name, email, or username..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000]"
          />
        </div>
        <button onClick={handleRefresh} className="p-3 bg-gray-50 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-100 transition-colors flex items-center justify-center">
          <RefreshCw size={18} />
        </button>
      </div>

      {/* Main Tabs: Verified / Pending */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setMainTab('verified')}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${mainTab === 'verified'
            ? 'border-[#FF0000] text-[#FF0000]'
            : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Verified
          <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${mainTab === 'verified' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-100 text-gray-600'}`}>
            {totalVerified}
          </span>
        </button>
        <button
          onClick={() => setMainTab('pending')}
          className={`px-5 py-3 text-sm font-semibold border-b-2 transition-colors ${mainTab === 'pending'
            ? 'border-[#FF0000] text-[#FF0000]'
            : 'border-transparent text-gray-500 hover:text-gray-700'
          }`}
        >
          Pending
          <span className={`ml-2 px-2 py-0.5 rounded-full text-xs ${mainTab === 'pending' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-100 text-gray-600'}`}>
            {totalPending}
          </span>
        </button>
      </div>

      {/* Verified Tab Content */}
      {mainTab === 'verified' && (
        <div className="relative min-w-0 w-full">
          <div className="md:hidden flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse">
            <div className="flex -space-x-1">
              <ChevronRight size={12} />
              <ChevronRight size={12} />
              <ChevronRight size={12} />
            </div>
            <span className="ml-1">Scroll to view more</span>
          </div>
          <div className="overflow-x-auto scrollbar-hide w-full rounded-xl bg-gray-100 mb-6">
            <div className="flex flex-nowrap p-1 min-w-max">
              <button
                onClick={() => setActiveTab('students')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'students'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <GraduationCap size={16} />
                Students
                <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'students' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
                  {filteredStudents.length}
                </span>
              </button>
              <button
                onClick={() => setActiveTab('hosts')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'hosts'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <Building2 size={16} />
                Hosts
                <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'hosts' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
                  {filteredHosts.length}
                </span>
              </button>
              <button
                onClick={() => setActiveTab('professors')}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'professors'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
                  }`}
              >
                <UsersIcon size={16} />
                Professors
                <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'professors' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
                  {filteredProfessors.length}
                </span>
              </button>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
            {isLoadingUsers ? (
              <div className="p-8 flex justify-center"><RefreshCw size={24} className="text-[#FF0000] animate-spin" /></div>
            ) : (
              <div className="divide-y divide-gray-100">
                {activeTab === 'students' && (
                  filteredStudents.length > 0 ? filteredStudents.map(user => <VerifiedUserRow key={user.id} user={user} />) : (
                    <div className="p-8 md:p-12 text-center">
                      <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                        <GraduationCap size={32} className="text-gray-300 md:hidden" />
                        <GraduationCap size={40} className="text-gray-300 hidden md:block" />
                      </div>
                      <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Verified Students</h3>
                      <p className="text-gray-500 text-xs md:text-base max-w-md mx-auto">Students will appear here once they are verified.</p>
                    </div>
                  )
                )}
                {activeTab === 'hosts' && (
                  filteredHosts.length > 0 ? filteredHosts.map(user => <VerifiedUserRow key={user.id} user={user} />) : (
                    <div className="p-8 md:p-12 text-center">
                      <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                        <Building2 size={32} className="text-gray-300 md:hidden" />
                        <Building2 size={40} className="text-gray-300 hidden md:block" />
                      </div>
                      <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Verified Hosts</h3>
                      <p className="text-gray-500 text-xs md:text-base max-w-md mx-auto">Hosts will appear here once they are approved.</p>
                    </div>
                  )
                )}
                {activeTab === 'professors' && (
                  filteredProfessors.length > 0 ? filteredProfessors.map(user => <VerifiedUserRow key={user.id} user={user} />) : (
                    <div className="p-8 md:p-12 text-center">
                      <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                        <UsersIcon size={32} className="text-gray-300 md:hidden" />
                        <UsersIcon size={40} className="text-gray-300 hidden md:block" />
                      </div>
                      <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Verified Professors</h3>
                      <p className="text-gray-500 text-xs md:text-base max-w-md mx-auto">Professors will appear here once they are verified.</p>
                    </div>
                  )
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Pending Tab Content */}
      {mainTab === 'pending' && (() => {
        const pendingStudents = (pendingUsers?.pending_students || []).concat(pendingUsers?.pending_affiliations || [])
          .filter(user => { if (!searchQuery) return true; const q = searchQuery.toLowerCase(); return user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q) || (user.username || '').toLowerCase().includes(q) || (user.university_email || '').toLowerCase().includes(q); });
        const pendingHosts = (pendingUsers?.pending_hosts || [])
          .filter(user => { if (!searchQuery) return true; const q = searchQuery.toLowerCase(); return user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q) || (user.username || '').toLowerCase().includes(q) || (user.company_name || '').toLowerCase().includes(q); });
        const pendingProfs = (pendingUsers?.pending_professors || [])
          .filter(user => { if (!searchQuery) return true; const q = searchQuery.toLowerCase(); return user.name.toLowerCase().includes(q) || user.email.toLowerCase().includes(q) || (user.username || '').toLowerCase().includes(q); });
        const currentList = pendingTab === 'students' ? pendingStudents : pendingTab === 'hosts' ? pendingHosts : pendingProfs;

        return (
          <div className="relative min-w-0 w-full">
            <div className="md:hidden flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse">
              <div className="flex -space-x-1">
                <ChevronRight size={12} />
                <ChevronRight size={12} />
                <ChevronRight size={12} />
              </div>
              <span className="ml-1">Scroll to view more</span>
            </div>
            <div className="overflow-x-auto scrollbar-hide w-full rounded-xl bg-gray-100 mb-6">
              <div className="flex flex-nowrap p-1 min-w-max">
                <button
                  onClick={() => setPendingTab('students')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${pendingTab === 'students'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <GraduationCap size={16} />
                  Students
                  <span className={`px-2 py-0.5 rounded-full text-xs ${pendingTab === 'students' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
                    {pendingStudents.length}
                  </span>
                </button>
                <button
                  onClick={() => setPendingTab('hosts')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${pendingTab === 'hosts'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Building2 size={16} />
                  Hosts
                  <span className={`px-2 py-0.5 rounded-full text-xs ${pendingTab === 'hosts' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
                    {pendingHosts.length}
                  </span>
                </button>
                <button
                  onClick={() => setPendingTab('professors')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${pendingTab === 'professors'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <UsersIcon size={16} />
                  Professors
                  <span className={`px-2 py-0.5 rounded-full text-xs ${pendingTab === 'professors' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'}`}>
                    {pendingProfs.length}
                  </span>
                </button>
              </div>
            </div>

            {/* Select All for current tab */}
            {currentList.length > 0 && (
              <div className="flex items-center justify-end mb-3">
                <label className="flex items-center gap-2 cursor-pointer text-gray-500 hover:text-gray-900 text-sm">
                  <input type="checkbox" checked={currentList.every(u => selectedIds.has(u.id))} onChange={() => toggleSelectAll(currentList.map(u => u.id))} className="w-4 h-4 rounded bg-gray-100 border-gray-300 accent-[#FF0000]" />
                  Select All
                </label>
              </div>
            )}

            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm">
              <div className="divide-y divide-gray-100">
                {currentList.length > 0 ? currentList.map(user => <PendingRow key={user.id} user={user} />) : (
                  <div className="p-8 md:p-12 text-center">
                    <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                      {pendingTab === 'students' && <><GraduationCap size={32} className="text-gray-300 md:hidden" /><GraduationCap size={40} className="text-gray-300 hidden md:block" /></>}
                      {pendingTab === 'hosts' && <><Building2 size={32} className="text-gray-300 md:hidden" /><Building2 size={40} className="text-gray-300 hidden md:block" /></>}
                      {pendingTab === 'professors' && <><UsersIcon size={32} className="text-gray-300 md:hidden" /><UsersIcon size={40} className="text-gray-300 hidden md:block" /></>}
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
                      No Pending {pendingTab === 'students' ? 'Students' : pendingTab === 'hosts' ? 'Hosts' : 'Professors'}
                    </h3>
                    <p className="text-gray-500 text-xs md:text-base max-w-md mx-auto">
                      {pendingTab === 'students' ? 'No students awaiting verification.' : pendingTab === 'hosts' ? 'No hosts awaiting approval.' : 'No professors awaiting verification.'}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>
        );
      })()}

      {/* Bulk Action Bar */}
      {mainTab === 'pending' && selectedIds.size > 0 && (
        <div className="sticky bottom-20 md:bottom-4 z-10">
          <div className="bg-white border border-gray-200 rounded-2xl p-3 md:p-4 flex items-center justify-between shadow-xl shadow-gray-200/50">
            <span className="text-gray-900 font-medium text-sm md:text-base">
              {selectedIds.size} selected
            </span>
            <div className="flex items-center gap-2 md:gap-3">
              <button onClick={() => setSelectedIds(new Set())} className="px-3 md:px-4 py-2 rounded-lg text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors text-sm">
                Clear
              </button>
              <button onClick={() => handleBulkAction('reject')} disabled={isBulkProcessing} className="p-2 md:px-5 md:py-2 rounded-lg bg-red-50 text-red-500 hover:bg-red-100 transition-colors flex items-center gap-2 disabled:opacity-50">
                {isBulkProcessing ? <RefreshCw size={16} className="animate-spin" /> : <XCircle size={16} />}
                <span className="hidden md:inline">Reject All</span>
              </button>
              <button onClick={() => handleBulkAction('verify')} disabled={isBulkProcessing} className="p-2 md:px-5 md:py-2 rounded-lg bg-green-50 text-green-500 hover:bg-green-100 transition-colors flex items-center gap-2 disabled:opacity-50">
                {isBulkProcessing ? <RefreshCw size={16} className="animate-spin" /> : <CheckCircle size={16} />}
                <span className="hidden md:inline">Verify All</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Empty State */}
      {totalVerified === 0 && totalPending === 0 && (
        <div className="bg-white rounded-2xl border border-gray-100 p-8 md:p-12 text-center">
          <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
            <UsersIcon size={32} className="text-gray-300 md:hidden" />
            <UsersIcon size={40} className="text-gray-300 hidden md:block" />
          </div>
          <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Users Yet</h3>
          <p className="text-gray-500 text-xs md:text-base max-w-md mx-auto">Users will appear here once they register with a university email.</p>
        </div>
      )}

      {/* Unverify Confirmation Modal */}
      {unverifyModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => setUnverifyModal(null)}
        >
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div
            className="relative bg-white rounded-2xl p-6 max-w-sm w-full shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
              <AlertTriangle size={24} className="text-[#FF0000]" />
            </div>
            <h3 className="text-lg font-bold text-gray-900 text-center mb-2">
              Remove User
            </h3>
            <p className="text-gray-500 text-sm text-center mb-6">
              Are you sure you want to remove <span className="font-semibold text-gray-900">{unverifyModal.userName}</span> from the university? They will lose their verified status.
            </p>
            <div className="flex gap-3">
              <button
                onClick={() => setUnverifyModal(null)}
                className="flex-1 px-4 py-2.5 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors text-sm"
              >
                Cancel
              </button>
              <button
                onClick={() => handleUnverify(unverifyModal.userId)}
                className="flex-1 px-4 py-2.5 rounded-xl bg-[#FF0000] text-white font-medium hover:bg-red-700 transition-colors text-sm"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
