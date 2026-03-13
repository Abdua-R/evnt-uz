import React, { useState, useRef, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CustomDatePickerProps {
    value: string;
    onChange: (date: string) => void;
    placeholder?: string;
    minDate?: string; // Format: YYYY-MM-DD - dates before this will be disabled
    maxDate?: string; // Format: YYYY-MM-DD - dates after this will be disabled
    serverDate?: string; // Server date for validation (YYYY-MM-DD)
    allowPastDates?: boolean; // When true, all past dates are selectable
}

export const CustomDatePicker: React.FC<CustomDatePickerProps> = ({
    value,
    onChange,
    placeholder = "Select date",
    minDate,
    maxDate,
    serverDate,
    allowPastDates = false
}) => {
    // Use serverDate if provided, otherwise fall back to local date
    const getMinDateObj = () => {
        if (allowPastDates && !minDate) {
            // No restriction — allow all dates back to year 1970
            return new Date('1970-01-01T00:00:00');
        }
        if (minDate) {
            return new Date(minDate + 'T00:00:00');
        }
        if (serverDate) {
            return new Date(serverDate + 'T00:00:00');
        }
        // Fallback to today
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        return today;
    };

    const minDateObj = getMinDateObj();
    const maxDateObj = maxDate ? new Date(maxDate + 'T23:59:59') : null;
    const [isOpen, setIsOpen] = useState(false);
    const [currentDate, setCurrentDate] = useState(value ? new Date(value) : new Date());
    const containerRef = useRef<HTMLDivElement>(null);

    // Close logic (click outside)
    useEffect(() => {
        const handleClickOutside = (event: MouseEvent) => {
            if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                setIsOpen(false);
            }
        };
        if (isOpen) document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, [isOpen]);

    // Calendar Logic
    const daysInMonth = (year: number, month: number) => new Date(year, month + 1, 0).getDate();
    const firstDayOfMonth = (year: number, month: number) => new Date(year, month, 1).getDay();

    const handlePrevMonth = () => {
        const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const lastDayOfPrevMonth = new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 0);
        // Only allow going back if previous month has dates >= minDate
        if (lastDayOfPrevMonth >= minDateObj) {
            setCurrentDate(prevMonth);
        }
    };

    // Check if prev month button should be disabled
    const isPrevMonthDisabled = () => {
        const prevMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1);
        const lastDayOfPrevMonth = new Date(prevMonth.getFullYear(), prevMonth.getMonth() + 1, 0);
        lastDayOfPrevMonth.setHours(0, 0, 0, 0);
        return lastDayOfPrevMonth < minDateObj;
    };

    const handleNextMonth = () => {
        if (!isNextMonthDisabled()) {
            setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
        }
    };

    // Check if next month button should be disabled
    const isNextMonthDisabled = () => {
        if (!maxDateObj) return false;
        const firstOfNextMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1);
        firstOfNextMonth.setHours(0, 0, 0, 0);
        const maxDay = new Date(maxDateObj);
        maxDay.setHours(0, 0, 0, 0);
        return firstOfNextMonth > maxDay;
    };

    const handleDateSelect = (day: number) => {
        const selected = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        // Adjust for timezone offset to get YYYY-MM-DD
        const offset = selected.getTimezoneOffset();
        const date = new Date(selected.getTime() - (offset * 60 * 1000));
        onChange(date.toISOString().split('T')[0]);
        setIsOpen(false);
    };

    const isToday = (day: number) => {
        const today = new Date();
        return day === today.getDate() &&
            currentDate.getMonth() === today.getMonth() &&
            currentDate.getFullYear() === today.getFullYear();
    };

    const isSelected = (day: number) => {
        if (!value) return false;
        const selected = new Date(value);
        // Use standard date comparison
        return day === selected.getUTCDate() && // Assuming value is YYYY-MM-DD
            currentDate.getMonth() === selected.getUTCMonth() &&
            currentDate.getFullYear() === selected.getUTCFullYear();
    };

    // Check if a day is disabled (before minDate or after maxDate)
    const isPastDate = (day: number) => {
        const dateToCheck = new Date(currentDate.getFullYear(), currentDate.getMonth(), day);
        dateToCheck.setHours(0, 0, 0, 0);
        if (dateToCheck < minDateObj) return true;
        if (maxDateObj) {
            const maxDay = new Date(maxDateObj);
            maxDay.setHours(0, 0, 0, 0);
            if (dateToCheck > maxDay) return true;
        }
        return false;
    };

    // Check if the current month view has any past months
    const isMonthInPast = () => {
        const lastDayOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);
        lastDayOfMonth.setHours(0, 0, 0, 0);
        return lastDayOfMonth < minDateObj;
    };

    const monthNames = ["January", "February", "March", "April", "May", "June",
        "July", "August", "September", "October", "November", "December"
    ];

    return (
        <div className="relative" ref={containerRef}>
            {/* Input Trigger */}
            <div
                onClick={() => setIsOpen(!isOpen)}
                className={`bg-white border rounded-xl px-3 md:px-4 py-2 md:py-3 flex items-center cursor-pointer hover:bg-gray-50 transition-colors ${isOpen ? 'border-[#FF0000] ring-2 ring-[#FF0000]/10' : 'border-gray-200'}`}
            >
                <Calendar size={14} className={`mr-2 md:mr-3 md:w-4 md:h-4 ${value ? 'text-[#FF0000]' : 'text-gray-400'}`} />
                <span className={`text-xs md:text-sm ${value ? 'text-gray-900' : 'text-gray-400'}`}>
                    {value ? value : placeholder}
                </span>
            </div>

            {/* Calendar Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute left-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 z-50"
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between mb-4">
                            <button
                                type="button"
                                onClick={handlePrevMonth}
                                disabled={isPrevMonthDisabled()}
                                className={`p-1 rounded-full transition-colors ${
                                    isPrevMonthDisabled()
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'hover:bg-gray-100 text-gray-500 hover:text-gray-900'
                                }`}
                            >
                                <ChevronLeft size={18} />
                            </button>
                            <span className="text-sm font-bold text-gray-900">
                                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
                            </span>
                            <button
                                type="button"
                                onClick={handleNextMonth}
                                disabled={isNextMonthDisabled()}
                                className={`p-1 rounded-full transition-colors ${
                                    isNextMonthDisabled()
                                        ? 'text-gray-300 cursor-not-allowed'
                                        : 'hover:bg-gray-100 text-gray-500 hover:text-gray-900'
                                }`}
                            >
                                <ChevronRight size={18} />
                            </button>
                        </div>

                        {/* Grid */}
                        <div className="grid grid-cols-7 gap-1 text-center mb-2">
                            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => (
                                <div key={`${d}-${i}`} className="text-[10px] font-bold text-gray-400 py-1">{d}</div>
                            ))}
                        </div>
                        <div className="grid grid-cols-7 gap-1">
                            {Array.from({ length: firstDayOfMonth(currentDate.getFullYear(), currentDate.getMonth()) }).map((_, i) => (
                                <div key={`empty-${i}`} />
                            ))}
                            {Array.from({ length: daysInMonth(currentDate.getFullYear(), currentDate.getMonth()) }).map((_, i) => {
                                const day = i + 1;
                                const active = isSelected(day);
                                const today = isToday(day);
                                const disabled = isPastDate(day);

                                return (
                                    <button
                                        type="button"
                                        key={day}
                                        onClick={() => !disabled && handleDateSelect(day)}
                                        disabled={disabled}
                                        className={`
                                            text-xs py-2 rounded-lg transition-all
                                            ${disabled
                                                ? 'text-gray-300 cursor-not-allowed bg-gray-50'
                                                : active
                                                    ? 'bg-[#FF0000] text-white shadow-lg shadow-[#FF0000]/20'
                                                    : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900'
                                            }
                                            ${today && !active && !disabled ? 'border border-[#FF0000]/50 text-[#FF0000]' : ''}
                                        `}
                                    >
                                        {day}
                                    </button>
                                );
                            })}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};
