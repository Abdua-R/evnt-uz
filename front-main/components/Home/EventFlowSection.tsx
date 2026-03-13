import React, { useRef, useEffect, useState } from 'react';
import { PageType } from '../../types';

const FlowPhase: React.FC<{
  number: string,
  title: string,
  highlight: string,
  desc: string,
  extra: string,
  align: 'left' | 'right'
}> = ({ number, title, highlight, desc, extra, align }) => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [activeScale, setActiveScale] = useState(0.2);

  useEffect(() => {
    const checkVisibility = () => {
      if (!sectionRef.current) return;
      const rect = sectionRef.current.getBoundingClientRect();
      const viewportHeight = window.innerHeight;
      // Start fading in when top of section is at 90% of viewport
      const fadeInStart = viewportHeight * 0.9;
      // Full visibility when top is at 40% of viewport
      const fadeInEnd = viewportHeight * 0.4;
      // Start fading out when bottom is at 15% of viewport
      const fadeOutStart = viewportHeight * 0.15;
      // Fully faded when bottom is at 0
      const fadeOutEnd = 0;

      // Calculate fade-in opacity
      let fadeInOpacity = 1;
      if (rect.top > fadeInStart) {
        fadeInOpacity = 0.15;
      } else if (rect.top > fadeInEnd) {
        const progress = (fadeInStart - rect.top) / (fadeInStart - fadeInEnd);
        fadeInOpacity = 0.15 + progress * 0.85;
      }

      // Calculate fade-out opacity (when section is leaving at top)
      let fadeOutOpacity = 1;
      if (rect.bottom < fadeOutStart) {
        const progress = (fadeOutStart - rect.bottom) / (fadeOutStart - fadeOutEnd);
        fadeOutOpacity = Math.max(0.1, 1 - progress * 0.9);
      }

      // Use the minimum of both (whichever is more faded)
      setActiveScale(Math.min(fadeInOpacity, fadeOutOpacity));
    };

    window.addEventListener('scroll', checkVisibility, { passive: true });
    checkVisibility();
    return () => window.removeEventListener('scroll', checkVisibility);
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`min-h-screen flex flex-col justify-center ${align === 'right' ? 'items-end text-right' : 'items-start'} transition-opacity duration-500`}
      style={{ opacity: activeScale }}
    >
      <div className="max-w-4xl px-4 md:px-0">
        <div className={`flex items-baseline space-x-3 md:space-x-6 mb-4 md:mb-8 ${align === 'right' ? 'justify-end' : ''}`}>
          {align === 'left' && <span className="text-5xl md:text-[10rem] font-black text-white/20 leading-none">{number}</span>}
          <h3 className="text-3xl md:text-8xl font-bold text-white uppercase tracking-tighter">{title}</h3>
          {align === 'right' && <span className="text-5xl md:text-[10rem] font-black text-white/20 leading-none">{number}</span>}
        </div>
        <p className="text-lg md:text-4xl text-white leading-tight mb-4 md:mb-8 font-medium">
          &laquo;{desc.split(highlight)[0]}<span className="text-[#FF0000]">{highlight}</span>{desc.split(highlight)[1]}&raquo;.
        </p>
        <p className={`text-sm md:text-lg text-white/40 max-w-xl ${align === 'right' ? 'border-r-2 pr-4 md:pr-6 ml-auto' : 'border-l-2 pl-4 md:pl-6'} border-[#FF0000] py-2`}>
          {extra}
        </p>
      </div>
    </section>
  );
};

const StaggeredChar: React.FC<{ char: string; index: number; total: number; progress: number; isRed?: boolean }> = ({ char, index, total, progress, isRed }) => {
  // Start at 0.80 - after 03 section completely disappears
  const startAt = 0.80 + (index / total) * 0.15;
  const charProgress = Math.min(Math.max((progress - startAt) / 0.05, 0), 1);

  return (
    <span
      className={`inline-block whitespace-pre ${isRed ? 'text-[#FF0000]' : 'text-white'}`}
      style={{
        transform: `translateY(${(1 - charProgress) * 100}%)`,
        opacity: charProgress,
        transition: 'none'
      }}
    >
      {char}
    </span>
  );
};

interface EventFlowSectionProps {
  onNavigate?: (page: PageType) => void;
}

export const EventFlowSection: React.FC<EventFlowSectionProps> = ({ onNavigate }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [expansionProgress, setExpansionProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      const expansionRange = windowHeight;
      const expansionCurrent = windowHeight - rect.top;
      const ep = Math.min(Math.max(expansionCurrent / expansionRange, 0), 1);
      setExpansionProgress(ep);

      const stickyRange = rect.height - windowHeight;
      const stickyCurrent = -rect.top;
      const p = Math.min(Math.max(stickyCurrent / stickyRange, 0), 1);
      setProgress(p);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Start wider at 70% instead of 50%
  const scale = 0.7 + expansionProgress * 0.3;
  const borderRadius = 24 - expansionProgress * 24;
  const score = Math.floor(progress * 98);

  // "From Ambition" fades out more slowly - visible longer during scroll
  const ambitionOpacity = Math.max(0, 1 - progress * 5);

  const word1 = "TO ";
  const word2 = "ACHIEVEMENT.";
  const fullText = word1 + word2;

  return (
    <div ref={containerRef} className="relative h-[550vh] bg-white">
      <div className="sticky top-0 h-screen w-full overflow-hidden flex items-center justify-center bg-white">

        <div
          className="relative overflow-hidden shadow-[0_0_100px_rgba(0,0,0,0.15)] bg-black transition-all duration-75 ease-out"
          style={{
            width: '100%',
            height: '100%',
            transform: `scale(${scale})`,
            borderRadius: `${borderRadius}px`,
          }}
        >
          <div className="absolute inset-0 z-0">
            <img
              src="https://images.unsplash.com/photo-1550745165-9bc0b252726f?q=80&w=2070&auto=format&fit=crop"
              className="w-full h-full object-cover opacity-25 grayscale contrast-125"
              alt="Background"
            />
            <div className="absolute inset-0 bg-gradient-to-b from-black via-black/40 to-black"></div>
          </div>


          <div className="absolute bottom-6 right-6 md:bottom-12 md:right-12 z-20 font-mono text-white flex flex-col items-end">
            <div className="flex items-baseline space-x-1 md:space-x-2">
              <span className="text-3xl md:text-6xl font-bold">{score}</span>
              <span className="text-[#FF0000] font-bold text-sm md:text-base">%</span>
            </div>
            <div className="w-24 md:w-48 h-0.5 md:h-1 bg-white/10 mt-2 md:mt-4 relative overflow-hidden">
              <div
                className="absolute left-0 top-0 h-full bg-[#FF0000] transition-all duration-300"
                style={{ width: `${score}%` }}
              ></div>
            </div>
          </div>

          <div
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 z-30 transition-opacity duration-300"
            style={{
              opacity: expansionProgress > 0.8 ? ambitionOpacity * ((expansionProgress - 0.8) * 5) : 0,
              pointerEvents: expansionProgress > 0.8 && ambitionOpacity > 0.1 ? 'auto' : 'none'
            }}
          >
            {/* EVNT.UZ Logo */}
            <div className="mb-8">
              <span className="text-3xl md:text-5xl font-bold tracking-tighter text-white">
                EVNT<span className="text-[#FF0000]">.</span>UZ
              </span>
            </div>
            <h2 className="text-white text-5xl md:text-[8vw] font-black uppercase tracking-tighter leading-none whitespace-nowrap select-text">
              FROM AMBITION
            </h2>
          </div>

          <div
            className="absolute inset-0 flex flex-col items-center justify-center text-center px-6 z-30"
            style={{ pointerEvents: progress > 0.80 ? 'auto' : 'none' }}
          >
            <h2 className="text-5xl md:text-[8vw] font-black uppercase tracking-tighter leading-none flex overflow-hidden select-text">
              {fullText.split('').map((char, i) => (
                <StaggeredChar
                  key={i}
                  char={char}
                  index={i}
                  total={fullText.length}
                  progress={progress}
                  isRed={i >= word1.length}
                />
              ))}
            </h2>

            {/* Buttons that appear after "TO ACHIEVEMENT" */}
            <div
              className="flex items-center gap-2 md:gap-4 mt-6 md:mt-12"
              style={{
                opacity: Math.min(Math.max((progress - 0.95) / 0.03, 0), 1),
                transform: `translateY(${Math.max(0, (1 - Math.min(Math.max((progress - 0.95) / 0.03, 0), 1))) * 30}px)`,
                pointerEvents: progress > 0.95 ? 'auto' : 'none'
              }}
            >
              <button
                onClick={() => onNavigate?.('login')}
                className="login-btn relative px-5 py-2 md:px-10 md:py-4 text-xs md:text-sm font-bold uppercase tracking-widest text-white border-2 border-white/70 rounded-full transition-all duration-200 ease-in hover:border-white hover:bg-white hover:text-black hover:shadow-[0_0_30px_5px_rgba(255,255,255,0.8)]"
              >
                <span className="btn-shine-overlay absolute inset-0 rounded-full overflow-hidden pointer-events-none"></span>
                <span className="relative z-10">Login</span>
              </button>

              {/* Get Started Button */}
              <button
                onClick={() => onNavigate?.('signup')}
                className="getstarted-btn group relative flex items-center gap-1 md:gap-2 px-5 py-2 md:px-10 md:py-4 text-xs md:text-sm font-bold uppercase tracking-widest text-[#FF0000] bg-transparent border-2 border-[#FF0000] rounded-full transition-all duration-200 ease-in hover:bg-[#FF0000] hover:text-white hover:shadow-[0_0_30px_5px_rgba(255,0,0,0.8)]"
              >
                <span className="btn-shine-overlay absolute inset-0 rounded-full overflow-hidden pointer-events-none"></span>
                <span className="relative z-10">Get Started</span>
                <svg
                  fill="currentColor"
                  viewBox="0 0 24 24"
                  className="w-4 h-4 md:w-5 md:h-5 relative z-10"
                >
                  <path
                    clipRule="evenodd"
                    d="M12 2.25c-5.385 0-9.75 4.365-9.75 9.75s4.365 9.75 9.75 9.75 9.75-4.365 9.75-9.75S17.385 2.25 12 2.25zm4.28 10.28a.75.75 0 000-1.06l-3-3a.75.75 0 10-1.06 1.06l1.72 1.72H8.25a.75.75 0 000 1.5h5.69l-1.72 1.72a.75.75 0 101.06 1.06l3-3z"
                    fillRule="evenodd"
                  />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="relative z-30 max-w-[1500px] mx-auto px-6 md:px-12">

        <FlowPhase
          number="01"
          title="Engage"
          highlight="events"
          desc="Participate in events across all professional categories and industries."
          extra="This action creates your first digital footprint on the platform. Every event interaction is a signal of your interest and dedication."
          align="left"
        />

        <FlowPhase
          number="02"
          title="Validate"
          highlight="verified outcomes"
          desc="Earn verified outcomes and professor badges that prove your genuine capability"
          extra="The platform calculates your rating based on real-world data, verified by academic and industry partners. Authentic skills, verified instantly."
          align="right"
        />

        <FlowPhase
          number="03"
          title="Succeed"
          highlight="verified achievements"
          desc="Get discovered by top recruiters through a data-driven profile showcasing your verified achievements and event activity."
          extra="Your activity becomes your best resume. Your signal is tuned to the exact needs of top-tier employers."
          align="left"
        />

      </div>

      <div className="absolute inset-0 pointer-events-none opacity-40 mix-blend-overlay bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>

      <style>{`
        .login-btn .btn-shine-overlay::before {
          content: '';
          display: block;
          width: 0px;
          height: 86%;
          position: absolute;
          top: 7%;
          left: 0%;
          opacity: 0;
          background: rgba(0, 0, 0, 0.3);
          box-shadow: 0 0 50px 30px rgba(0, 0, 0, 0.2);
          transform: skewX(-20deg);
        }
        .getstarted-btn .btn-shine-overlay::before {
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
        .login-btn:hover .btn-shine-overlay::before {
          animation: btn-shine-dark 0.5s 0s linear;
        }
        .getstarted-btn:hover .btn-shine-overlay::before {
          animation: btn-shine 0.5s 0s linear;
        }
        @keyframes btn-shine {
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
        @keyframes btn-shine-dark {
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

export default EventFlowSection;
