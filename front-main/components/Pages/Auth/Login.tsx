import React, { useState, useEffect, useRef } from 'react';

import { Button } from '../../UI/Button';
import { PageType, User } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import authService from '../../../services/authService';

// Google Client ID - should match backend config
const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID || '';

interface LoginProps {
  onNavigate: (page: PageType, data?: any) => void;
  redirectTo?: PageType;
  redirectData?: any;
}

// Light input class
const inputClass = "w-full px-4 py-3 bg-white/60 border border-gray-200 rounded-xl text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000]/50 focus:ring-2 focus:ring-[#FF0000]/20 focus:bg-white/80 transition-all";

export const Login: React.FC<LoginProps> = ({ onNavigate, redirectTo, redirectData }) => {
  const { login } = useAuth();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const googleButtonRef = useRef<HTMLDivElement>(null);

  // Inactivity logout message
  const [showInactivityMessage, setShowInactivityMessage] = useState(false);

  // Check for inactivity logout reason on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('reason') === 'inactivity') {
      setShowInactivityMessage(true);
      // Clean up URL
      window.history.replaceState({}, '', '/login');
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!identifier.trim()) {
      setError('Email or username is required');
      return;
    }
    if (!password.trim()) {
      setError('Password is required');
      return;
    }

    setIsLoading(true);

    try {
      const user: User = await login(identifier, password);

      // Login successful - redirect based on user role
      let targetUrl = '/allevents';

      if (user.user_type === 'superadmin') {
        targetUrl = '/superadmindashboard';
      } else if (user.user_type === 'uni_admin') {
        targetUrl = '/uniadmindashboard';
      } else if (user.user_type === 'professor') {
        targetUrl = '/professordashboard';
      } else if (redirectTo) {
        targetUrl = `/${redirectTo}`;
        if (redirectData?.eventId) targetUrl += `?eventId=${redirectData.eventId}`;
      }

      window.history.replaceState({}, '', targetUrl);
      window.location.reload();
    } catch (err: any) {
      // API errors have: { status, message, detail }
      const status = err.status;
      const message = err.message || '';

      // Handle different error cases
      if (status === 404) {
        // No account found
        setError('No account found with this email or username. Please sign up first.');
      } else if (status === 401) {
        // Wrong password
        setError('Incorrect password. Please try again.');
      } else if (status === 403 && message.includes('verify your email')) {
        // Email not verified — should not happen with deferred signup flow
        setError('Your email is not verified. Please create a new account to verify your email.');
      } else if (status === 403 && message.includes('deactivated')) {
        // Account deactivated
        setError('Your account has been deactivated. Please contact support.');
      } else {
        // Generic error
        setError(message || 'An error occurred. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleGoogleCallback = async (response: any) => {
    setIsLoading(true);
    setError('');

    try {
      // Send Google credential to backend
      const { user: _user } = await authService.loginWithGoogle(response.credential);

      // Navigate to redirect or events page
      if (redirectTo) {
        let url = `/${redirectTo}`;
        if (redirectData?.eventId) url += `?eventId=${redirectData.eventId}`;
        window.history.replaceState({}, '', url);
        window.location.reload();
      } else {
        window.history.replaceState({}, '', '/allevents');
        window.location.reload();
      }
    } catch (err: any) {
      console.error('Google login failed:', err);
      // Handle 404 - no account found
      if (err.status === 404) {
        setError('No account found with this Google email. Please sign up first.');
      } else {
        setError(err.message || 'Google login failed. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  // Initialize Google Sign-In
  useEffect(() => {
    if (!GOOGLE_CLIENT_ID) {
      console.warn('Google Client ID not configured');
      return;
    }

    const initializeGoogle = () => {
      if (window.google && googleButtonRef.current) {
        window.google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleCallback,
          ux_mode: 'popup',
        });

        // Render the actual Google button in hidden container
        window.google.accounts.id.renderButton(googleButtonRef.current, {
          theme: 'outline',
          size: 'large',
          width: 280,
          text: 'continue_with',
        });

        setGoogleReady(true);
      }
    };

    // Check if script already loaded
    const existingScript = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existingScript && window.google) {
      initializeGoogle();
      return;
    }

    // Load Google Identity Services script
    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = initializeGoogle;
    document.head.appendChild(script);

    return () => {
      // Don't remove script on unmount - keep it loaded
    };
  }, []);

return (
    <div className="min-h-screen pt-20 flex items-center justify-center relative overflow-hidden">
      <div className="container mx-auto px-6 relative z-10 flex justify-center">
        <div
          className="w-full max-w-md bg-white/80 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)] p-8 border border-white/50"
        >
          {/* Back Button */}
          <button
            onClick={() => window.history.back()}
            className="flex items-center gap-2 text-gray-500 hover:text-gray-700 transition-colors mb-6"
          >
            <ArrowLeft size={18} />
            <span className="text-sm">Back</span>
          </button>

          {/* Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Welcome Back</h2>
            <p className="text-gray-500 text-sm">Log in to continue to EVNT.UZ</p>
          </div>

          {/* Inactivity Logout Message */}
          {showInactivityMessage && (
            <div className="mb-4 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-sm">
              You were logged out due to inactivity. Please sign in again.
            </div>
          )}

          {/* Error Message */}
          {error && (
            <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* Form */}
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Email or Username</label>
              <input
                type="text"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                className={inputClass}
                placeholder="Enter your email or username"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">Password</label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={`${inputClass} pr-12`}
                  placeholder="Enter your password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => onNavigate('forgot-password')}
                className="text-sm text-gray-500 hover:text-[#FF0000] transition-colors"
              >
                Forgot password?
              </button>
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className={`w-full py-3 rounded-xl ${
                isLoading ? 'bg-gray-200 text-gray-400 border-gray-300' : ''
              }`}
            >
              {isLoading ? 'Logging in...' : 'Log In'}
            </Button>
          </form>

          {/* Separator */}
          <div className="flex items-center gap-4 my-6">
            <div className="flex-1 h-px bg-gray-200"></div>
            <span className="text-xs text-gray-400 uppercase tracking-widest">or continue with</span>
            <div className="flex-1 h-px bg-gray-200"></div>
          </div>

          {/* Google Button */}
          <div className="flex justify-center">
            <div
              ref={googleButtonRef}
              className={!googleReady ? 'opacity-50' : ''}
            />
            {!googleReady && (
              <div className="w-full flex items-center justify-center gap-3 border rounded-xl py-3 bg-gray-50 border-gray-200 text-gray-400">
                <span className="font-medium text-sm">Loading Google...</span>
              </div>
            )}
          </div>

          {/* Switch Link */}
          <div className="mt-6 text-center text-sm text-gray-500">
            Don't have an account?
            <button
              onClick={() => onNavigate('signup')}
              className="ml-1 text-[#FF0000] hover:text-[#E60000] font-medium transition-all"
            >
              Sign up
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
