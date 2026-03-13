import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Monitor,
    Smartphone,
    Tablet,
    Globe,
    MapPin,
    LogOut,
    Loader2,
    AlertTriangle,
} from 'lucide-react';
import { PageType } from '../../../types';
import userService, { DeviceSession } from '../../../services/userService';
import { useToast } from '../../../hooks/useToast';
import { ToastContainer } from '../../UI/Toast';

interface DevicesPageProps {
    onNavigate: (page: PageType, data?: any) => void;
}

const getDeviceIcon = (type: string) => {
    switch (type) {
        case 'mobile': return Smartphone;
        case 'tablet': return Tablet;
        default: return Monitor;
    }
};

const formatRelativeTime = (dateStr: string): string => {
    // Parse date - if no timezone info, treat as UTC (backend sends UTC)
    let dateString = dateStr;
    if (!dateString.endsWith('Z') && !dateString.includes('+')) {
        dateString = dateString + 'Z';
    }

    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();

    // If negative (future date), might be clock skew - treat as "just now"
    if (diffMs < 0) return '1m';

    const diffSeconds = Math.floor(diffMs / 1000);
    const diffMins = Math.floor(diffSeconds / 60);
    const diffHours = Math.floor(diffSeconds / 3600);
    const diffDays = Math.floor(diffSeconds / 86400);

    // Less than 1 minute
    if (diffMins < 1) return '1m';
    // Less than 1 hour (show minutes)
    if (diffMins < 60) return `${diffMins}m`;
    // Less than 1 day (show hours)
    if (diffHours < 24) return `${diffHours}h`;
    // Less than 1 week (show days)
    if (diffDays < 7) return `${diffDays}d`;

    // 1 week or more - show date in format "25 Jan" or "17 Feb 2025"
    const currentYear = now.getFullYear();
    const dateYear = date.getFullYear();

    if (currentYear === dateYear) {
        // Same year - show "25 Jan"
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    } else {
        // Different year - show "25 Jan 2024"
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    }
};

export const DevicesPage: React.FC<DevicesPageProps> = ({ onNavigate }) => {
    const { toasts, success, error, removeToast } = useToast();
    const [sessions, setSessions] = useState<DeviceSession[]>([]);
    const [loading, setLoading] = useState(true);
    const [revokingId, setRevokingId] = useState<string | null>(null);
    const [revokingAll, setRevokingAll] = useState(false);
    const [showRevokeAllConfirm, setShowRevokeAllConfirm] = useState(false);

    useEffect(() => {
        fetchSessions();
    }, []);

    useEffect(() => {
        if (showRevokeAllConfirm) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = '';
        }
        return () => { document.body.style.overflow = ''; };
    }, [showRevokeAllConfirm]);

    const fetchSessions = async () => {
        try {
            setLoading(true);
            const data = await userService.getSessions();
            setSessions(data);
        } catch (err: any) {
            console.error('Failed to load sessions:', err);
            error('Failed to load devices');
        } finally {
            setLoading(false);
        }
    };

    const handleRevoke = async (sessionId: string) => {
        setRevokingId(sessionId);
        try {
            await userService.revokeSession(sessionId);
            setSessions(prev => prev.filter(s => s.id !== sessionId));
            success('Device logged out successfully');
        } catch (err: any) {
            error(err.message || 'Failed to revoke session');
        } finally {
            setRevokingId(null);
        }
    };

    const handleRevokeAll = async () => {
        setShowRevokeAllConfirm(false);
        setRevokingAll(true);
        try {
            await userService.revokeAllOtherSessions();
            setSessions(prev => prev.filter(s => s.is_current));
            success('All other devices logged out');
        } catch (err: any) {
            error(err.message || 'Failed to revoke sessions');
        } finally {
            setRevokingAll(false);
        }
    };

    const currentSession = sessions.find(s => s.is_current);
    const otherSessions = sessions.filter(s => !s.is_current);

    return (
        <div className="min-h-screen pt-5 md:pt-16 pb-12">
            <ToastContainer toasts={toasts} onClose={removeToast} />
            <div className="max-w-[1500px] mx-auto px-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-px bg-[#FF0000]"></div>
                        <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                            Security
                        </span>
                    </div>
                    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-3">
                        <div>
                            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                                Devices
                            </h1>
                            <p className="text-gray-500 text-sm md:text-base font-medium max-w-xl">
                                Manage your logged-in devices and active sessions
                            </p>
                        </div>
                        {otherSessions.length > 0 && (
                            <button
                                onClick={() => setShowRevokeAllConfirm(true)}
                                disabled={revokingAll}
                                className="glow-button relative px-6 py-3 rounded-lg font-semibold text-sm uppercase tracking-wider transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed overflow-hidden inline-flex items-center justify-center gap-2 bg-transparent text-[#FF0000] border border-[#FF0000] hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)] active:shadow-none whitespace-nowrap"
                            >
                                {revokingAll ? (
                                    <Loader2 size={16} className="animate-spin" />
                                ) : (
                                    <LogOut size={16} />
                                )}
                                <span className="hidden md:inline">Log Out All Other Devices</span>
                                <span className="md:hidden">Log Out All</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* Loading State */}
                {loading ? (
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <div className="w-16 h-16 mx-auto mb-4 border-4 border-[#FF0000]/30 border-t-[#FF0000] rounded-full animate-spin"></div>
                            <p className="text-gray-500">Loading your devices...</p>
                        </div>
                    </div>
                ) : sessions.length === 0 ? (
                    <div className="bg-white rounded-2xl p-8 md:p-12 border border-gray-100 text-center">
                        <div className="w-16 h-16 md:w-20 md:h-20 mx-auto mb-4 md:mb-6 rounded-full bg-gray-50 flex items-center justify-center">
                            <Monitor size={32} className="text-gray-300 md:hidden" />
                            <Monitor size={40} className="text-gray-300 hidden md:block" />
                        </div>
                        <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">No Active Sessions</h3>
                        <p className="text-gray-500 max-w-md mx-auto text-xs md:text-base">
                            No active device sessions found. Sessions will appear here after you log in.
                        </p>
                    </div>
                ) : (
                    <div className="space-y-6">
                        {/* Current Device */}
                        {currentSession && (
                            <div>
                                <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">Current Device</h2>
                                <SessionCard session={currentSession} isCurrent />
                            </div>
                        )}

                        {/* Other Devices */}
                        {otherSessions.length > 0 && (
                            <div>
                                <h2 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-3">
                                    Other Devices ({otherSessions.length})
                                </h2>
                                <div className="space-y-3">
                                    <AnimatePresence mode="popLayout">
                                        {otherSessions.map((session, index) => (
                                            <motion.div
                                                key={session.id}
                                                layout
                                                initial={{ opacity: 0 }}
                                                animate={{ opacity: 1 }}
                                                exit={{ opacity: 0, scale: 0.95 }}
                                                transition={{ delay: index * 0.05 }}
                                            >
                                                <SessionCard
                                                    session={session}
                                                    onRevoke={() => handleRevoke(session.id)}
                                                    isRevoking={revokingId === session.id}
                                                />
                                            </motion.div>
                                        ))}
                                    </AnimatePresence>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Revoke All Confirmation Modal */}
            <AnimatePresence>
                {showRevokeAllConfirm && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 px-4">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.95 }}
                            className="bg-white rounded-2xl p-6 max-w-md w-full shadow-xl"
                        >
                            <div className="flex items-center gap-3 mb-4">
                                <div className="p-2 rounded-full bg-red-50">
                                    <AlertTriangle size={24} className="text-[#FF0000]" />
                                </div>
                                <h3 className="text-lg font-bold text-gray-900">Log Out All Other Devices?</h3>
                            </div>
                            <p className="text-gray-600 text-sm mb-6">
                                This will log you out from all other devices. Only your current session will remain active.
                                Other devices will need to log in again.
                            </p>
                            <div className="flex gap-3 justify-end">
                                <button
                                    onClick={() => setShowRevokeAllConfirm(false)}
                                    className="px-5 py-2.5 rounded-xl text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleRevokeAll}
                                    className="px-5 py-2.5 rounded-xl text-sm font-medium text-white bg-[#FF0000] hover:bg-[#CC0000] transition-colors shadow-lg shadow-red-500/20 flex items-center gap-2"
                                >
                                    <LogOut size={16} />
                                    Log Out All
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Glow button animation */}
            <style>{`
                .glow-button::before {
                    content: '';
                    display: block;
                    width: 0px;
                    height: 86%;
                    position: absolute;
                    top: 7%;
                    left: 0%;
                    opacity: 0;
                    background: #fff;
                    box-shadow: 0 0 50px 30px #fff;
                    transform: skewX(-20deg);
                }
                .glow-button:hover::before {
                    animation: buttonShine 0.5s linear;
                }
                @keyframes buttonShine {
                    from { opacity: 0; left: 0%; }
                    50% { opacity: 1; }
                    to { opacity: 0; left: 100%; }
                }
            `}</style>
        </div>
    );
};


// ─── Session Card Component ───

interface SessionCardProps {
    session: DeviceSession;
    isCurrent?: boolean;
    onRevoke?: () => void;
    isRevoking?: boolean;
}

const SessionCard: React.FC<SessionCardProps> = ({ session, isCurrent, onRevoke, isRevoking }) => {
    const DeviceIcon = getDeviceIcon(session.device_type);

    return (
        <div className={`flex items-center gap-4 p-4 md:p-5 bg-white border rounded-2xl shadow-sm transition-all ${isCurrent
            ? 'border-green-200 bg-green-50/30'
            : 'border-gray-100 hover:shadow-md'
            }`}>
            {/* Device Icon */}
            <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 ${isCurrent
                ? 'bg-green-100 text-green-600'
                : 'bg-gray-100 text-gray-500'
                }`}>
                <DeviceIcon size={24} />
            </div>

            {/* Device Info */}
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                    <h3 className="font-semibold text-gray-900 truncate">
                        {session.device_name}
                    </h3>
                    {isCurrent && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-green-100 text-green-700 border border-green-200 whitespace-nowrap">
                            This Device
                        </span>
                    )}
                </div>
                <div className="flex items-center gap-1.5 text-sm text-gray-500">
                    <Globe size={13} className="flex-shrink-0" />
                    <span className="truncate">{session.browser} · {session.os}</span>
                </div>
                <div className="flex items-center gap-1.5 text-xs text-gray-400 mt-0.5">
                    {session.location ? (
                        <>
                            <MapPin size={12} className="flex-shrink-0" />
                            <span>{session.location}</span>
                            <span className="text-gray-300">·</span>
                        </>
                    ) : null}
                    <span>{session.ip_address || 'Unknown IP'}</span>
                    {!isCurrent && (
                        <>
                            <span className="text-gray-300">·</span>
                            <span>{formatRelativeTime(session.last_active)}</span>
                        </>
                    )}
                </div>
            </div>

            {/* Revoke Button (not for current session) */}
            {!isCurrent && onRevoke && (
                <button
                    onClick={onRevoke}
                    disabled={isRevoking}
                    className="flex items-center gap-2 px-3 py-2 md:px-4 md:py-2 rounded-xl text-sm font-medium text-gray-600 bg-gray-100 border border-gray-200 hover:bg-red-50 hover:text-[#FF0000] hover:border-red-200 transition-all disabled:opacity-50 flex-shrink-0"
                >
                    {isRevoking ? (
                        <Loader2 size={16} className="animate-spin" />
                    ) : (
                        <LogOut size={16} />
                    )}
                    <span className="hidden md:inline">Log Out</span>
                </button>
            )}
        </div>
    );
};
