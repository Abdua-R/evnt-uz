import React, { useRef, useEffect, useState } from 'react';
import { Instagram, Send, Linkedin } from 'lucide-react';
import { PageType } from '../../types';

interface HomeFooterProps {
  onNavigate?: (page: PageType, data?: any) => void;
}

export const HomeFooter: React.FC<HomeFooterProps> = ({ onNavigate }) => {
  const textRef = useRef<HTMLDivElement>(null);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!textRef.current) return;
      const rect = textRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate progress based on section position (longer scroll range for smoother animation)
      const startPoint = windowHeight * 1.8;
      const endPoint = windowHeight * 0.2;

      if (rect.top >= startPoint) {
        setScrollProgress(0);
      } else if (rect.top <= endPoint) {
        setScrollProgress(1);
      } else {
        const progress = (startPoint - rect.top) / (startPoint - endPoint);
        setScrollProgress(Math.min(Math.max(progress, 0), 1));
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Animation: text rises up as you scroll (longer animation range)
  const translateY = (1 - scrollProgress) * 150;

  return (
    <footer className="bg-black pt-16 pb-0 relative overflow-hidden">
      <div className="max-w-[1500px] mx-auto px-6 md:px-12">
        {/* Top section - Logo centered with links on sides */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-10 md:mb-16">
          {/* Left - For University (desktop) */}
          <div className="hidden md:block">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 mb-4">For University</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  University Dashboard
                </button>
              </li>
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  Student Management
                </button>
              </li>
            </ul>
          </div>

          {/* Center - Logo and description */}
          <div className="text-center mb-8 md:mb-0">
            <span className="text-4xl md:text-5xl font-bold tracking-tighter leading-none uppercase select-none text-white">
              EVNT<span className="text-[#FF0000]">.</span>UZ
            </span>
            <p className="mt-4 text-white/40 text-xs max-w-sm mx-auto font-medium tracking-tight">
              The premier platform for next-gen events. Virtual, Hybrid, and In-Person management simplified.
            </p>
          </div>

          {/* Right - For Professional (desktop) */}
          <div className="hidden md:block text-right">
            <h4 className="text-[10px] font-bold uppercase tracking-[0.3em] text-white/30 mb-4">For Professional</h4>
            <ul className="space-y-2">
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  Event Creation
                </button>
              </li>
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  Analytics
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Mobile - For University & Professional side by side */}
        <div className="flex md:hidden justify-center gap-12 mb-10">
          <div className="text-center">
            <h4 className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30 mb-3">For University</h4>
            <ul className="space-y-1.5">
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-[10px] text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  University Dashboard
                </button>
              </li>
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-[10px] text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  Student Management
                </button>
              </li>
            </ul>
          </div>
          <div className="text-center">
            <h4 className="text-[9px] font-bold uppercase tracking-[0.2em] text-white/30 mb-3">For Professional</h4>
            <ul className="space-y-1.5">
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-[10px] text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  Event Creation
                </button>
              </li>
              <li>
                <button onClick={(e) => e.preventDefault()} className="text-[10px] text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider">
                  Analytics
                </button>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom section - Social icons and links */}
        <div className="flex flex-col md:flex-row justify-between items-center pt-8 border-t border-white/10">
          {/* Social icons */}
          <div className="flex space-x-4 mb-6 md:mb-0">
            <button onClick={(e) => e.preventDefault()} className="w-10 h-10 flex items-center justify-center rounded-full border border-white/20 text-white/60 hover:text-[#FF0000] hover:border-[#FF0000]/50 transition-all">
              <Instagram size={18} />
            </button>
            <button onClick={(e) => e.preventDefault()} className="w-10 h-10 flex items-center justify-center rounded-full border border-white/20 text-white/60 hover:text-[#FF0000] hover:border-[#FF0000]/50 transition-all">
              <Send size={18} />
            </button>
            <button onClick={(e) => e.preventDefault()} className="w-10 h-10 flex items-center justify-center rounded-full border border-white/20 text-white/60 hover:text-[#FF0000] hover:border-[#FF0000]/50 transition-all">
              <Linkedin size={18} />
            </button>
          </div>

          {/* Links */}
          <div className="flex space-x-3 sm:space-x-5 md:space-x-8">
            <button onClick={() => onNavigate?.('contactus')} className="text-[9px] sm:text-[10px] md:text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider font-medium">
              Contact Us
            </button>
            <button onClick={() => onNavigate?.('aboutus')} className="text-[9px] sm:text-[10px] md:text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider font-medium">
              About Us
            </button>
            <button onClick={(e) => e.preventDefault()} className="text-[9px] sm:text-[10px] md:text-xs text-white/50 hover:text-[#FF0000] transition-colors uppercase tracking-wider font-medium">
              Privacy Policy
            </button>
          </div>
        </div>

        {/* Copyright */}
        <div className="text-center mt-8 font-mono text-[9px] uppercase tracking-[0.3em] font-bold text-white/50">
          <span>© 2026 EVNT.UZ — ALL RIGHTS RESERVED</span>
        </div>
      </div>

      {/* Large EVNT.UZ text at bottom - ФИКСИРОВАННЫЙ на всех экранах */}
      {/* Формула: высота = font-size × 0.75 (leading) */}
      {/* <400px: 70px×0.75=53px | 400-640: 100px×0.75=75px | sm: 160px×0.75=120px | md: 200px×0.75=150px | lg: 220px×0.75=165px | xl: 285px×0.75=214px */}
      <div ref={textRef} className="relative mt-6 sm:mt-8 h-[53px] min-[400px]:h-[75px] sm:h-[120px] md:h-[150px] lg:h-[165px] xl:h-[215px] overflow-hidden">
        {/* Large text with scroll animation - fixed position from bottom */}
        <div
          className="absolute bottom-0 left-0 right-0 z-10 flex items-end justify-center"
          style={{
            transform: `translateY(${translateY * 0.3}px)`,
            transition: 'transform 0.2s ease-out'
          }}
        >
          <h2
            className="font-black tracking-tighter leading-[0.75] uppercase select-none text-[80px] min-[400px]:text-[100px] sm:text-[160px] md:text-[200px] lg:text-[220px] xl:text-[285px]"
            style={{
              color: 'rgba(255, 255, 255, 0.15)',
              fontWeight: 900
            }}
          >
            EVNT<span style={{ color: 'rgba(255, 255, 255, 0.15)' }}>.</span>UZ
          </h2>
        </div>

        {/* Red gradient overlay - bottom of page */}
        <div
          className="absolute bottom-0 left-0 right-0 z-20 pointer-events-none"
          style={{
            height: '30%',
            background: `linear-gradient(180deg,
              transparent 0%,
              rgba(120, 0, 0, 0.5) 40%,
              rgba(160, 0, 0, 0.7) 70%,
              rgba(200, 0, 0, 0.85) 100%
            )`
          }}
        ></div>
      </div>
    </footer>
  );
};

export default HomeFooter;
