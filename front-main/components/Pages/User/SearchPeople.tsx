import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  UserPlus,
  UserCheck,
  Clock,
  Briefcase,
  ArrowLeft,
  Users,
  ChevronRight,
  Loader2,
} from 'lucide-react';
import { User, PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import userService from '../../../services/userService';
import { ClickableAvatar } from '../../UI/ClickableAvatar';
import { ToastContainer } from '../../UI/Toast';
import { useToast } from '../../../hooks/useToast';

interface SearchPeopleProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const SearchPeople: React.FC<SearchPeopleProps> = ({ onNavigate }) => {
  const {
    user,
    sendConnectionRequest,
    getConnectionStatus,
  } = useAuth();

  const [searchQuery, setSearchQuery] = useState(() => sessionStorage.getItem('searchPeopleQuery') || '');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [searchResults, setSearchResults] = useState<User[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [connectingUsers, setConnectingUsers] = useState<Set<string | number>>(new Set());
  const { toasts, success, error: showError, removeToast } = useToast();

  // Persist search to sessionStorage
  useEffect(() => {
    sessionStorage.setItem('searchPeopleQuery', searchQuery);
  }, [searchQuery]);

  // Debounced search function
  const searchUsers = useCallback(async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      setHasSearched(false);
      return;
    }

    setIsLoading(true);
    setHasSearched(true);
    try {
      const users = await userService.searchUsers(query);
      const adminTypes = ['admin', 'superadmin', 'uni_admin'];
      setSearchResults(users.filter(u => !u.user_type || !adminTypes.includes(u.user_type)));
    } catch (error) {
      console.error('Failed to search users:', error);
      setSearchResults([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      searchUsers(searchQuery);
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, searchUsers]);

  const handleConnect = async (userId: number | string) => {
    setConnectingUsers(prev => new Set(prev).add(userId));
    try {
      await sendConnectionRequest(userId);
      success('Connection request sent!');
    } catch (err: any) {
      if (!err?.message?.includes('already pending')) {
        showError(err?.message || 'Failed to send connection request');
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
        <span className="px-4 py-2 rounded-lg bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-sm font-medium flex items-center gap-2">
          <Loader2 size={16} className="animate-spin" />
          Sending...
        </span>
      );
    }

    const status = getConnectionStatus(targetUser.id);

    if (status === 'connected') {
      return (
        <span className="px-4 py-2 rounded-lg bg-green-500/20 text-green-400 border border-green-500/30 text-sm font-medium flex items-center gap-2">
          <UserCheck size={16} />
          Connected
        </span>
      );
    }

    if (status === 'pending') {
      return (
        <span className="px-4 py-2 rounded-lg bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 text-sm font-medium flex items-center gap-2">
          <Clock size={16} />
          Pending
        </span>
      );
    }

    return (
      <button
        onClick={() => handleConnect(targetUser.id)}
        className="px-4 py-2 rounded-lg bg-brand-pink/20 text-brand-pink border border-brand-pink/30 hover:bg-brand-pink/30 transition-all text-sm font-medium flex items-center gap-2"
      >
        <UserPlus size={16} />
        Connect
      </button>
    );
  };

  return (
    <div className="min-h-screen text-gray-900 pt-24 pb-12">
      <div className="container mx-auto px-6">
        {/* Back Button */}
        <button
          onClick={() => window.history.back()}
          className="flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors mb-8"
        >
          <ArrowLeft size={18} />
          <span className="text-sm">Back</span>
        </button>

        {/* Header */}
        <div className="mb-8">
          <h1 className="text-4xl md:text-5xl font-bold mb-4">
            Find <span className="text-transparent bg-clip-text bg-cyber-gradient">People</span>
          </h1>
          <p className="text-gray-500 text-lg">
            Search for people by name or username to connect
          </p>
        </div>

        {/* Search Input */}
        <div className="mb-8">
          <div className="relative max-w-xl">
            <Search
              className={`absolute left-4 top-1/2 -translate-y-1/2 transition-colors ${
                isSearchFocused ? 'text-brand-pink' : 'text-gray-400'
              }`}
              size={20}
            />
            <input
              type="text"
              placeholder="Search by name or username..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onFocus={() => setIsSearchFocused(true)}
              onBlur={() => setIsSearchFocused(false)}
              className={`w-full bg-white border rounded-xl py-4 pl-12 pr-4 text-gray-900 focus:outline-none focus:bg-gray-50 transition-all placeholder:text-gray-400 ${
                isSearchFocused ? 'border-brand-pink' : 'border-gray-200'
              }`}
              autoFocus
            />
          </div>
        </div>

        {/* Search Results */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <motion.div
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-16"
            >
              <Loader2 size={40} className="text-brand-pink animate-spin mx-auto mb-4" />
              <p className="text-gray-500">Searching...</p>
            </motion.div>
          ) : searchQuery.trim() && hasSearched ? (
            searchResults.length > 0 ? (
              <div className="space-y-3">
                <p className="text-gray-500 text-sm mb-4">
                  Found {searchResults.length} result{searchResults.length !== 1 ? 's' : ''}
                </p>
                {searchResults.map((person, index) => (
                  <motion.div
                    key={person.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: index * 0.05 }}
                    className="flex items-center gap-4 p-4 bg-white border border-gray-200 rounded-xl hover:bg-gray-50 transition-all shadow-sm"
                  >
                    <ClickableAvatar
                      profilePicture={person.avatar}
                      name={person.name}
                      size="lg"
                    />

                    <div className="flex-1 min-w-0">
                      <h3
                        className="font-semibold text-gray-900 cursor-pointer hover:text-brand-pink transition-colors"
                        onClick={() => onNavigate('userprofile', { userId: person.id })}
                      >
                        {person.name}
                      </h3>
                      <p className="text-sm text-gray-500">@{person.username}</p>
                    </div>

                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => onNavigate('userprofile', { userId: person.id })}
                        className="px-4 py-2 rounded-lg bg-gray-100 border border-gray-200 text-sm text-gray-600 hover:bg-gray-200 hover:text-gray-900 transition-all flex items-center gap-2"
                      >
                        View Profile
                        <ChevronRight size={14} />
                      </button>
                      {getButtonForUser(person)}
                    </div>
                  </motion.div>
                ))}
              </div>
            ) : (
              <motion.div
                key="no-results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="text-center py-16"
              >
                <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center">
                  <Search size={40} className="text-gray-400" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">No Results Found</h3>
                <p className="text-gray-500 max-w-md mx-auto">
                  We couldn't find anyone matching "{searchQuery}". Try a different search term.
                </p>
              </motion.div>
            )
          ) : (
            <motion.div
              key="empty"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="text-center py-16"
            >
              <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center">
                <Users size={40} className="text-gray-400" />
              </div>
              <h3 className="text-2xl font-bold text-gray-900 mb-2">Search for People</h3>
              <p className="text-gray-500 max-w-md mx-auto">
                Start typing a name or username to find people and send connection requests.
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      <ToastContainer toasts={toasts} onClose={removeToast} />
    </div>
  );
};
