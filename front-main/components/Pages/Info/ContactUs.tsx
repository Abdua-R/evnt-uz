import React, { useState } from 'react';

import {
  Mail,
  Phone,
  MessageSquare,
  Clock,
  CheckCircle,
  ArrowLeft,
  Loader2,
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';
import reportService from '../../../services/reportService';

interface ContactUsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

export const ContactUs: React.FC<ContactUsProps> = ({ onNavigate }) => {
  const { user, isAuthenticated } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || '',
    email: user?.email || '',
    subject: '',
    message: '',
  });
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setIsSubmitting(true);
    try {
      await reportService.submitContactMessage({
        name: formData.name,
        email: formData.email,
        subject: formData.subject,
        message: formData.message,
      });
      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        setFormData({ name: user?.name || '', email: user?.email || '', subject: '', message: '' });
      }, 3000);
    } catch (err: any) {
      const msg = err.message;
      if (typeof msg === 'string') {
        setSubmitError(msg);
      } else if (Array.isArray(msg)) {
        setSubmitError(msg.map((e: any) => e.msg || String(e)).join('; '));
      } else {
        setSubmitError('Failed to send message. Please try again.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const contactInfo = [
    {
      icon: Mail,
      title: 'Email Us',
      value: 'evnt.contact.uz@gmail.com',
      description: 'We typically respond within 24 hours',
    },
    {
      icon: Phone,
      title: 'Call Us',
      value: '+998 (00) 000-00-00',
      description: 'Mon - Fri, 9:00 - 20:00',
    },
  ];

  return (
    <div className={`relative overflow-hidden min-h-screen pb-12 ${isAuthenticated ? 'pt-5 md:pt-16' : 'pt-32'}`}>
      {/* Main Content */}
      <div className="relative">
        <div className="max-w-[1500px] mx-auto px-6">
          {/* Header */}
          <div className="mb-12">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-px bg-[#FF0000]"></div>
              <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                Get in Touch
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-4">
              Contact <span className="text-[#FF0000]">Us</span>
            </h1>
            <p className="text-gray-500 text-base md:text-lg font-medium max-w-2xl">
              Have questions or need assistance? We're here to help. Reach out to our support team and we'll get back to you as soon as possible.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12">
            {/* Contact Form */}
            <div className="bg-white border border-gray-200 rounded-2xl p-6 md:p-8 shadow-sm hover:border-[#FF0000]/30 hover:shadow-md transition-all group">
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2.5 rounded-xl bg-[#FF0000]/10 group-hover:bg-[#FF0000]/20 transition-colors">
                  <MessageSquare size={20} className="text-[#FF0000]" />
                </div>
                <h2 className="text-xl font-bold text-gray-900">Send us a Message</h2>
              </div>

              {isSubmitted ? (
                <div
                  className="flex flex-col items-center justify-center py-12 text-center"
                >
                  <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center mb-4">
                    <CheckCircle size={32} className="text-green-500" />
                  </div>
                  <h3 className="text-2xl font-bold text-gray-900 mb-2">Message Sent!</h3>
                  <p className="text-gray-500">
                    Thank you for reaching out. We'll get back to you soon.
                  </p>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Your Name</label>
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                        required
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                        placeholder="John Doe"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">Your Email</label>
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                        required
                        className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                        placeholder="john@example.com"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Subject</label>
                    <input
                      type="text"
                      value={formData.subject}
                      onChange={(e) => setFormData(prev => ({ ...prev, subject: e.target.value }))}
                      required
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all"
                      placeholder="How can we help you?"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Message</label>
                    <textarea
                      value={formData.message}
                      onChange={(e) => setFormData(prev => ({ ...prev, message: e.target.value }))}
                      required
                      rows={5}
                      className="w-full bg-gray-50 border border-gray-200 rounded-xl py-3 px-4 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:border-[#FF0000] focus:ring-2 focus:ring-[#FF0000]/10 transition-all resize-none"
                      placeholder="Tell us more about your inquiry..."
                    />
                  </div>

                  {submitError && (
                    <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-600 text-sm">
                      {submitError}
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="send-btn relative overflow-hidden w-full flex items-center justify-center gap-2 px-6 py-3.5 bg-transparent border border-[#FF0000] text-[#FF0000] font-bold text-sm uppercase tracking-wider rounded-xl transition-all hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)] active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <><Loader2 size={16} className="animate-spin" /> Sending...</>
                    ) : (
                      'Send Message'
                    )}
                  </button>
                </form>
              )}
            </div>

            {/* Contact Info */}
            <div className="space-y-5">
              {contactInfo.map((info, index) => (
                <div
                  key={info.title}
                  className="bg-white border border-gray-200 rounded-xl p-5 hover:border-[#FF0000]/30 hover:shadow-md transition-all group"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-2 rounded-lg bg-[#FF0000]/10 group-hover:bg-[#FF0000]/20 transition-colors">
                      <info.icon size={18} className="text-[#FF0000]" />
                    </div>
                    <div>
                      <h3 className="font-bold text-gray-900 mb-1">{info.title}</h3>
                      <p className="text-gray-900 font-medium">{info.value}</p>
                      <p className="text-sm text-gray-500 mt-1">{info.description}</p>
                    </div>
                  </div>
                </div>
              ))}

              {/* Business Hours */}
              <div
                className="bg-white border border-gray-200 rounded-xl p-5 hover:border-[#FF0000]/30 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3 mb-4">
                  <div className="p-2 rounded-lg bg-[#FF0000]/10 group-hover:bg-[#FF0000]/20 transition-colors">
                    <Clock size={18} className="text-[#FF0000]" />
                  </div>
                  <h3 className="font-bold text-gray-900">Business Hours</h3>
                </div>
                <div className="space-y-2.5 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Monday - Friday</span>
                    <span className="text-gray-900 font-medium">9:00 - 20:00</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Saturday - Sunday</span>
                    <span className="text-gray-400 font-medium">Closed</span>
                  </div>
                </div>
              </div>

              {/* FAQ Link */}
              <div
                className="bg-gradient-to-br from-[#FF0000]/5 to-[#FF0000]/10 border border-[#FF0000]/20 rounded-xl p-5 text-center"
              >
                <h3 className="font-bold text-gray-900 mb-2">Looking for quick answers?</h3>
                <p className="text-sm text-gray-500 mb-4">
                  Check out our FAQ section for common questions and solutions.
                </p>
                <button className="text-[#FF0000] hover:underline text-sm font-bold uppercase tracking-wider">
                  Visit FAQ →
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        .send-btn::before {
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
        .send-btn:hover::before {
          animation: sendSpark 0.5s 0s linear;
        }
        @keyframes sendSpark {
          from {
            opacity: 0;
            left: 0%;
          }
          50% {
            opacity: 1;
          }
          to {
            opacity: 0;
            left: 100%;
          }
        }
      `}</style>
    </div>
  );
};
