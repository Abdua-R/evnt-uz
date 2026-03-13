/**
 * InterestsSelect Component
 * Multi-select dropdown with search for selecting interests
 */

import React, { useState, useEffect, useRef } from 'react';
import { X, Search, Check } from 'lucide-react';
import interestsService, { Interest } from '../../services/interestsService';

interface InterestsSelectProps {
  value: string[]; // Array of selected interest names
  onChange: (interests: string[]) => void;
  placeholder?: string;
  disabled?: boolean;
}

export const InterestsSelect: React.FC<InterestsSelectProps> = ({
  value,
  onChange,
  placeholder = 'Search and select interests...',
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [allInterests, setAllInterests] = useState<Interest[]>([]);
  const [loading, setLoading] = useState(true);
  const containerRef = useRef<HTMLDivElement>(null);

  // Load interests on mount
  useEffect(() => {
    const loadInterests = async () => {
      setLoading(true);
      const interests = await interestsService.getInterests();
      setAllInterests(interests);
      setLoading(false);
    };
    loadInterests();
  }, []);

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Filter interests based on search
  const filteredInterests = allInterests.filter(interest =>
    interest.name.toLowerCase().includes(search.toLowerCase()) ||
    interest.category.toLowerCase().includes(search.toLowerCase())
  );

  // Group by category
  const groupedInterests = filteredInterests.reduce((acc, interest) => {
    if (!acc[interest.category]) {
      acc[interest.category] = [];
    }
    acc[interest.category].push(interest);
    return acc;
  }, {} as Record<string, Interest[]>);

  const toggleInterest = (interestName: string) => {
    if (disabled) return;
    if (value.includes(interestName)) {
      onChange(value.filter(i => i !== interestName));
    } else {
      // Limit to maximum 3 interests
      if (value.length < 3) {
        onChange([...value, interestName]);
      }
    }
  };

  const removeInterest = (interestName: string) => {
    if (disabled) return;
    onChange(value.filter(i => i !== interestName));
  };

  return (
    <div ref={containerRef} className="relative">
      {/* Selected interests tags */}
      {value.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-2">
          {value.map(interest => (
            <span
              key={interest}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 bg-[#FF0000]/10 text-[#FF0000] text-xs font-medium rounded-lg border border-[#FF0000]/20 ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
            >
              {interest}
              {!disabled && (
                <button
                  type="button"
                  onClick={() => removeInterest(interest)}
                  className="hover:text-[#FF0000]/70 transition-colors"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      )}

      {/* Input Field */}
      <div
        className={`relative ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
        onClick={() => !disabled && setIsOpen(!isOpen)}
      >
        <Search className={`absolute left-4 top-3.5 ${disabled ? 'text-gray-300' : 'text-gray-400'}`} size={18} />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={value.length >= 3 ? "Max 3 interests selected" : placeholder}
          className={`w-full bg-gray-50 border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] transition-all cursor-pointer ${disabled ? 'bg-gray-100 cursor-not-allowed' : ''}`}
          disabled={disabled || value.length >= 3}
          readOnly={disabled} // Make it behave better when disabled
        />
        <div className={`absolute right-4 top-3.5 text-xs font-medium ${value.length >= 3 ? 'text-[#FF0000]' : 'text-gray-400'}`}>
          {value.length}/3
        </div>
      </div>

      {/* Helper text */}
      <p className="text-xs text-gray-400 mt-1 ml-1">
        Select up to 3 interests {value.length > 0 && `(${value.length}/3 selected)`}
      </p>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute z-50 w-full mt-2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg overflow-y-auto interests-dropdown-scroll" style={{ maxHeight: '200px' }}>
          {loading ? (
            <div className="p-4 text-center text-gray-400">Loading interests...</div>
          ) : Object.keys(groupedInterests).length === 0 ? (
            <div className="p-4 text-center text-gray-400">No interests found</div>
          ) : (
            Object.entries(groupedInterests).map(([category, interests]: [string, Interest[]]) => (
              <div key={category} className="py-2">
                <div className="px-4 py-2 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  {category}
                </div>
                {interests.map(interest => (
                  <button
                    key={interest.id}
                    type="button"
                    onClick={() => toggleInterest(interest.name)}
                    disabled={!value.includes(interest.name) && value.length >= 3}
                    className={`w-full px-4 py-2 text-left text-sm transition-colors flex items-center justify-between ${!value.includes(interest.name) && value.length >= 3
                        ? 'text-gray-300 cursor-not-allowed'
                        : 'text-gray-700 hover:bg-[#FF0000]/5 hover:text-[#FF0000] cursor-pointer'
                      }`}
                  >
                    <span>{interest.name}</span>
                    {value.includes(interest.name) && (
                      <Check size={16} className="text-[#FF0000]" />
                    )}
                  </button>
                ))}
              </div>
            ))
          )}
        </div>
      )}

      <style>{`
        .interests-dropdown-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .interests-dropdown-scroll::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.05);
          border-radius: 10px;
        }
        .interests-dropdown-scroll::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.15);
          border-radius: 10px;
        }
        .interests-dropdown-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(0,0,0,0.25);
        }
      `}</style>
    </div>
  );
};
