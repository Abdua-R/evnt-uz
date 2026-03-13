import React from 'react';
import {
  ArrowLeft,
  Users,
  User,
  GraduationCap,
  Building2,
  Briefcase,
  Shield,
  TrendingUp,
  Award,
  QrCode,
  Rocket,
  Target,
  Trophy,
  Zap,
  Calendar,
  Code,
  Lightbulb,
  Presentation,
  Users2,
  BookOpen,
  ChevronRight,
} from 'lucide-react';
import { PageType } from '../../../types';
import { useAuth } from '../../../context/AuthContext';

interface AboutUsProps {
  onNavigate: (page: PageType, data?: any) => void;
}

// Event types data
const EVENT_TYPES = [
  { icon: Code, title: 'Hackathons', desc: 'Coding marathons to solve real-world problems', color: '#FF0000' },
  { icon: Trophy, title: 'Olympiads', desc: 'Academic competitions to showcase your knowledge', color: '#FF6B00' },
  { icon: Presentation, title: 'Conferences', desc: 'Industry insights from top experts', color: '#00C2FF' },
  { icon: Lightbulb, title: 'Workshops', desc: 'Hands-on learning experiences', color: '#00FF85' },
  { icon: Users2, title: 'Meetups', desc: 'Network with like-minded professionals', color: '#B000FF' },
  { icon: BookOpen, title: 'Masterclasses', desc: 'Deep-dive sessions with industry leaders', color: '#FF0080' },
];

// User journey steps
const USER_JOURNEY = [
  { step: '01', title: 'Discover', desc: 'Find events that match your interests and goals', icon: Target },
  { step: '02', title: 'Participate', desc: 'Attend hackathons, olympiads, and workshops', icon: Calendar },
  { step: '03', title: 'Build Profile', desc: 'Accumulate verified achievements and badges', icon: Award },
  { step: '04', title: 'Get Noticed', desc: 'Recruiters find you through Activity Score', icon: TrendingUp },
  { step: '05', title: 'Land Opportunities', desc: 'Get hired by top companies automatically', icon: Rocket },
];

// Target audience data
const TARGET_AUDIENCE = [
  {
    icon: GraduationCap,
    title: 'Students',
    desc: 'Find opportunities, build portfolio, connect with HR',
    features: ['Event discovery', 'Verified profile', 'Direct HR access'],
  },
  {
    icon: Briefcase,
    title: 'Professionals',
    desc: 'Access public business events and networking',
    features: ['Business events', 'Networking tools', 'Industry insights'],
  },
  {
    icon: Building2,
    title: 'Universities',
    desc: 'Monitor marketing funnels and attract applicants',
    features: ['Student analytics', 'Event management', 'Engagement tracking'],
  },
  {
    icon: Users,
    title: 'Companies',
    desc: 'Find interns and employees through recommendations',
    features: ['Talent search', 'Built-in ATS', 'Activity-based filtering'],
  },
];

// Core features
const CORE_FEATURES = [
  {
    icon: Shield,
    title: 'Verified Skills',
    desc: 'We confirm your achievements. Competition results and GPA are synchronized with educational institutions, eliminating fake data.',
    highlight: 'synchronized',
  },
  {
    icon: TrendingUp,
    title: 'Event Activity Score',
    desc: 'Our algorithm tracks every participation. The more events you attend in your field, the higher your rating in the eyes of top companies.',
    highlight: 'Activity Score',
  },
  {
    icon: Award,
    title: 'Professor Badges',
    desc: 'Top students receive exclusive digital badges from their professors, serving as the highest mark of academic quality.',
    highlight: 'exclusive digital badges',
  },
  {
    icon: QrCode,
    title: 'Smart Networking',
    desc: 'We turn networking into a system. Use personal QR codes to instantly exchange contacts and schedule meetings with world-class speakers.',
    highlight: 'QR codes',
  },
];

// Simple section wrapper (animations removed)
const AnimatedSection: React.FC<{ children: React.ReactNode; className?: string; delay?: number }> = ({
  children,
  className = '',
}) => {
  return (
    <div className={className}>
      {children}
    </div>
  );
};

export const AboutUs: React.FC<AboutUsProps> = ({ onNavigate }) => {
  const { isAuthenticated } = useAuth();

  return (
    <div className={`relative overflow-hidden min-h-screen pb-12 ${isAuthenticated ? 'pt-16' : 'pt-32'}`}>
      {/* Main Content */}
      <div className="relative">
        <div className="max-w-[1500px] mx-auto px-6">

          {/* Section 1: Mission Statement */}
          <section className="mb-16 md:mb-24">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-px bg-[#FF0000]"></div>
              <span className="font-mono text-[11px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">
                Our Mission
              </span>
            </div>
            <h1 className="text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-tighter leading-[0.9] text-gray-900 mb-6">
              About <span className="text-[#FF0000]">Us</span>
            </h1>
            <div className="max-w-3xl">
              <p className="text-2xl md:text-3xl lg:text-4xl font-bold text-gray-800 mb-4 leading-tight">
                More than just events.<br />
                <span className="text-[#FF0000]">We build your future</span> through experience.
              </p>
              <p className="text-gray-500 text-base md:text-lg font-medium">
                A platform that unites youth, education, and career into one ecosystem. Your activity is your resume.
              </p>
            </div>
          </section>

          {/* Section 2: Platform Overview */}
          <section className="mb-16 md:mb-24">
            <AnimatedSection>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-px bg-[#FF0000]"></div>
                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.3em] font-bold">
                  Platform Overview
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-gray-900 mb-8">
                What is EVNT<span className="text-[#FF0000]">.</span>UZ?
              </h2>
            </AnimatedSection>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* For Students */}
              <AnimatedSection delay={100} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group">
                <div className="p-3 rounded-xl bg-[#FF0000]/10 w-fit mb-4 group-hover:bg-[#FF0000]/20 transition-colors">
                  <GraduationCap size={24} className="text-[#FF0000]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">For Students</h3>
                <p className="text-gray-500 text-sm leading-relaxed">
                  A single access point to hackathons, olympiads, conferences, and masterclasses. Participation is not just leisure — it's a way to build a <span className="text-[#FF0000] font-medium">verified profile</span> for future employers.
                </p>
              </AnimatedSection>

              {/* For Universities */}
              <AnimatedSection delay={200} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group">
                <div className="p-3 rounded-xl bg-[#FF0000]/10 w-fit mb-4 group-hover:bg-[#FF0000]/20 transition-colors">
                  <Building2 size={24} className="text-[#FF0000]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">For Universities</h3>
                <p className="text-gray-500 text-sm leading-relaxed">
                  A tool for managing student organizations, hosting internal events, and tracking student engagement through <span className="text-[#FF0000] font-medium">detailed analytics</span>.
                </p>
              </AnimatedSection>

              {/* For Employers */}
              <AnimatedSection delay={300} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group">
                <div className="p-3 rounded-xl bg-[#FF0000]/10 w-fit mb-4 group-hover:bg-[#FF0000]/20 transition-colors">
                  <Briefcase size={24} className="text-[#FF0000]" />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-3">For Employers</h3>
                <p className="text-gray-500 text-sm leading-relaxed">
                  Access to "warmed-up" talent. Instead of dry resumes, recruiters see <span className="text-[#FF0000] font-medium">real activity</span>, competition wins, and professor endorsements.
                </p>
              </AnimatedSection>
            </div>
          </section>

          {/* Section 3: Core Value Proposition */}
          <section className="mb-16 md:mb-24">
            <AnimatedSection>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-px bg-[#FF0000]"></div>
                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.3em] font-bold">
                  Core Features
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-gray-900 mb-8">
                Our <span className="text-[#FF0000]">Uniqueness</span>
              </h2>
            </AnimatedSection>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {CORE_FEATURES.map((feature, index) => (
                <AnimatedSection
                  key={feature.title}
                  delay={index * 100}
                  className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group"
                >
                  <div className="flex items-start gap-4">
                    <div className="p-3 rounded-xl bg-[#FF0000]/10 group-hover:bg-[#FF0000]/20 transition-colors flex-shrink-0">
                      <feature.icon size={24} className="text-[#FF0000]" />
                    </div>
                    <div>
                      <h3 className="text-xl font-bold text-gray-900 mb-2">{feature.title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">
                        {feature.desc.split(feature.highlight).map((part, idx, arr) => (
                          <React.Fragment key={idx}>
                            {part}
                            {idx < arr.length - 1 && (
                              <span className="text-[#FF0000] font-medium">{feature.highlight}</span>
                            )}
                          </React.Fragment>
                        ))}
                      </p>
                    </div>
                  </div>
                </AnimatedSection>
              ))}
            </div>
          </section>

          {/* Section 4: Target Audience */}
          <section className="mb-16 md:mb-24">
            <AnimatedSection>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-px bg-[#FF0000]"></div>
                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.3em] font-bold">
                  Target Audience
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-gray-900 mb-8">
                Who We <span className="text-[#FF0000]">Work For</span>
              </h2>
            </AnimatedSection>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {TARGET_AUDIENCE.map((audience, index) => (
                <AnimatedSection
                  key={audience.title}
                  delay={index * 100}
                  className="bg-white border border-gray-200 rounded-xl p-5 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group"
                >
                  <div className="p-2 rounded-lg bg-[#FF0000]/10 w-fit mb-4 group-hover:bg-[#FF0000]/20 transition-colors">
                    <audience.icon size={20} className="text-[#FF0000]" />
                  </div>
                  <h3 className="font-bold text-gray-900 mb-1">{audience.title}</h3>
                  <p className="text-gray-500 text-xs mb-3">{audience.desc}</p>
                  <ul className="space-y-1">
                    {audience.features.map((feat, i) => (
                      <li key={i} className="flex items-center gap-2 text-xs text-gray-600">
                        <div className="w-1 h-1 rounded-full bg-[#FF0000]"></div>
                        {feat}
                      </li>
                    ))}
                  </ul>
                </AnimatedSection>
              ))}
            </div>
          </section>

          {/* Section 5: Event Types - Simple Cards */}
          <section className="mb-16 md:mb-24">
            <AnimatedSection>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-px bg-[#FF0000]"></div>
                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.3em] font-bold">
                  Event Types
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-gray-900 mb-8">
                Explore <span className="text-[#FF0000]">Opportunities</span>
              </h2>
            </AnimatedSection>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
              {EVENT_TYPES.map((event, index) => (
                <AnimatedSection
                  key={event.title}
                  delay={index * 50}
                  className="bg-white border border-gray-200 rounded-xl p-4 text-center hover:border-[#FF0000]/30 hover:shadow-lg transition-all group"
                >
                  <div
                    className="w-12 h-12 rounded-xl mx-auto mb-3 flex items-center justify-center transition-colors"
                    style={{ backgroundColor: `${event.color}15` }}
                  >
                    <event.icon size={24} style={{ color: event.color }} />
                  </div>
                  <h3 className="font-bold text-gray-900 text-sm mb-1">{event.title}</h3>
                  <p className="text-gray-500 text-xs leading-relaxed">{event.desc}</p>
                </AnimatedSection>
              ))}
            </div>
          </section>

          {/* Section 6: User Journey */}
          <section className="mb-16">
            <AnimatedSection>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-px bg-[#FF0000]"></div>
                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.3em] font-bold">
                  User Journey
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-gray-900 mb-4">
                From Student to <span className="text-[#FF0000]">Top Candidate</span>
              </h2>
              <p className="text-gray-500 mb-8 max-w-2xl">
                See how a student transforms into a top corporate candidate through consistent event participation.
              </p>
            </AnimatedSection>

            {/* Journey visualization */}
            <div className="relative">
              {/* Connection line - hidden on mobile */}
              <div className="hidden md:block absolute top-1/2 left-0 right-0 h-0.5 bg-gradient-to-r from-[#FF0000]/20 via-[#FF0000] to-[#FF0000]/20 -translate-y-1/2 z-0"></div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4 relative z-10">
                {USER_JOURNEY.map((item, index) => (
                  <AnimatedSection
                    key={item.step}
                    delay={index * 100}
                    className="bg-white border border-gray-200 rounded-xl p-5 text-center hover:border-[#FF0000]/30 hover:shadow-lg transition-all group"
                  >
                    <div className="relative inline-block mb-4">
                      <div className="w-14 h-14 rounded-full bg-[#FF0000]/10 flex items-center justify-center group-hover:bg-[#FF0000]/20 transition-colors">
                        <item.icon size={24} className="text-[#FF0000]" />
                      </div>
                      <div className="absolute -top-1 -right-1 w-6 h-6 rounded-full bg-[#FF0000] text-white text-xs font-bold flex items-center justify-center">
                        {item.step}
                      </div>
                    </div>
                    <h3 className="font-bold text-gray-900 mb-1">{item.title}</h3>
                    <p className="text-gray-500 text-xs">{item.desc}</p>

                    {/* Arrow for mobile */}
                    {index < USER_JOURNEY.length - 1 && (
                      <div className="md:hidden flex justify-center mt-4">
                        <ChevronRight size={20} className="text-[#FF0000] rotate-90" />
                      </div>
                    )}
                  </AnimatedSection>
                ))}
              </div>
            </div>

            {/* Journey summary */}
            <AnimatedSection className="mt-8 bg-gradient-to-r from-[#FF0000]/5 to-[#FF0000]/10 border border-[#FF0000]/20 rounded-2xl p-6 md:p-8 text-center">
              <Zap size={32} className="text-[#FF0000] mx-auto mb-4" />
              <h3 className="text-xl md:text-2xl font-bold text-gray-900 mb-2">
                Your Activity = Your Opportunity
              </h3>
              <p className="text-gray-500 max-w-xl mx-auto">
                Every event you attend, every competition you win, every connection you make — it all builds your verified profile that opens doors to dream careers.
              </p>
              <button
                onClick={() => onNavigate('signup')}
                className="journey-btn relative overflow-hidden mt-6 px-8 py-3 bg-transparent border border-[#FF0000] text-[#FF0000] font-bold text-sm uppercase tracking-wider rounded-xl transition-all hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)] active:shadow-none"
              >
                Start Your Journey
              </button>
            </AnimatedSection>
          </section>

          {/* Section 7: Our Team */}
          <section className="mb-16">
            <AnimatedSection>
              <div className="flex items-center gap-3 mb-8">
                <div className="w-12 h-px bg-[#FF0000]"></div>
                <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.3em] font-bold">
                  Our Team
                </span>
              </div>
              <h2 className="text-3xl md:text-4xl font-black uppercase tracking-tight text-gray-900 mb-4">
                Meet the <span className="text-[#FF0000]">Founders</span>
              </h2>
              <p className="text-gray-500 mb-8 max-w-2xl">
                The passionate team behind EVNT.UZ, dedicated to transforming how students connect with opportunities.
              </p>
            </AnimatedSection>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {/* Founder 1 - CEO */}
              <AnimatedSection delay={100} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group text-center">
                <div className="w-20 h-20 rounded-full bg-gray-100 mx-auto mb-4 flex items-center justify-center group-hover:bg-gray-200 transition-all">
                  <User size={32} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Abduazim Rasulov</h3>
                <span className="inline-block px-3 py-1 bg-[#FF0000]/10 text-[#FF0000] text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                  CEO
                </span>
                <ul className="text-left space-y-2 text-sm text-gray-500">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Strategy, planning, finance</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Investor relations</span>
                  </li>
                </ul>
              </AnimatedSection>

              {/* Founder 2 - CMO */}
              <AnimatedSection delay={200} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group text-center">
                <div className="w-20 h-20 rounded-full bg-gray-100 mx-auto mb-4 flex items-center justify-center group-hover:bg-gray-200 transition-all">
                  <User size={32} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Saydullo Sultonov</h3>
                <span className="inline-block px-3 py-1 bg-[#FF0000]/10 text-[#FF0000] text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                  CMO
                </span>
                <ul className="text-left space-y-2 text-sm text-gray-500">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Marketing & Research</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Sales & Operations & Strategy</span>
                  </li>
                </ul>
              </AnimatedSection>

              {/* Founder 3 - CTO */}
              <AnimatedSection delay={300} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group text-center">
                <div className="w-20 h-20 rounded-full bg-gray-100 mx-auto mb-4 flex items-center justify-center group-hover:bg-gray-200 transition-all">
                  <User size={32} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Bahromboy Botirboyev</h3>
                <span className="inline-block px-3 py-1 bg-[#FF0000]/10 text-[#FF0000] text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                  CTO
                </span>
                <ul className="text-left space-y-2 text-sm text-gray-500">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Full-stack developer</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Leadership & technical team management</span>
                  </li>
                </ul>
              </AnimatedSection>

              {/* Founder 4 - CPO */}
              <AnimatedSection delay={400} className="bg-white border border-gray-200 rounded-2xl p-6 hover:border-[#FF0000]/30 hover:shadow-lg transition-all group text-center">
                <div className="w-20 h-20 rounded-full bg-gray-100 mx-auto mb-4 flex items-center justify-center group-hover:bg-gray-200 transition-all">
                  <User size={32} className="text-gray-400" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">Mirzo Ulugbek Rustamov</h3>
                <span className="inline-block px-3 py-1 bg-[#FF0000]/10 text-[#FF0000] text-xs font-bold uppercase tracking-wider rounded-full mb-4">
                  CPO
                </span>
                <ul className="text-left space-y-2 text-sm text-gray-500">
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Project data management and analysis</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-[#FF0000] mt-1.5 flex-shrink-0"></div>
                    <span>Backend developer</span>
                  </li>
                </ul>
              </AnimatedSection>
            </div>
          </section>
        </div>
      </div>

      {/* CSS Animations */}
      <style>{`
        .journey-btn::before {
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
        .journey-btn:hover::before {
          animation: journeySpark 0.5s 0s linear;
        }
        @keyframes journeySpark {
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

export default AboutUs;
