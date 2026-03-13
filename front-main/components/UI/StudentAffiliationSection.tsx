import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { GraduationCap, Mail, Building2, Clock, CheckCircle, XCircle, AlertCircle, Loader2, ChevronDown, X } from 'lucide-react';
import { User } from '../../types';
import { api } from '../../services/api';

interface University {
  id: string;
  name: string;
  domain: string;
}

interface StudentAffiliationSectionProps {
  user: User;
  onAffiliationSubmit: () => void;
  onAffiliationCancel: () => void;
}

export const StudentAffiliationSection: React.FC<StudentAffiliationSectionProps> = ({
  user,
  onAffiliationSubmit,
  onAffiliationCancel,
}) => {
  const [universities, setUniversities] = useState<University[]>([]);
  const [selectedUniversity, setSelectedUniversity] = useState<University | null>(null);
  const [universityEmail, setUniversityEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [error, setError] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Check if user has a pending affiliation request
  const hasPendingAffiliation = user.verification_status === 'pending' && user.university_email;

  // Fetch universities
  useEffect(() => {
    const fetchUniversities = async () => {
      setIsLoading(true);
      try {
        const response: any = await api.get('/universities');
        // API returns { universities: [...], total: number }
        const universities = response.universities || response.data?.universities || [];
        setUniversities(Array.isArray(universities) ? universities : []);
      } catch (err) {
        console.error('Failed to fetch universities:', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchUniversities();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredUniversities = universities.filter(uni =>
    uni.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const validateEmail = (email: string, domain: string): boolean => {
    const emailDomain = email.split('@')[1]?.toLowerCase();
    return emailDomain === domain.toLowerCase();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!selectedUniversity) {
      setError('Please select a university');
      return;
    }

    if (!universityEmail.trim()) {
      setError('Please enter your university email');
      return;
    }

    if (!validateEmail(universityEmail, selectedUniversity.domain)) {
      setError(`Email must end with @${selectedUniversity.domain}`);
      return;
    }

    setIsSubmitting(true);

    try {
      await api.post('/users/me/student-affiliation', {
        university_id: selectedUniversity.id,
        university_email: universityEmail.toLowerCase(),
      });
      onAffiliationSubmit();
    } catch (err: any) {
      const detail = err.response?.data?.detail || err.message || 'Failed to submit affiliation request';
      setError(detail);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCancel = async () => {
    setIsCancelling(true);
    try {
      await api.delete('/users/me/student-affiliation');
      onAffiliationCancel();
    } catch (err: any) {
      const detail = err.response?.data?.detail || err.message || 'Failed to cancel request';
      setError(detail);
    } finally {
      setIsCancelling(false);
    }
  };

  // Only show for regular users (attendees)
  if (user.user_type !== 'user') {
    return null;
  }

  return (
    <div>
      <div className="flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center">
          <GraduationCap size={20} className="text-[#FF0000]" />
        </div>
        <div>
          <h2 className="text-lg font-bold text-gray-900">Student Affiliation</h2>
          <p className="text-sm text-gray-500">Link your account to a university</p>
        </div>
      </div>

      {hasPendingAffiliation ? (
        // Pending status view
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-yellow-500/10 border border-yellow-500/30">
            <div className="flex items-start gap-3">
              <Clock size={20} className="text-yellow-600 mt-0.5 flex-shrink-0" />
              <div>
                <p className="font-medium text-yellow-700">Verification Pending</p>
                <p className="text-sm text-yellow-600/80 mt-1">
                  Your affiliation request is waiting for approval from the university administrator.
                </p>
              </div>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-gray-50 border border-gray-100 space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Building2 size={14} className="text-gray-400" />
              <span className="text-gray-500">University:</span>
              <span className="text-gray-900 font-medium">{user.company || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <Mail size={14} className="text-gray-400" />
              <span className="text-gray-500">University Email:</span>
              <span className="text-gray-900 font-medium">{user.university_email}</span>
            </div>
            {user.affiliation_requested_at && (
              <div className="flex items-center gap-2 text-sm">
                <Clock size={14} className="text-gray-400" />
                <span className="text-gray-500">Requested:</span>
                <span className="text-gray-900 font-medium">
                  {new Date(user.affiliation_requested_at).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          <button
            onClick={handleCancel}
            disabled={isCancelling}
            className="w-full py-3 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:text-red-600 hover:border-red-100 transition-all font-medium flex items-center justify-center gap-2"
          >
            {isCancelling ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Cancelling...
              </>
            ) : (
              <>
                <X size={16} />
                Cancel Request
              </>
            )}
          </button>
        </div>
      ) : (
        // Form view
        <form onSubmit={handleSubmit} className="space-y-4">
          <p className="text-sm text-gray-500">
            Are you a student? Request affiliation with your university to unlock student benefits and events.
          </p>

          {error && (
            <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-red-600 text-sm flex items-start gap-2">
              <AlertCircle size={16} className="flex-shrink-0 mt-0.5" />
              {error}
            </div>
          )}

          {/* University Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Select University *</label>
            <div ref={dropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setShowDropdown(!showDropdown)}
                className="w-full bg-white border border-gray-200 rounded-xl py-3 px-4 text-left flex items-center justify-between focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all shadow-sm"
              >
                <div className="flex items-center gap-3">
                  <Building2 size={18} className="text-gray-400" />
                  <span className={selectedUniversity ? 'text-gray-900' : 'text-gray-400'}>
                    {selectedUniversity ? selectedUniversity.name : 'Choose your university'}
                  </span>
                </div>
                <ChevronDown
                  size={18}
                  className={`text-gray-400 transition-transform ${showDropdown ? 'rotate-180' : ''}`}
                />
              </button>

              <AnimatePresence>
                {showDropdown && (
                  <motion.div
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    className="absolute z-50 w-full mt-2 bg-white border border-gray-200 rounded-xl overflow-hidden shadow-xl"
                  >
                    <div className="p-2 border-b border-gray-100">
                      <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search universities..."
                        className="w-full bg-gray-50 border border-gray-200 rounded-lg py-2 px-3 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000]"
                      />
                    </div>
                    <div className="max-h-48 overflow-y-auto">
                      {isLoading ? (
                        <div className="p-4 text-center">
                          <Loader2 size={20} className="animate-spin mx-auto text-[#FF0000]" />
                        </div>
                      ) : filteredUniversities.length === 0 ? (
                        <div className="p-4 text-center text-gray-400 text-sm">
                          No universities found
                        </div>
                      ) : (
                        filteredUniversities.map((uni) => (
                          <button
                            key={uni.id}
                            type="button"
                            onClick={() => {
                              setSelectedUniversity(uni);
                              setShowDropdown(false);
                              setSearchQuery('');
                              setUniversityEmail('');
                            }}
                            className={`w-full px-4 py-3 text-left hover:bg-gray-50 transition-colors flex items-center justify-between ${selectedUniversity?.id === uni.id ? 'bg-red-50' : ''
                              }`}
                          >
                            <div>
                              <p className="text-gray-900 font-medium">{uni.name}</p>
                              <p className="text-xs text-gray-500">@{uni.domain}</p>
                            </div>
                            {selectedUniversity?.id === uni.id && (
                              <CheckCircle size={16} className="text-[#FF0000]" />
                            )}
                          </button>
                        ))
                      )}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* University Email */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">University Email *</label>
            <div className="relative">
              <Mail
                size={18}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <input
                type="email"
                value={universityEmail}
                onChange={(e) => setUniversityEmail(e.target.value)}
                placeholder={selectedUniversity ? `you@${selectedUniversity.domain}` : 'your.email@university.edu'}
                className="w-full bg-white border border-gray-200 rounded-xl py-3 pl-11 pr-4 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all shadow-sm"
              />
            </div>
            {selectedUniversity && (
              <p className="text-xs text-gray-500 mt-1.5 ml-1">
                Email must end with @{selectedUniversity.domain}
              </p>
            )}
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !selectedUniversity || !universityEmail}
            className="w-fit px-8 py-3 rounded-xl bg-[#FF0000] hover:bg-[#CC0000] disabled:bg-gray-200 disabled:text-gray-400 disabled:cursor-not-allowed text-white transition-all font-semibold flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 disabled:shadow-none text-sm md:text-base mx-auto"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={16} className="animate-spin" />
                Submitting...
              </>
            ) : (
              'Request Student Affiliation'
            )}
          </button>

          <p className="text-xs text-gray-500 text-center">
            After submission, a university administrator will review and verify your request.
          </p>
        </form>
      )}
    </div>
  );
};

export default StudentAffiliationSection;
