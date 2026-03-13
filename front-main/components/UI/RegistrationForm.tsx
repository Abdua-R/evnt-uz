/**
 * RegistrationForm Component
 * Displays registration questions for users to fill out when registering for an event
 */

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { X, Loader2, Check, AlertCircle } from 'lucide-react';
import { EventQuestion, QuestionResponse } from '../../types';

interface RegistrationFormProps {
  questions: EventQuestion[];
  eventTitle: string;
  onSubmit: (responses: QuestionResponse[]) => Promise<void>;
  onCancel: () => void;
  isSubmitting: boolean;
}

export const RegistrationForm: React.FC<RegistrationFormProps> = ({
  questions,
  eventTitle,
  onSubmit,
  onCancel,
  isSubmitting,
}) => {
  const [responses, setResponses] = useState<Record<string, QuestionResponse>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Lock body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  const updateResponse = (questionId: string, value: string | string[]) => {
    const question = questions.find((q) => q.id === questionId);
    if (!question) return;

    setResponses((prev) => ({
      ...prev,
      [questionId]: {
        question_id: questionId,
        text_response: question.question_type === 'short_text' || question.question_type === 'long_text'
          ? (value as string)
          : undefined,
        selected_options: question.question_type === 'multiple_choice' || question.question_type === 'multiple_select'
          ? (value as string[])
          : undefined,
      },
    }));

    // Clear error when user starts typing
    if (errors[questionId]) {
      setErrors((prev) => ({ ...prev, [questionId]: '' }));
    }
  };

  const toggleOption = (questionId: string, option: string, isMultiple: boolean) => {
    const currentResponse = responses[questionId];
    const currentOptions = currentResponse?.selected_options || [];

    let newOptions: string[];
    if (isMultiple) {
      if (currentOptions.includes(option)) {
        newOptions = currentOptions.filter((o) => o !== option);
      } else {
        newOptions = [...currentOptions, option];
      }
    } else {
      newOptions = [option];
    }

    updateResponse(questionId, newOptions);
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    questions.forEach((question) => {
      if (question.is_required) {
        const response = responses[question.id];

        if (question.question_type === 'short_text' || question.question_type === 'long_text') {
          if (!response?.text_response?.trim()) {
            newErrors[question.id] = 'This field is required';
          }
        } else {
          if (!response?.selected_options?.length) {
            newErrors[question.id] = 'Please select an option';
          }
        }
      }
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) return;

    const responsesList = (Object.values(responses) as QuestionResponse[]).filter(
      (r) => r.text_response?.trim() || r.selected_options?.length
    );

    await onSubmit(responsesList);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/40 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onCancel}
    >
      <motion.div
        initial={{ scale: 0.95, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        exit={{ scale: 0.95, opacity: 0 }}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl max-h-[90vh] overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-6 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">Complete</h2>
            <p className="text-[#FF0000] font-semibold text-sm mt-1 truncate max-w-[280px]">{eventTitle}</p>
          </div>
          <button
            onClick={onCancel}
            disabled={isSubmitting}
            className="p-2 rounded-full hover:bg-gray-100 transition-colors disabled:opacity-50 text-gray-400 hover:text-gray-700"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-6">
          {questions.length === 0 ? (
            <p className="text-gray-400 text-center py-8">
              No additional questions required. Click "Complete" to proceed.
            </p>
          ) : (
            questions.map((question, index) => (
              <div key={question.id} className="space-y-2.5">
                <label className="block text-sm font-semibold text-gray-900">
                  <span className="text-[#FF0000] mr-1.5">{index + 1}.</span>
                  {question.question_text}
                  {question.is_required && <span className="text-[#FF0000] ml-1">*</span>}
                </label>

                {/* Short Text */}
                {question.question_type === 'short_text' && (
                  <input
                    type="text"
                    value={responses[question.id]?.text_response || ''}
                    onChange={(e) => updateResponse(question.id, e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Your answer..."
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 text-sm focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-200 transition-colors disabled:opacity-50"
                  />
                )}

                {/* Long Text */}
                {question.question_type === 'long_text' && (
                  <textarea
                    value={responses[question.id]?.text_response || ''}
                    onChange={(e) => updateResponse(question.id, e.target.value)}
                    disabled={isSubmitting}
                    placeholder="Your answer..."
                    rows={4}
                    className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-gray-900 placeholder:text-gray-400 text-sm focus:outline-none focus:border-gray-400 focus:ring-1 focus:ring-gray-200 resize-none transition-colors disabled:opacity-50"
                  />
                )}

                {/* Multiple Choice (single select) */}
                {question.question_type === 'multiple_choice' && (
                  <div className="space-y-2">
                    {question.options?.map((option, optIndex) => {
                      const isSelected = responses[question.id]?.selected_options?.includes(option);
                      return (
                        <button
                          key={optIndex}
                          type="button"
                          onClick={() => toggleOption(question.id, option, false)}
                          disabled={isSubmitting}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left text-sm ${
                            isSelected
                              ? 'bg-red-50 border-[#FF0000]/30 text-gray-900'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                          } disabled:opacity-50`}
                        >
                          <div
                            className={`w-5 h-5 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                              isSelected ? 'border-[#FF0000] bg-[#FF0000]' : 'border-gray-300'
                            }`}
                          >
                            {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                          </div>
                          {option}
                        </button>
                      );
                    })}
                  </div>
                )}

                {/* Multiple Select (multi select) */}
                {question.question_type === 'multiple_select' && (
                  <div className="space-y-2">
                    {question.options?.map((option, optIndex) => {
                      const isSelected = responses[question.id]?.selected_options?.includes(option);
                      return (
                        <button
                          key={optIndex}
                          type="button"
                          onClick={() => toggleOption(question.id, option, true)}
                          disabled={isSubmitting}
                          className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-all text-left text-sm ${
                            isSelected
                              ? 'bg-red-50 border-[#FF0000]/30 text-gray-900'
                              : 'bg-gray-50 border-gray-200 text-gray-700 hover:bg-gray-100'
                          } disabled:opacity-50`}
                        >
                          <div
                            className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 ${
                              isSelected ? 'bg-[#FF0000]' : 'border-2 border-gray-300'
                            }`}
                          >
                            {isSelected && <Check size={14} className="text-white" />}
                          </div>
                          {option}
                        </button>
                      );
                    })}
                    <p className="text-gray-400 text-xs">Select all that apply</p>
                  </div>
                )}

                {/* Error message */}
                {errors[question.id] && (
                  <p className="text-[#FF0000] text-sm flex items-center gap-1">
                    <AlertCircle size={14} />
                    {errors[question.id]}
                  </p>
                )}
              </div>
            ))
          )}
        </form>

        {/* Footer */}
        <div className="p-6 border-t border-gray-200 flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            disabled={isSubmitting}
            className="flex-1 py-3 rounded-xl border border-gray-200 text-gray-700 font-medium hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="glow-button relative flex-1 py-3 rounded-xl bg-transparent text-[#FF0000] font-semibold text-sm uppercase tracking-wider border-2 border-[#FF0000] hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)] transition-all duration-200 overflow-hidden disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {isSubmitting ? (
              <>
                <Loader2 size={18} className="animate-spin" />
                Registering...
              </>
            ) : (
              'Complete'
            )}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default RegistrationForm;
