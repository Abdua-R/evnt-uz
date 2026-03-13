import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, X } from 'lucide-react';

interface LoginPromptModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
  onSignup: () => void;
  action?: string;
}

export const LoginPromptModal: React.FC<LoginPromptModalProps> = ({
  isOpen,
  onClose,
  onLogin,
  onSignup,
  action = 'perform this action',
}) => {
  // Lock body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [isOpen]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="loginprompt-overlay"
          onClick={onClose}
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            onClick={(e) => e.stopPropagation()}
            className="loginprompt-modal"
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-gray-100 transition-colors text-gray-400 hover:text-gray-600"
            >
              <X size={18} />
            </button>

            {/* Icon */}
            <div className="loginprompt-icon">
              <Lock size={24} className="text-[#FF0000]" />
            </div>

            {/* Title */}
            <h2 className="loginprompt-title">Login Required</h2>

            {/* Message */}
            <p className="loginprompt-message">
              You need to log in to {action}. Create an account or sign in to continue.
            </p>

            {/* Actions */}
            <div className="loginprompt-actions">
              <button
                onClick={onLogin}
                className="glow-button relative py-3 bg-transparent text-[#FF0000] border-2 border-[#FF0000] text-sm font-bold uppercase tracking-wider rounded-xl hover:bg-[#FF0000] hover:text-white shadow-sm hover:shadow-lg hover:shadow-red-500/30 transition-all duration-200 overflow-hidden active:scale-[0.98]"
              >
                Log In
              </button>
              <button
                onClick={onSignup}
                className="glow-button relative py-3 bg-transparent text-gray-700 border-2 border-gray-300 text-sm font-bold uppercase tracking-wider rounded-xl hover:bg-gray-900 hover:text-white hover:border-gray-900 shadow-sm hover:shadow-lg hover:shadow-gray-900/20 transition-all duration-200 overflow-hidden active:scale-[0.98]"
              >
                Sign Up
              </button>
            </div>

          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
