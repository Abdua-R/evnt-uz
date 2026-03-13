/**
 * LocationAutocomplete Component
 * Real-time city autocomplete using OpenStreetMap Nominatim API
 */

import React, { useState, useEffect, useRef } from 'react';
import { MapPin, Loader2 } from 'lucide-react';

interface LocationAutocompleteProps {
  value: string;
  onChange: (location: string) => void;
  placeholder?: string;
  disabled?: boolean;
}

interface LocationSuggestion {
  display_name: string;
  place_id: number;
}

export const LocationAutocomplete: React.FC<LocationAutocompleteProps> = ({
  value,
  onChange,
  placeholder = 'e.g. Tashkent, Uzbekistan',
  disabled = false
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Fetch suggestions from Nominatim API
  const fetchSuggestions = async (query: string) => {
    if (!query || query.length < 2) {
      setSuggestions([]);
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?` +
        `q=${encodeURIComponent(query)}` +
        `&format=json` +
        `&addressdetails=1` +
        `&limit=10`,
        {
          headers: {
            'Accept-Language': 'en'
          }
        }
      );

      if (response.ok) {
        const data = await response.json();
        setSuggestions(data);
      }
    } catch (error) {
      console.error('Error fetching location suggestions:', error);
      setSuggestions([]);
    } finally {
      setIsLoading(false);
    }
  };

  // Debounced search
  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(() => {
      if (value && isOpen && !disabled) {
        fetchSuggestions(value);
      }
    }, 300); // Wait 300ms after user stops typing

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [value, isOpen, disabled]);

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

  const selectLocation = (location: string) => {
    onChange(location);
    setIsOpen(false);
    setSuggestions([]);
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <MapPin className={`absolute left-4 top-3.5 ${disabled ? 'text-gray-300' : 'text-gray-400'}`} size={18} />
        <input
          type="text"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            setIsOpen(true);
          }}
          onFocus={() => !disabled && setIsOpen(true)}
          placeholder={placeholder}
          disabled={disabled}
          className={`w-full bg-gray-50 border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-gray-900 font-medium focus:outline-none focus:border-[#FF0000] focus:ring-1 focus:ring-[#FF0000] transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:bg-gray-100`}
        />
        {isLoading && (
          <div className="absolute right-4 top-3.5">
            <Loader2 className="animate-spin text-[#FF0000]" size={18} />
          </div>
        )}
      </div>

      {/* Dropdown */}
      {isOpen && suggestions.length > 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg max-h-64 overflow-y-auto location-dropdown-scroll">
          {suggestions.map((suggestion) => (
            <button
              key={suggestion.place_id}
              type="button"
              onClick={() => selectLocation(suggestion.display_name)}
              className="w-full px-4 py-2.5 text-left text-sm text-gray-700 hover:bg-[#FF0000]/5 hover:text-[#FF0000] transition-colors"
            >
              <span className="truncate">{suggestion.display_name}</span>
            </button>
          ))}
        </div>
      )}

      {/* No results message */}
      {isOpen && !isLoading && value.length >= 2 && suggestions.length === 0 && (
        <div className="absolute z-50 w-full mt-2 bg-white/90 backdrop-blur-sm border border-gray-200 rounded-xl shadow-lg p-4">
          <p className="text-gray-400 text-sm text-center">No locations found. Try a different search.</p>
        </div>
      )}

      <style>{`
        .location-dropdown-scroll::-webkit-scrollbar {
          width: 6px;
        }
        .location-dropdown-scroll::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.05);
          border-radius: 10px;
        }
        .location-dropdown-scroll::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.15);
          border-radius: 10px;
        }
        .location-dropdown-scroll::-webkit-scrollbar-thumb:hover {
          background: rgba(0,0,0,0.25);
        }
      `}</style>
    </div>
  );
};
