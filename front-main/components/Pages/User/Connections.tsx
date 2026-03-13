import React, { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Users,
  UserPlus,
  UserCheck,
  Search,
  Check,
  X,
  Briefcase,
  ChevronRight,
  LayoutGrid,
  List,
  Clock,
  Loader2,
  Star,
  Activity,
} from 'lucide-react';
import { Button } from '../../UI/Button';
import { PageType, User } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { ToastContainer } from '../../UI/Toast';
import { useToast } from '../../../hooks/useToast';
import userService from '../../../services/userService';
import { ClickableAvatar } from '../../UI/ClickableAvatar';

interface ConnectionsProps {
  onNavigate: (page: PageType, data?: any) => void;
  initialTab?: string;
}

type TabType = 'search' | 'connections' | 'requests' | 'pending';
type ViewMode = 'grid' | 'list';

export const Connections: React.FC<ConnectionsProps> = ({ onNavigate, initialTab }) => {
  const {
    connections,
    connectionRequests,
    sentConnectionRequests,
    acceptConnectionRequest,
    rejectConnectionRequest,
    sendConnectionRequest,
    getConnectionStatus,
  } = useAuth();

  const { toasts, success, error, removeToast } = useToast();

  const getInitialTab = (): TabType => {
    if (initialTab === 'search' || initialTab === 'connections' || initialTab === 'requests' || initialTab === 'pending') return initialTab;
    return 'search';
  };

  const [activeTab, setActiveTab] = useState<TabType>(getInitialTab());
  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('connectionsSearch') || '');
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    // Check local storage for saved preference, default to 'list'
    if (typeof window !== 'undefined') {
      const savedMode = localStorage.getItem('connectionsViewMode');
      return (savedMode as ViewMode) || 'list';
    }
    return 'list';
  });

  const handleSetViewMode = (mode: ViewMode) => {
    setViewMode(mode);
    localStorage.setItem('connectionsViewMode', mode);
  };
  const [processingRequests, setProcessingRequests] = useState<Set<string | number>>(new Set());

  // Search tab state
  const [peopleSearchQuery, setPeopleSearchQuery] = useState(() => sessionStorage.getItem('connectionsPeopleSearch') || '');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  // Persist search queries to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('connectionsSearch', searchQuery);
  }, [searchQuery]);

  useEffect(() => {
    sessionStorage.setItem('connectionsPeopleSearch', peopleSearchQuery);
  }, [peopleSearchQuery]);

  // Debounced search function
  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setIsSearchLoading(true);
    setHasSearched(true);
    try {
      const users = await userService.searchUsers(query);
      const adminTypes = ['admin', 'superadmin', 'uni_admin'];
      setSearchResults(users.filter(u => !u.user_type || !adminTypes.includes(u.user_type)));
    } catch (err) {
      console.error('Failed to search users:', err);
      setSearchResults([]);
    } finally {
      setIsSearchLoading(false);
    }
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(peopleSearchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [peopleSearchQuery, searchUsers]);

  const [connectingUsers, setConnectingUsers] = useState<Set<string | number>>(new Set());

  const handleConnect = async (userId: number | string) => {
    setConnectingUsers(prev => new Set(prev).add(userId));
    try {
      await sendConnectionRequest(userId);
      success('Connection request sent!');
    } catch (err: any) {
      if (!err?.message?.includes('already pending')) {
        error(err?.message || 'Failed to send connection request');
      }
    } finally {
      setConnectingUsers(prev => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
    }
  };

  const getButtonForUser = (targetUser: User) => {
    if (connectingUsers.has(targetUser.id)) {
      return (
        <span className="w-auto p-2 md:px-4 md:py-2 rounded-lg bg-yellow-50 text-yellow-600 border border-yellow-200 text-sm font-medium flex items-center justify-center gap-2">
          <Loader2 size={16} className="animate-spin" />
          <span className="hidden md:inline">Sending...</span>
        </span>
      );
    }

    const status = getConnectionStatus(targetUser.id);

    if (status === 'connected') {
      return (
        <span className="w-auto p-2 md:px-4 md:py-2 rounded-lg bg-green-50 text-green-600 border border-green-200 text-sm font-medium flex items-center justify-center gap-2">
          <UserCheck size={16} />
          <span className="hidden md:inline">Connected</span>
        </span>
      );
    }

    if (status === 'pending') {
      return (
        <span className="w-auto p-2 md:px-4 md:py-2 rounded-lg bg-yellow-50 text-yellow-600 border border-yellow-200 text-sm font-medium flex items-center justify-center gap-2">
          <Clock size={16} />
          <span className="hidden md:inline">Pending</span>
        </span>
      );
    }

    return (
      <button
        onClick={() => handleConnect(targetUser.id)}
        className="w-auto p-2 md:px-4 md:py-2 rounded-lg bg-green-50 text-green-600 border border-green-600 hover:bg-green-600 hover:text-white transition-all text-sm font-medium flex items-center justify-center gap-2 shadow-sm"
        title="Connect"
      >
        <UserPlus size={16} />
        <span className="hidden md:inline">Connect</span>
      </button>
    );
  };

  const pendingRequests = connectionRequests.filter(r => r.status === 'pending');
  const sentRequests = sentConnectionRequests.filter(r => r.status === 'pending');

  const filteredConnections = useMemo(() => {
    if (!searchQuery.trim()) return connections;
    const query = searchQuery.toLowerCase();
    return connections.filter(c =>
      (c.user.name || '').toLowerCase().includes(query) ||
      (c.user.username || '').toLowerCase().includes(query) ||
      (c.user.email || '').toLowerCase().includes(query) ||
      c.user.role?.toLowerCase().includes(query) ||
      c.user.company?.toLowerCase().includes(query)
    );
  }, [connections, searchQuery]);

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const getDisplayName = (user: any): string => {
    if (user.name && user.name.trim()) return user.name;
    if (user.firstName || user.lastName) {
      return `${user.firstName || ''} ${user.lastName || ''}`.trim();
    }
    if (user.username && user.username.trim()) return user.username;
    if (user.email) return user.email.split('@')[0];
    return 'Unknown User';
  };

  const getDisplayUsername = (user: any): string => {
    if (user.username && user.username.trim()) return user.username;
    if (user.email) return user.email.split('@')[0];
    return 'user';
  };

  const handleAcceptRequest = async (requestId: number | string, requestName: string) => {
    if (processingRequests.has(requestId)) return;

    setProcessingRequests(prev => new Set(prev).add(requestId));

    try {
      await acceptConnectionRequest(requestId);
      success(`Connection request from ${requestName} accepted!`);

      if (pendingRequests.length === 1 && activeTab === 'requests') {
        setTimeout(() => setActiveTab('connections'), 500);
      }
    } catch (err) {
      error('Failed to accept connection request');
      console.error('Failed to accept connection:', err);
    } finally {
      setProcessingRequests(prev => {
        const newSet = new Set(prev);
        newSet.delete(requestId);
        return newSet;
      });
    }
  };

  const handleRejectRequest = async (requestId: number | string, requestName: string) => {
    if (processingRequests.has(requestId)) return;

    setProcessingRequests(prev => new Set(prev).add(requestId));

    try {
      await rejectConnectionRequest(requestId);
      success(`Connection request from ${requestName} rejected`);
    } catch (err) {
      error('Failed to reject connection request');
      console.error('Failed to reject connection:', err);
    } finally {
      setProcessingRequests(prev => {
        const newSet = new Set(prev);
        newSet.delete(requestId);
        return newSet;
      });
    }
  };

  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Your Network
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            Connections
          </h1>
          <p className="text-gray-500 text-base font-medium max-w-xl">
            Manage your network and connection requests
          </p>
        </div>

        {/* Tabs */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
          <div className="relative min-w-0 w-full md:w-auto">
            <div className="md:hidden flex items-center justify-end gap-0.5 text-xs text-gray-400 mb-2 animate-pulse">
              <div className="flex -space-x-1">
                <ChevronRight size={12} />
                <ChevronRight size={12} />
                <ChevronRight size={12} />
              </div>
              <span className="ml-1">Scroll to view more</span>
            </div>
            <div className="overflow-x-auto scrollbar-hide w-full md:w-auto rounded-xl bg-gray-100">
              <div className="flex flex-nowrap md:flex-wrap p-1 min-w-max">
                <button
                  onClick={() => setActiveTab('search')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'search'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Search size={16} />
                  Search
                </button>
                <button
                  onClick={() => setActiveTab('connections')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'connections'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Users size={16} />
                  Connections
                  <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'connections' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                    }`}>
                    {connections.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('requests')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'requests'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <UserPlus size={16} />
                  Requests
                  <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'requests' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                    }`}>
                    {pendingRequests.length}
                  </span>
                </button>
                <button
                  onClick={() => setActiveTab('pending')}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium transition-all ${activeTab === 'pending'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                >
                  <Clock size={16} />
                  Pending
                  <span className={`px-2 py-0.5 rounded-full text-xs ${activeTab === 'pending' ? 'bg-[#FF0000]/10 text-[#FF0000]' : 'bg-gray-200 text-gray-600'
                    }`}>
                    {sentRequests.length}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {activeTab === 'connections' && (
            <div className="flex items-center gap-3 w-full sm:w-auto">
              {/* Search */}
              <div className="relative flex-1 sm:w-auto">
                <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full sm:w-64 pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                />
              </div>

              {/* View Mode Toggle */}
              <div className="flex items-center bg-gray-100 rounded-lg p-1 shrink-0">
                <button
                  onClick={() => handleSetViewMode('grid')}
                  className={`p-2 rounded-md transition-all ${viewMode === 'grid'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                  title="Grid view"
                >
                  <LayoutGrid size={16} />
                </button>
                <button
                  onClick={() => handleSetViewMode('list')}
                  className={`p-2 rounded-md transition-all ${viewMode === 'list'
                    ? 'bg-white text-gray-900 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700'
                    }`}
                  title="List view"
                >
                  <List size={16} />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Content */}
          {activeTab === 'search' ? (
            <div>
              {/* Search Input */}
              <div className="mb-8">
                <div className="relative max-w-xl">
                  <Search
                    className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${isSearchFocused ? 'text-[#FF0000]' : 'text-gray-400'
                      }`}
                    size={20}
                  />
                  <input
                    type="text"
                    placeholder="Search by name or username..."
                    value={peopleSearchQuery}
                    onChange={(e) => setPeopleSearchQuery(e.target.value)}
                    onFocus={() => setIsSearchFocused(true)}
                    onBlur={() => setIsSearchFocused(false)}
                    className={`w-full bg-white border rounded-xl py-4 pl-12 pr-4 text-gray-900 focus:outline-none focus:ring-2 focus:ring-[#FF0000]/10 transition-all placeholder:text-gray-400 ${isSearchFocused ? 'border-[#FF0000]' : 'border-gray-200'
                      }`}
                    autoFocus
                  />
                </div>
              </div>

              {/* Search Results */}
              {isSearchLoading ? (
                <div className="text-center py-16">
                  <Loader2 size={40} className="text-[#FF0000] animate-spin mx-auto mb-4" />
                  <p className="text-gray-500">Searching...</p>
                </div>
              ) : peopleSearchQuery.trim() && hasSearched ? (
                searchResults.length > 0 ? (
                  <div className="space-y-3">
                    <p className="text-gray-500 text-sm mb-4">
                      Found {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
                    </p>
                    {searchResults.map((person, index) => (
                      <div
                        key={person.id}
                        className="flex flex-row items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all"
                      >
                        <ClickableAvatar
                          profilePicture={person.avatar}
                          name={person.name}
                          size="lg"
                        />

                        <div className="flex-1 min-w-0">
                          <h3
                            className="font-semibold text-gray-900 cursor-pointer hover:text-[#FF0000] transition-colors truncate"
                            onClick={() => onNavigate('userprofile', { userId: person.id })}
                          >
                            {person.name}
                          </h3>
                          <p className="text-sm text-gray-400 truncate">@{person.username}</p>
                        </div>

                        <div className="flex flex-row items-center gap-2 w-auto mt-0">
                          <button
                            onClick={() => onNavigate('userprofile', { userId: person.id })}
                            className="w-auto p-2 md:px-4 md:py-2 rounded-lg bg-gray-100 border border-gray-200 text-sm text-gray-700 hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                            title="View Profile"
                          >
                            <span className="hidden md:inline">View Profile</span>
                            <ChevronRight size={14} />
                          </button>
                          {getButtonForUser(person)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                    <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                      <Search size={32} className="text-gray-300 md:hidden" />
                      <Search size={40} className="text-gray-300 hidden md:block" />
                    </div>
                    <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Results Found</h3>
                    <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
                      We couldn't find anyone matching "{peopleSearchQuery}". Try a different search term.
                    </p>
                  </div>
                )
              ) : (
                <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                  <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                    <Users size={32} className="text-gray-300 md:hidden" />
                    <Users size={40} className="text-gray-300 hidden md:block" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">Search for People</h3>
                  <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
                    Start typing a name or username to find people and send connection requests.
                  </p>
                </div>
              )}
            </div>
          ) : activeTab === 'connections' ? (
            <div>
              {filteredConnections.length > 0 ? (
                viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {/* Find More People Card - First */}
                    <div
                      className="bg-white rounded-2xl p-6 border-2 border-dashed border-gray-200 flex flex-col items-center justify-center cursor-pointer hover:border-[#FF0000]/50 group transition-all"
                      onClick={() => setActiveTab('search')}
                    >
                      <div className="w-20 h-20 rounded-full bg-gray-50 flex items-center justify-center mb-4 group-hover:bg-[#FF0000]/10 transition-all">
                        <UserPlus size={32} className="text-gray-300 group-hover:text-[#FF0000] transition-colors" />
                      </div>
                      <h3 className="font-bold text-lg mb-2 text-gray-700 group-hover:text-gray-900 transition-colors">
                        Find More People
                      </h3>
                      <p className="text-sm text-gray-400 text-center mb-4">
                        Expand your network
                      </p>
                      <button className="w-full py-2 rounded-lg bg-[#FF0000]/10 border border-[#FF0000]/20 text-sm text-[#FF0000] font-medium hover:bg-[#FF0000]/20 transition-all flex items-center justify-center gap-2">
                        <Search size={14} />
                        Search People
                      </button>
                    </div>

                    {filteredConnections.map((connection, index) => (
                      <div
                        key={connection.id}
                        className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all flex flex-col items-center text-center"
                      >
                        <img
                          src={connection.user.avatar || `https://ui-avatars.com/api/?name=${getDisplayName(connection.user)}&background=random`}
                          alt={getDisplayName(connection.user)}
                          className="w-20 h-20 rounded-full object-cover mb-4 cursor-pointer hover:ring-2 hover:ring-[#FF0000] transition-all"
                          onClick={() => onNavigate('userprofile', { userId: connection.user.id })}
                          referrerPolicy="no-referrer"
                        />

                        <h3
                          className="font-bold text-lg mb-1 text-gray-900 cursor-pointer hover:text-[#FF0000] transition-colors"
                          onClick={() => onNavigate('userprofile', { userId: connection.user.id })}
                        >
                          {getDisplayName(connection.user)}
                        </h3>
                        <p className="text-sm text-gray-400 mb-3">@{getDisplayUsername(connection.user)}</p>

                        {connection.user.role && (
                          <div className="flex items-center justify-center gap-1.5 text-sm text-gray-500 mb-1">
                            <Briefcase size={14} />
                            <span className="truncate">{connection.user.role}</span>
                          </div>
                        )}

                        <p className="text-xs text-gray-400 mb-4">
                          Connected {formatDate(connection.connectedAt)}
                        </p>

                        <button
                          onClick={() => onNavigate('userprofile', { userId: connection.user.id })}
                          className="mt-auto w-full py-2 rounded-lg bg-gray-100 border border-gray-200 text-sm text-gray-700 hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                        >
                          View Profile
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {/* Find More People Card - List View - First */}
                    <div
                      className="flex items-center gap-4 p-4 bg-white border-2 border-dashed border-gray-200 rounded-xl hover:border-[#FF0000]/50 transition-all cursor-pointer group"
                      onClick={() => setActiveTab('search')}
                    >
                      <div className="w-14 h-14 rounded-full bg-gray-50 flex items-center justify-center group-hover:bg-[#FF0000]/10 transition-all">
                        <UserPlus size={24} className="text-gray-300 group-hover:text-[#FF0000] transition-colors" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <h3 className="font-semibold text-gray-700 group-hover:text-gray-900 transition-colors">
                          Find More People
                        </h3>
                        <p className="text-sm text-gray-400">Expand your network by connecting with others</p>
                      </div>

                      <button className="px-4 py-2 rounded-lg bg-[#FF0000]/10 border border-[#FF0000]/20 text-sm text-[#FF0000] font-medium hover:bg-[#FF0000]/20 transition-all flex items-center gap-2">
                        <Search size={14} />
                        Search
                      </button>
                    </div>

                    {filteredConnections.map((connection, index) => (
                      <div
                        key={connection.id}
                        className="flex flex-row items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm hover:shadow-md transition-all"
                      >
                        <img
                          src={connection.user.avatar || `https://ui-avatars.com/api/?name=${getDisplayName(connection.user)}&background=random`}
                          alt={getDisplayName(connection.user)}
                          className="w-14 h-14 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-[#FF0000] transition-all"
                          onClick={() => onNavigate('userprofile', { userId: connection.user.id })}
                          referrerPolicy="no-referrer"
                        />

                        <div className="flex-1 min-w-0">
                          <h3
                            className="font-semibold text-gray-900 cursor-pointer hover:text-[#FF0000] transition-colors truncate"
                            onClick={() => onNavigate('userprofile', { userId: connection.user.id })}
                          >
                            {getDisplayName(connection.user)}
                          </h3>
                          <p className="text-sm text-gray-400 truncate">@{getDisplayUsername(connection.user)}</p>
                          {connection.user.role && (
                            <p className="text-xs text-gray-500 mt-1 flex items-center gap-1 truncate">
                              <Briefcase size={12} className="shrink-0" />
                              <span className="truncate">
                                {connection.user.role}
                                {connection.user.company && ` at ${connection.user.company}`}
                              </span>
                            </p>
                          )}
                        </div>

                        <div className="flex flex-row items-center gap-2 w-auto mt-0">
                          <span className="text-xs text-gray-400 hidden md:block">
                            Connected {formatDate(connection.connectedAt)}
                          </span>
                          <button
                            onClick={() => onNavigate('userprofile', { userId: connection.user.id })}
                            className="w-auto p-2 md:px-4 md:py-2 rounded-lg bg-gray-100 border border-gray-200 text-sm text-gray-700 hover:bg-gray-200 transition-all flex items-center justify-center gap-2"
                            title="View Profile"
                          >
                            <span className="hidden md:inline">View Profile</span>
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                  <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                    <Users size={32} className="text-gray-300 md:hidden" />
                    <Users size={40} className="text-gray-300 hidden md:block" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
                    {searchQuery ? 'No Results Found' : 'No Connections Yet'}
                  </h3>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto text-xs md:text-base">
                    {searchQuery
                      ? 'Try adjusting your search to find connections.'
                      : 'Start connecting with people to grow your network!'}
                  </p>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => setActiveTab('search')}
                      className="px-6 py-2.5 md:px-8 md:py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 text-xs md:text-sm"
                    >
                      Find People <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : activeTab === 'requests' ? (
            <div>
              {pendingRequests.length > 0 ? (
                <div className="space-y-4">
                  {pendingRequests.map((request, index) => (
                    <div
                      key={request.id}
                      className="flex flex-row items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm"
                    >
                      <img
                        src={request.fromUser.avatar || `https://ui-avatars.com/api/?name=${getDisplayName(request.fromUser)}&background=random`}
                        alt={getDisplayName(request.fromUser)}
                        className="w-14 h-14 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-[#FF0000] transition-all"
                        onClick={() => onNavigate('userprofile', { userId: request.fromUser.id })}
                        referrerPolicy="no-referrer"
                      />

                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-semibold text-gray-900 cursor-pointer hover:text-[#FF0000] transition-colors truncate"
                          onClick={() => onNavigate('userprofile', { userId: request.fromUser.id })}
                        >
                          {getDisplayName(request.fromUser)}
                        </h3>
                        <p className="text-sm text-gray-400 truncate">@{getDisplayUsername(request.fromUser)}</p>
                        {request.fromUser.role && (
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1 truncate">
                            <Briefcase size={12} className="shrink-0" />
                            <span className="truncate">
                              {request.fromUser.role}
                              {request.fromUser.company && ` at ${request.fromUser.company}`}
                            </span>
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          Sent {formatDate(request.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-row items-center gap-2 w-auto mt-0">
                        <button
                          onClick={() => handleAcceptRequest(request.id, getDisplayName(request.fromUser))}
                          disabled={processingRequests.has(request.id)}
                          className={`w-auto p-2 md:px-4 md:py-2 rounded-lg bg-green-50 text-green-600 border border-green-200 hover:bg-green-100 transition-all flex items-center justify-center gap-2 text-sm font-medium ${processingRequests.has(request.id) ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                          title="Accept"
                        >
                          <Check size={16} />
                          <span className="hidden md:inline">{processingRequests.has(request.id) ? 'Accepting...' : 'Accept'}</span>
                        </button>
                        <button
                          onClick={() => handleRejectRequest(request.id, getDisplayName(request.fromUser))}
                          disabled={processingRequests.has(request.id)}
                          className={`w-auto p-2 md:px-4 md:py-2 rounded-lg bg-red-50 text-red-600 border border-red-200 hover:bg-red-100 transition-all flex items-center justify-center gap-2 text-sm font-medium ${processingRequests.has(request.id) ? 'opacity-50 cursor-not-allowed' : ''
                            }`}
                          title="Reject"
                        >
                          <X size={16} />
                          <span className="hidden md:inline">{processingRequests.has(request.id) ? 'Rejecting...' : 'Reject'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                  <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                    <UserPlus size={32} className="text-gray-300 md:hidden" />
                    <UserPlus size={40} className="text-gray-300 hidden md:block" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Pending Requests</h3>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto text-xs md:text-base">
                    You don't have any pending connection requests right now.
                  </p>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => setActiveTab('search')}
                      className="px-6 py-2.5 md:px-8 md:py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 text-xs md:text-sm"
                    >
                      Find People <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div>
              {sentRequests.length > 0 ? (
                <div className="space-y-4">
                  {sentRequests.map((request, index) => (
                    <div
                      key={request.id}
                      className="flex flex-row items-center gap-4 p-4 bg-white border border-gray-100 rounded-xl shadow-sm"
                    >
                      <img
                        src={request.toUser.avatar || `https://ui-avatars.com/api/?name=${getDisplayName(request.toUser)}&background=random`}
                        alt={getDisplayName(request.toUser)}
                        className="w-14 h-14 rounded-full object-cover cursor-pointer hover:ring-2 hover:ring-[#FF0000] transition-all"
                        onClick={() => onNavigate('userprofile', { userId: request.toUser.id })}
                        referrerPolicy="no-referrer"
                      />

                      <div className="flex-1 min-w-0">
                        <h3
                          className="font-semibold text-gray-900 cursor-pointer hover:text-[#FF0000] transition-colors truncate"
                          onClick={() => onNavigate('userprofile', { userId: request.toUser.id })}
                        >
                          {getDisplayName(request.toUser)}
                        </h3>
                        <p className="text-sm text-gray-400 truncate">@{getDisplayUsername(request.toUser)}</p>
                        {request.toUser.role && (
                          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1 truncate">
                            <Briefcase size={12} className="shrink-0" />
                            <span className="truncate">
                              {request.toUser.role}
                              {request.toUser.company && ` at ${request.toUser.company}`}
                            </span>
                          </p>
                        )}
                        <p className="text-xs text-gray-400 mt-1">
                          Sent {formatDate(request.createdAt)}
                        </p>
                      </div>

                      <div className="flex flex-row items-center gap-2 w-auto mt-0">
                        <span className="px-3 py-1.5 rounded-lg bg-yellow-50 text-yellow-600 border border-yellow-200 text-sm font-medium flex items-center gap-2">
                          <Clock size={14} />
                          <span className="hidden md:inline">Pending</span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                  <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                    <Clock size={32} className="text-gray-300 md:hidden" />
                    <Clock size={40} className="text-gray-300 hidden md:block" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Pending Requests</h3>
                  <p className="text-gray-500 mb-6 max-w-md mx-auto text-xs md:text-base">
                    You haven't sent any connection requests that are still pending.
                  </p>
                  <div className="flex justify-center">
                    <Button
                      onClick={() => setActiveTab('search')}
                      className="px-6 py-2.5 md:px-8 md:py-3 rounded-xl font-medium transition-all flex items-center justify-center gap-2 text-xs md:text-sm"
                    >
                      Find People <ChevronRight className="w-3.5 h-3.5 md:w-4 md:h-4" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          )}
      </div>

      {/* Toast Notifications */}
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
};
