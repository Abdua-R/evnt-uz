import React, { useRef, useEffect } from 'react';
import { PageType } from '../../types';

interface HeroSectionProps {
  onNavigate: (page: PageType) => void;
  isActive?: boolean; // Controls video playback when on different pages
}

export const HeroSection: React.FC<HeroSectionProps> = ({ onNavigate, isActive = true }) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const sectionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    // If not on homepage, pause video
    if (!isActive) {
      video.pause();
      return;
    }

    const handleScroll = () => {
      if (!sectionRef.current || !video) return;

      const rect = sectionRef.current.getBoundingClientRect();
      // Check if hero section is visible (at least 5% in viewport)
      const isVisible = rect.bottom > window.innerHeight * 0.05;

      if (isVisible) {
        video.play().catch(() => {}); // Catch autoplay errors silently
      } else {
        video.pause();
      }
    };

    // Initial check and start playback
    handleScroll();

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isActive]);

  return (
    <section ref={sectionRef} id="hero-section" className="relative min-h-screen w-full flex flex-col justify-center items-start overflow-hidden">
      {/* Video Background - Change src path to use different video */}
      <video
        ref={videoRef}
        loop
        muted
        playsInline
        className="absolute inset-0 w-full h-full object-cover z-0"
      >
        <source src="/home-bg.mp4" type="video/mp4" />
      </video>

      {/* Dark overlay for better text readability */}
      <div className="absolute inset-0 bg-black/40 z-10"></div>

      <div className="max-w-[1500px] mx-auto px-4 sm:px-6 md:px-12 w-full relative z-20 pointer-events-auto mt-20">
        <div className="flex flex-col items-center sm:items-center md:items-start text-center sm:text-center md:text-left">
          <div className="flex items-center space-x-2 sm:space-x-4 mb-6 sm:mb-8 md:mb-12">
            <div className="w-8 sm:w-12 h-px bg-[#FF0000]"></div>
            <span className="text-[#FF0000] font-mono text-[9px] sm:text-[10px] md:text-xs uppercase tracking-[0.2em] sm:tracking-[0.3em] md:tracking-[0.5em] font-bold whitespace-nowrap">Activity to opportunity</span>
          </div>

          <h1 className="text-[15vw] sm:text-[14vw] md:text-[8vw] font-black leading-[0.85] tracking-tighter uppercase mb-6 sm:mb-8 md:mb-16">
            <div
              className="text-white"
              style={{
                WebkitTextStroke: '2px black',
                paintOrder: 'stroke fill'
              }}
            >
              DISCOVER. CONNECT. <br />
              EXPERIENCE
            </div>
            <div
              className="text-[#FF0000] mt-2"
              style={{
                WebkitTextStroke: '2px black',
                paintOrder: 'stroke fill'
              }}
            >
              EVENTS.
            </div>
          </h1>

          {/* Modern glassmorphism card */}
          <div className="bg-black/10 backdrop-blur-md px-3 py-3 sm:px-4 sm:py-4 md:px-8 md:py-6 rounded-2xl border border-white/20 flex flex-col lg:flex-row items-center gap-3 sm:gap-4 md:gap-6 lg:gap-12 mt-2 sm:mt-4 md:mt-8 max-w-[90vw] sm:max-w-[85vw] md:max-w-none">
            <p className="text-[10px] sm:text-[11px] md:text-base text-white leading-relaxed font-medium max-w-[280px] sm:max-w-[320px] md:max-w-xl drop-shadow-sm">
              Discover, create, and join amazing events happening around you. Connect with people who share your passions and make every moment count.
            </p>

            <button
              onClick={() => onNavigate('signup')}
              className="group flex items-center gap-1.5 sm:gap-2 md:gap-3 px-2.5 py-1.5 sm:px-3 sm:py-2 md:px-6 md:py-3 rounded-full border-2 border-white text-white text-[8px] sm:text-[9px] md:text-xs font-bold uppercase tracking-wider sm:tracking-widest transition-all hover:bg-white hover:text-black whitespace-nowrap"
            >
              Join the Network
              <svg
                className="w-2.5 h-2.5 sm:w-3 sm:h-3 md:w-4 md:h-4 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
