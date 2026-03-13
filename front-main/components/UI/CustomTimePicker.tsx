import React, { useState, useRef, useEffect } from 'react';
import { Clock, ChevronUp, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface CustomTimePickerProps {
    value: string;
    onChange: (time: string) => void;
    placeholder?: string;
    selectedDate?: string; // YYYY-MM-DD format - to check if today
    serverDate?: string; // Server date YYYY-MM-DD
    serverTime?: string; // Server time HH:MM
}

export const CustomTimePicker: React.FC<CustomTimePickerProps> = ({
    value,
    onChange,
    placeholder = "Select time",
    selectedDate,
    serverDate,
    serverTime
}) => {
    // Check if the selected date is today (using server date if available)
    const isSelectedDateToday = () => {
        if (!selectedDate) return false;
        const today = serverDate || new Date().toISOString().split('T')[0];
        return selectedDate === today;
    };

    // Get current server time as minutes from midnight
    const getServerTimeMinutes = () => {
        if (serverTime) {
            const [h, m] = serverTime.split(':').map(Number);
            return h * 60 + m;
        }
        const now = new Date();
        return now.getHours() * 60 + now.getMinutes();
    };

    // Check if a time is in the past (only matters if selected date is today)
    const isTimePast = (timeStr: string) => {
        if (!isSelectedDateToday()) return false;
        const [h, m] = timeStr.split(':').map(Number);
        const timeMinutes = h * 60 + m;
        return timeMinutes <= getServerTimeMinutes();
    };
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef<HTMLDivElement>(null);

    // Parse current value or default to 12:00
    const parseTime = (timeStr: string) => {
        if (!timeStr) return { hours: 12, minutes: 0 };
        const [h, m] = timeStr.split(':').map(Number);
        return { hours: h || 12, minutes: m || 0 };
    };

    const { hours, minutes } = parseTime(value);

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

    const updateTime = (newHours: number, newMinutes: number) => {
        const h = newHours.toString().padStart(2, '0');
        const m = newMinutes.toString().padStart(2, '0');
        const newTime = `${h}:${m}`;
        // Only allow if not in the past (when today is selected)
        if (!isTimePast(newTime)) {
            onChange(newTime);
        }
    };

    const incrementHours = () => {
        const newHours = hours >= 23 ? 0 : hours + 1;
        updateTime(newHours, minutes);
    };

    const decrementHours = () => {
        const newHours = hours <= 0 ? 23 : hours - 1;
        updateTime(newHours, minutes);
    };

    const incrementMinutes = () => {
        const newMinutes = minutes >= 55 ? 0 : minutes + 5;
        const newHours = minutes >= 55 ? (hours >= 23 ? 0 : hours + 1) : hours;
        updateTime(newHours, newMinutes);
    };

    const decrementMinutes = () => {
        const newMinutes = minutes <= 0 ? 55 : minutes - 5;
        const newHours = minutes <= 0 ? (hours <= 0 ? 23 : hours - 1) : hours;
        updateTime(newHours, newMinutes);
    };

    const formatDisplayTime = (timeStr: string) => {
        if (!timeStr) return placeholder;
        const { hours: h, minutes: m } = parseTime(timeStr);
        return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
    };

    // Quick select times
    const quickTimes = [
        '09:00', '10:00', '11:00', '12:00',
        '13:00', '14:00', '15:00', '16:00',
        '17:00', '18:00', '19:00', '20:00'
    ];

    return (
        <div className="relative" ref={containerRef}>
            {/* Input Trigger */}
            <div
                onClick={() => setIsOpen(!isOpen)}
                className={`bg-white border rounded-xl px-3 md:px-4 py-2 md:py-3 flex items-center cursor-pointer hover:bg-gray-50 transition-colors ${isOpen ? 'border-[#FF0000] ring-2 ring-[#FF0000]/10' : 'border-gray-200'}`}
            >
                <Clock size={14} className={`mr-2 md:mr-3 md:w-4 md:h-4 ${value ? 'text-[#FF0000]' : 'text-gray-400'}`} />
                <span className={`text-xs md:text-sm ${value ? 'text-gray-900' : 'text-gray-400'}`}>
                    {formatDisplayTime(value)}
                </span>
            </div>

            {/* Time Picker Dropdown */}
            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 10, scale: 0.95 }}
                        animate={{ opacity: 1, y: 0, scale: 1 }}
                        exit={{ opacity: 0, y: 10, scale: 0.95 }}
                        className="absolute left-0 top-full mt-2 w-72 bg-white border border-gray-200 rounded-2xl shadow-xl p-4 z-50"
                    >
                        {/* Time Spinner */}
                        <div className="flex items-center justify-center gap-4 mb-4">
                            {/* Hours */}
                            <div className="flex flex-col items-center">
                                <button
                                    type="button"
                                    onClick={incrementHours}
                                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-900 transition-colors"
                                >
                                    <ChevronUp size={20} />
                                </button>
                                <div className="text-3xl font-bold text-gray-900 w-16 text-center py-2">
                                    {hours.toString().padStart(2, '0')}
                                </div>
                                <button
                                    type="button"
                                    onClick={decrementHours}
                                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-900 transition-colors"
                                >
                                    <ChevronDown size={20} />
                                </button>
                                <span className="text-xs text-gray-400 mt-1">Hours</span>
                            </div>

                            <div className="text-3xl font-bold text-gray-300">:</div>

                            {/* Minutes */}
                            <div className="flex flex-col items-center">
                                <button
                                    type="button"
                                    onClick={incrementMinutes}
                                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-900 transition-colors"
                                >
                                    <ChevronUp size={20} />
                                </button>
                                <div className="text-3xl font-bold text-gray-900 w-16 text-center py-2">
                                    {minutes.toString().padStart(2, '0')}
                                </div>
                                <button
                                    type="button"
                                    onClick={decrementMinutes}
                                    className="p-2 hover:bg-gray-100 rounded-lg text-gray-500 hover:text-gray-900 transition-colors"
                                >
                                    <ChevronDown size={20} />
                                </button>
                                <span className="text-xs text-gray-400 mt-1">Minutes</span>
                            </div>
                        </div>

                        {/* Warning if today is selected */}
                        {isSelectedDateToday() && (
                            <div className="text-xs text-amber-600 bg-amber-50 rounded-lg p-2 mb-3 text-center">
                                Past times are disabled (current: {serverTime || new Date().toTimeString().slice(0, 5)})
                            </div>
                        )}

                        {/* Divider */}
                        <div className="border-t border-gray-200 my-3"></div>

                        {/* Quick Select */}
                        <div className="grid grid-cols-4 gap-2">
                            {quickTimes.map((time) => {
                                const isPast = isTimePast(time);
                                return (
                                    <button
                                        type="button"
                                        key={time}
                                        onClick={() => {
                                            if (!isPast) {
                                                onChange(time);
                                                setIsOpen(false);
                                            }
                                        }}
                                        disabled={isPast}
                                        className={`text-xs py-2 rounded-lg transition-all ${
                                            isPast
                                                ? 'text-gray-300 cursor-not-allowed bg-gray-50'
                                                : value === time
                                                    ? 'bg-[#FF0000] text-white'
                                                    : 'text-gray-600 hover:bg-gray-100 hover:text-gray-900'
                                        }`}
                                    >
                                        {time}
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
