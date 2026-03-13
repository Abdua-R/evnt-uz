import React, { useState, useEffect } from 'react';

import { Button } from '../../UI/Button';
import { Lock, Eye, EyeOff, ArrowLeft, CheckCircle2, XCircle, AlertCircle, Loader2 } from 'lucide-react';
import { PageType } from '../../../types';
import { api } from '../../../services/api';

interface ResetPasswordProps {
  onNavigate: (page: PageType) => void;
  token?: string;
}

// Light input class (same as Login)
const inputClass = "w-full px-4 py-3 bg-white/60 border border-gray-200 rounded-xl text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000]/50 focus:ring-2 focus:ring-[#FF0000]/20 focus:bg-white/80 transition-all";

export const ResetPassword: React.FC<ResetPasswordProps> = ({ onNavigate, token: propToken }) => {
  // Get token from URL if not passed as prop
  const [token] = useState(() => {
    if (propToken) return propToken;
    const urlParams = new URLSearchParams(window.location.search);
    return urlParams.get('token') || '';
  });

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isVerifying, setIsVerifying] = useState(true);
  const [tokenValid, setTokenValid] = useState<boolean | null>(null);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  // Password validation state
  const [passwordValidation, setPasswordValidation] = useState({
    length: false,
    uppercase: false,
    lowercase: false,
    digit: false,
    symbol: false,
  });

  // Verify token on mount
  useEffect(() => {
    const verifyToken = async () => {
      if (!token) {
        setTokenValid(false);
        setIsVerifying(false);
        return;
      }

      try {
        const response: any = await api.get(`/auth/verify-reset-token/${token}`);
        setTokenValid(response.valid);
      } catch (err) {
        setTokenValid(false);
      } finally {
        setIsVerifying(false);
      }
    };

    verifyToken();
  }, [token]);

  // Validate password on change
  useEffect(() => {
    setPasswordValidation({
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      digit: /\d/.test(password),
      symbol: /[!@#$%^&*()_+\-=\[\]{}|;:,.<>?/]/.test(password),
    });
  }, [password]);

  const isPasswordValid = Object.values(passwordValidation).every(v => v);
  const passwordsMatch = password === confirmPassword && confirmPassword.length > 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!isPasswordValid) {
      setError('Password does not meet requirements');
      return;
    }

    if (!passwordsMatch) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);

    try {
      await api.post('/auth/reset-password', {
        token,
        new_password: password,
      });
      setSuccess(true);
    } catch (err: any) {
      const message = err.response?.data?.detail || err.message || 'Failed to reset password';
      setError(message);
    } finally {
      setIsLoading(false);
    }
  };

  // Loading state while verifying token
  if (isVerifying) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center relative overflow-hidden">
        <div className="text-center"
        >
          <Loader2 size={48} className="text-[#FF0000] animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Verifying reset link...</p>
        </div>
      </div>
    );
  }

  // Invalid token state
  if (!tokenValid) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center relative overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 flex justify-center">
          <div
            className="w-full max-w-md bg-white/80 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)] p-8 border border-white/50"
          >
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 border-2 border-red-100 flex items-center justify-center">
                <XCircle size={32} className="text-red-500" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Invalid or Expired Link</h2>
              <p className="text-gray-500 mb-6">
                This password reset link is invalid or has expired. Please request a new one.
              </p>
              <div className="space-y-3">
                <Button
                  onClick={() => onNavigate('forgot-password')}
                  className="w-full py-3 rounded-xl"
                >
                  Request New Link
                </Button>
                <button
                  onClick={() => onNavigate('login')}
                  className="w-full py-3 text-gray-600 border border-gray-200 rounded-xl font-medium hover:bg-gray-50 transition-all"
                >
                  Back to Login
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Success state
  if (success) {
    return (
      <div className="min-h-screen pt-20 flex items-center justify-center relative overflow-hidden">
        <div className="container mx-auto px-6 relative z-10 flex justify-center">
          <div
            className="w-full max-w-md bg-white/80 rounded-3xl shadow-[0_8px_40px_rgba(0,0,0,0.25),0_0_0_1px_rgba(0,0,0,0.05)] p-8 border border-white/50"
          >
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 border-2 border-green-100 flex items-center justify-center">
                <CheckCircle2 size={32} className="text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Password Reset!</h2>
              <p className="text-gray-500 mb-6">
                Your password has been successfully reset. You can now log in with your new password.
              </p>
              <Button
                onClick={() => onNavigate('login')}
                className="w-full py-3 rounded-xl"
              >
                Go to Login
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }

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
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 border-2 border-red-100 flex items-center justify-center">
              <Lock size={28} className="text-[#FF0000]" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Reset Password</h2>
            <p className="text-gray-500 text-sm">
              Create a new password for your account.
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Error Message */}
            {error && (
              <div
                className="flex items-center gap-3 p-3 bg-red-50 border border-red-200 rounded-xl"
              >
                <AlertCircle size={18} className="text-red-500 flex-shrink-0" />
                <p className="text-red-600 text-sm">{error}</p>
              </div>
            )}

            {/* New Password Input */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">
                New Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter new password"
                  className={`${inputClass} pr-12`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Password Requirements */}
              {password.length > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {[
                    { key: 'length', label: '8+ characters' },
                    { key: 'uppercase', label: 'Uppercase' },
                    { key: 'lowercase', label: 'Lowercase' },
                    { key: 'digit', label: 'Number' },
                    { key: 'symbol', label: 'Symbol' },
                  ].map(({ key, label }) => (
                    <div
                      key={key}
                      className={`flex items-center gap-2 text-xs ${
                        passwordValidation[key as keyof typeof passwordValidation]
                          ? 'text-green-600'
                          : 'text-gray-400'
                      }`}
                    >
                      {passwordValidation[key as keyof typeof passwordValidation] ? (
                        <CheckCircle2 size={14} />
                      ) : (
                        <XCircle size={14} />
                      )}
                      {label}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Confirm Password Input */}
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? "text" : "password"}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Confirm new password"
                  className={`${inputClass} pr-12`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showConfirmPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>

              {/* Match indicator */}
              {confirmPassword.length > 0 && (
                <div className={`mt-2 flex items-center gap-2 text-xs ${passwordsMatch ? 'text-green-600' : 'text-red-500'}`}>
                  {passwordsMatch ? <CheckCircle2 size={14} /> : <XCircle size={14} />}
                  {passwordsMatch ? 'Passwords match' : 'Passwords do not match'}
                </div>
              )}
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={isLoading || !isPasswordValid || !passwordsMatch}
              className={`w-full py-3 rounded-xl ${
                isLoading || !isPasswordValid || !passwordsMatch ? 'bg-gray-200 text-gray-400 border-gray-300' : ''
              }`}
            >
              {isLoading ? 'Resetting...' : 'Reset Password'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default ResetPassword;
