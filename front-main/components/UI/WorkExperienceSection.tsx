import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Briefcase, Plus, Edit3, Trash2, X, Loader2, Calendar } from 'lucide-react';
import { WorkExperience } from '../../types';
import workExperienceService from '../../services/workExperienceService';
import { CustomDatePicker } from './CustomDatePicker';

interface WorkExperienceSectionProps {
  userId?: string;
  isOwnProfile: boolean;
  isEditing?: boolean;
  embeddedStyle?: boolean;
}

interface WorkExperienceFormData {
  company: string;
  position: string;
  start_date: string;
  end_date: string;
  is_current: boolean;
}

const initialFormData: WorkExperienceFormData = {
  company: '',
  position: '',
  start_date: '',
  end_date: '',
  is_current: false,
};

export const WorkExperienceSection: React.FC<WorkExperienceSectionProps> = ({
  userId,
  isOwnProfile,
  isEditing = false,
  embeddedStyle = false,
}) => {
  const [experiences, setExperiences] = useState<WorkExperience[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState<WorkExperienceFormData>(initialFormData);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState('');

  // Fetch work experiences
  useEffect(() => {
    const fetchExperiences = async () => {
      setIsLoading(true);
      try {
        if (isOwnProfile) {
          const data = await workExperienceService.getMyWorkExperiences();
          setExperiences(data);
        } else if (userId) {
          const data = await workExperienceService.getUserWorkExperiences(userId);
          setExperiences(data);
        }
      } catch (err) {
        console.error('Failed to fetch work experiences:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchExperiences();
  }, [userId, isOwnProfile]);

  // Lock body scroll when form is open
  useEffect(() => {
    if (showForm) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [showForm]);

  const handleAdd = () => {
    setFormData(initialFormData);
    setEditingId(null);
    setShowForm(true);
    setError('');
  };

  const handleEdit = (exp: WorkExperience) => {
    setFormData({
      company: exp.company,
      position: exp.position,
      start_date: exp.start_date,
      end_date: exp.end_date || '',
      is_current: exp.is_current || false,
    });
    setEditingId(exp.id || null);
    setShowForm(true);
    setError('');
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this work experience?')) return;

    try {
      await workExperienceService.deleteWorkExperience(id);
      setExperiences(prev => prev.filter(exp => exp.id !== id));
    } catch (err) {
      console.error('Failed to delete work experience:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.company.trim() || !formData.position.trim() || !formData.start_date.trim()) {
      setError('Company, position, and start date are required');
      return;
    }

    setIsSaving(true);
    setError('');

    try {
      if (editingId) {
        const updated = await workExperienceService.updateWorkExperience(editingId, {
          company: formData.company,
          position: formData.position,
          start_date: formData.start_date,
          end_date: formData.is_current ? undefined : formData.end_date || undefined,
          is_current: formData.is_current,
        });
        setExperiences(prev => prev.map(exp => (exp.id === editingId ? updated : exp)));
      } else {
        const created = await workExperienceService.createWorkExperience({
          company: formData.company,
          position: formData.position,
          start_date: formData.start_date,
          end_date: formData.is_current ? undefined : formData.end_date || undefined,
          is_current: formData.is_current,
        });
        setExperiences(prev => [created, ...prev]);
      }

      setShowForm(false);
      setFormData(initialFormData);
      setEditingId(null);
    } catch (err: any) {
      console.error('Failed to save work experience:', err);
      setError(err.message || 'Failed to save');
    } finally {
      setIsSaving(false);
    }
  };

  const formatDateRange = (startDate: string, endDate?: string, isCurrent?: boolean) => {
    const formatDate = (date: string) => {
      const parts = date.split('-');
      if (parts.length >= 2) {
        const [year, month] = parts;
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        return `${monthNames[parseInt(month) - 1]} ${year}`;
      }
      return date;
    };

    const start = formatDate(startDate);
    if (isCurrent) {
      return `${start} - Present`;
    }
    if (endDate) {
      return `${start} - ${formatDate(endDate)}`;
    }
    return start;
  };

  if (isLoading) {
    if (embeddedStyle) {
      return (
        <div className="p-6">
          <div className="flex items-center justify-center py-4">
            <Loader2 size={20} className="text-[#FF0000] animate-spin" />
          </div>
        </div>
      );
    }
    return (
      <div className="rounded-2xl bg-gray-50 border border-gray-100 p-6">
        <div className="flex items-center justify-center py-8">
          <Loader2 size={24} className="text-[#FF0000] animate-spin" />
        </div>
      </div>
    );
  }

  // If embedded and no experiences, don't render at all
  if (embeddedStyle && experiences.length === 0 && !showForm) {
    return null;
  }

  return (
    <div className={embeddedStyle ? "p-6" : ""}>
      <div className={`flex items-center justify-between ${embeddedStyle ? 'mb-4' : 'mb-5'}`}>
        <div className="flex items-center gap-2">
          {embeddedStyle ? (
            <>
              <Briefcase size={18} className="text-gray-400" />
              <h3 className="text-base font-semibold text-gray-900">Work Experience</h3>
            </>
          ) : (
            <>
              <div className="p-2 rounded-lg bg-red-50 text-[#FF0000]">
                <Briefcase size={20} />
              </div>
              <h2 className="text-xl font-bold text-gray-900">Work Experience</h2>
            </>
          )}
        </div>

        {isOwnProfile && isEditing && (
          <button
            onClick={handleAdd}
            className="flex items-center gap-1.5 px-3 py-1.5 text-sm rounded-lg bg-red-50 border border-red-100 text-[#FF0000] hover:bg-red-100 transition-all font-medium"
          >
            <Plus size={14} />
            Add
          </button>
        )}
      </div>

      {/* Experience List */}
      {experiences.length === 0 && !showForm ? (
        <p className="text-gray-400 text-center py-6 text-sm">
          {isOwnProfile ? 'No work experience added yet.' : 'No work experience to display.'}
        </p>
      ) : (
        <div className="space-y-3">
          {experiences.map((exp) => (
            <motion.div
              key={exp.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl group transition-colors ${embeddedStyle ? 'bg-gray-50 border border-gray-100' : 'bg-gray-50 border border-gray-100 hover:border-red-100'}`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900">{exp.position}</h3>
                  <p className="text-gray-600 text-sm font-medium">{exp.company}</p>
                  <div className="flex items-center gap-1.5 text-sm text-gray-400 mt-1">
                    <Calendar size={12} />
                    {formatDateRange(exp.start_date, exp.end_date, exp.is_current)}
                  </div>
                </div>
                {isOwnProfile && isEditing && (
                  <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button
                      onClick={() => handleEdit(exp)}
                      className="p-1.5 rounded-lg hover:bg-gray-200 text-gray-400 hover:text-gray-600 transition-colors"
                    >
                      <Edit3 size={14} />
                    </button>
                    <button
                      onClick={() => exp.id && handleDelete(exp.id)}
                      className="p-1.5 rounded-lg hover:bg-red-50 text-red-300 hover:text-[#FF0000] transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Add/Edit Form Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowForm(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md bg-white border border-gray-100 rounded-2xl shadow-xl"
            >
              <div className="flex items-center justify-between p-6 border-b border-gray-100">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-50 text-[#FF0000] flex items-center justify-center">
                    <Briefcase size={20} />
                  </div>
                  <h2 className="text-xl font-bold text-gray-900">
                    {editingId ? 'Edit Experience' : 'Add Experience'}
                  </h2>
                </div>
                <button
                  onClick={() => setShowForm(false)}
                  className="p-2 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                {error && (
                  <div className="p-3 rounded-lg bg-red-50 border border-red-100 text-red-600 text-sm">
                    {error}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Company *</label>
                  <input
                    type="text"
                    value={formData.company}
                    onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                    placeholder="e.g. Google"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] transition-all"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Role *</label>
                  <input
                    type="text"
                    value={formData.position}
                    onChange={(e) => setFormData(prev => ({ ...prev, position: e.target.value }))}
                    placeholder="e.g. Software Engineer"
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] transition-all"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">Start Date *</label>
                    <CustomDatePicker
                      value={formData.start_date}
                      onChange={(date) => setFormData(prev => ({ ...prev, start_date: date }))}
                      placeholder="Start Date"
                      allowPastDates
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-gray-500 uppercase tracking-wider mb-2">End Date</label>
                    {formData.is_current ? (
                      <div className="w-full bg-gray-100 border border-gray-200 rounded-xl py-3 px-4 text-gray-400 cursor-not-allowed">
                        Present
                      </div>
                    ) : (
                      <CustomDatePicker
                        value={formData.end_date}
                        onChange={(date) => setFormData(prev => ({ ...prev, end_date: date }))}
                        placeholder="End Date"
                        minDate={formData.start_date}
                        allowPastDates
                      />
                    )}
                  </div>
                </div>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_current}
                    onChange={(e) => setFormData(prev => ({ ...prev, is_current: e.target.checked, end_date: '' }))}
                    className="w-4 h-4 rounded border-gray-300 text-[#FF0000] focus:ring-[#FF0000]"
                  />
                  <span className="text-sm text-gray-600 font-medium">I currently work here</span>
                </label>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowForm(false)}
                    className="flex-1 py-3 rounded-xl bg-gray-50 border border-gray-200 text-gray-600 hover:bg-gray-100 transition-all font-bold text-sm"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 py-3 rounded-xl bg-[#FF0000] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-500/20 hover:bg-[#CC0000] hover:shadow-lg hover:shadow-red-500/20 active:transform active:scale-[0.98] transition-all duration-200 disabled:opacity-50"
                  >
                    {isSaving ? (
                      <>
                        <Loader2 size={16} className="animate-spin" />
                        Saving...
                      </>
                    ) : (
                      'Save Details'
                    )}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default WorkExperienceSection;
