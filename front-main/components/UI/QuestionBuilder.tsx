/**
 * QuestionBuilder Component
 * Allows event creators to add custom registration questions
 * Light theme version for CreateEvent page
 */

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Trash2,
  GripVertical,
  Type,
  AlignLeft,
  List,
  CheckSquare,
  X,
} from 'lucide-react';
import { QuestionType } from '../../types';

interface QuestionData {
  id: string; // Temporary ID for local state
  question_text: string;
  question_type: QuestionType;
  options: string[];
  is_required: boolean;
  order: number;
}

interface QuestionBuilderProps {
  questions: QuestionData[];
  onChange: (questions: QuestionData[]) => void;
  disabled?: boolean;
}

const QUESTION_TYPES: { value: QuestionType; label: string; icon: React.ReactNode; description: string }[] = [
  { value: 'short_text', label: 'Short Text', icon: <Type size={18} />, description: 'Single line answer' },
  { value: 'long_text', label: 'Long Text', icon: <AlignLeft size={18} />, description: 'Multi-line paragraph' },
  { value: 'multiple_choice', label: 'Multiple Choice', icon: <List size={18} />, description: 'Select one option' },
  { value: 'multiple_select', label: 'Multiple Select', icon: <CheckSquare size={18} />, description: 'Select multiple options' },
];

const generateId = () => `temp_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

export const QuestionBuilder: React.FC<QuestionBuilderProps> = ({
  questions,
  onChange,
  disabled = false,
}) => {
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const addQuestion = () => {
    const newQuestion: QuestionData = {
      id: generateId(),
      question_text: '',
      question_type: 'short_text',
      options: [],
      is_required: true,
      order: questions.length,
    };
    onChange([...questions, newQuestion]);
    setExpandedId(newQuestion.id);
  };

  const updateQuestion = (id: string, updates: Partial<QuestionData>) => {
    onChange(
      questions.map((q) =>
        q.id === id ? { ...q, ...updates } : q
      )
    );
  };

  const removeQuestion = (id: string) => {
    onChange(questions.filter((q) => q.id !== id).map((q, i) => ({ ...q, order: i })));
  };

  const moveQuestion = (id: string, direction: 'up' | 'down') => {
    const index = questions.findIndex((q) => q.id === id);
    if (
      (direction === 'up' && index === 0) ||
      (direction === 'down' && index === questions.length - 1)
    ) {
      return;
    }

    const newQuestions = [...questions];
    const newIndex = direction === 'up' ? index - 1 : index + 1;
    [newQuestions[index], newQuestions[newIndex]] = [newQuestions[newIndex], newQuestions[index]];
    onChange(newQuestions.map((q, i) => ({ ...q, order: i })));
  };

  const addOption = (questionId: string) => {
    const question = questions.find((q) => q.id === questionId);
    if (question) {
      updateQuestion(questionId, {
        options: [...(question.options || []), ''],
      });
    }
  };

  const updateOption = (questionId: string, optionIndex: number, value: string) => {
    const question = questions.find((q) => q.id === questionId);
    if (question && question.options) {
      const newOptions = [...question.options];
      newOptions[optionIndex] = value;
      updateQuestion(questionId, { options: newOptions });
    }
  };

  const removeOption = (questionId: string, optionIndex: number) => {
    const question = questions.find((q) => q.id === questionId);
    if (question && question.options) {
      const newOptions = question.options.filter((_, i) => i !== optionIndex);
      updateQuestion(questionId, { options: newOptions });
    }
  };

  return (
    <div className="space-y-3 sm:space-y-4">
      <AnimatePresence>
        {questions.map((question, index) => (
          <motion.div
            key={question.id}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm"
          >
            {/* Question Header */}
            <div
              className="p-3 sm:p-4 flex items-center gap-2 sm:gap-3 cursor-pointer hover:bg-gray-50 transition-colors"
              onClick={() => setExpandedId(expandedId === question.id ? null : question.id)}
            >
              <div className="text-gray-400">
                <GripVertical size={16} className="sm:w-5 sm:h-5" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <span className="text-gray-400 text-xs sm:text-sm font-medium">Q{index + 1}</span>
                  <span className="text-gray-900 font-medium truncate text-sm sm:text-base">
                    {question.question_text || 'Untitled Question'}
                  </span>
                  {question.is_required && (
                    <span className="text-[#FF0000] text-[10px] sm:text-xs font-medium">*Required</span>
                  )}
                </div>
                <div className="text-gray-500 text-[10px] sm:text-xs mt-0.5 sm:mt-1">
                  {QUESTION_TYPES.find((t) => t.value === question.question_type)?.label}
                </div>
              </div>
              <div className="flex items-center gap-0.5 sm:gap-1">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    removeQuestion(question.id);
                  }}
                  disabled={disabled}
                  className="p-1 sm:p-1.5 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                >
                  <Trash2 size={14} className="sm:w-4 sm:h-4" />
                </button>
              </div>
            </div>

            {/* Expanded Content */}
            <AnimatePresence>
              {expandedId === question.id && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="border-t border-gray-200"
                >
                  <div className="p-3 sm:p-4 space-y-3 sm:space-y-4 bg-gray-50">
                    {/* Question Text */}
                    <div>
                      <label className="block text-gray-700 text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">Question</label>
                      <input
                        type="text"
                        value={question.question_text}
                        onChange={(e) => updateQuestion(question.id, { question_text: e.target.value })}
                        placeholder="Enter your question..."
                        disabled={disabled}
                        className="w-full bg-white border border-gray-200 rounded-xl px-3 sm:px-4 py-2 sm:py-3 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 disabled:opacity-50 transition-colors"
                      />
                    </div>

                    {/* Question Type */}
                    <div>
                      <label className="block text-gray-700 text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">Answer Type</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {QUESTION_TYPES.map((type) => (
                          <button
                            key={type.value}
                            type="button"
                            onClick={() => {
                              updateQuestion(question.id, {
                                question_type: type.value,
                                options: type.value.includes('multiple') ? ['', ''] : [],
                              });
                            }}
                            disabled={disabled}
                            className={`p-2.5 sm:p-3 rounded-xl border flex items-center gap-2 sm:gap-3 transition-all ${
                              question.question_type === type.value
                                ? 'bg-[#FF0000]/10 border-[#FF0000] text-[#FF0000]'
                                : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-100 hover:border-gray-300'
                            } disabled:opacity-50 disabled:cursor-not-allowed`}
                          >
                            <div className="w-4 h-4 sm:w-[18px] sm:h-[18px] flex items-center justify-center">
                              {type.icon}
                            </div>
                            <div className="text-left">
                              <div className="text-xs sm:text-sm font-medium">{type.label}</div>
                              <div className="text-[10px] sm:text-xs opacity-70">{type.description}</div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Options (for multiple choice/select) */}
                    {(question.question_type === 'multiple_choice' ||
                      question.question_type === 'multiple_select') && (
                      <div>
                        <label className="block text-gray-700 text-xs sm:text-sm font-medium mb-1.5 sm:mb-2">Options</label>
                        <div className="space-y-1.5 sm:space-y-2">
                          {question.options?.map((option, optionIndex) => (
                            <div key={optionIndex} className="flex items-center gap-1.5 sm:gap-2">
                              <div className="w-5 h-5 sm:w-6 sm:h-6 flex items-center justify-center text-gray-400">
                                {question.question_type === 'multiple_choice' ? (
                                  <div className="w-3 h-3 sm:w-4 sm:h-4 rounded-full border-2 border-gray-300" />
                                ) : (
                                  <div className="w-3 h-3 sm:w-4 sm:h-4 rounded border-2 border-gray-300" />
                                )}
                              </div>
                              <input
                                type="text"
                                value={option}
                                onChange={(e) =>
                                  updateOption(question.id, optionIndex, e.target.value)
                                }
                                placeholder={`Option ${optionIndex + 1}`}
                                disabled={disabled}
                                className="flex-1 bg-white border border-gray-200 rounded-lg px-2.5 sm:px-3 py-1.5 sm:py-2 text-xs sm:text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 disabled:opacity-50 transition-colors"
                              />
                              <button
                                type="button"
                                onClick={() => removeOption(question.id, optionIndex)}
                                disabled={disabled || (question.options?.length || 0) <= 2}
                                className="p-1.5 sm:p-2 rounded-lg hover:bg-red-50 text-red-500 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
                              >
                                <X size={14} className="sm:w-4 sm:h-4" />
                              </button>
                            </div>
                          ))}
                          <button
                            type="button"
                            onClick={() => addOption(question.id)}
                            disabled={disabled}
                            className="flex items-center gap-1.5 sm:gap-2 text-[#FF0000] hover:text-[#FF0000]/80 transition-colors text-xs sm:text-sm font-medium disabled:opacity-50"
                          >
                            <Plus size={14} className="sm:w-4 sm:h-4" />
                            Add option
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Required Toggle */}
                    <div className="flex items-center justify-between pt-2 sm:pt-3 border-t border-gray-200">
                      <span className="text-gray-700 text-xs sm:text-sm font-medium">Required question</span>
                      <button
                        type="button"
                        onClick={() => updateQuestion(question.id, { is_required: !question.is_required })}
                        disabled={disabled}
                        className={`w-10 h-5 sm:w-12 sm:h-6 rounded-full transition-colors relative ${
                          question.is_required ? 'bg-[#FF0000]' : 'bg-gray-300'
                        } disabled:opacity-50`}
                      >
                        <div
                          className={`absolute top-0.5 sm:top-1 w-4 h-4 sm:w-4 sm:h-4 rounded-full bg-white shadow transition-transform ${
                            question.is_required ? 'left-5 sm:left-7' : 'left-0.5 sm:left-1'
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Add Question Button */}
      <button
        type="button"
        onClick={addQuestion}
        disabled={disabled}
        className="w-full p-3 sm:p-4 border-2 border-dashed border-gray-300 rounded-xl text-gray-500 hover:text-[#FF0000] hover:border-[#FF0000] hover:bg-[#FF0000]/5 transition-all flex items-center justify-center gap-1.5 sm:gap-2 text-xs sm:text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus size={16} className="sm:w-5 sm:h-5" />
        Add Question
      </button>

      {questions.length === 0 && (
        <p className="text-center text-gray-400 text-xs sm:text-sm py-3 sm:py-4">
          No questions added yet. Add questions to collect information from registrants.
        </p>
      )}
    </div>
  );
};

export default QuestionBuilder;
