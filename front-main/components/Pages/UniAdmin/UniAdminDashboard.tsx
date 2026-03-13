import React, { useState, useEffect } from 'react';
import {
  Users,
  Calendar,
  BarChart3,
  RefreshCw,
  LayoutGrid,
  User,
  TrendingUp
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import uniAdminService, { UniAdminStats, PendingUsersResponse } from '../../../services/uniAdminService';

import { Overview } from './Overview';
import { Users as UsersPage } from './Users';
import { Events } from './Events';
import { Analytics } from './Analytics';

interface UniAdminDashboardProps {
  onNavigate: (page: PageType, data?: any) => void;
}

type TabType = 'overview' | 'users' | 'events' | 'analytics';

const navItems: { id: TabType; label: string; icon: React.ElementType }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'users', label: 'Users', icon: Users },
  { id: 'events', label: 'Events', icon: Calendar },
  { id: 'analytics', label: 'Analytics', icon: TrendingUp },
];

const VALID_TABS: TabType[] = ['overview', 'users', 'events', 'analytics'];

const getTabFromUrl = (): TabType => {
  const tab = new URLSearchParams(window.location.search).get('tab');
  if (tab && VALID_TABS.includes(tab as TabType)) return tab as TabType;
  return 'overview';
};

export const UniAdminDashboard: React.FC<UniAdminDashboardProps> = ({ onNavigate }) => {
  const { user, isAuthenticated, isUniAdmin } = useAuth();
  const [activePage, setActivePageRaw] = useState<TabType>(getTabFromUrl);
  const [usersFilter, setUsersFilter] = useState<{ role: string; status: string } | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<UniAdminStats | null>(null);
  const [pendingUsers, setPendingUsers] = useState<PendingUsersResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Push tab into browser history so back button works between tabs
  const setActivePage = (tab: TabType) => {
    if (tab === activePage) return;
    setActivePageRaw(tab);
    window.scrollTo({ top: 0 });
    const url = tab === 'overview' ? '/uniadmindashboard' : `/uniadmindashboard?tab=${tab}`;
    window.history.pushState({ uniAdminTab: tab }, '', url);
  };

  // Restore tab from popstate (browser back/forward) without pushing new history
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname.replace(/^\//, '');
      if (path === 'uniadmindashboard') {
        setActivePageRaw(getTabFromUrl());
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // On mount, sync URL to match the active tab (replaceState, not push)
  useEffect(() => {
    const tab = getTabFromUrl();
    const url = tab === 'overview' ? '/uniadmindashboard' : `/uniadmindashboard?tab=${tab}`;
    window.history.replaceState({ uniAdminTab: tab }, '', url);
  }, []);

  // Wrap onNavigate — before leaving, snapshot the current tab state into the URL
  // so browser back restores the exact sub-tab
  const handleNavigateOut = (page: PageType, data?: any) => {
    // Replace current history entry with full tab state before navigating away
    const params = new URLSearchParams(window.location.search);
    params.set('tab', activePage);
    window.history.replaceState({ uniAdminTab: activePage }, '', `/uniadmindashboard?${params.toString()}`);

    onNavigate(page, {
      ...data,
      redirectTo: 'uniadmindashboard',
      redirectData: {},
    });
  };

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    if (!isAuthenticated || !isUniAdmin) return;
    setIsLoading(true);
    setError(null);
    try {
      const [statsData, pendingData] = await Promise.all([
        uniAdminService.getStats(),
        uniAdminService.getPendingUsers()
      ]);
      setStats(statsData);
      setPendingUsers(pendingData);
    } catch (err: any) {
      console.error('Failed to load uni admin data:', err);
      setError(err.message || 'Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyUser = async (userId: string, action: 'verify' | 'reject') => {
    try {
      if (action === 'verify') {
        await uniAdminService.verifyUser(userId);
      } else {
        await uniAdminService.rejectUser(userId);
      }
      await loadData();
    } catch (err: any) {
      console.error('Failed to verify/reject user:', err);
      setError(err.message || 'Action failed');
    }
  };

  const handleSwitchTab = (tab: TabType, filters?: { role: string; status: string }) => {
    setActivePage(tab);
    if (filters) {
      setUsersFilter(filters);
    }
  };

  const universityName = user?.university_name || user?.company || 'University';

  const renderPage = () => {
    if (isLoading) {
      return (
        <div className="flex items-center justify-center py-20">
          <RefreshCw size={32} className="text-[#FF0000] animate-spin" />
        </div>
      );
    }

    switch (activePage) {
      case 'overview':
        return <Overview stats={stats} pendingUsers={pendingUsers} onNavigate={handleNavigateOut} onVerify={handleVerifyUser} onRefresh={loadData} onSwitchTab={handleSwitchTab} />;
      case 'users':
        return <UsersPage pendingUsers={pendingUsers} onVerify={handleVerifyUser} onRefresh={loadData} onNavigate={handleNavigateOut} initialRole={usersFilter?.role} initialStatus={usersFilter?.status} />;
      case 'events':
        return <Events onNavigate={handleNavigateOut} />;
      case 'analytics':
        return <Analytics onNavigate={handleNavigateOut} onSwitchTab={handleSwitchTab} />;
      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen text-gray-900">
      {/* Desktop Sidebar — same style as global sidebar */}
      <aside className="fixed left-0 top-14 h-[calc(100vh-56px)] bg-black border-r border-white/10 w-20 min-[900px]:w-[180px] hidden md:block z-40">
        <nav className="py-4 px-3">
          <ul className="space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = activePage === item.id;
              return (
                <li key={item.id}>
                  <button
                    onClick={() => setActivePage(item.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap ${active
                        ? 'bg-[#FF0000]/70 text-white'
                        : 'text-gray-500 hover:bg-white/10 hover:text-white'
                      }`}
                  >
                    <Icon size={20} className="flex-shrink-0" />
                    <span className="font-medium text-sm hidden min-[900px]:inline">{item.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Mobile Bottom Tab Bar — same style as global mobile nav */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black border-t border-white/10 z-50 safe-area-pb">
        <div className="flex items-center justify-around py-2">
          {[
            { id: 'overview' as TabType, icon: BarChart3 },
            { id: 'users' as TabType, icon: Users },
            { id: 'events' as TabType, icon: Calendar },
            { id: 'analytics' as TabType, icon: TrendingUp },
          ].map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActivePage(item.id)}
                className={`flex flex-col items-center justify-center p-2 ${active ? 'text-[#FF0000]' : 'text-gray-500'
                  }`}
              >
                <Icon size={24} />
              </button>
            );
          })}
          <button
            onClick={() => onNavigate('profile')}
            className="flex flex-col items-center justify-center p-2 text-gray-500"
          >
            <LayoutGrid size={24} />
          </button>
        </div>
      </nav>

      {/* Main Content Area */}
      <div className="md:ml-20 min-[900px]:ml-[180px] pt-5 md:pt-16 pb-16 md:pb-12">
        <div className="max-w-[1500px] mx-auto px-6">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-px bg-[#FF0000]"></div>
              <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                University Dashboard
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
              University <span className="text-[#FF0000]">Admin</span>
            </h1>
            <p className="text-gray-500 text-base font-medium max-w-xl">
              {universityName}
            </p>
          </div>

          {/* Error Message */}
          {error && (
            <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-600">
              {error}
              <button
                onClick={() => setError(null)}
                className="ml-2 text-red-500 hover:text-red-700 underline"
              >
                Dismiss
              </button>
            </div>
          )}

          {/* Page Content */}
          <div>
            {renderPage()}
          </div>
        </div>
      </div>
    </div>
  );
};

