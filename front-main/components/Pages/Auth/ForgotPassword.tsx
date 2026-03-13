import React, { useState, useEffect } from 'react';

import { Button } from '../../UI/Button';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { PageType } from '../../../types';
import { api } from '../../../services/api';

interface ForgotPasswordProps {
  onNavigate: (page: PageType) => void;
}

// Light input class (same as Login)
const inputClass = "w-full px-4 py-3 bg-white/60 border border-gray-200 rounded-xl text-gray-800 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000]/50 focus:ring-2 focus:ring-[#FF0000]/20 focus:bg-white/80 transition-all";

export const ForgotPassword: React.FC<ForgotPasswordProps> = ({ onNavigate }) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  // Resend cooldown timer
  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown(prev => {
        if (prev <= 1) { clearInterval(timer); return 0; }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  const sendResetLink = async () => {
    setError('');
    setIsLoading(true);
    try {
      await api.post('/auth/forgot-password', { email });
      setSuccess(true);
      setResendCooldown(60);
    } catch (err: any) {
      // Even on error, show success to prevent email enumeration
      setSuccess(true);
      setResendCooldown(60);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await sendResetLink();
  };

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

          {!success ? (
            <>
              {/* Header */}
              <div className="text-center mb-8">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 border-2 border-red-100 flex items-center justify-center">
                  <Mail size={28} className="text-[#FF0000]" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Forgot Password?</h2>
                <p className="text-gray-500 text-sm">
                  No worries! Enter your email and we'll send you a reset link.
                </p>
              </div>

              {/* Error Message */}
              {error && (
                <div className="mb-4 p-3 rounded-lg bg-red-50 border border-red-200 text-red-600 text-sm">
                  {error}
                </div>
              )}

              {/* Form */}
              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1 ml-1">
                    Email Address
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className={inputClass}
                    required
                  />
                </div>

                <Button
                  type="submit"
                  disabled={isLoading || !email}
                  className={`w-full py-3 rounded-xl ${
                    isLoading || !email ? 'bg-gray-200 text-gray-400 border-gray-300' : ''
                  }`}
                >
                  {isLoading ? 'Sending...' : 'Send Reset Link'}
                </Button>
              </form>
            </>
          ) : (
            /* Success State */
            <div className="text-center"
            >
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-green-50 border-2 border-green-100 flex items-center justify-center">
                <CheckCircle2 size={28} className="text-green-500" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Check Your Email</h2>
              <p className="text-gray-500 text-sm mb-2">
                If an account exists with
              </p>
              <p className="text-[#FF0000] font-medium mb-4">{email}</p>
              <p className="text-gray-400 text-sm mb-6">
                you will receive a password reset link shortly.
              </p>
              <p className="text-gray-400 text-xs mb-6">
                Didn't receive the email? Check your spam folder or try again.
              </p>

              <div className="space-y-3">
                <button
                  onClick={sendResetLink}
                  disabled={isLoading || resendCooldown > 0}
                  className="w-full py-3 text-gray-600 border border-gray-200 rounded-xl font-medium hover:bg-gray-50 transition-all disabled:opacity-50 disabled:hover:bg-white"
                >
                  {isLoading ? 'Sending...' : resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Reset Link'}
                </button>
                <button
                  onClick={() => { setSuccess(false); setResendCooldown(0); }}
                  className="w-full py-3 text-gray-500 hover:text-gray-700 text-sm font-medium transition-all"
                >
                  Try Another Email
                </button>
                <Button
                  onClick={() => onNavigate('login')}
                  className="w-full py-3 rounded-xl"
                >
                  Back to Login
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ForgotPassword;
