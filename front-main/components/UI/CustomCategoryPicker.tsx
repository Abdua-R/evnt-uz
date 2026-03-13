import React, { useState, useRef, useEffect } from 'react';
import { Tag, Search, ChevronDown, Check, Mail } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CustomCategoryPickerProps {
    value: string;
    onChange: (category: string) => void;
    categories: string[];
    placeholder?: string;
    onRequestCategory?: () => void;
}

export const CustomCategoryPicker: React.FC<CustomCategoryPickerProps> = ({
    value,
    onChange,
    categories,
    placeholder = "Select category",
    onRequestCategory
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Close on click outside
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
                setSearchQuery('');
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Focus search input when dropdown opens
    useEffect(() => {
        if (isOpen && searchInputRef.current) {
            searchInputRef.current.focus();
        }
    }, [isOpen]);

    const filteredCategories = categories.filter(cat =>
        cat.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const handleSelect = (category: string) => {
        onChange(category);
        setIsOpen(false);
        setSearchQuery('');
    };

    return (
        <div className="relative" ref={containerRef}>
            {/* Input Trigger */}
            <div
                onClick={() => setIsOpen(!isOpen)}
                className={`bg-white border rounded-xl px-3 md:px-4 py-2 md:py-3 flex items-center justify-between cursor-pointer hover:bg-gray-50 transition-colors ${isOpen ? 'border-[#FF0000]/50 ring-2 ring-[#FF0000]/10' : 'border-gray-200'}`}
            >
                <div className="flex items-center">
                    <Tag size={14} className={`mr-2 md:mr-3 md:w-4 md:h-4 ${value ? 'text-[#FF0000]' : 'text-gray-400'}`} />
                    <span className={`text-xs md:text-sm ${value ? 'text-gray-900' : 'text-gray-400'}`}>
                        {value || placeholder}
                    </span>
                </div>
                <ChevronDown
                    size={14}
                    className={`md:w-4 md:h-4 text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                />
            </div>

            {/* Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute left-0 top-full mt-2 w-full bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden z-50"
                    >
                        {/* Search Input */}
                        <div className="p-3 border-b border-gray-100">
                            <div className="relative">
                                <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                                <input
                                    ref={searchInputRef}
                                    type="text"
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    placeholder="Search categories..."
                                    className="w-full bg-gray-50 border border-gray-200 rounded-xl pl-10 pr-4 py-2.5 text-sm text-gray-900 placeholder-gray-400 focus:outline-none focus:border-[#FF0000]/50 focus:ring-2 focus:ring-[#FF0000]/10"
                                />
                            </div>
                        </div>

                        {/* Categories List */}
                        <div className="max-h-48 overflow-y-auto light-scrollbar">
                            {filteredCategories.length > 0 ? (
                                filteredCategories.map((category) => (
                                    <button
                                        type="button"
                                        key={category}
                                        onClick={() => handleSelect(category)}
                                        className={`w-full px-4 py-3 text-left text-sm flex items-center justify-between transition-colors ${
                                            value === category
                                                ? 'bg-[#FF0000]/10 text-[#FF0000]'
                                                : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                                        }`}
                                    >
                                        <span>{category}</span>
                                        {value === category && <Check size={16} />}
                                    </button>
                                ))
                            ) : (
                                <div className="px-4 py-6 text-center text-gray-400 text-sm">
                                    No categories found
                                </div>
                            )}
                        </div>

                        {/* Request Category */}
                        {onRequestCategory && (
                            <div className="p-3 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={() => {
                                        setIsOpen(false);
                                        onRequestCategory();
                                    }}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF0000]/10 border border-[#FF0000]/30 text-[#FF0000] rounded-xl hover:bg-[#FF0000]/20 hover:border-[#FF0000]/50 transition-colors text-sm"
                                >
                                    <Mail size={16} />
                                    Request New Category
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
