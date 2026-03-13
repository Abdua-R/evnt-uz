import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Clock, X, AlertTriangle } from 'lucide-react';

interface SessionExpiryNotificationProps {
  type: 'warning' | 'expired';
  timeLeft?: number; // seconds remaining (for warning)
  onDismiss?: () => void;
  onLogin?: () => void;
}

export const SessionExpiryNotification: React.FC<SessionExpiryNotificationProps> = ({
  type,
  timeLeft,
  onDismiss,
  onLogin,
}) => {
  const [countdown, setCountdown] = useState(timeLeft || 0);

  useEffect(() => {
    if (type === 'warning' && countdown > 0) {
      const timer = setInterval(() => {
        setCountdown((prev) => Math.max(0, prev - 1));
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [type, countdown]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    if (mins > 0) {
      return `${mins}m ${secs}s`;
    }
    return `${secs}s`;
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -50, scale: 0.95 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: -50, scale: 0.95 }}
        className="fixed top-4 left-1/2 transform -translate-x-1/2 z-[9999] max-w-md w-full mx-4"
      >
        <div
          className={`rounded-xl shadow-2xl border backdrop-blur-xl ${
            type === 'warning'
              ? 'bg-yellow-500/10 border-yellow-500/30'
              : 'bg-red-500/10 border-red-500/30'
          }`}
        >
          <div className="p-4">
            <div className="flex items-start gap-3">
              <div
                className={`p-2 rounded-full ${
                  type === 'warning' ? 'bg-yellow-500/20' : 'bg-red-500/20'
                }`}
              >
                {type === 'warning' ? (
                  <Clock className="w-5 h-5 text-yellow-400" />
                ) : (
                  <AlertTriangle className="w-5 h-5 text-red-400" />
                )}
              </div>

              <div className="flex-1">
                <h3
                  className={`font-semibold ${
                    type === 'warning' ? 'text-yellow-400' : 'text-red-400'
                  }`}
                >
                  {type === 'warning' ? 'Session Expiring Soon' : 'Session Expired'}
                </h3>
                <p className="text-white/70 text-sm mt-1">
                  {type === 'warning' ? (
                    <>
                      Your session will expire in{' '}
                      <span className="font-bold text-yellow-400">
                        {formatTime(countdown)}
                      </span>
                      . Please save your work.
                    </>
                  ) : (
                    'Your session has expired due to inactivity. Please log in again to continue.'
                  )}
                </p>

                {type === 'expired' && onLogin && (
                  <button
                    onClick={onLogin}
                    className="mt-3 px-4 py-2 bg-brand-primary hover:bg-brand-primary/80 text-white text-sm font-medium rounded-lg transition-colors"
                  >
                    Log In Again
                  </button>
                )}
              </div>

              {onDismiss && type === 'warning' && (
                <button
                  onClick={onDismiss}
                  className="text-white/50 hover:text-white transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default SessionExpiryNotification;
