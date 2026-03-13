import React, { useRef, useEffect, useState } from 'react';
import { PageType } from '../../types';
import { NetworkParticles } from '../UI/NetworkParticles';

interface FinalCTAProps {
  onNavigate: (page: PageType) => void;
}

export const FinalCTA: React.FC<FinalCTAProps> = ({ onNavigate }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const [isVisible, setIsVisible] = useState(false);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const [scrollProgress, setScrollProgress] = useState(0);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(!document.hidden);
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, []);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsVisible(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!sectionRef.current) return;

      const rect = sectionRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Calculate progress: 0 when section enters viewport, 1 when fully visible
      const progress = Math.min(Math.max((windowHeight - rect.top) / (windowHeight * 0.5), 0), 1);
      setScrollProgress(progress);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isAnimating = isVisible && isTabVisible;

  // Animation values based on scroll progress
  const translateY = (1 - scrollProgress) * 50;
  const opacity = scrollProgress;

  return (
    <section
      ref={sectionRef}
      className="relative bg-[#f5f5f5] py-40 border-t-2 border-black/20 overflow-hidden"
    >
      {/* Animated network background */}
      <NetworkParticles isAnimating={isAnimating} />

      <div
        className="relative z-10 max-w-[1500px] mx-auto px-6 text-center transition-all duration-300"
        style={{
          transform: `translateY(${translateY}px)`,
          opacity: opacity
        }}
      >
        <div className="max-w-4xl mx-auto">
          <h2 className="text-5xl md:text-8xl font-black uppercase tracking-tighter leading-[0.9] mb-12 text-black">
            READY TO <span className="text-[#FF0000]">TRANSFORM</span> <br />
            YOUR EVENTS?
          </h2>
          <p className="text-xl md:text-2xl text-black/60 leading-relaxed mb-16 mx-auto font-medium">
            Join thousands of event organizers who've elevated their events with our platform. Start creating unforgettable experiences today.
          </p>

          <div className="flex flex-col md:flex-row items-center justify-center gap-6">
            <button
              onClick={() => onNavigate('contactus')}
              className="contact-btn relative px-6 py-2.5 sm:px-8 sm:py-3 md:px-10 md:py-4 rounded-full border border-[#FF0000] text-[10px] sm:text-xs md:text-sm uppercase font-semibold tracking-widest bg-transparent text-[#FF0000] overflow-hidden transition-all duration-200 ease-in hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.5)] active:shadow-none"
            >
              <span className="relative z-10">CONTACT US!</span>
            </button>
          </div>
        </div>
      </div>

      {/* Noise texture */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-multiply bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>

      <style>{`
        .contact-btn::before {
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
        .contact-btn:hover::before {
          animation: sh02 0.5s 0s linear;
        }
        @keyframes sh02 {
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
    </section>
  );
};

export default FinalCTA;
