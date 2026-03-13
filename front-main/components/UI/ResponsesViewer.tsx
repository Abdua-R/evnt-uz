/**
 * ResponsesViewer Component
 * Allows event hosts to view registration responses from attendees
 */

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Loader2, User, Mail, Calendar, ChevronDown, ChevronUp, ClipboardList, Search } from 'lucide-react';
import { EventQuestion, RegistrationWithResponses } from '../../types';
import eventService from '../../services/eventService';

interface ResponsesViewerProps {
  eventId: string;
  questions: EventQuestion[];
  isOpen: boolean;
  onClose: () => void;
}

export const ResponsesViewer: React.FC<ResponsesViewerProps> = ({
  eventId,
  questions,
  isOpen,
  onClose,
}) => {
  const [registrations, setRegistrations] = useState<RegistrationWithResponses[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    const loadResponses = async () => {
      if (!isOpen) return;

      setIsLoading(true);
      setError(null);
      try {
        const data = await eventService.getRegistrationsWithResponses(eventId);
        setRegistrations(data);
      } catch (err: any) {
        console.error('[ResponsesViewer] Failed to load responses:', err);
        setError(err.message || 'Failed to load responses');
      } finally {
        setIsLoading(false);
      }
    };

    loadResponses();
  }, [eventId, isOpen]);

  const filteredRegistrations = registrations.filter((reg) =>
    reg.user_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    reg.user_email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  if (!isOpen) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="bg-[#0A0A0A] border border-white/10 rounded-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-white/10">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <ClipboardList size={24} className="text-brand-blue" />
              <div>
                <h2 className="text-xl font-bold text-white">Registration Responses</h2>
                <p className="text-white/50 text-sm">
                  {registrations.length} registration{registrations.length !== 1 ? 's' : ''}
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              <X size={20} className="text-white/60" />
            </button>
          </div>

          {/* Search */}
          {registrations.length > 0 && (
            <div className="relative">
              <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-white/30" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by name or email..."
                className="w-full bg-white/5 border border-white/10 rounded-xl pl-10 pr-4 py-2 text-white placeholder-white/30 focus:outline-none focus:border-brand-blue/50"
              />
            </div>
          )}
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 size={32} className="animate-spin text-brand-blue" />
            </div>
          ) : error ? (
            <div className="text-center py-12">
              <p className="text-red-400">{error}</p>
            </div>
          ) : registrations.length === 0 ? (
            <div className="text-center py-12">
              <ClipboardList size={48} className="mx-auto text-white/20 mb-4" />
              <p className="text-white/50">No registrations yet</p>
              <p className="text-white/30 text-sm mt-1">
                Responses will appear here when users register
              </p>
            </div>
          ) : filteredRegistrations.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-white/50">No matching registrations</p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredRegistrations.map((registration) => (
                <div
                  key={registration.registration_id}
                  className="bg-white/5 border border-white/10 rounded-xl overflow-hidden"
                >
                  {/* Registration Header */}
                  <div
                    className="p-4 flex items-center gap-4 cursor-pointer hover:bg-white/5 transition-colors"
                    onClick={() =>
                      setExpandedId(
                        expandedId === registration.registration_id
                          ? null
                          : registration.registration_id
                      )
                    }
                  >
                    <div className="w-10 h-10 rounded-full bg-brand-blue/20 flex items-center justify-center">
                      <User size={20} className="text-brand-blue" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-medium text-white truncate">
                        {registration.user_name}
                      </h3>
                      <div className="flex items-center gap-3 text-sm text-white/50">
                        <span className="flex items-center gap-1 truncate">
                          <Mail size={12} />
                          {registration.user_email}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar size={12} />
                          {formatDate(registration.registered_at)}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {registration.responses.length > 0 && (
                        <span className="text-xs text-white/40">
                          {registration.responses.length} response{registration.responses.length !== 1 ? 's' : ''}
                        </span>
                      )}
                      {expandedId === registration.registration_id ? (
                        <ChevronUp size={20} className="text-white/40" />
                      ) : (
                        <ChevronDown size={20} className="text-white/40" />
                      )}
                    </div>
                  </div>

                  {/* Expanded Responses */}
                  <AnimatePresence>
                    {expandedId === registration.registration_id && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="border-t border-white/10"
                      >
                        <div className="p-4 space-y-4">
                          {registration.responses.length === 0 ? (
                            <p className="text-white/40 text-sm italic">
                              No question responses submitted
                            </p>
                          ) : (
                            registration.responses.map((response, idx) => (
                              <div key={response.id || idx} className="space-y-1">
                                <div className="text-sm text-white/60">
                                  Q{idx + 1}: {response.question.question_text}
                                  {response.question.is_required && (
                                    <span className="text-red-400 ml-1">*</span>
                                  )}
                                </div>
                                <div className="text-white bg-white/5 rounded-lg px-3 py-2">
                                  {response.text_response || response.selected_options?.join(', ') || (
                                    <span className="text-white/30 italic">No answer</span>
                                  )}
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-white/10">
          <button
            onClick={onClose}
            className="w-full py-3 rounded-xl bg-white/10 text-white hover:bg-white/15 transition-colors"
          >
            Close
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default ResponsesViewer;
