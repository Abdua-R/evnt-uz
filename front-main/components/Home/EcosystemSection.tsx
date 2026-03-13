import React, { useRef, useEffect, useState } from 'react';
import { NetworkParticles } from '../UI/NetworkParticles';

// Accent color for all cards
const accentColor = '#FF0066';
const cardGradient = 'linear-gradient(165deg, #1a1a2e 0%, #0f0f1a 50%, #0a0a12 100%)';

const EcosystemCard: React.FC<{
  title: string;
  subtitle: string;
  desc: string;
  index: number;
  progress: number;
  totalCards: number;
}> = ({ title, subtitle, desc, index, progress, totalCards }) => {
  // Cards section starts at progress 0.48 (after text fades out)
  // Each card gets a dedicated scroll range for step-by-step appearance
  // Card appears when user scrolls past its threshold
  const cardRangePerCard = 0.12; // Each card gets 12% of scroll
  const cardStartProgress = 0.48 + (index * cardRangePerCard);

  // Use a steeper curve - card appears quickly once threshold is reached
  const rawProgress = (progress - cardStartProgress) / 0.08;
  const cardProgress = Math.min(Math.max(rawProgress, 0), 1);

  // Card slides up from bottom
  const translateY = (1 - cardProgress) * 100;

  // Opacity
  const opacity = cardProgress;

  // Stack offset - each card stacks slightly lower to show it's a stack
  const stackTop = 80 + (index * 30);

  return (
    <div
      className="absolute left-0 right-0 mx-auto w-full max-w-[1400px] px-3 md:px-6"
      style={{
        top: `${stackTop}px`,
        zIndex: 10 + index,
        opacity: opacity,
        transform: `translateY(${translateY}vh)`,
        transition: 'transform 0.1s ease-out',
        pointerEvents: cardProgress > 0.5 ? 'auto' : 'none',
      }}
    >
      <div
        className="w-full rounded-2xl md:rounded-3xl p-4 md:p-12 lg:p-16 flex flex-col justify-center relative overflow-hidden"
        style={{
          minHeight: `calc(100vh - ${stackTop + 40}px)`,
          background: cardGradient,
          boxShadow: `0 -20px 60px rgba(0,0,0,0.4), 0 0 0 1px rgba(255,255,255,0.05), inset 0 1px 0 rgba(255,255,255,0.1)`,
        }}
      >
        {/* Decorative elements */}
        <div
          className="absolute top-0 right-0 w-[200px] md:w-[500px] h-[200px] md:h-[500px] rounded-full blur-[80px] md:blur-[120px] opacity-20"
          style={{ background: accentColor }}
        />
        <div
          className="absolute bottom-0 left-0 w-[150px] md:w-[300px] h-[150px] md:h-[300px] rounded-full blur-[60px] md:blur-[100px] opacity-10"
          style={{ background: accentColor }}
        />

        {/* Grid pattern overlay */}
        <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage: `linear-gradient(rgba(255,255,255,0.1) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.1) 1px, transparent 1px)`,
            backgroundSize: '30px 30px',
          }}
        />

        {/* Large number in background */}
        <div className="absolute top-4 right-4 md:top-12 md:right-12 pointer-events-none select-none">
          <span
            className="text-[25vw] md:text-[15vw] font-black leading-none opacity-[0.03]"
            style={{ color: 'white' }}
          >
            0{index + 1}
          </span>
        </div>

        <div className="max-w-[1000px] relative z-10">
          {/* Top tag */}
          <div className="flex items-center space-x-2 md:space-x-3 mb-4 md:mb-8">
            <div
              className="px-2.5 py-1.5 md:px-4 md:py-2 rounded-full border backdrop-blur-sm"
              style={{
                borderColor: `${accentColor}40`,
                background: `${accentColor}10`,
              }}
            >
              <span
                className="font-mono text-[8px] md:text-[10px] uppercase tracking-[0.2em] md:tracking-[0.3em] font-bold"
                style={{ color: accentColor }}
              >
                Role 0{index + 1}
              </span>
            </div>
            <div className="h-px flex-1 max-w-[60px] md:max-w-[100px]" style={{ background: `${accentColor}30` }} />
          </div>

          {/* Title */}
          <h3 className="text-3xl md:text-7xl lg:text-8xl font-black text-white uppercase tracking-tighter mb-2 md:mb-3">
            {title}
          </h3>

          {/* Subtitle */}
          <p
            className="text-sm md:text-xl font-bold uppercase tracking-wider md:tracking-widest mb-4 md:mb-10"
            style={{ color: accentColor }}
          >
            {subtitle}
          </p>

          {/* Description */}
          <p className="text-white/60 text-sm md:text-xl lg:text-2xl leading-relaxed max-w-3xl">
            {desc}
          </p>

          {/* Bottom section */}
          <div className="mt-6 md:mt-14 flex items-center justify-between">
            <div className="flex items-center space-x-2 md:space-x-4">
              <div
                className="w-10 h-10 md:w-14 md:h-14 rounded-xl md:rounded-2xl flex items-center justify-center backdrop-blur-sm"
                style={{
                  background: `${accentColor}15`,
                  border: `1px solid ${accentColor}30`,
                }}
              >
                <span className="font-mono text-sm md:text-lg font-bold text-white">0{index + 1}</span>
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[8px] md:text-[10px] text-white/30 uppercase tracking-widest">Step</span>
                <span className="text-white font-bold text-sm md:text-base">{index + 1} of {totalCards}</span>
              </div>
            </div>

            {/* Progress dots */}
            <div className="flex items-center space-x-1.5 md:space-x-2">
              {Array.from({ length: totalCards }).map((_, i) => (
                <div
                  key={i}
                  className="w-1.5 h-1.5 md:w-2 md:h-2 rounded-full transition-all duration-300"
                  style={{
                    background: i <= index ? accentColor : 'rgba(255,255,255,0.2)',
                    transform: i === index ? 'scale(1.5)' : 'scale(1)',
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Corner accent */}
        <div
          className="absolute bottom-0 right-0 w-16 h-16 md:w-32 md:h-32"
          style={{
            background: `linear-gradient(135deg, transparent 50%, ${accentColor}10 50%)`,
          }}
        />
      </div>
    </div>
  );
};

export const EcosystemSection: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;

      // Check if section is visible on screen
      const sectionVisible = rect.top < windowHeight && rect.bottom > 0;
      setIsVisible(sectionVisible);

      // Calculate scroll progress through this section
      const sectionHeight = rect.height - windowHeight;
      const scrolled = -rect.top;
      const p = Math.min(Math.max(scrolled / sectionHeight, 0), 1);
      setProgress(p);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    handleScroll();
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const stakeholders = [
    {
      title: "Students & Alumni",
      subtitle: "The Talent Stream",
      desc: "Your achievements are your capital. Participate in events, earn verified badges, build a reputation based on real data — and get noticed by top employers."
    },
    {
      title: "Institutions",
      subtitle: "The Hub",
      desc: "The bridge between education and career. Get analytics on student activity, track their successes, and help them stand out in the job market."
    },
    {
      title: "Employers",
      subtitle: "The Visionaries",
      desc: "Hiring based on real data, not resumes. Access a verified pool of talented candidates, see their achievements, and find ideal matches instantly."
    },
    {
      title: "Event Organizers",
      subtitle: "The Engines",
      desc: "Professional tools for your events. Create, manage, collect feedback — and let participants earn achievements that will boost their career."
    }
  ];

  // Text animation progress values
  // BUILT appears at 0-0.12, FOR THE at 0.12-0.24, NETWORK at 0.24-0.32
  // Text fades out at 0.33-0.45, then cards appear at 0.48
  const builtProgress = Math.min(Math.max(progress / 0.12, 0), 1);
  const forTheProgress = Math.min(Math.max((progress - 0.12) / 0.12, 0), 1);
  const networkProgress = Math.min(Math.max((progress - 0.24) / 0.08, 0), 1);

  // Text stays visible longer, then fades out gradually (0.33-0.45)
  const textOpacity = progress < 0.33 ? 1 : Math.max(0, 1 - (progress - 0.33) / 0.12);

  // Particles animation should run when section is visible but stop when all cards have scrolled
  // Cards finish appearing around progress 0.35 + (3 * 0.15) + 0.08 = ~0.88
  // Animation runs when: section is visible AND not all cards scrolled past
  const isParticlesAnimating = isVisible && progress < 0.92;

  return (
    <section
      ref={containerRef}
      className="relative bg-[#f5f5f5]"
      style={{ height: '1800vh' }}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden">
        {/* Animated network particles with connecting lines */}
        <NetworkParticles isAnimating={isParticlesAnimating} />
        {/* Text Section - Fixed at center initially */}
        <div
          className="absolute inset-0 flex flex-col items-start justify-center max-w-[1500px] mx-auto px-6 md:px-24 z-30 transition-opacity duration-300"
          style={{
            opacity: textOpacity,
            pointerEvents: progress > 0.5 ? 'none' : 'auto',
          }}
        >
          <div className="space-y-2 sm:space-y-3 md:space-y-2">
            {/* BUILT */}
            <div className="overflow-hidden h-[17vw] sm:h-[16vw] md:h-[12vw]">
              <h2
                className="text-[15vw] sm:text-[14vw] md:text-[10vw] font-black text-black uppercase tracking-tighter leading-none"
                style={{
                  transform: `translateX(${(1 - builtProgress) * -100}%)`,
                  opacity: builtProgress,
                }}
              >
                BUILT
              </h2>
            </div>

            {/* FOR THE */}
            <div className="overflow-hidden h-[17vw] sm:h-[16vw] md:h-[12vw]">
              <h2
                className="text-[15vw] sm:text-[14vw] md:text-[10vw] font-black text-black uppercase tracking-tighter leading-none"
                style={{
                  transform: `translateX(${(1 - forTheProgress) * -100}%)`,
                  opacity: forTheProgress,
                }}
              >
                FOR THE
              </h2>
            </div>

            {/* NETWORK */}
            <div className="overflow-hidden h-[17vw] sm:h-[16vw] md:h-[12vw]">
              <h2
                className="text-[15vw] sm:text-[14vw] md:text-[10vw] font-black text-[#FF0000] uppercase tracking-tighter leading-none"
                style={{
                  transform: `translateX(${(1 - networkProgress) * -100}%)`,
                  opacity: networkProgress,
                }}
              >
                NETWORK.
              </h2>
            </div>
          </div>
        </div>

        {/* Cards Container - Stack from bottom */}
        <div
          className="absolute inset-0 z-20"
          style={{
            opacity: progress > 0.48 ? 1 : 0,
          }}
        >
          {stakeholders.map((s, i) => (
            <EcosystemCard
              key={i}
              index={i}
              title={s.title}
              subtitle={s.subtitle}
              desc={s.desc}
              progress={progress}
              totalCards={stakeholders.length}
            />
          ))}
        </div>
      </div>

      {/* Background Decor */}
      <div className="fixed right-0 top-1/2 -translate-y-1/2 pointer-events-none opacity-[0.02] select-none -z-10">
        <span className="text-[30vw] font-black text-black tracking-tighter uppercase whitespace-nowrap rotate-90 origin-center translate-x-1/2">
          ECOSYSTEM
        </span>
      </div>

      <div className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-multiply bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
    </section>
  );
};

export default EcosystemSection;
