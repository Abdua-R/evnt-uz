import React, { useState, useRef } from 'react';
import { motion } from 'framer-motion';
import { Calendar, Clock, Users, Trophy, ArrowRight, Lock } from 'lucide-react';
import { EventItem } from '../../types';

interface EventCard3DProps {
    event: EventItem;
    onClick: () => void;
    variant?: 'vertical' | 'horizontal';
}

export const EventCard3D: React.FC<EventCard3DProps> = ({ event, onClick, variant = 'vertical' }) => {
    const cardRef = useRef<HTMLDivElement>(null);
    const [rotateX, setRotateX] = useState(0);
    const [rotateY, setRotateY] = useState(0);
    const [isHovered, setIsHovered] = useState(false);

    // Calculate rotation based on mouse position
    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
        if (!cardRef.current) return;

        const rect = cardRef.current.getBoundingClientRect();
        const centerX = rect.left + rect.width / 2;
        const centerY = rect.top + rect.height / 2;

        const elementWidth = rect.width;
        const elementHeight = rect.height;

        const rotateYValue = ((e.clientX - centerX) / (elementWidth / 2)) * (variant === 'horizontal' ? 3 : 15);
        const rotateXValue = -((e.clientY - centerY) / (elementHeight / 2)) * (variant === 'horizontal' ? 3 : 15);

        setRotateX(rotateXValue);
        setRotateY(rotateYValue);
    };

    const handleMouseLeave = () => {
        setRotateX(0);
        setRotateY(0);
        setIsHovered(false);
    };

    const handleMouseEnter = () => {
        setIsHovered(true);
    };

    // Helper functions
    const getDaysLeft = (dateStr: string) => {
        const today = new Date();
        const eventDate = new Date(dateStr);
        const diffTime = eventDate.getTime() - today.getTime();
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        if (diffDays <= 0) return { text: "Today!", isUrgent: true };
        if (diffDays === 1) return { text: "1 day left", isUrgent: true };
        return { text: `${diffDays} days left`, isUrgent: diffDays <= 3 };
    };

    const formatDate = (dateStr: string) => {
        const date = new Date(dateStr);
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    };

    const formatTime = (timeStr: string) => {
        if (!timeStr) return '';
        const [hours, minutes] = timeStr.split(':');
        const hour = parseInt(hours);
        const ampm = hour >= 12 ? 'PM' : 'AM';
        const hour12 = hour % 12 || 12;
        return `${hour12}:${minutes} ${ampm}`;
    };

    // Check if event has prize pool
    const hasPrizePool = event.prizePoolType === 'paid' && event.prizePoolAmount;

    // Format prize pool
    const formatPrizePool = () => {
        if (!hasPrizePool) return null;
        const currency = event.prizePoolCurrency === '$' ? '$' : 'UZS';
        const amount = event.prizePoolAmount || '0';
        if (currency === 'UZS') {
            const numVal = parseInt(amount.replace(/\s/g, '')) || 0;
            const formatted = numVal.toLocaleString('ru-RU').replace(/,/g, ' ');
            return `${formatted} UZS`;
        }
        return `$${amount}`;
    };

    // Check entry type
    const isFreeEntry = !event.entryType || event.entryType === 'free';
    const isOnline = event.location === 'Online';
    const daysLeftInfo = getDaysLeft(event.date);

    // Handle card click - only if not clicking on interactive elements
    const handleCardClick = (e: React.MouseEvent) => {
        const target = e.target as HTMLElement;
        // Check if click was on a button or inside a button
        if (target.closest('button')) {
            return; // Don't trigger card click
        }
        onClick();
    };

    return (
        <motion.div
            ref={cardRef}
            className={`event-card-3d relative cursor-pointer group ${variant === 'horizontal' ? 'w-full' : ''}`}
            style={{
                perspective: '1000px',
                transformStyle: 'preserve-3d',
            }}
            onClick={handleCardClick}
            onMouseMove={handleMouseMove}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
        >
            {/* Background Glows */}
            {isHovered && (
                <>
                    <div className="absolute inset-0 bg-brand-pink/5 rounded-2xl blur-xl" style={{ transform: 'translateZ(-20px)' }} />
                    <div className="absolute -inset-1 bg-gradient-to-r from-brand-pink/20 to-brand-purple/20 rounded-2xl blur-lg opacity-50" style={{ transform: 'translateZ(-10px)' }} />
                </>
            )}

            {/* Main Card with 3D transform */}
            <motion.div
                className={`relative flex ${variant === 'horizontal' ? 'flex-row h-[240px]' : 'flex-col'} rounded-2xl overflow-hidden`}
                style={{
                    background: `rgba(255, 255, 255, 0.01)`,
                    backdropFilter: 'blur(10px)',
                    border: '1px solid rgba(255, 255, 255, 0.05)',
                    transformStyle: 'preserve-3d',
                }}
                animate={{
                    rotateX: rotateX,
                    rotateY: rotateY,
                    scale: isHovered ? 1.01 : 1,
                    borderColor: isHovered ? 'rgba(232, 74, 127, 0.4)' : 'rgba(255, 255, 255, 0.1)',
                }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
            >
                {/* Image Layer */}
                <motion.div
                    className={`relative ${variant === 'horizontal' ? 'w-[380px] min-w-[380px]' : 'aspect-[4/3]'} overflow-hidden`}
                    style={{ transformStyle: 'preserve-3d' }}
                >
                    <motion.img
                        src={event.image}
                        alt={event.title}
                        className="w-full h-full object-cover"
                        animate={{
                            scale: isHovered ? 1.1 : 1,
                        }}
                        transition={{ duration: 0.4 }}
                    />

                    {/* Gradient overlay */}
                    <div
                        className="absolute inset-0 pointer-events-none"
                        style={{
                            background: variant === 'horizontal'
                                ? 'linear-gradient(90deg, transparent 60%, rgba(0,0,0,0.8) 100%)'
                                : 'linear-gradient(180deg, transparent 40%, rgba(0,0,0,0.9) 100%)',
                        }}
                    />

                    {/* Category Badge - Top Left */}
                    <div className="absolute top-3 left-3 z-10 flex flex-col items-start gap-1.5" style={{ transform: 'translateZ(20px)' }}>
                        <span
                            className="px-3 py-1.5 rounded-lg text-[10px] font-bold uppercase tracking-wider"
                            style={{
                                background: 'rgba(232, 74, 127, 0.9)',
                                backdropFilter: 'blur(8px)',
                                color: 'white',
                                boxShadow: '0 4px 12px rgba(232, 74, 127, 0.3)'
                            }}
                        >
                            {event.category}
                        </span>
                        {/* Online Badge - Under category, own width */}
                        {isOnline && (
                            <span className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-green-300 bg-green-500/30 backdrop-blur-md border border-green-500/40 w-auto">
                                Online
                            </span>
                        )}
                        {/* Private Event Badge */}
                        {event.isPublic === false && (
                            <span className="px-3 py-1.5 rounded-lg text-[10px] font-bold text-blue-300 bg-blue-500/30 backdrop-blur-md border border-blue-500/40 w-auto flex items-center gap-1">
                                <Lock size={10} />
                                University Only
                            </span>
                        )}
                    </div>
                </motion.div>

                {/* Content */}
                <motion.div
                    className={`flex flex-col flex-grow ${variant === 'horizontal' ? 'p-5' : 'p-5'} relative`}
                    style={{ transform: 'translateZ(20px)' }}
                >
                    {/* Days Left - Right corner of content */}
                    <div className="absolute top-5 right-5 flex flex-col items-end gap-1.5">
                        {/* Days Left Badge */}
                        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold text-white shadow-lg ${
                            daysLeftInfo.isUrgent ? 'bg-red-500' : 'bg-red-500/80'
                        }`}>
                            {daysLeftInfo.text}
                        </span>
                    </div>

                    {/* Title - Even Bigger */}
                    <h3 className={`font-bold text-white leading-tight group-hover:text-brand-pink transition-colors mb-2 pr-32 ${variant === 'horizontal' ? 'text-3xl line-clamp-1' : 'text-2xl line-clamp-2'}`}>
                        {event.title}
                    </h3>

                    {/* Description - 2 lines max */}
                    <p className={`text-sm text-white/50 line-clamp-2 ${variant === 'horizontal' ? 'max-w-[500px]' : ''}`}>
                        {event.description}
                    </p>

                    {/* Tags */}
                    {variant === 'horizontal' && event.tags && event.tags.length > 0 && (
                        <div className="flex gap-2 mt-3">
                            {event.tags.slice(0, 3).map((tag, i) => (
                                <span key={i} className="text-[10px] px-2 py-1 rounded bg-white/5 text-white/40">
                                    {tag}
                                </span>
                            ))}
                        </div>
                    )}

                    {/* Prize Pool & Entry Type Section */}
                    <div className="flex items-center gap-4 mt-auto mb-3 pt-3 border-t border-white/5">
                        {/* Prize Pool */}
                        <div className="flex items-center gap-1.5">
                            <Trophy size={14} className="text-yellow-500" />
                            {hasPrizePool ? (
                                <span className="text-sm font-bold text-yellow-400">{formatPrizePool()}</span>
                            ) : (
                                <span className="text-xs text-yellow-400/70">No Prize Pool</span>
                            )}
                        </div>

                        {/* Entry Type - Green for free, Pink for paid */}
                        <span className={`text-xs font-medium ${isFreeEntry ? 'text-green-400' : 'text-brand-pink'}`}>
                            {isFreeEntry ? 'Free Entry' : 'Paid Entry'}
                        </span>
                    </div>

                    {/* Bottom Section - Date, Time, Going & Learn More */}
                    <div className="flex items-center justify-between pt-3 border-t border-white/10">
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-white/50">
                            <div className="flex items-center gap-1.5">
                                <Calendar size={14} className="text-brand-pink/70" />
                                <span>{formatDate(event.date)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Clock size={14} className="text-brand-pink/70" />
                                <span>{formatTime(event.startTime)}</span>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <Users size={14} className="text-brand-pink/70" />
                                <span>{event.participants?.toLocaleString() || 0} going</span>
                            </div>
                        </div>

                        {/* Learn More Button */}
                        <button
                            type="button"
                            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-brand-pink/20 text-brand-pink text-xs font-bold hover:bg-brand-pink/30 transition-colors group/btn"
                            onClick={(e) => {
                                e.stopPropagation();
                                onClick();
                            }}
                        >
                            <span>Details</span>
                            <ArrowRight size={12} className="group-hover/btn:translate-x-0.5 transition-transform" />
                        </button>
                    </div>
                </motion.div>
            </motion.div>
        </motion.div>
    );
};
