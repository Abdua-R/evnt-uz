import React from 'react';
import {
    Eye,
    Heart,
    MessageCircle,
    Users,
} from 'lucide-react';
import { EventItem } from '../../../types';

interface EventCardProps {
    event: EventItem;
    onClick: () => void;
    status: {
        value: string;
        label: string;
        isLive?: boolean;
    } | string;
}

export const EventCard: React.FC<EventCardProps> = ({ event, onClick, status }) => {
    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase();
    };

    const formatNumber = (num: number): string => {
        if (num >= 1000) {
            return (num / 1000).toFixed(1) + 'k';
        }
        return num.toString();
    };

    // Determine if entry is free or paid based on entryType field
    const isFreeEntry = !event.entryType || event.entryType === 'free';

    // Check if prize pool exists and has value
    const hasPrizePool = event.prizePoolType === 'paid' && event.prizePoolAmount && parseFloat(event.prizePoolAmount) > 0;
    const formatPrizePool = (amount: string, currency: string) => {
        const num = parseFloat(amount);
        if (currency === 'sum') {
            return `${num.toLocaleString('ru-RU').replace(/,/g, ' ')} sum`;
        }
        return `$${num.toLocaleString('en-US')}`;
    };
    const prizePoolDisplay = hasPrizePool
        ? formatPrizePool(event.prizePoolAmount!, event.prizePoolCurrency || 'usd')
        : null;

    // Get event type (online/offline)
    const isOnline = event.location === 'Online';
    const eventType = isOnline ? 'ONLINE' : 'OFFLINE';

    // Normalize status string or object
    const statusValue = typeof status === 'string' ? status : status.value;

    const isPrivate = event.isPublic === false;

    return (
        <div
            onClick={onClick}
            className="group relative w-full bg-white rounded-2xl overflow-hidden transition-all duration-300 cursor-pointer shadow-[0_2px_15px_rgba(0,0,0,0.08),inset_0_0_0_1px_rgba(0,0,0,0.08)] hover:shadow-[0_8px_30px_rgba(0,0,0,0.12),inset_0_0_0_2px_#FF0000] flex flex-col md:flex-row min-w-0"
        >
            {/* Private University Strip - vertical bar (desktop: left, mobile: top) */}
            {isPrivate && (
                <div className="order-first flex md:hidden w-full h-5 bg-[#FF0000] flex-shrink-0 items-center justify-center">
                    <span className="text-[9px] font-bold uppercase tracking-[0.3em] text-white">
                        University Only
                    </span>
                </div>
            )}
            {isPrivate && (
                <div className="order-first hidden md:flex w-7 bg-[#FF0000] flex-shrink-0 items-center justify-center">
                    <span className="text-[9px] font-bold uppercase tracking-[0.2em] text-white whitespace-nowrap" style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}>
                        University Only
                    </span>
                </div>
            )}

            {/* Content Section - Left on Desktop, Bottom on Mobile */}
            <div className="order-2 md:order-1 flex-1 p-4 md:p-5 flex flex-col min-w-0 max-w-full overflow-hidden">

                {/* Top row: Date | Status + Category */}
                <div className="flex items-center justify-between mb-3 min-w-0 gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-shrink overflow-hidden">
                        <span className="font-mono text-xs font-bold text-black whitespace-nowrap">{formatDate(event.date)}</span>
                        <span className="text-gray-300">|</span>
                        <span className="font-mono text-xs font-bold text-black whitespace-nowrap">{eventType}</span>
                    </div>
                    <span className="px-2 py-1 border border-gray-300 text-[10px] font-bold uppercase tracking-wider rounded-md text-gray-700 whitespace-nowrap flex-shrink-0">
                        {event.category}
                    </span>
                </div>

                {/* Title - single line with ellipsis */}
                <h3 className="block w-full text-base md:text-xl font-black text-black leading-tight uppercase tracking-tight truncate group-hover:text-[#FF0000] transition-colors duration-300">
                    {event.title}
                </h3>

                {/* Description - max 2 lines */}
                {event.description && (
                    <p className="text-gray-500 text-xs md:text-sm mt-2 line-clamp-2 leading-relaxed">
                        {event.description}
                    </p>
                )}

                {/* Tags - hide on very narrow screens */}
                {event.tags && event.tags.length > 0 && (
                    <div className="hidden sm:flex flex-wrap gap-1.5 mt-2 min-w-0 overflow-hidden">
                        {event.tags.slice(0, 3).map((tag, i) => (
                            <span
                                key={i}
                                className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-medium rounded whitespace-nowrap"
                            >
                                #{tag}
                            </span>
                        ))}
                        {event.tags.length > 3 && (
                            <span className="px-2 py-0.5 text-gray-400 text-[10px] font-medium whitespace-nowrap">
                                +{event.tags.length - 3}
                            </span>
                        )}
                    </div>
                )}

                {/* Bottom row: Stats on left, Entry Type + Prize Pool on right */}
                <div className="flex items-center justify-between mt-auto pt-3 border-t border-gray-100 gap-2 min-w-0">
                    {/* Stats with icons - hide some on narrow screens */}
                    <div className="flex items-center gap-1.5 md:gap-2 text-gray-400 font-mono text-xs min-w-0 flex-shrink overflow-hidden">
                        <div className="flex items-center gap-1">
                            <Eye size={14} className="flex-shrink-0" />
                            <span className="font-bold">{formatNumber(event.views || 0)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Heart size={14} className="flex-shrink-0" />
                            <span className="font-bold">{formatNumber(event.likes || 0)}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <MessageCircle size={14} className="flex-shrink-0" />
                            <span className="font-bold">{event.comments || 0}</span>
                        </div>
                        <div className="flex items-center gap-1">
                            <Users size={14} className="flex-shrink-0" />
                            <span className="font-bold">{formatNumber(event.participants || 0)}</span>
                        </div>
                    </div>

                    {/* Prize Pool + Entry Type on right */}
                    <div className="flex items-center gap-2 flex-shrink-0">
                        {prizePoolDisplay && (
                            <div className="hidden sm:flex flex-col items-end">
                                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-wider">Prize</span>
                                <span className="font-bold text-sm text-[#FF0000] whitespace-nowrap">{prizePoolDisplay}</span>
                            </div>
                        )}
                        <div className="flex flex-col items-end">
                            <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-wider">Entry</span>
                            <span className="font-bold text-sm text-black uppercase">{isFreeEntry ? 'FREE' : 'PAID'}</span>
                        </div>
                    </div>
                </div>
            </div>

            {/* Image Section - Right on Desktop, Top on Mobile */}
            <div className="order-1 md:order-2 relative w-full md:w-[180px] lg:w-[200px] h-40 md:h-auto md:self-stretch flex-shrink-0 overflow-hidden">
                <img
                    src={event.image || "https://images.unsplash.com/photo-1504384308090-c894fdcc538d?q=80&w=1000&auto=format&fit=crop"}
                    alt={event.title}
                    className={`absolute inset-0 w-full h-full object-cover transition-transform duration-500 group-hover:scale-105 ${statusValue === 'Completed' ? 'grayscale' : ''}`}
                />

                {/* Ended overlay */}
                {statusValue === 'Completed' && (
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                        <span className="px-4 py-1.5 bg-black/60 backdrop-blur-sm rounded-full text-[11px] font-bold uppercase tracking-wider text-white">
                            Ended
                        </span>
                    </div>
                )}

                {/* Ongoing badge */}
                {statusValue === 'Open' && (
                    <div className="absolute top-4 left-4 md:top-4 md:left-auto md:right-4 flex items-center gap-2 px-3 py-1.5 bg-white/95 backdrop-blur-sm rounded-full">
                        <span className="relative flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF0000] opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#FF0000]"></span>
                        </span>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-black">Ongoing</span>
                    </div>
                )}
            </div>
        </div>
    );
};
