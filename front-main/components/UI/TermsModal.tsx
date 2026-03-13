import React, { useState, useEffect } from 'react';
import { X, FileText, Shield, ChevronDown } from 'lucide-react';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialTab?: 'terms' | 'privacy';
  userType?: 'user' | 'host' | 'student' | 'unihost' | 'professor' | 'recruiter';
}

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onClose,
  initialTab = 'terms',
  userType = 'user'
}) => {
  const [activeTab, setActiveTab] = useState<'terms' | 'privacy'>(initialTab);

  // Sync activeTab with initialTab when modal opens
  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const getUserTypeLabel = () => {
    switch (userType) {
      case 'host': return 'Event Host';
      case 'student': return 'Student';
      case 'unihost': return 'University Host';
      default: return 'User';
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="relative w-full max-w-2xl max-h-[85vh] bg-white border border-gray-200 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-gray-100">
          <div className="flex items-center gap-3">
            {activeTab === 'terms' ? (
              <FileText size={24} className="text-[#FF0000]" />
            ) : (
              <Shield size={24} className="text-[#FF0000]" />
            )}
            <h2 className="text-xl font-bold text-gray-900">
              {activeTab === 'terms' ? 'Terms of Use' : 'Privacy Policy'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg hover:bg-gray-100 transition-colors"
          >
            <X size={20} className="text-gray-400" />
          </button>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-gray-100">
          <button
            onClick={() => setActiveTab('terms')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'terms'
                ? 'text-[#FF0000] border-b-2 border-[#FF0000] bg-red-50'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <FileText size={16} className="inline mr-2" />
            Terms of Use
          </button>
          <button
            onClick={() => setActiveTab('privacy')}
            className={`flex-1 px-4 py-3 text-sm font-medium transition-colors ${
              activeTab === 'privacy'
                ? 'text-[#FF0000] border-b-2 border-[#FF0000] bg-red-50'
                : 'text-gray-400 hover:text-gray-600'
            }`}
          >
            <Shield size={16} className="inline mr-2" />
            Privacy Policy
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
          {activeTab === 'terms' ? (
            <TermsContent userType={userType} />
          ) : (
            <PrivacyContent />
          )}
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-gray-100 bg-gray-50 rounded-b-2xl">
          <p className="text-xs text-gray-400 text-center">
            Last updated: January 2026
          </p>
        </div>
      </div>

      <style>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 6px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(0,0,0,0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(0,0,0,0.15);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(0,0,0,0.25);
        }
      `}</style>
    </div>
  );
};

// Terms of Use Content
const TermsContent: React.FC<{ userType: string }> = ({ userType }) => {
  return (
    <div className="prose prose-sm max-w-none">
      <h3 className="text-lg font-bold text-gray-900 mb-4">EvntHub Terms of Use</h3>

      <p className="text-gray-600 mb-4">
        Welcome to EvntHub. By creating an account and using our platform, you agree to be bound by these Terms of Use.
      </p>

      <Section title="1. Acceptance of Terms">
        <p>
          By accessing or using the EvntHub platform ("Service"), you agree to be bound by these Terms of Use ("Terms").
          If you do not agree to these Terms, you may not access or use the Service.
        </p>
      </Section>

      <Section title="2. Account Registration">
        <p>To use certain features of the Service, you must register for an account. You agree to:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li>Provide accurate, current, and complete information during registration</li>
          <li>Maintain and promptly update your account information</li>
          <li>Maintain the security of your password and account</li>
          <li>Accept responsibility for all activities under your account</li>
          <li>Notify us immediately of any unauthorized use of your account</li>
        </ul>
      </Section>

      <Section title="3. User Conduct">
        <p>You agree not to:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li>Use the Service for any illegal purpose or in violation of laws of the Republic of Uzbekistan</li>
          <li>Harass, abuse, or harm other users</li>
          <li>Post false, misleading, or fraudulent content</li>
          <li>Impersonate any person or entity</li>
          <li>Interfere with or disrupt the Service or servers</li>
          <li>Attempt to gain unauthorized access to any part of the Service</li>
          <li>Use automated systems to access the Service without permission</li>
        </ul>
      </Section>

      {(userType === 'host' || userType === 'unihost') && (
        <Section title="4. Event Host Responsibilities">
          <p>As an event host, you additionally agree to:</p>
          <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
            <li>Provide accurate event information including dates, times, and locations</li>
            <li>Honor all ticket sales and registration commitments</li>
            <li>Respond to attendee inquiries in a timely manner</li>
            <li>Comply with all applicable laws of the Republic of Uzbekistan regarding event organization</li>
            <li>Not discriminate against attendees</li>
            <li>Ensure event safety and comply with venue requirements</li>
          </ul>
        </Section>
      )}

      {(userType === 'student' || userType === 'unihost') && (
        <Section title="4. University Affiliation">
          <p>As a university-affiliated user, you agree that:</p>
          <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
            <li>Your university affiliation information is accurate and verifiable</li>
            <li>You will comply with your university's policies regarding platform use</li>
            <li>Your account may be subject to verification by university administrators</li>
            <li>Access to certain features may depend on your verification status</li>
          </ul>
        </Section>
      )}

      <Section title="5. Intellectual Property">
        <p>
          The Service and its original content, features, and functionality are owned by EvntHub and are protected
          by international copyright, trademark, and other intellectual property laws.
        </p>
      </Section>

      <Section title="6. User Content">
        <p>
          You retain ownership of content you submit. By posting content, you grant EvntHub a non-exclusive,
          worldwide, royalty-free license to use, display, and distribute your content in connection with the Service.
        </p>
      </Section>

      <Section title="7. Termination">
        <p>
          We may terminate or suspend your account and access to the Service immediately, without prior notice,
          for conduct that we believe violates these Terms or is harmful to other users, us, or third parties.
        </p>
      </Section>

      <Section title="8. Disclaimer of Warranties">
        <p>
          The Service is provided "as is" and "as available" without warranties of any kind. We do not guarantee
          that the Service will be uninterrupted, secure, or error-free.
        </p>
      </Section>

      <Section title="9. Limitation of Liability">
        <p>
          To the maximum extent permitted by law, EvntHub shall not be liable for any indirect, incidental,
          special, consequential, or punitive damages resulting from your use of the Service.
        </p>
      </Section>

      <Section title="10. Governing Law">
        <p>
          These Terms shall be governed by and construed in accordance with the laws of the Republic of Uzbekistan.
          Any disputes arising from these Terms shall be resolved in the courts of the Republic of Uzbekistan.
        </p>
      </Section>

      <Section title="11. Changes to Terms">
        <p>
          We reserve the right to modify these Terms at any time. We will notify users of material changes
          via email or through the Service. Continued use after changes constitutes acceptance.
        </p>
      </Section>

      <Section title="12. Contact Us">
        <p>
          If you have questions about these Terms, please contact us at{' '}
          <a href="mailto:legal@evnthub.com" className="text-[#FF0000] hover:underline">
            legal@evnthub.com
          </a>
        </p>
      </Section>
    </div>
  );
};

// Privacy Policy Content
const PrivacyContent: React.FC = () => {
  return (
    <div className="prose prose-sm max-w-none">
      <h3 className="text-lg font-bold text-gray-900 mb-4">EvntHub Privacy Policy</h3>

      <p className="text-gray-600 mb-4">
        This Privacy Policy describes how EvntHub collects, uses, and shares your personal information
        in accordance with the Law of the Republic of Uzbekistan "On Personal Data" and other applicable data protection laws.
      </p>

      <div className="bg-red-50 border border-red-100 rounded-lg p-4 mb-6">
        <p className="text-sm text-gray-700 flex items-start gap-2">
          <Shield size={18} className="text-[#FF0000] flex-shrink-0 mt-0.5" />
          <span>
            We are committed to protecting your personal data in accordance with the legislation of the Republic of Uzbekistan.
          </span>
        </p>
      </div>

      <Section title="1. Information We Collect">
        <p className="font-medium text-gray-700 mb-2">Personal Information:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2 mb-3">
          <li>Name, email address, and username</li>
          <li>Profile information (bio, photo, interests)</li>
          <li>University affiliation and academic details (if applicable)</li>
          <li>Work experience and professional information</li>
          <li>Event registration and attendance history</li>
        </ul>
        <p className="font-medium text-gray-700 mb-2">Automatically Collected:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li>Device information and browser type</li>
          <li>IP address and location data</li>
          <li>Usage patterns and preferences</li>
          <li>Cookies and similar technologies</li>
        </ul>
      </Section>

      <Section title="2. How We Use Your Information">
        <p>We use your information to:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li>Provide and maintain the Service</li>
          <li>Process event registrations and payments</li>
          <li>Send notifications about events and connections</li>
          <li>Improve and personalize your experience</li>
          <li>Communicate with you about the Service</li>
          <li>Ensure platform security and prevent fraud</li>
          <li>Comply with legal obligations</li>
        </ul>
      </Section>

      <Section title="3. Legal Basis for Processing">
        <p>We process your data based on:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li><strong>Consent:</strong> When you create an account and accept these terms</li>
          <li><strong>Contract:</strong> To provide services you've requested</li>
          <li><strong>Legitimate Interest:</strong> To improve our services and ensure security</li>
          <li><strong>Legal Obligation:</strong> To comply with applicable laws of the Republic of Uzbekistan</li>
        </ul>
      </Section>

      <Section title="4. Data Sharing">
        <p>We may share your information with:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li>Event organizers (for events you register for)</li>
          <li>Other users (based on your privacy settings)</li>
          <li>University administrators (for verification purposes)</li>
          <li>Service providers who assist our operations</li>
          <li>Law enforcement when required by law</li>
        </ul>
        <p className="mt-2">
          We do <strong>not</strong> sell your personal information to third parties.
        </p>
      </Section>

      <Section title="5. Your Rights">
        <p>Under the Law of the Republic of Uzbekistan "On Personal Data", you have the right to:</p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li><strong>Access:</strong> Request information about your personal data being processed</li>
          <li><strong>Rectification:</strong> Correct inaccurate or incomplete data</li>
          <li><strong>Deletion:</strong> Request deletion of your data</li>
          <li><strong>Restriction:</strong> Limit how we process your data</li>
          <li><strong>Withdraw Consent:</strong> Withdraw consent at any time</li>
          <li><strong>Complaint:</strong> File a complaint with relevant authorities</li>
        </ul>
        <p className="mt-2">
          To exercise these rights, contact us at{' '}
          <a href="mailto:privacy@evnthub.com" className="text-[#FF0000] hover:underline">
            privacy@evnthub.com
          </a>
        </p>
      </Section>

      <Section title="6. Data Retention">
        <p>
          We retain your personal data for as long as your account is active or as needed to provide services.
          After account deletion, we may retain certain data for up to 30 days for backup purposes and as
          required by law.
        </p>
      </Section>

      <Section title="7. Data Security">
        <p>
          We implement appropriate technical and organizational measures to protect your personal data, including:
        </p>
        <ul className="list-disc list-inside space-y-1 text-gray-500 ml-2">
          <li>Encryption of data in transit and at rest</li>
          <li>Regular security assessments</li>
          <li>Access controls and authentication</li>
          <li>Employee training on data protection</li>
        </ul>
      </Section>

      <Section title="8. International Transfers">
        <p>
          Your data may be transferred to and processed in countries outside the Republic of Uzbekistan.
          We ensure appropriate safeguards are in place for such transfers in compliance with applicable laws.
        </p>
      </Section>

      <Section title="9. Cookies">
        <p>
          We use cookies and similar technologies to enhance your experience. You can manage cookie
          preferences through your browser settings. Essential cookies are required for the Service to function.
        </p>
      </Section>

      <Section title="10. Children's Privacy">
        <p>
          The Service is not intended for users under 16 years of age. We do not knowingly collect
          personal information from children under 16.
        </p>
      </Section>

      <Section title="11. Changes to This Policy">
        <p>
          We may update this Privacy Policy periodically. We will notify you of material changes via
          email or through the Service.
        </p>
      </Section>

      <Section title="12. Contact Us">
        <p>
          For privacy-related inquiries, contact our Data Protection Officer at:{' '}
          <a href="mailto:dpo@evnthub.com" className="text-[#FF0000] hover:underline">
            dpo@evnthub.com
          </a>
        </p>
      </Section>
    </div>
  );
};

// Reusable Section Component
const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => {
  const [isOpen, setIsOpen] = useState(true);

  return (
    <div className="mb-6">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center justify-between w-full text-left mb-2 group"
      >
        <h4 className="text-sm font-semibold text-gray-800 group-hover:text-[#FF0000] transition-colors">
          {title}
        </h4>
        <ChevronDown
          size={16}
          className={`text-gray-400 transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>
      {isOpen && (
        <div className="text-sm text-gray-600 leading-relaxed pl-2 border-l-2 border-gray-200">
          {children}
        </div>
      )}
    </div>
  );
};

export default TermsModal;
