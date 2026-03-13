import React, { useState } from 'react';
import { Briefcase } from 'lucide-react';
import { PageType } from '../../../types';

interface JobsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const Jobs: React.FC<JobsProps> = ({ onNavigate }) => {
  return (
    <div className="min-h-screen bg-transparent pt-5 md:pt-16 pb-12">
      {/* Main Content */}
      <div className="relative">
        <div className="max-w-[1500px] mx-auto px-6">
          <div className="flex gap-8 min-w-0">
            {/* Main Content Area */}
            <div className="flex-1 min-w-0 overflow-hidden">
              {/* Hero Title */}
              <div className="mb-8">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-12 h-px bg-[#FF0000]"></div>
                  <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                    Career Opportunities
                  </span>
                </div>
                <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                  Find Your <span className="text-[#FF0000]">Dream Job</span>
                </h1>
                <p className="text-gray-500 text-base font-medium max-w-xl">
                  Connect with top event organizers and companies hiring now.
                </p>
              </div>

              {/* Jobs List (Mock) */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {/* Placeholder Card for "Coming Soon" styling */}
                <div className="col-span-full py-12 md:py-20 text-center rounded-3xl border border-gray-200 bg-white/50 backdrop-blur-sm">
                  <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                    <Briefcase className="text-gray-400 w-8 h-8 md:w-10 md:h-10" />
                  </div>
                  <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2 md:mb-3">Jobs Coming Soon</h3>
                  <p className="text-gray-500 text-sm md:text-base max-w-xs md:max-w-md mx-auto px-4">
                    We are building a dedicated space for you to find the best opportunities in the event industry. Stay tuned!
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
