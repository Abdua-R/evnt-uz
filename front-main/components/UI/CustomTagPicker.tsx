import React, { useState, useRef, useEffect } from 'react';
import { Hash, Search, X, Plus, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CustomTagPickerProps {
    selectedTags: string[];
    onChange: (tags: string[]) => void;
    availableTags?: string[];
    maxTags?: number;
    placeholder?: string;
    onSearch?: (query: string) => Promise<string[]>;
    onCreateTag?: (tagName: string) => Promise<void>; // Callback to save custom tag to database
    allowCustom?: boolean;
}

export const CustomTagPicker: React.FC<CustomTagPickerProps> = ({
    selectedTags,
    onChange,
    availableTags = [],
    maxTags = 3,
    placeholder = "Search tags...",
    onSearch,
    onCreateTag,
    allowCustom = true
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<string[]>(availableTags);
    const [isSearching, setIsSearching] = useState(false);
    const [isCreatingTag, setIsCreatingTag] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);
    const searchInputRef = useRef<HTMLInputElement>(null);

    // Update search results when availableTags changes
    useEffect(() => {
        if (!searchQuery.trim()) {
            setSearchResults(availableTags);
        }
    }, [availableTags]);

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

    // Search logic
    useEffect(() => {
        const searchTags = async () => {
            if (onSearch && searchQuery.trim()) {
                setIsSearching(true);
                try {
                    const results = await onSearch(searchQuery);
                    setSearchResults(results);
                } catch (error) {
                    console.error('Tag search error:', error);
                    setSearchResults([]);
                } finally {
                    setIsSearching(false);
                }
            } else if (!searchQuery.trim()) {
                setSearchResults(availableTags);
            }
        };

        const debounceTimer = setTimeout(searchTags, 300);
        return () => clearTimeout(debounceTimer);
    }, [searchQuery, onSearch, availableTags]);

    // Filter available tags locally if no search function provided
    const filteredTags = onSearch
        ? searchResults
        : searchQuery.trim()
            ? availableTags.filter(tag =>
                tag.toLowerCase().includes(searchQuery.toLowerCase()) &&
                !selectedTags.includes(tag)
            )
            : availableTags.filter(tag => !selectedTags.includes(tag));

    const handleAddTag = (tag: string) => {
        if (selectedTags.length < maxTags && !selectedTags.includes(tag)) {
            onChange([...selectedTags, tag]);
            setSearchQuery('');
        }
    };

    const handleRemoveTag = (tag: string) => {
        onChange(selectedTags.filter(t => t !== tag));
    };

    const handleAddCustomTag = async () => {
        const tag = searchQuery.trim().toLowerCase();
        if (tag && selectedTags.length < maxTags && !selectedTags.includes(tag)) {
            // Save to database if callback provided
            if (onCreateTag) {
                setIsCreatingTag(true);
                try {
                    await onCreateTag(tag);
                } catch (error) {
                    console.error('Failed to create tag:', error);
                } finally {
                    setIsCreatingTag(false);
                }
            }
            onChange([...selectedTags, tag]);
            setSearchQuery('');
        }
    };

    const canAddMore = selectedTags.length < maxTags;
    const showCustomTagButton = allowCustom &&
        searchQuery.trim() &&
        !selectedTags.includes(searchQuery.trim().toLowerCase()) &&
        !filteredTags.map(t => t.toLowerCase()).includes(searchQuery.trim().toLowerCase());

    return (
        <div className="relative" ref={containerRef}>
            {/* Selected Tags Display */}
            {selectedTags.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                    {selectedTags.map((tag) => (
                        <span
                            key={tag}
                            className="px-3 py-1.5 rounded-full text-sm font-medium bg-[#FF0000]/10 border border-[#FF0000] text-[#FF0000] flex items-center gap-2"
                        >
                            #{tag}
                            <button
                                type="button"
                                onClick={() => handleRemoveTag(tag)}
                                className="hover:text-[#FF0000]/70 transition-colors"
                            >
                                <X size={14} />
                            </button>
                        </span>
                    ))}
                </div>
            )}

            {/* Search Input Trigger */}
            {canAddMore && (
                <div
                    onClick={() => setIsOpen(true)}
                    className={`bg-white border rounded-xl px-4 py-3 flex items-center cursor-pointer hover:bg-gray-50 transition-colors ${isOpen ? 'border-[#FF0000]/50 ring-2 ring-[#FF0000]/10' : 'border-gray-200'}`}
                >
                    <Search size={16} className="mr-3 text-gray-400" />
                    <input
                        ref={searchInputRef}
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        onFocus={() => setIsOpen(true)}
                        placeholder={placeholder}
                        className="flex-1 bg-transparent text-sm text-gray-900 placeholder-gray-400 focus:outline-none"
                        onKeyPress={(e) => {
                            if (e.key === 'Enter' && allowCustom && searchQuery.trim()) {
                                e.preventDefault();
                                handleAddCustomTag();
                            }
                        }}
                    />
                    {(isSearching || isCreatingTag) && <Loader2 size={16} className="text-[#FF0000] animate-spin" />}
                </div>
            )}

            {/* Dropdown */}
            <AnimatePresence>
                {isOpen && canAddMore && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute left-0 top-full mt-2 w-full bg-white border border-gray-200 rounded-2xl shadow-xl overflow-hidden z-50"
                    >
                        {/* Tags List with scroll */}
                        <div className="max-h-64 overflow-y-auto light-scrollbar">
                            {isSearching ? (
                                <div className="px-4 py-6 text-center">
                                    <Loader2 size={24} className="mx-auto text-[#FF0000] animate-spin" />
                                    <p className="text-gray-400 text-sm mt-2">Searching...</p>
                                </div>
                            ) : filteredTags.length > 0 ? (
                                filteredTags.map((tag) => (
                                    <button
                                        key={tag}
                                        type="button"
                                        onClick={() => handleAddTag(tag)}
                                        className="w-full px-4 py-2.5 text-left text-sm flex items-center gap-2 text-gray-700 hover:bg-gray-50 hover:text-gray-900 transition-colors border-b border-gray-50 last:border-b-0"
                                    >
                                        <Hash size={14} className="text-gray-400 flex-shrink-0" />
                                        <span className="truncate">{tag}</span>
                                    </button>
                                ))
                            ) : searchQuery.trim() ? (
                                <div className="px-4 py-6 text-center text-gray-400 text-sm">
                                    No tags found matching "{searchQuery}"
                                </div>
                            ) : (
                                <div className="px-4 py-6 text-center text-gray-400 text-sm">
                                    No tags available
                                </div>
                            )}
                        </div>

                        {/* Add Custom Tag */}
                        {showCustomTagButton && (
                            <div className="p-3 border-t border-gray-100">
                                <button
                                    type="button"
                                    onClick={handleAddCustomTag}
                                    disabled={isCreatingTag}
                                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#FF0000]/10 border border-[#FF0000]/30 text-[#FF0000] rounded-xl hover:bg-[#FF0000]/20 transition-colors text-sm disabled:opacity-50"
                                >
                                    {isCreatingTag ? (
                                        <Loader2 size={16} className="animate-spin" />
                                    ) : (
                                        <Plus size={16} />
                                    )}
                                    Add "{searchQuery.trim()}" as new tag
                                </button>
                            </div>
                        )}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Tags count */}
            <p className="text-gray-500 text-xs mt-2">{selectedTags.length}/{maxTags} tags selected</p>
        </div>
    );
};
