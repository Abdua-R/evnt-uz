import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Option {
  value: string;
  label: string;
}

interface CustomSelectPickerProps {
  value: string;
  onChange: (value: string) => void;
  options: Option[];
  placeholder?: string;
  icon?: React.ReactNode;
}

export const CustomSelectPicker: React.FC<CustomSelectPickerProps> = ({
  value,
  onChange,
  options,
  placeholder = "Select option",
  icon
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Close on click outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleSelect = (optionValue: string) => {
    onChange(optionValue);
    setIsOpen(false);
  };

  const selectedOption = options.find(opt => opt.value === value);

  return (
    <div className="relative" ref={containerRef}>
      {/* Input Trigger */}
      <div
        onClick={() => setIsOpen(!isOpen)}
        className={`bg-white/60 border border-gray-200 hover:border-gray-300 rounded-xl px-4 py-3 flex items-center justify-between cursor-pointer transition-all ${isOpen ? 'border-[#FF0000]/50 ring-2 ring-[#FF0000]/20 bg-white/80' : ''}`}
      >
        <div className="flex items-center">
          {icon && (
            <span className={`mr-3 ${value ? 'text-[#FF0000]' : 'text-gray-400'}`}>
              {icon}
            </span>
          )}
          <span className={`text-sm ${value ? 'text-gray-800' : 'text-gray-400'}`}>
            {selectedOption ? selectedOption.label : placeholder}
          </span>
        </div>
        <ChevronDown
          size={16}
          className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </div>

      {/* Dropdown */}
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.95 }}
            className="absolute left-0 top-full mt-2 w-full bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg overflow-hidden z-50"
          >
            {/* Options List */}
            <div className="max-h-56 overflow-y-auto select-dropdown-scroll">
              {options.length > 0 ? (
                options.map((option) => (
                  <button
                    type="button"
                    key={option.value}
                    onClick={() => handleSelect(option.value)}
                    className={`w-full px-4 py-2.5 text-left text-sm flex items-center justify-between transition-colors ${
                      value === option.value
                        ? 'bg-[#FF0000]/10 text-[#FF0000]'
                        : 'text-gray-700 hover:bg-[#FF0000]/5 hover:text-[#FF0000]'
                    }`}
                  >
                    <span>{option.label}</span>
                    {value === option.value && <Check size={16} className="text-[#FF0000]" />}
                  </button>
                ))
              ) : (
                <div className="px-4 py-6 text-center text-gray-400 text-sm">
                  No options available
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        .select-dropdown-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .select-dropdown-scroll::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.05);
          border-radius: 10px;
        }
        .select-dropdown-scroll::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.15);
          border-radius: 10px;
        }
        .select-dropdown-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(0,0,0,0.25);
        }
      `}</style>
    </div>
  );
};

export default CustomSelectPicker;
