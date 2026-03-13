import React from 'react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import { StudentAffiliationSection } from '../../UI/StudentAffiliationSection';
import { Loader2 } from 'lucide-react';

interface StudentAffiliationPageProps {
    onNavigate: (page: PageType, data?: any) => void;
}

export const StudentAffiliationPage: React.FC<StudentAffiliationPageProps> = ({ onNavigate }) => {
    const { user, refreshUser } = useAuth();
    const [isLoading, setIsLoading] = React.useState(false);

    const handleAffiliationUpdate = async () => {
        setIsLoading(true);
        try {
            await refreshUser();
        } catch (error) {
            console.error('Failed to refresh user:', error);
        } finally {
            setIsLoading(false);
        }
    };

    if (!user) return null;

    // Only allow regular users
    if (user.user_type !== 'user') {
        onNavigate('profile');
        return null;
    }

    return (
        <div className="min-h-screen pt-5 md:pt-16 pb-12">
            <div className="max-w-[1500px] mx-auto px-6">
                {/* Header */}
                <div className="mb-8">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="w-12 h-px bg-[#FF0000]"></div>
                        <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                            University Verification
                        </span>
                    </div>
                    <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-3">
                        Student <span className="text-[#FF0000]">Affiliation</span>
                    </h1>
                    <p className="text-gray-500 text-base font-medium max-w-xl">
                        Verify your student status to unlock exclusive benefits and events
                    </p>
                </div>

                {/* Content */}
                <div>
                    {/* Render the section inside a white container to match Settings page */}
                    <div className="bg-white rounded-2xl p-6 md:p-8 border border-gray-100 shadow-sm max-w-2xl">
                        <StudentAffiliationSection
                            user={user}
                            onAffiliationSubmit={handleAffiliationUpdate}
                            onAffiliationCancel={handleAffiliationUpdate}
                        />
                    </div>
                </div>

                {isLoading && (
                    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
                        <Loader2 size={48} className="text-[#FF0000] animate-spin" />
                    </div>
                )}
            </div>
        </div>
    );
};
