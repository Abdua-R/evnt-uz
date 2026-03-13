import React, { useState, useEffect } from 'react';
import { Bell, ArrowLeft, Loader2 } from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import userService from '../../../services/userService';

interface NotificationPreferencesPageProps {
    onNavigate: (page: PageType, data?: any) => void;
}

export const NotificationPreferencesPage: React.FC<NotificationPreferencesPageProps> = ({ onNavigate }) => {
    const { user } = useAuth();
    const [notificationPrefs, setNotificationPrefs] = useState<any>(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        userService.getNotificationPreferences()
            .then(prefs => setNotificationPrefs(prefs))
            .catch(err => console.error('Failed to load notification preferences:', err))
            .finally(() => setIsLoading(false));
    }, []);

    const handleNotificationPrefChange = async (key: string, value: boolean) => {
        const updated = { ...notificationPrefs, [key]: value };
        setNotificationPrefs(updated);
        try {
            await userService.updateNotificationPreferences({ [key]: value });
        } catch (err) {
            console.error('Failed to update notification preference:', err);
        }
    };

    if (isLoading) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <Loader2 size={48} className="text-[#FF0000] animate-spin" />
            </div>
        );
    }

    return (
        <div className="min-h-screen pt-5 md:pt-16 pb-12">
            <div className="max-w-[1500px] mx-auto px-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-px bg-[#FF0000]"></div>
                        <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                            Your Preferences
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                        Notification <span className="text-[#FF0000]">Settings</span>
                    </h1>
                    <p className="text-gray-500 text-base font-medium max-w-xl">
                        Manage how and when you want to be notified
                    </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Event Emails */}
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-red-50 text-[#FF0000]">
                                <Bell size={20} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Event Emails</h3>
                        </div>
                        <div className="space-y-1">
                            {[
                                { key: 'email_event_registration', label: 'Registration confirmation', desc: 'Receive emails when you register for an event' },
                                { key: 'email_event_reminder', label: 'Event reminders', desc: 'Get reminded 24h & 1h before events start' },
                                { key: 'email_event_update', label: 'Event updates', desc: 'Important updates from organizers' },
                                { key: 'email_event_cancelled', label: 'Event cancellations', desc: 'Immediate notification if an event is cancelled' },
                                { key: 'email_spot_opened', label: 'Spot openings', desc: 'When a spot opens up for waitlisted events' },
                            ].map(({ key, label, desc }) => (
                                <label key={key} className="flex items-center justify-between p-3 -mx-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors group">
                                    <div className="pr-4">
                                        <span className="block font-medium text-gray-900 text-sm mb-0.5 group-hover:text-[#FF0000] transition-colors">{label}</span>
                                        <span className="block text-xs text-gray-500">{desc}</span>
                                    </div>
                                    <div className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={notificationPrefs?.[key] || false}
                                            onChange={(e) => handleNotificationPrefChange(key, e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF0000]"></div>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Social */}
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-red-50 text-[#FF0000]">
                                <Bell size={20} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Connection Emails</h3>
                        </div>
                        <div className="space-y-1">
                            {[
                                { key: 'email_connection_request', label: 'Connection requests', desc: 'When someone sends you a connection request' },
                                { key: 'email_connection_accepted', label: 'Connection accepted', desc: 'When your request is accepted' },
                            ].map(({ key, label, desc }) => (
                                <label key={key} className="flex items-center justify-between p-3 -mx-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors group">
                                    <div className="pr-4">
                                        <span className="block font-medium text-gray-900 text-sm mb-0.5 group-hover:text-[#FF0000] transition-colors">{label}</span>
                                        <span className="block text-xs text-gray-500">{desc}</span>
                                    </div>
                                    <div className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={notificationPrefs?.[key] || false}
                                            onChange={(e) => handleNotificationPrefChange(key, e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF0000]"></div>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* In-App */}
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-red-50 text-[#FF0000]">
                                <Bell size={20} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">In-App Notifications</h3>
                        </div>
                        <div className="space-y-1">
                            {[
                                { key: 'inapp_event_registration', label: 'Registration confirmation', desc: 'In-app alert for registrations' },
                                { key: 'inapp_event_reminder', label: 'Event reminders', desc: 'In-app reminders before events' },
                                { key: 'inapp_connection_request', label: 'Connection requests', desc: 'In-app alert for new connections' },
                            ].map(({ key, label, desc }) => (
                                <label key={key} className="flex items-center justify-between p-3 -mx-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors group">
                                    <div className="pr-4">
                                        <span className="block font-medium text-gray-900 text-sm mb-0.5 group-hover:text-[#FF0000] transition-colors">{label}</span>
                                        <span className="block text-xs text-gray-500">{desc}</span>
                                    </div>
                                    <div className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={notificationPrefs?.[key] || false}
                                            onChange={(e) => handleNotificationPrefChange(key, e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF0000]"></div>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>

                    {/* Marketing */}
                    <div className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm">
                        <div className="flex items-center gap-3 mb-6">
                            <div className="p-2.5 rounded-xl bg-red-50 text-[#FF0000]">
                                <Bell size={20} />
                            </div>
                            <h3 className="text-lg font-bold text-gray-900">Marketing</h3>
                        </div>
                        <div className="space-y-1">
                            {[
                                { key: 'email_newsletter', label: 'Weekly newsletter', desc: 'Best events and updates of the week' },
                                { key: 'email_recommendations', label: 'Event recommendations', desc: 'Personalized event suggestions' },
                            ].map(({ key, label, desc }) => (
                                <label key={key} className="flex items-center justify-between p-3 -mx-3 rounded-xl hover:bg-gray-50 cursor-pointer transition-colors group">
                                    <div className="pr-4">
                                        <span className="block font-medium text-gray-900 text-sm mb-0.5 group-hover:text-[#FF0000] transition-colors">{label}</span>
                                        <span className="block text-xs text-gray-500">{desc}</span>
                                    </div>
                                    <div className="relative inline-flex items-center cursor-pointer shrink-0">
                                        <input
                                            type="checkbox"
                                            checked={notificationPrefs?.[key] || false}
                                            onChange={(e) => handleNotificationPrefChange(key, e.target.checked)}
                                            className="sr-only peer"
                                        />
                                        <div className="w-9 h-5 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#FF0000]"></div>
                                    </div>
                                </label>
                            ))}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};
