import React, { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';
import { User, EventItem, Connection, ConnectionRequest, Notification } from '../types';
import authService from '../services/authService';
import eventService from '../services/eventService';
import connectionService from '../services/connectionService';
import notificationService from '../services/notificationService';
import userService from '../services/userService';
import { api } from '../services/api';

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isHost: boolean;
  isPendingHost: boolean;
  isAdmin: boolean;
  isUniAdmin: boolean;
  isSuperAdmin: boolean;
  isProfessor: boolean;
  isRecruiter: boolean;
  /** Login and return the user object */
  login: (identifier: string, password: string) => Promise<User>;
  signup: (data: any) => Promise<{ requiresVerification: boolean }>;
  logout: () => void;
  updateUser: (data: Partial<User>) => void;

  // Events interactions
  likedEvents: (number | string)[];
  wishlistedEvents: (number | string)[];
  attendingEvents: (number | string)[];
  toggleLike: (eventId: number | string) => void;
  toggleWishlist: (eventId: number | string) => void;
  toggleAttending: (eventId: number | string) => void;

  // Connections
  connections: Connection[];
  connectionRequests: ConnectionRequest[]; // Received requests
  sentConnectionRequests: ConnectionRequest[]; // Sent requests
  pendingRequests: Connection[];
  sendConnectionRequest: (userId: number | string) => Promise<void>;
  acceptConnectionRequest: (requestId: number | string) => Promise<void>;
  rejectConnectionRequest: (requestId: number | string) => Promise<void>;
  cancelConnectionRequest: (userId: number | string) => Promise<void>;
  removeConnection: (connectionId: number | string) => Promise<void>;
  getConnectionStatus: (userId: number | string) => 'none' | 'pending' | 'connected';

  // User lookup
  getUserById: (userId: number | string) => Promise<User | null>;

  // Notifications
  notifications: Notification[];
  unreadNotificationsCount: number;
  markNotificationAsRead: (notificationId: number | string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  refreshNotifications: () => Promise<void>;

  // Created events (for organizers)
  createdEvents: EventItem[];
  addCreatedEvent: (event: EventItem) => void;
  refreshCreatedEvents: () => Promise<void>;

  // Refresh user data from server
  refreshUser: () => Promise<User | null>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider: React.FC<AuthProviderProps> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [likedEvents, setLikedEvents] = useState<(number | string)[]>([]);
  const [wishlistedEvents, setWishlistedEvents] = useState<(number | string)[]>([]);
  const [attendingEvents, setAttendingEvents] = useState<(number | string)[]>([]);
  const [connections, setConnections] = useState<Connection[]>([]);
  const [connectionRequests, setConnectionRequests] = useState<ConnectionRequest[]>([]); // Received requests
  const [sentConnectionRequests, setSentConnectionRequests] = useState<ConnectionRequest[]>([]); // Sent requests
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [createdEvents, setCreatedEvents] = useState<EventItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Cache for user lookups
  const [userCache, setUserCache] = useState<Map<string | number, User>>(new Map());

  // Initialize auth state on mount
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        if (authService.isAuthenticated()) {
          const currentUser = await authService.getCurrentUser();
          setUser(currentUser);

          // Load user data
          await Promise.all([
            loadConnections(),
            loadNotifications(),
            loadCreatedEvents(),
          ]);
        }
      } catch (error) {
        console.error('Failed to initialize auth:', error);
        authService.logout();
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Poll for new notifications every 30 seconds
  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      loadNotifications();
    }, 30000);

    return () => clearInterval(interval);
  }, [user]);

  // Inactivity-based auto-logout (15 days)
  useEffect(() => {
    if (!user) return; // Only track when logged in

    const INACTIVITY_TIMEOUT = 15 * 24 * 60 * 60 * 1000; // 15 days in ms
    let inactivityTimer: NodeJS.Timeout;

    const resetTimer = () => {
      clearTimeout(inactivityTimer);
      inactivityTimer = setTimeout(() => {
        console.log('[AuthContext] Auto-logout due to inactivity');
        authService.logout();
        setUser(null);
        setLikedEvents([]);
        setWishlistedEvents([]);
        setAttendingEvents([]);
        setConnections([]);
        setConnectionRequests([]);
        setSentConnectionRequests([]);
        setNotifications([]);
        setCreatedEvents([]);
        // Optionally show a message or redirect
        window.location.href = '/login?reason=inactivity';
      }, INACTIVITY_TIMEOUT);
    };

    // Activity events to listen for
    const activityEvents = ['mousedown', 'mousemove', 'keydown', 'scroll', 'touchstart', 'click'];

    // Start the timer
    resetTimer();

    // Reset timer on any activity
    activityEvents.forEach(event => {
      document.addEventListener(event, resetTimer, { passive: true });
    });

    // Cleanup
    return () => {
      clearTimeout(inactivityTimer);
      activityEvents.forEach(event => {
        document.removeEventListener(event, resetTimer);
      });
    };
  }, [user]);

  // WebSocket session — server pushes {"action":"force_logout"} when account is deleted
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;

    const token = api.getToken();
    if (!token) return;

    let ws: WebSocket | null = null;
    let reconnectTimer: NodeJS.Timeout | null = null;
    let cancelled = false;

    const connect = () => {
      if (cancelled) return;
      const baseUrl = (import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api')
        .replace(/^http/, 'ws');
      ws = new WebSocket(`${baseUrl}/auth/ws`);

      ws.onopen = () => {
        ws?.send(JSON.stringify({ token }));
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data.action === 'force_logout') {
            authService.logout();
            setUser(null);
            setLikedEvents([]);
            setWishlistedEvents([]);
            setAttendingEvents([]);
            setConnections([]);
            setConnectionRequests([]);
            setSentConnectionRequests([]);
            setNotifications([]);
            setCreatedEvents([]);
            window.location.href = '/login';
          }
        } catch { /* ignore non-JSON */ }
      };

      ws.onclose = () => {
        if (!cancelled) {
          reconnectTimer = setTimeout(connect, 5000);
        }
      };

      ws.onerror = () => { /* onclose will fire after this */ };
    };

    connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (ws) {
        ws.onopen = null;
        ws.onmessage = null;
        ws.onclose = null;
        ws.onerror = null;
        if (ws.readyState === WebSocket.OPEN || ws.readyState === WebSocket.CONNECTING) {
          ws.close();
        }
      }
    };
  }, [userId]);

  // Helper functions to load data
  const loadConnections = async () => {
    try {
      const [conns, receivedRequests, sentRequests] = await Promise.all([
        connectionService.getConnections(),
        connectionService.getConnectionRequests(),
        connectionService.getSentConnectionRequests(),
      ]);
      setConnections(conns);
      setConnectionRequests(receivedRequests);
      setSentConnectionRequests(sentRequests);
    } catch (error) {
      console.error('Failed to load connections:', error);
    }
  };

  const loadNotifications = async () => {
    try {
      const notifs = await notificationService.getNotifications();
      setNotifications(notifs);
    } catch (error) {
      console.error('Failed to load notifications:', error);
      // If failed, just set empty array to avoid breaking the UI
      setNotifications([]);
    }
  };

  const loadCreatedEvents = async () => {
    try {
      const events = await userService.getCreatedEvents();
      setCreatedEvents(events);
    } catch (error) {
      console.error('Failed to load created events:', error);
    }
  };

  const login = useCallback(async (identifier: string, password: string): Promise<User> => {
    try {
      const { user: loggedInUser } = await authService.login(identifier, password);
      setUser(loggedInUser);

      // Load user data after login
      await Promise.all([
        loadConnections(),
        loadNotifications(),
        loadCreatedEvents(),
      ]);

      return loggedInUser;
    } catch (error: any) {
      console.error('Login failed:', error);
      // Re-throw so Login.tsx can handle specific error messages
      throw error;
    }
  }, []);

  const signup = useCallback(async (data: any): Promise<{ requiresVerification: boolean }> => {
    try {
      const result = await authService.signup({
        first_name: data.first_name,
        last_name: data.last_name,
        username: data.username,
        email: data.email,
        password: data.password,
        role: data.role,
        company: data.company,
        location: data.location,
        bio: data.bio,
        interests: data.interests,
        // User type and host fields
        user_type: data.user_type,
        university_id: data.university_id,
        company_name: data.company_name,
        company_description: data.company_description,
        // Student-specific fields
        year_of_study: data.year_of_study,
        // Terms and Privacy acceptance
        terms_accepted: data.terms_accepted,
        privacy_accepted: data.privacy_accepted,
        // Deferred signup: signed email verification token
        email_verification_token: data.email_verification_token,
      });

      // Don't set user - they need to verify email first
      return { requiresVerification: result.requiresVerification };
    } catch (error: any) {
      console.error('[AuthContext] Signup failed:', error);
      throw error;
    }
  }, []);

  const logout = useCallback(() => {
    authService.logout();
    setUser(null);
    setLikedEvents([]);
    setWishlistedEvents([]);
    setAttendingEvents([]);
    setConnections([]);
    setConnectionRequests([]);
    setSentConnectionRequests([]);
    setNotifications([]);
    setCreatedEvents([]);
  }, []);

  const updateUser = useCallback(async (data: Partial<User>) => {
    try {
      const updatedUser = await userService.updateProfile(data);
      setUser(updatedUser);
    } catch (error) {
      console.error('Failed to update user:', error);
    }
  }, []);

  // Update user state locally without API call (for avatar updates that already saved to backend)
  const updateUserLocal = useCallback((data: Partial<User>) => {
    setUser(prev => prev ? { ...prev, ...data } : null);
  }, []);

  const toggleLike = useCallback((eventId: number | string) => {
    setLikedEvents(prev =>
      prev.includes(eventId)
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  }, []);

  const toggleWishlist = useCallback((eventId: number | string) => {
    setWishlistedEvents(prev =>
      prev.includes(eventId)
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  }, []);

  const toggleAttending = useCallback((eventId: number | string) => {
    setAttendingEvents(prev =>
      prev.includes(eventId)
        ? prev.filter(id => id !== eventId)
        : [...prev, eventId]
    );
  }, []);

  const sendConnectionRequest = useCallback(async (userId: number | string) => {
    // Optimistic update — immediately show "Pending" in the UI
    const optimisticRequest = {
      id: `temp-${Date.now()}`,
      fromUserId: user?.id,
      toUserId: userId,
      status: 'pending' as const,
    };
    setSentConnectionRequests(prev => [...prev, optimisticRequest]);

    try {
      const request = await connectionService.sendConnectionRequest(userId);

      // Replace optimistic entry with real server response
      setSentConnectionRequests(prev =>
        prev.map(r => r.id === optimisticRequest.id ? { ...request, toUserId: userId } : r)
      );
    } catch (error: any) {
      // Rollback optimistic update on failure
      setSentConnectionRequests(prev =>
        prev.filter(r => r.id !== optimisticRequest.id)
      );

      console.error('Failed to send connection request:', error);
      if (error.message && error.message.includes('already pending')) {
        return;
      }
      throw error;
    }
  }, [user?.id]);

  const acceptConnectionRequest = useCallback(async (requestId: number | string) => {
    try {
      const initialConnection = await connectionService.acceptConnection(requestId);
      let finalConnection = { ...initialConnection };

      // Fetch the user info since connectionService returns empty user
      try {
        if (finalConnection.otherId) {
          const user = await userService.getUser(finalConnection.otherId);
          if (user) {
            finalConnection = { ...finalConnection, user };
          }
        }
      } catch (fetchError) {
        console.error('Failed to fetch user info for new connection:', fetchError);
      }

      setConnections(prev => [...prev, finalConnection]);
      setConnectionRequests(prev => prev.filter(r => r.id !== requestId));

      // Add notification
      await loadNotifications();
    } catch (error) {
      console.error('Failed to accept connection request:', error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const rejectConnectionRequest = useCallback(async (requestId: number | string) => {
    try {
      await connectionService.rejectConnection(requestId);
      setConnectionRequests(prev => prev.filter(r => r.id !== requestId));
    } catch (error) {
      console.error('Failed to reject connection request:', error);
    }
  }, []);

  const removeConnection = useCallback(async (connectionId: number | string) => {
    try {
      await connectionService.deleteConnection(connectionId);
      setConnections(prev => prev.filter(c => c.id !== connectionId));
    } catch (error) {
      console.error('Failed to remove connection:', error);
    }
  }, []);

  const getConnectionStatus = useCallback((userId: number | string): 'none' | 'pending' | 'connected' => {
    // Convert to string for comparison if needed
    const userIdStr = String(userId);
    if (connections.some(c => String(c.user.id) === userIdStr)) return 'connected';
    // Check both received and sent requests
    if (connectionRequests.some(r => String(r.fromUserId) === userIdStr && r.status === 'pending')) return 'pending';
    if (sentConnectionRequests.some(r => String(r.toUserId) === userIdStr && r.status === 'pending')) return 'pending';
    return 'none';
  }, [connections, connectionRequests, sentConnectionRequests]);

  const cancelConnectionRequest = useCallback(async (userId: number | string) => {
    try {
      const userIdStr = String(userId);
      // Find the request ID in sent requests
      const request = sentConnectionRequests.find(r => String(r.toUserId) === userIdStr);
      if (request) {
        await connectionService.deleteConnection(request.id);
        setSentConnectionRequests(prev => prev.filter(r => r.id !== request.id));
      }
    } catch (error) {
      console.error('Failed to cancel connection request:', error);
    }
  }, [sentConnectionRequests]);

  // Pending requests are the ones the current user sent (sent requests)
  const pendingRequests = sentConnectionRequests
    .filter(r => r.status === 'pending')
    .map(r => ({ id: r.id, otherId: r.toUserId, user: r.toUser, connectedAt: r.createdAt }));

  const getUserById = useCallback(async (userId: number | string): Promise<User | null> => {
    // Use string ID for cache key (UUIDs are strings)
    const cacheKey = String(userId);

    // Check cache first
    if (userCache.has(cacheKey)) {
      return userCache.get(cacheKey)!;
    }

    try {
      const fetchedUser = await userService.getUser(userId);
      setUserCache(prev => new Map(prev).set(cacheKey, fetchedUser));
      return fetchedUser;
    } catch (error) {
      console.error('Failed to fetch user:', error);
      return null;
    }
  }, [userCache]);

  const markNotificationAsRead = useCallback(async (notificationId: number | string) => {
    try {
      await notificationService.markAsRead(notificationId);
      setNotifications(prev =>
        prev.map(n => n.id === notificationId ? { ...n, isRead: true } : n)
      );
    } catch (error) {
      console.error('Failed to mark notification as read:', error);
    }
  }, []);

  const markAllNotificationsAsRead = useCallback(async () => {
    try {
      await notificationService.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
    } catch (error) {
      console.error('Failed to mark all notifications as read:', error);
    }
  }, []);

  const refreshNotifications = useCallback(async () => {
    await loadNotifications();
  }, []);

  const addCreatedEvent = useCallback((event: EventItem) => {
    setCreatedEvents(prev => [event, ...prev]);
  }, []);

  const refreshCreatedEvents = useCallback(async () => {
    await loadCreatedEvents();
  }, []);

  // Refresh user data from server (use after avatar upload or other server-side changes)
  const refreshUser = useCallback(async (): Promise<User | null> => {
    try {
      const currentUser = await authService.getCurrentUser();
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      console.error('Failed to refresh user:', error);
      return null;
    }
  }, []);

  const unreadNotificationsCount = notifications.filter(n => !n.isRead).length;

  const value: AuthContextType = {
    user,
    isAuthenticated: !!user,
    isHost: user?.user_type === 'host' || user?.user_type === 'unihost' || user?.role?.toLowerCase().includes('host') || user?.role?.toLowerCase().includes('organizer') || false,
    isPendingHost: (user?.user_type === 'host' || user?.user_type === 'unihost') && user?.verification_status !== 'verified' || false,
    isAdmin: user?.role?.toLowerCase().includes('admin') || false,
    isUniAdmin: user?.user_type === 'uni_admin' || false,
    isSuperAdmin: user?.user_type === 'super_admin' || false,
    isProfessor: user?.user_type === 'professor' || false,
    isRecruiter: user?.user_type === 'recruiter' || false,
    login,
    signup,
    logout,
    updateUser,
    likedEvents,
    wishlistedEvents,
    attendingEvents,
    toggleLike,
    toggleWishlist,
    toggleAttending,
    connections,
    connectionRequests,
    sentConnectionRequests,
    pendingRequests,
    sendConnectionRequest,
    acceptConnectionRequest,
    rejectConnectionRequest,
    cancelConnectionRequest,
    removeConnection,
    getConnectionStatus,
    getUserById,
    notifications,
    unreadNotificationsCount,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    refreshNotifications,
    createdEvents,
    addCreatedEvent,
    refreshCreatedEvents,
    refreshUser,
  };

  // Show loading state while initializing
  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0A0A0A] flex items-center justify-center">
        <div className="text-white text-xl">Loading...</div>
      </div>
    );
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
};
