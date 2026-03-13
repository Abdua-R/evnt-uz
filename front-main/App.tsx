import React, { useState, useEffect } from 'react';
import { Header } from './components/Layout/Header';
import {
  HeroSection,
  EventFlowSection,
  EcosystemSection,
  WhyChooseSection,
  PipelineSection,
  TrustedByOrganizers,
  FinalCTA,
  HomeFooter
} from './components/Home';
// Events
import { AllEvents, OrganizerEvents, EventDetail, CreateEvent, EditEvent, Events } from './components/Pages/Events';
// Auth
import { Login, SignUp, ForgotPassword, ResetPassword } from './components/Pages/Auth';
// User
import {
  Profile,
  ProfileTools,
  Connections,
  SearchPeople,
  Notifications,
  ProfilePage,
  AchievementsPage,
  SettingsPage,
  DevicesPage,
  NotificationPreferencesPage,
  JobsPage,
  StudentAffiliationPage
} from './components/Pages/User';
import { Jobs } from './components/Pages/Jobs/Jobs';
// Host
import { Dashboard, CreateSelection, AllHostEvents, EventStats } from './components/Pages/Host';
// Admin
import { UniAdminDashboard, SuperAdminDashboard } from './components/Pages/Admin';
// Professor
import { ProfessorDashboard } from './components/Pages/Professor/ProfessorDashboard';
// Speaker
import { SpeakerDashboard } from './components/Pages/Speaker/SpeakerDashboard';
// Recruiter
import { RecruiterDashboard } from './components/Pages/Recruiter/RecruiterDashboard';
// Tickets
import { Tickets, TicketVerify } from './components/Pages/Tickets';
// Info
import { AboutUs, ContactUs, TermsOfService } from './components/Pages/Info';
import { MyUniversity } from './components/Pages/MyUniversity';
import { UniversityIcon } from './public/UniversityIcon';
import { LoginPromptModal } from './components/UI/LoginPromptModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { PageType, EventItem } from './types';
import {
  Calendar,
  Briefcase,
  BarChart3,
  UsersRound,
  Users as UsersIcon,
  Activity,
  User,
  Bell,
  Ticket,
  Trophy,
  LayoutGrid,
  TrendingUp,
} from 'lucide-react';

interface SidebarNavItem {
  icon: React.ElementType;
  label: string;
  page: PageType;
}

interface NavigationData {
  eventId?: number | string;
  userId?: number | string;
  registrationId?: string;
  redirectTo?: PageType;
  redirectData?: any;
  tab?: string;
  openComments?: boolean;
  openAttendees?: boolean;
  editEvent?: EventItem;
  organizerId?: string;
  organizerName?: string;
}

const AppContent: React.FC = () => {
  const { isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin, isProfessor, isRecruiter, user } = useAuth();

  // Global sidebar navigation items - adjusted per role
  const canCreateEvents = isHost || isAdmin || isUniAdmin || isSuperAdmin;
  const isUniMember = !!user?.university_name && ['student', 'unihost', 'professor'].includes(user?.user_type || '');
  const sidebarNavItems: SidebarNavItem[] = isRecruiter
    ? [
      { icon: Calendar, label: 'All Events', page: 'allevents' },
      { icon: Briefcase, label: 'Jobs', page: 'jobs' },
      { icon: BarChart3, label: 'Dashboard', page: 'recruiterdashboard' },
      { icon: UsersRound, label: 'Connections', page: 'connections' },
      { icon: Activity, label: 'Engagement', page: 'myevents' },
      { icon: Ticket, label: 'My Tickets', page: 'mytickets' },
    ]
    : isProfessor
      ? [
        { icon: Calendar, label: 'All Events', page: 'allevents' },
        { icon: Briefcase, label: 'Jobs', page: 'jobs' },
        { icon: BarChart3, label: 'Dashboard', page: 'professordashboard' },
        { icon: UsersRound, label: 'Connections', page: 'connections' },
        ...(isUniMember ? [{ icon: UniversityIcon, label: 'My University', page: 'myuniversity' as PageType }] : []),
        { icon: Activity, label: 'Engagement', page: 'myevents' },
        { icon: Ticket, label: 'My Tickets', page: 'mytickets' },
      ]
      : canCreateEvents
        ? [
          { icon: Calendar, label: 'All Events', page: 'allevents' },
          { icon: Briefcase, label: 'Jobs', page: 'jobs' },
          { icon: BarChart3, label: 'Dashboard', page: 'dashboard' },
          { icon: UsersRound, label: 'Connections', page: 'connections' },
          ...(isUniMember ? [{ icon: UniversityIcon, label: 'My University', page: 'myuniversity' as PageType }] : []),
          { icon: Activity, label: 'Engagement', page: 'myevents' },
          { icon: Ticket, label: 'My Tickets', page: 'mytickets' },
        ]
        : [
          { icon: Calendar, label: 'All Events', page: 'allevents' },
          { icon: Briefcase, label: 'Jobs', page: 'jobs' },
          { icon: UsersRound, label: 'Connections', page: 'connections' },
          ...(isUniMember ? [{ icon: UniversityIcon, label: 'My University', page: 'myuniversity' as PageType }] : []),
          { icon: Activity, label: 'Engagement', page: 'myevents' },
          { icon: Trophy, label: 'Achievements', page: 'achievements' },
          { icon: Ticket, label: 'My Tickets', page: 'mytickets' },
        ];

  const hostRestrictedPages: PageType[] = ['home'];
  const adminRestrictedPages: PageType[] = ['home', 'admin', 'admindashboard'];
  const uniAdminRestrictedPages: PageType[] = ['home', 'allevents', 'jobs', 'myevents', 'mytickets', 'connections', 'searchpeople', 'dashboard', 'createevent', 'editevent', 'admindashboard', 'admin', 'superadmindashboard', 'professordashboard', 'speakerdashboard'];
  const superAdminRestrictedPages: PageType[] = ['home', 'allevents', 'jobs', 'myevents', 'mytickets', 'connections', 'searchpeople', 'dashboard', 'createevent', 'editevent', 'admin', 'admindashboard', 'uniadmindashboard', 'professordashboard', 'speakerdashboard'];
  const professorRestrictedPages: PageType[] = ['home', 'admindashboard', 'admin', 'dashboard', 'createevent', 'editevent'];
  const recruiterRestrictedPages: PageType[] = ['home', 'admindashboard', 'admin', 'dashboard', 'createevent', 'editevent', 'uniadmindashboard', 'superadmindashboard', 'professordashboard', 'speakerdashboard'];

  const parseUrl = (isLoggedIn: boolean, userIsHost: boolean, userIsAdmin: boolean, userIsUniAdmin: boolean = false, userIsSuperAdmin: boolean = false, userIsProfessor: boolean = false, userIsRecruiter: boolean = false): { page: PageType; data: NavigationData } => {
    const path = window.location.pathname.slice(1);
    const searchParams = new URLSearchParams(window.location.search);

    // SuperAdmin gets redirected to superadmindashboard
    if (userIsSuperAdmin && isLoggedIn) {
      const page = path as PageType;
      if (!path || superAdminRestrictedPages.includes(page)) {
        return { page: 'superadmindashboard', data: {} };
      }
    }

    if (userIsProfessor && isLoggedIn) {
      const page = path as PageType;
      if (!path || professorRestrictedPages.includes(page)) {
        return { page: 'professordashboard', data: {} };
      }
    }

    if (userIsRecruiter && isLoggedIn) {
      const page = path as PageType;
      if (!path || recruiterRestrictedPages.includes(page)) {
        return { page: 'recruiterdashboard', data: {} };
      }
    }

    if (userIsUniAdmin && isLoggedIn) {
      const page = path as PageType;
      if (!path || uniAdminRestrictedPages.includes(page)) {
        return { page: 'uniadmindashboard', data: {} };
      }
    }

    if (userIsAdmin && isLoggedIn) {
      const page = path as PageType;
      if (!path || adminRestrictedPages.includes(page)) {
        return { page: 'allevents', data: {} };
      }
    }

    if (userIsHost && isLoggedIn) {
      const page = path as PageType;
      if (!path || hostRestrictedPages.includes(page)) {
        return { page: 'allevents', data: {} };
      }
    }

    // Regular users/students: block host-only pages (dashboard, createevent, editevent)
    if (isLoggedIn && !userIsHost && !userIsAdmin && !userIsUniAdmin && !userIsSuperAdmin && !userIsProfessor && !userIsRecruiter) {
      const hostOnlyPages = ['dashboard', 'createevent', 'editevent'];
      if (!path || path === 'home' || hostOnlyPages.includes(path)) {
        return { page: 'allevents', data: {} };
      }
    }

    if (!path) {
      if (!isLoggedIn) return { page: 'home', data: {} };
      if (userIsSuperAdmin) return { page: 'superadmindashboard', data: {} };
      if (userIsUniAdmin) return { page: 'uniadmindashboard', data: {} };
      if (userIsProfessor) return { page: 'professordashboard', data: {} };
      if (userIsRecruiter) return { page: 'recruiterdashboard', data: {} };
      return { page: 'allevents', data: {} };
    }

    // Handle ticket verification URL pattern: /ticket/verify/{registrationId}
    if (path.startsWith('ticket/verify/')) {
      const registrationId = path.replace('ticket/verify/', '');
      return { page: 'ticketverify', data: { registrationId } };
    }

    // Handle profile URL pattern: /profile/{userId}
    if (path.startsWith('profile/')) {
      const userId = path.replace('profile/', '');
      if (userId) {
        return { page: 'userprofile', data: { userId } };
      }
    }

    const page = path as PageType;
    const validPages: PageType[] = ['home', 'allevents', 'organizerevents', 'jobs', 'myjobs', 'login', 'signup', 'forgot-password', 'reset-password', 'eventdetail', 'myevents', 'mytickets', 'ticketverify', 'notifications', 'connections', 'createevent', 'createselection', 'editevent', 'profile', 'userprofile', 'searchpeople', 'dashboard', 'allhostevents', 'eventstats', 'contactus', 'aboutus', 'admin', 'admindashboard', 'uniadmindashboard', 'superadmindashboard', 'professordashboard', 'speakerdashboard', 'recruiterdashboard', 'student_affiliation', 'myprofile', 'achievements', 'settings', 'devices', 'notificationpreferences', 'terms'];

    if (!validPages.includes(page)) {
      if (!isLoggedIn) return { page: 'home', data: {} };
      if (userIsSuperAdmin) return { page: 'superadmindashboard', data: {} };
      if (userIsUniAdmin) return { page: 'uniadmindashboard', data: {} };
      if (userIsProfessor) return { page: 'professordashboard', data: {} };
      if (userIsRecruiter) return { page: 'recruiterdashboard', data: {} };
      return { page: 'allevents', data: {} };
    }

    if (isLoggedIn && (page === 'home' || page === 'login' || page === 'signup')) {
      if (userIsSuperAdmin) return { page: 'superadmindashboard', data: {} };
      if (userIsUniAdmin) return { page: 'uniadmindashboard', data: {} };
      if (userIsProfessor) return { page: 'professordashboard', data: {} };
      if (userIsRecruiter) return { page: 'recruiterdashboard', data: {} };
      return { page: 'allevents', data: {} };
    }

    const data: NavigationData = {};
    if (searchParams.get('eventId')) data.eventId = searchParams.get('eventId')!;
    if (searchParams.get('userId')) data.userId = searchParams.get('userId')!;
    if (searchParams.get('redirectTo')) data.redirectTo = searchParams.get('redirectTo') as PageType;
    if (searchParams.get('tab')) data.tab = searchParams.get('tab')!;

    return { page, data };
  };

  const initial = parseUrl(isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin, isProfessor, isRecruiter);
  const [currentPage, setCurrentPage] = useState<PageType>(initial.page);
  const [navigationData, setNavigationData] = useState<NavigationData>(initial.data);

  useEffect(() => {
    const handlePopState = () => {
      const { page, data } = parseUrl(isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin, isProfessor, isRecruiter);
      setCurrentPage(page);
      setNavigationData(data);
      window.scrollTo(0, 0);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin, isProfessor, isRecruiter]);

  // Scroll to top when page changes
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [currentPage]);

  useEffect(() => {
    if (isAuthenticated && isSuperAdmin && superAdminRestrictedPages.includes(currentPage)) {
      setCurrentPage('superadmindashboard');
      window.history.replaceState({}, '', '/superadmindashboard');
    } else if (isAuthenticated && isProfessor && professorRestrictedPages.includes(currentPage)) {
      setCurrentPage('professordashboard');
      window.history.replaceState({}, '', '/professordashboard');
    } else if (isAuthenticated && isRecruiter && recruiterRestrictedPages.includes(currentPage)) {
      setCurrentPage('recruiterdashboard');
      window.history.replaceState({}, '', '/recruiterdashboard');
    } else if (isAuthenticated && isUniAdmin && uniAdminRestrictedPages.includes(currentPage)) {
      setCurrentPage('uniadmindashboard');
      window.history.replaceState({}, '', '/uniadmindashboard');
    } else if (isAuthenticated && isAdmin && adminRestrictedPages.includes(currentPage)) {
      setCurrentPage('allevents');
      window.history.replaceState({}, '', '/allevents');
    } else if (isAuthenticated && !canCreateEvents && !isProfessor && !isRecruiter && ['dashboard', 'createevent', 'editevent'].includes(currentPage)) {
      setCurrentPage('allevents');
      window.history.replaceState({}, '', '/allevents');
    } else if (isAuthenticated && (currentPage === 'home' || currentPage === 'login' || currentPage === 'signup')) {
      setCurrentPage('allevents');
      window.history.replaceState({}, '', '/allevents');
    } else if (!isAuthenticated && ['uniadmindashboard', 'superadmindashboard', 'dashboard', 'professordashboard', 'recruiterdashboard'].includes(currentPage)) {
      setCurrentPage('home');
      window.history.replaceState({}, '', '/');
    }
  }, [isAuthenticated, isHost, isAdmin, isUniAdmin, isSuperAdmin, isProfessor, isRecruiter, canCreateEvents, currentPage]);

  const [loginPrompt, setLoginPrompt] = useState<{
    isOpen: boolean;
    action: string;
    redirectTo?: PageType;
    redirectData?: any;
  }>({ isOpen: false, action: '' });

  const handleNavigate = (page: PageType, data?: any) => {
    if (isSuperAdmin && isAuthenticated && superAdminRestrictedPages.includes(page)) {
      page = 'superadmindashboard';
    }

    if (isUniAdmin && isAuthenticated && uniAdminRestrictedPages.includes(page)) {
      page = 'uniadmindashboard';
    }

    if (isAdmin && isAuthenticated && adminRestrictedPages.includes(page)) {
      page = 'allevents';
    }

    if (isProfessor && isAuthenticated && professorRestrictedPages.includes(page)) {
      page = 'professordashboard';
    }

    if (isRecruiter && isAuthenticated && recruiterRestrictedPages.includes(page)) {
      page = 'recruiterdashboard';
    }

    // Regular users/students can't access host-only pages
    const hostOnlyPages: PageType[] = ['dashboard', 'createevent', 'editevent'];
    if (isAuthenticated && !canCreateEvents && !isProfessor && !isRecruiter && hostOnlyPages.includes(page)) {
      page = 'allevents';
    }

    if (page === 'home' && isAuthenticated) {
      if (isSuperAdmin) page = 'superadmindashboard';
      else if (isProfessor) page = 'professordashboard';
      else if (isRecruiter) page = 'recruiterdashboard';
      else if (isUniAdmin) page = 'uniadmindashboard';
      else if (isAdmin) page = 'allevents';
      else page = 'allevents';
    }

    const authRequiredPages: PageType[] = ['myevents', 'mytickets', 'notifications', 'connections', 'createevent', 'editevent', 'profile', 'userprofile', 'searchpeople', 'dashboard', 'jobs', 'admin', 'admindashboard', 'uniadmindashboard', 'superadmindashboard', 'professordashboard', 'speakerdashboard', 'recruiterdashboard'];

    if (authRequiredPages.includes(page) && !isAuthenticated) {
      setLoginPrompt({
        isOpen: true,
        action: getActionName(page),
        redirectTo: page,
        redirectData: data,
      });
      return;
    }

    let url = `/${page}`;
    const params = new URLSearchParams();
    if (data?.eventId) params.set('eventId', data.eventId.toString());
    if (data?.userId) params.set('userId', data.userId.toString());
    if (data?.tab) params.set('tab', data.tab);
    if (params.toString()) url += `?${params.toString()}`;

    window.history.pushState({}, '', url);

    let newNavigationData = data || {};
    if ((page === 'login' || page === 'signup') && currentPage === 'eventdetail' && navigationData.eventId) {
      newNavigationData = {
        ...newNavigationData,
        redirectTo: 'eventdetail',
        redirectData: { eventId: navigationData.eventId },
      };
    }

    setCurrentPage(page);
    setNavigationData(newNavigationData);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Go back to previous page in history, or fallback to allevents
  const goBack = () => {
    if (window.history.length > 1) {
      window.history.back();
    } else {
      handleNavigate('allevents');
    }
  };

  const getActionName = (page: PageType): string => {
    switch (page) {
      case 'eventdetail': return 'view event details';
      case 'myevents': return 'view your events';
      case 'mytickets': return 'view your tickets';
      case 'notifications': return 'view notifications';
      case 'connections': return 'view connections';
      case 'createevent': return 'create an event';
      case 'editevent': return 'edit this event';
      case 'profile': return 'view your profile';
      case 'userprofile': return 'view this user\'s profile';
      case 'searchpeople': return 'search for people';
      case 'dashboard': return 'view your dashboard';
      case 'jobs': return 'view job opportunities';
      case 'admin': return 'access admin panel';
      case 'superadmindashboard': return 'access super admin dashboard';
      default: return 'perform this action';
    }
  };

  const handleLoginFromPrompt = () => {
    setLoginPrompt({ ...loginPrompt, isOpen: false });
    setCurrentPage('login');
    setNavigationData({
      redirectTo: loginPrompt.redirectTo,
      redirectData: loginPrompt.redirectData,
    });
  };

  const handleSignupFromPrompt = () => {
    setLoginPrompt({ ...loginPrompt, isOpen: false });
    setCurrentPage('signup');
    setNavigationData({
      redirectTo: loginPrompt.redirectTo,
      redirectData: loginPrompt.redirectData,
    });
  };

  const handleLoginRequired = (action: string, _callback?: () => void) => {
    setLoginPrompt({
      isOpen: true,
      action,
      redirectTo: 'eventdetail',
      redirectData: navigationData,
    });
  };

  // Home page uses new design with white background
  const isHomePage = currentPage === 'home';

  // All non-home pages use light theme with body background
  const isDarkThemePage = false;

  const handleSidebarNavClick = (item: SidebarNavItem) => {
    handleNavigate(item.page);
  };

  const isSidebarItemActive = (item: SidebarNavItem) => {
    return item.page === currentPage;
  };

  return (
    <div className={`relative min-h-screen selection:bg-[#FF0000] selection:text-white antialiased ${isHomePage ? 'bg-white' : 'bg-transparent text-gray-900'}`}>

      {/* Single unified Header for all pages */}
      <Header onNavigate={handleNavigate} currentPage={currentPage} />

      {/* Global Sidebar for authenticated users - hidden on mobile, hidden for admins */}
      {isAuthenticated && !isUniAdmin && !isSuperAdmin && (
        <aside className="fixed left-0 top-14 h-[calc(100vh-56px)] bg-black border-r border-white/10 w-20 min-[900px]:w-[180px] hidden md:block z-40">
          <nav className="py-4 px-3">
            <ul className="space-y-1">
              {sidebarNavItems.map((item) => {
                const Icon = item.icon;
                const active = isSidebarItemActive(item);

                return (
                  <li key={item.label}>
                    <button
                      onClick={() => handleSidebarNavClick(item)}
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
      )}

      {/* Mobile Bottom Tab Bar - Instagram style (icons only) - hidden for admins */}
      {isAuthenticated && !isUniAdmin && !isSuperAdmin && currentPage !== 'eventdetail' && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black border-t border-white/10 z-50 safe-area-pb">
          <div className="flex items-center justify-around py-2">
            {/* All Events */}
            <button
              onClick={() => handleNavigate('allevents')}
              className={`flex flex-col items-center justify-center p-2 ${currentPage === 'allevents' ? 'text-[#FF0000]' : 'text-gray-500'
                }`}
            >
              <Calendar size={24} />
            </button>
            {/* Jobs */}
            <button
              onClick={() => handleNavigate('jobs')}
              className={`flex flex-col items-center justify-center p-2 ${currentPage === 'jobs' ? 'text-[#FF0000]' : 'text-gray-500'
                }`}
            >
              <Briefcase size={24} />
            </button>
            {/* Dashboard (host only) */}
            {isHost && (
              <button
                onClick={() => handleNavigate('dashboard')}
                className={`flex flex-col items-center justify-center p-2 ${currentPage === 'dashboard' ? 'text-[#FF0000]' : 'text-gray-500'
                  }`}
              >
                <BarChart3 size={24} />
              </button>
            )}
            {/* Dashboard (professor only - center position) */}
            {isProfessor && (
              <button
                onClick={() => handleNavigate('professordashboard')}
                className={`flex flex-col items-center justify-center p-2 ${currentPage === 'professordashboard' ? 'text-[#FF0000]' : 'text-gray-500'
                  }`}
              >
                <BarChart3 size={24} />
              </button>
            )}
            {/* Dashboard (recruiter only - center position) */}
            {isRecruiter && (
              <button
                onClick={() => handleNavigate('recruiterdashboard')}
                className={`flex flex-col items-center justify-center p-2 ${currentPage === 'recruiterdashboard' ? 'text-[#FF0000]' : 'text-gray-500'
                  }`}
              >
                <BarChart3 size={24} />
              </button>
            )}
            {/* Connections */}
            <button
              onClick={() => handleNavigate('connections')}
              className={`flex flex-col items-center justify-center p-2 ${currentPage === 'connections' ? 'text-[#FF0000]' : 'text-gray-500'
                }`}
            >
              <UsersRound size={24} />
            </button>
            {/* My Profile */}
            <button
              onClick={() => handleNavigate('profile')}
              className={`flex flex-col items-center justify-center p-2 ${currentPage === 'profile' ? 'text-[#FF0000]' : 'text-gray-500'
                }`}
            >
              <LayoutGrid size={24} />
            </button>
          </div>
        </nav>
      )}

      {/* UniAdmin Sidebar for sub-pages (eventdetail, userprofile, etc.) */}
      {isAuthenticated && isUniAdmin && currentPage !== 'uniadmindashboard' && (
        <aside className="fixed left-0 top-14 h-[calc(100vh-56px)] bg-black border-r border-white/10 w-20 min-[900px]:w-[180px] hidden md:block z-40">
          <nav className="py-4 px-3">
            <ul className="space-y-1">
              {([
                { id: 'overview', label: 'Overview', icon: BarChart3 },
                { id: 'users', label: 'Users', icon: UsersIcon },
                { id: 'events', label: 'Events', icon: Calendar },
                { id: 'analytics', label: 'Analytics', icon: TrendingUp },
              ] as const).map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.id}>
                    <button
                      onClick={() => handleNavigate('uniadmindashboard')}
                      className="w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all whitespace-nowrap text-gray-500 hover:bg-white/10 hover:text-white"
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
      )}

      {/* UniAdmin Mobile Bottom Nav for sub-pages */}
      {isAuthenticated && isUniAdmin && currentPage !== 'uniadmindashboard' && (
        <nav className="md:hidden fixed bottom-0 left-0 right-0 bg-black border-t border-white/10 z-50 safe-area-pb">
          <div className="flex items-center justify-around py-2">
            <button
              onClick={() => handleNavigate('uniadmindashboard')}
              className="flex flex-col items-center justify-center p-2 text-gray-500"
            >
              <BarChart3 size={24} />
            </button>
            <button
              onClick={() => handleNavigate('uniadmindashboard', { tab: 'users' })}
              className="flex flex-col items-center justify-center p-2 text-gray-500"
            >
              <UsersIcon size={24} />
            </button>
            <button
              onClick={() => handleNavigate('uniadmindashboard', { tab: 'events' })}
              className="flex flex-col items-center justify-center p-2 text-gray-500"
            >
              <Calendar size={24} />
            </button>
            <button
              onClick={() => handleNavigate('uniadmindashboard', { tab: 'analytics' })}
              className="flex flex-col items-center justify-center p-2 text-gray-500"
            >
              <TrendingUp size={24} />
            </button>
            <button
              onClick={() => handleNavigate('profile')}
              className={`flex flex-col items-center justify-center p-2 ${currentPage === 'profile' ? 'text-[#FF0000]' : 'text-gray-500'}`}
            >
              <LayoutGrid size={24} />
            </button>
          </div>
        </nav>
      )}

      <main className={`relative ${isAuthenticated ? (isUniAdmin ? (currentPage === 'uniadmindashboard' ? 'pt-14 md:pt-16' : 'md:ml-20 min-[900px]:ml-[180px] pt-14 md:pt-16 pb-16 md:pb-0') : isSuperAdmin ? 'pt-14 md:pt-16' : 'md:ml-20 min-[900px]:ml-[180px] pt-14 md:pt-16 pb-16 md:pb-0') : ''}`}>
        {currentPage === 'home' && (
          <>
            <HeroSection onNavigate={handleNavigate} isActive={currentPage === 'home'} />
            <EventFlowSection onNavigate={handleNavigate} />
            <EcosystemSection />
            <WhyChooseSection />
            <div id="pipeline">
              <PipelineSection isActive={currentPage === 'home'} />
            </div>
            <TrustedByOrganizers />
            <FinalCTA onNavigate={handleNavigate} />
          </>
        )}

        {currentPage === 'allevents' && (
          <AllEvents onNavigate={handleNavigate} />
        )}

        {currentPage === 'organizerevents' && navigationData.organizerId && (
          <OrganizerEvents
            onNavigate={handleNavigate}
            organizerId={navigationData.organizerId}
            organizerName={navigationData.organizerName || 'Organizer'}
          />
        )}

        {currentPage === 'login' && (
          <Login
            key="login-page"
            onNavigate={handleNavigate}
            redirectTo={navigationData.redirectTo}
            redirectData={navigationData.redirectData}
          />
        )}

        {currentPage === 'signup' && (
          <SignUp
            key="signup-page"
            onNavigate={handleNavigate}
            redirectTo={navigationData.redirectTo}
            redirectData={navigationData.redirectData}
          />
        )}

        {currentPage === 'forgot-password' && (
          <ForgotPassword onNavigate={handleNavigate} />
        )}

        {currentPage === 'reset-password' && (
          <ResetPassword onNavigate={handleNavigate} />
        )}

        {currentPage === 'eventdetail' && navigationData.eventId ? (
          <EventDetail
            key={`event-${navigationData.eventId}`}
            onNavigate={handleNavigate}
            eventId={navigationData.eventId}
            openComments={navigationData.openComments}
            openAttendees={navigationData.openAttendees}
            onLoginRequired={handleLoginRequired}
            previousPage={navigationData.redirectTo}
            previousPageData={navigationData.redirectData}
          />
        ) : currentPage === 'eventdetail' && !navigationData.eventId ? (
          <div className="min-h-screen flex items-center justify-center px-4">
            <div className="flex flex-col items-center justify-center py-20 max-w-md w-full">
              <h2 className="text-2xl font-bold mb-2 text-gray-900">Event Not Found</h2>
              <p className="text-gray-500 mb-8 text-center">No event specified.</p>
              <button
                onClick={() => handleNavigate('allevents')}
                className="px-6 py-3 rounded-xl font-semibold text-sm uppercase tracking-wide bg-[#FF0000] text-white hover:bg-red-700 transition-all"
              >
                Browse Events
              </button>
            </div>
          </div>
        ) : null}

        {currentPage === 'myevents' && (
          <Events onNavigate={handleNavigate} />
        )}

        {currentPage === 'notifications' && (
          <Notifications onNavigate={handleNavigate} />
        )}

        {currentPage === 'connections' && (
          <Connections onNavigate={handleNavigate} initialTab={navigationData.tab} />
        )}

        {currentPage === 'createevent' && (
          <CreateEvent onNavigate={handleNavigate} editEvent={navigationData.editEvent} />
        )}

        {currentPage === 'editevent' && (
          <EditEvent onNavigate={handleNavigate} eventId={navigationData.eventId} />
        )}

        {currentPage === 'profile' && (
          <ProfileTools onNavigate={handleNavigate} />
        )}

        {currentPage === 'userprofile' && navigationData.userId && (
          <Profile onNavigate={handleNavigate} userId={navigationData.userId} />
        )}

        {currentPage === 'myprofile' && (
          <ProfilePage onNavigate={handleNavigate} />
        )}

        {currentPage === 'achievements' && (
          <AchievementsPage onNavigate={handleNavigate} userId={navigationData.userId} />
        )}

        {currentPage === 'myuniversity' && (
          <MyUniversity onNavigate={handleNavigate} />
        )}

        {currentPage === 'settings' && (
          <SettingsPage onNavigate={handleNavigate} />
        )}

        {currentPage === 'devices' && (
          <DevicesPage onNavigate={handleNavigate} />
        )}

        {currentPage === 'notificationpreferences' && (
          <NotificationPreferencesPage onNavigate={handleNavigate} />
        )}



        {currentPage === 'searchpeople' && (
          <SearchPeople onNavigate={handleNavigate} />
        )}

        {currentPage === 'dashboard' && (
          <Dashboard onNavigate={handleNavigate} />
        )}

        {currentPage === 'createselection' && isHost && (
          <CreateSelection onNavigate={handleNavigate} />
        )}

        {currentPage === 'allhostevents' && isHost && (
          <AllHostEvents onNavigate={handleNavigate} />
        )}

        {currentPage === 'eventstats' && isHost && (
          <EventStats
            onNavigate={handleNavigate}
            eventId={String(navigationData.eventId)}
            redirectTo={navigationData.redirectTo}
            redirectData={navigationData.redirectData}
          />
        )}

        {currentPage === 'jobs' && (
          <Jobs onNavigate={handleNavigate} />
        )}

        {currentPage === 'myjobs' && (
          <JobsPage onNavigate={handleNavigate} />
        )}

        {currentPage === 'student_affiliation' && (
          <StudentAffiliationPage onNavigate={handleNavigate} />
        )}

        {currentPage === 'contactus' && (
          <ContactUs onNavigate={handleNavigate} />
        )}

        {currentPage === 'terms' && (
          <TermsOfService onNavigate={handleNavigate} />
        )}



        {currentPage === 'aboutus' && (
          <AboutUs onNavigate={handleNavigate} />
        )}

        {currentPage === 'uniadmindashboard' && (
          <UniAdminDashboard onNavigate={handleNavigate} />
        )}

        {currentPage === 'superadmindashboard' && (
          <SuperAdminDashboard onNavigate={handleNavigate} />
        )}

        {currentPage === 'professordashboard' && (
          <ProfessorDashboard onNavigate={handleNavigate} />
        )}

        {currentPage === 'speakerdashboard' && (
          <SpeakerDashboard onNavigate={handleNavigate} />
        )}

        {currentPage === 'recruiterdashboard' && (
          <RecruiterDashboard onNavigate={handleNavigate} />
        )}

        {currentPage === 'mytickets' && (
          <Tickets onNavigate={handleNavigate} />
        )}

        {currentPage === 'ticketverify' && (
          <TicketVerify onNavigate={handleNavigate} registrationId={navigationData.registrationId} />
        )}
      </main>

      {/* Use HomeFooter for home, allevents, contactus, and aboutus pages only when not authenticated */}
      {(isHomePage || currentPage === 'allevents' || currentPage === 'contactus' || currentPage === 'aboutus') && !isAuthenticated && <HomeFooter onNavigate={handleNavigate} />}


      <LoginPromptModal
        isOpen={loginPrompt.isOpen}
        onClose={() => setLoginPrompt({ ...loginPrompt, isOpen: false })}
        onLogin={handleLoginFromPrompt}
        onSignup={handleSignupFromPrompt}
        action={loginPrompt.action}
      />
    </div>
  );
};

const App: React.FC = () => {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
};

export default App;
