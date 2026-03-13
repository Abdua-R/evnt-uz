import React, { useRef, useEffect, useState } from 'react';

const WHY_CHOOSE_DATA = [
  {
    number: "01",
    title: "Verified Activity Signals",
    description: "Your actions are your resume. The platform collects data on every event you attend — hackathons, workshops, or conferences. This creates a digital footprint that proves your real interests and competencies better than standard resume lines.",
    highlight: "digital footprint"
  },
  {
    number: "02",
    title: "Institutional Trust & Validation",
    description: "Credibility verified by universities. Unlike other services, academic data (such as GPA) and student status are verified directly through integration with university SSO and LMS systems. This eliminates the possibility of falsifying achievements and increases employer trust.",
    highlight: "verified directly"
  },
  {
    number: "03",
    title: "Exclusive Professor Recognition",
    description: "A unique badge system. Top students (top 1%) receive exclusive \"Best Student Overall\" badges personally from professors at the end of the course. These marks of distinction set talents apart from thousands of other candidates and serve as the highest academic recognition.",
    highlight: "Best Student Overall"
  },
  {
    number: "04",
    title: "Direct Bridge to Recruiters",
    description: "They find you. Recruiters use a recommendation system that matches candidates not by keywords, but by weighted Activity Score (sector activity) and competition results. You get into the hiring funnel of top companies automatically, just by attending events.",
    highlight: "Activity Score"
  },
  {
    number: "05",
    title: "Smart Networking via QR",
    description: "Connections in one touch. The personal QR code system allows you to instantly exchange contacts at events, save other participants' profiles, and even schedule personal meetings with experts and speakers directly through the app.",
    highlight: "QR code system"
  }
];

// SVG Path for the line - vertical with slight curves
const LINE_PATH = `M 50 0
  Q 50 80, 50 160
  Q 50 240, 50 320
  Q 50 400, 50 480
  Q 50 560, 50 640
  Q 50 720, 50 800
  Q 50 880, 50 960`;

const NODE_POSITIONS = [
  { y: 96, index: 0 },
  { y: 288, index: 1 },
  { y: 480, index: 2 },
  { y: 672, index: 3 },
  { y: 864, index: 4 },
];

export const WhyChooseSection: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const pathRef = useRef<SVGPathElement>(null);
  const [progress, setProgress] = useState(0);
  const [activeIndex, setActiveIndex] = useState(0);
  const [pathLength, setPathLength] = useState(0);

  useEffect(() => {
    if (pathRef.current) {
      setPathLength(pathRef.current.getTotalLength());
    }
  }, []);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      const stickyRange = rect.height - windowHeight;
      const stickyCurrent = -rect.top;
      const p = Math.min(Math.max(stickyCurrent / stickyRange, 0), 1);
      setProgress(p);

      // Calculate active index based on progress
      // Use only 85% of progress for cards (0-0.85), last 15% keeps last card visible
      // Each card gets a dedicated segment for step-by-step scrolling
      const cardProgress = Math.min(p / 0.85, 1);
      const segmentSize = 1 / WHY_CHOOSE_DATA.length;
      const newIndex = Math.min(Math.floor(cardProgress / segmentSize), WHY_CHOOSE_DATA.length - 1);
      setActiveIndex(newIndex);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Calculate stroke dashoffset for line animation
  const dashOffset = pathLength - (progress * pathLength);

  return (
    <div ref={containerRef} className="relative h-[600vh] bg-black -mt-[100vh] z-20">
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Subtle grid background */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '60px 60px'
          }}
        ></div>

        {/* Fixed Header */}
        <div className="absolute top-0 left-0 right-0 pt-32 sm:pt-28 md:pt-32 pb-4 md:pb-8 z-30">
          <div className="max-w-[1400px] mx-auto px-4 md:px-12">
            <div className="flex items-center gap-2 md:gap-4 mb-2 md:mb-4">
              <div className="w-8 md:w-12 h-px bg-[#FF0000]"></div>
              <span className="font-mono text-[8px] md:text-[10px] text-[#FF0000] uppercase tracking-[0.3em] md:tracking-[0.4em] font-bold">
                Platform Benefits
              </span>
            </div>
            <h2 className="text-2xl md:text-6xl lg:text-7xl font-black text-white uppercase tracking-tighter leading-none">
              Why Choose{' '}
              <span className="text-white">EVNT<span className="text-[#FF0000]">.</span>UZ</span>{' '}
              <span className="text-white">?</span>
            </h2>
          </div>
        </div>

        {/* Main content area */}
        <div className="absolute inset-0 top-28 md:top-44 flex max-w-[1400px] mx-auto px-4 md:px-12">

          {/* Left side - SVG Line (hidden on mobile) */}
          <div className="hidden md:block w-24 md:w-32 relative flex-shrink-0">
            <svg
              viewBox="0 0 100 960"
              className="absolute left-1/2 -translate-x-1/2 h-[70vh] top-8"
              preserveAspectRatio="xMidYMid meet"
            >
              {/* Background track */}
              <path
                d={LINE_PATH}
                fill="none"
                stroke="rgba(255,255,255,0.05)"
                strokeWidth="2"
                strokeLinecap="round"
              />

              {/* Animated line */}
              <path
                ref={pathRef}
                d={LINE_PATH}
                fill="none"
                stroke="url(#lineGradient)"
                strokeWidth="3"
                strokeLinecap="round"
                style={{
                  strokeDasharray: pathLength,
                  strokeDashoffset: dashOffset,
                  transition: 'stroke-dashoffset 0.3s ease-out',
                  filter: 'drop-shadow(0 0 8px rgba(255, 0, 0, 0.6))'
                }}
              />

              {/* Gradient definition */}
              <defs>
                <linearGradient id="lineGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#FF0000" />
                  <stop offset="100%" stopColor="#FF0000" />
                </linearGradient>
              </defs>

              {/* Node points */}
              {NODE_POSITIONS.map((node, i) => {
                const nodeProgress = (node.y / 960);
                const isReached = progress >= nodeProgress * 0.9;
                const isCurrent = i === activeIndex;

                return (
                  <g key={i}>
                    {/* Outer glow ring for current */}
                    {isCurrent && (
                      <circle
                        cx="50"
                        cy={node.y}
                        r="18"
                        fill="none"
                        stroke="#FF0000"
                        strokeWidth="1"
                        opacity="0.3"
                        className="animate-ping"
                        style={{ transformOrigin: `50px ${node.y}px` }}
                      />
                    )}

                    {/* Main node */}
                    <circle
                      cx="50"
                      cy={node.y}
                      r={isCurrent ? 12 : 8}
                      fill={isCurrent ? '#FF0000' : isReached ? 'rgba(255,0,0,0.5)' : 'rgba(255,255,255,0.1)'}
                      stroke={isReached ? '#FF0000' : 'rgba(255,255,255,0.2)'}
                      strokeWidth="2"
                      style={{
                        transition: 'all 0.5s ease-out',
                        filter: isCurrent ? 'drop-shadow(0 0 15px rgba(255, 0, 0, 0.8))' : 'none'
                      }}
                    />

                    {/* Inner dot for current */}
                    {isCurrent && (
                      <circle
                        cx="50"
                        cy={node.y}
                        r="4"
                        fill="white"
                      />
                    )}

                    {/* Number label */}
                    <text
                      x="50"
                      y={node.y + 4}
                      textAnchor="middle"
                      className="font-mono text-[10px] font-bold"
                      fill={isReached ? 'white' : 'rgba(255,255,255,0.3)'}
                      style={{ display: isCurrent ? 'none' : 'block' }}
                    >
                      {String(i + 1).padStart(2, '0')}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right side - Content cards */}
          <div className="flex-1 pl-0 md:pl-16 relative">
            <div className="relative h-[70vh] flex items-center">
              {WHY_CHOOSE_DATA.map((data, i) => {
                const isLast = i === WHY_CHOOSE_DATA.length - 1;
                const isActive = i === activeIndex;
                const isPast = i < activeIndex;

                // Last card stays visible and doesn't fade out
                const lastCardClasses = isLast && isActive
                  ? 'opacity-100 translate-y-0 scale-100'
                  : isActive
                    ? 'opacity-100 translate-y-0 scale-100'
                    : isPast
                      ? 'opacity-0 -translate-y-20 scale-95'
                      : 'opacity-0 translate-y-20 scale-95';

                return (
                  <div
                    key={i}
                    className={`absolute inset-0 flex items-center transition-all duration-700 ease-out ${lastCardClasses}`}
                  >
                    <div className="max-w-2xl">
                      {/* Number badge */}
                      <div className="flex items-center gap-2 md:gap-4 mb-3 md:mb-6">
                        <div className="flex items-center justify-center w-10 h-10 md:w-16 md:h-16 rounded-xl md:rounded-2xl bg-[#FF0000]/10 border border-[#FF0000]/30">
                          <span className="text-[#FF0000] font-mono text-lg md:text-2xl font-black">
                            {data.number}
                          </span>
                        </div>
                        <div className="h-px flex-1 bg-gradient-to-r from-[#FF0000]/50 to-transparent"></div>
                      </div>

                      {/* Title */}
                      <h3 className="text-xl md:text-4xl lg:text-5xl font-black text-white uppercase tracking-tight mb-3 md:mb-6 leading-tight">
                        {data.title}
                      </h3>

                      {/* Description */}
                      <p className="text-white/50 text-sm md:text-xl leading-relaxed">
                        {data.description.split(data.highlight).map((part, idx, arr) => (
                          <React.Fragment key={idx}>
                            {part}
                            {idx < arr.length - 1 && (
                              <span className="text-[#FF0000] font-semibold">{data.highlight}</span>
                            )}
                          </React.Fragment>
                        ))}
                      </p>

                      {/* Progress indicator */}
                      <div className="mt-6 md:mt-10 flex items-center gap-2 md:gap-4">
                        <div className="flex gap-1 md:gap-2">
                          {WHY_CHOOSE_DATA.map((_, idx) => (
                            <div
                              key={idx}
                              className={`h-0.5 md:h-1 rounded-full transition-all duration-300 ${
                                idx === activeIndex
                                  ? 'w-5 md:w-8 bg-[#FF0000]'
                                  : idx < activeIndex
                                    ? 'w-2.5 md:w-4 bg-[#FF0000]/40'
                                    : 'w-2.5 md:w-4 bg-white/10'
                              }`}
                            ></div>
                          ))}
                        </div>
                        <span className="font-mono text-[10px] md:text-xs text-white/30">
                          {activeIndex + 1} / {WHY_CHOOSE_DATA.length}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Scroll indicator */}
        <div className="absolute bottom-4 md:bottom-8 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 md:gap-2 opacity-50">
          <span className="font-mono text-[8px] md:text-[9px] text-white/40 uppercase tracking-widest">Scroll</span>
          <div className="w-px h-6 md:h-8 bg-gradient-to-b from-white/40 to-transparent"></div>
        </div>

        {/* Edge gradients */}
        <div className="absolute inset-x-0 top-0 h-20 md:h-32 bg-gradient-to-b from-black to-transparent pointer-events-none z-20"></div>
        <div className="absolute inset-x-0 bottom-0 h-20 md:h-32 bg-gradient-to-t from-black to-transparent pointer-events-none z-20"></div>
      </div>

      {/* Noise texture */}
      <div className="absolute inset-0 pointer-events-none opacity-[0.02] mix-blend-screen bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
    </div>
  );
};

export default WhyChooseSection;
