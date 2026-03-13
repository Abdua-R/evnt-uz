import React from 'react';
import { Calendar, Briefcase, ArrowRight } from 'lucide-react';
import { PageType } from '../../../types';

interface CreateSelectionProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const CreateSelection: React.FC<CreateSelectionProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen pt-5 md:pt-16 pb-16 md:pb-12">
      <div className="max-w-[1500px] mx-auto px-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-px bg-[#FF0000]"></div>
            <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
              Create New
            </span>
          </div>
          <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
            What do you <span className="text-[#FF0000]">want to create?</span>
          </h1>
          <p className="text-gray-500 text-base font-medium max-w-xl">
            Choose an option below to get started
          </p>
        </div>

        {/* Selection Cards */}
        <div className="grid grid-cols-1 gap-4 md:gap-6 max-w-2xl">
          {/* Event Card - Clickable */}
          <button
            onClick={() => onNavigate('createevent')}
            className="group relative bg-white rounded-2xl md:rounded-3xl border-2 border-gray-200 p-5 md:p-8 hover:border-[#FF0000] hover:shadow-2xl hover:shadow-red-500/20 transition-all duration-300 text-left"
          >
            <div className="mb-4 md:mb-6">
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl bg-red-50 flex items-center justify-center mb-3 md:mb-4 group-hover:bg-[#FF0000] transition-colors">
                <Calendar size={24} className="md:w-8 md:h-8 text-[#FF0000] group-hover:text-white transition-colors" />
              </div>
              <h2 className="text-lg md:text-2xl font-bold text-gray-900 mb-1.5 md:mb-2 flex items-center gap-2">
                Create Event
                <ArrowRight size={16} className="md:w-5 md:h-5 text-[#FF0000] opacity-0 group-hover:opacity-100 transition-opacity" />
              </h2>
              <p className="text-sm md:text-base text-gray-600">
                Host conferences, workshops, meetups, competitions, and more. Manage registrations, track engagement, and connect with attendees.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs md:text-sm text-[#FF0000] font-semibold">
              Get Started
              <ArrowRight size={14} className="md:w-4 md:h-4" />
            </div>
          </button>

          {/* Job Card - Disabled */}
          <div className="relative bg-white rounded-2xl md:rounded-3xl border-2 border-gray-200 p-5 md:p-8 opacity-60 cursor-not-allowed text-left">
            {/* Coming Soon Badge */}
            <div className="absolute top-3 right-3 md:top-4 md:right-4 px-2 py-1 md:px-3 md:py-1.5 bg-gray-100 text-gray-600 text-[10px] md:text-xs font-bold uppercase tracking-wider rounded-full">
              Coming Soon
            </div>
            <div className="mb-4 md:mb-6">
              <div className="w-12 h-12 md:w-16 md:h-16 rounded-xl md:rounded-2xl bg-gray-100 flex items-center justify-center mb-3 md:mb-4">
                <Briefcase size={24} className="md:w-8 md:h-8 text-gray-400" />
              </div>
              <h2 className="text-lg md:text-2xl font-bold text-gray-400 mb-1.5 md:mb-2">
                Create Job
              </h2>
              <p className="text-sm md:text-base text-gray-400">
                Post job openings, internships, and opportunities. Connect with talented candidates and build your team.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs md:text-sm text-gray-400 font-semibold">
              Not Available Yet
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
