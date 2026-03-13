import React from 'react';
import { FileText, ArrowLeft } from 'lucide-react';
import { PageType } from '../../../types';

interface TermsOfServiceProps {
    onNavigate: (page: PageType, data?: any) => void;
}

export const TermsOfService: React.FC<TermsOfServiceProps> = ({ onNavigate }) => {
    return (
        <div className="min-h-screen bg-white pt-2.5 md:pt-16 pb-12">
            <div className="max-w-[1500px] mx-auto px-6">


                <div className="space-y-8">
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <FileText className="text-gray-700" />
                        Terms & Conditions
                    </h1>

                    <div className="prose max-w-none text-gray-600 space-y-6">
                        <p>Last updated: February 2026</p>

                        <section>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">1. Introduction</h2>
                            <p>Welcome to Event App. By accessing our website and using our services, you agree to be bound by these Terms and Conditions.</p>
                        </section>

                        <section>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">2. User Accounts</h2>
                            <p>To access certain features, you must create an account. You agree to provide accurate information and keep your password secure.</p>
                        </section>

                        <section>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">3. Event Usage</h2>
                            <p>Users participating in events must adhere to the community guidelines and code of conduct.</p>
                        </section>

                        <section>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">4. Privacy</h2>
                            <p>Your privacy is important to us. Please review our Privacy Policy to understand how we collect and use your information.</p>
                        </section>

                        <section>
                            <h2 className="text-xl font-semibold text-gray-900 mb-2">5. Termination</h2>
                            <p>We reserve the right to terminate or suspend access to our service immediately, without prior notice or liability, for any reason whatsoever.</p>
                        </section>
                    </div>
                </div>
            </div>
        </div>
    );
};
