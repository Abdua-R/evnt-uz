import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Camera, Trash2 } from 'lucide-react';

import { Loader2 } from 'lucide-react';

interface AvatarModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentAvatar: string | null;  // Changed from imageUrl to match usage
  name?: string;
  onUpload?: () => void;
  onRemove?: () => void;
  isEditable?: boolean; // Determine if actions should be shown
  isUploading?: boolean;
  error?: string | null;
}

export const AvatarModal: React.FC<AvatarModalProps> = ({
  isOpen,
  onClose,
  currentAvatar,
  name,
  onUpload,
  onRemove,
  isEditable = true,
  isUploading = false,
  error = null
}) => {
  // Close on escape key
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }

    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
          onClick={onClose}
        >
          {/* Modal Content */}
          <motion.div
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 max-w-lg w-full bg-transparent" // Transparent so we only see image and controls
            onClick={(e) => e.stopPropagation()}
          >
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute -top-12 right-0 p-2 text-white/60 hover:text-white transition-colors"
              aria-label="Close"
            >
              <X size={24} />
            </button>

            {/* Avatar Image */}
            <div className="relative aspect-square rounded-full overflow-hidden bg-gray-900 border-4 border-white/10 shadow-2xl mx-auto w-full max-w-[400px]">
              {currentAvatar ? (
                <img
                  src={currentAvatar}
                  alt={`${name || 'User'}'s profile picture`}
                  className="w-full h-full object-cover"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/20">
                  <span className="text-6xl">?</span>
                </div>
              )}
            </div>

            {/* Name */}
            {name && (
              <p className="text-center text-white/80 mt-6 text-xl font-medium">
                {name}
              </p>
            )}

            {/* Error Message */}
            {error && (
              <p className="text-center text-red-500 mt-4 text-sm bg-red-500/10 py-1 px-3 rounded-full mx-auto w-fit">
                {error}
              </p>
            )}

            {/* Actions */}
            {isEditable && (onUpload || onRemove) && (
              <div className="flex justify-center gap-6 mt-8">
                {onUpload && (
                  <button
                    onClick={onUpload}
                    disabled={isUploading}
                    className="flex flex-col items-center gap-2 group disabled:opacity-50"
                  >
                    <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-[#FF0000] transition-colors border border-white/20">
                      {isUploading ? (
                        <Loader2 size={24} className="text-white animate-spin" />
                      ) : (
                        <Camera size={24} className="text-white" />
                      )}
                    </div>
                    <span className="text-white/60 text-sm group-hover:text-white transition-colors font-medium">
                      {isUploading ? 'Uploading...' : 'Upload New'}
                    </span>
                  </button>
                )}

                {onRemove && currentAvatar && (
                  <button
                    onClick={onRemove}
                    className="flex flex-col items-center gap-2 group"
                  >
                    <div className="w-12 h-12 rounded-full bg-red-500/10 flex items-center justify-center group-hover:bg-red-500 transition-colors border border-red-500/20">
                      <Trash2 size={24} className="text-red-500 group-hover:text-white transition-colors" />
                    </div>
                    <span className="text-red-500/60 text-sm group-hover:text-red-500 transition-colors font-medium">
                      Remove
                    </span>
                  </button>
                )}
              </div>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default AvatarModal;
