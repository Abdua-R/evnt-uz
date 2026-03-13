import React, { useState, useEffect } from 'react';
import { Users } from 'lucide-react';

// Node component for Organizers/Hosts (top) and Users (bottom)
const PipelineNode: React.FC<{
  title: string;
  isUser?: boolean;
}> = ({ title, isUser = false }) => (
  <div className="group transition-transform duration-500 hover:scale-110 flex flex-col items-center">
    <div
      className={`w-[45px] h-[45px] sm:w-[50px] sm:h-[50px] md:w-[60px] md:h-[60px] bg-black/60 backdrop-blur-md border rounded-xl flex items-center justify-center relative overflow-hidden transition-colors ${
        isUser ? 'border-[#10b981]/50 group-hover:border-[#10b981]' : 'border-white/10 group-hover:border-[#FF0000]/50'
      }`}
      style={{ boxShadow: isUser ? '0 0 20px rgba(16, 185, 129, 0.2)' : '0 0 20px rgba(255, 77, 0, 0.2)' }}
    >
      <div className="absolute inset-0 bg-gradient-to-br from-white/5 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
      <div className={`transition-colors ${isUser ? 'text-[#10b981]/60 group-hover:text-[#10b981]' : 'text-white/40 group-hover:text-white'}`}>
        <Users className="w-[18px] h-[18px] sm:w-[20px] sm:h-[20px] md:w-[24px] md:h-[24px]" />
      </div>
    </div>
    <div className="mt-1 sm:mt-1.5 md:mt-2 text-center">
      <div className={`font-mono text-[7px] sm:text-[8px] md:text-[9px] uppercase tracking-tighter whitespace-nowrap ${isUser ? 'text-[#10b981]/60' : 'text-white/60'}`}>
        {title}
      </div>
    </div>
  </div>
);

interface PipelineSectionProps {
  isActive?: boolean;
}

export const PipelineSection: React.FC<PipelineSectionProps> = ({ isActive = true }) => {
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 450);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Позиции линий - ФИНАЛЬНЫЕ, НЕ МЕНЯТЬ
  const linePos = isMobile
    ? { p1: 55, p2: 140, p3: 225, p4: 310 }  // Mobile (<450px) - ФИНАЛЬНОЕ
    : { p1: 28, p2: 138, p3: 252, p4: 365 }; // Desktop/Tablet

  return (
    <section className="relative bg-black py-20 md:py-32 overflow-hidden">
      <div className="absolute inset-0 z-0 opacity-30 pointer-events-none overflow-hidden">
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[150%] h-[150%] bg-[radial-gradient(circle_at_center,#111_0%,transparent_70%)]"></div>
      </div>

      <div className="relative z-10 w-full max-w-[1200px] mx-auto px-6">
        {/* Title */}
        <div className="text-center mb-16 md:mb-24">
          <h2 className="text-white text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-tighter mb-2">
            The Engine of
          </h2>
          <h2 className="text-[#FF0000] text-4xl md:text-6xl lg:text-7xl font-black uppercase tracking-tighter mb-4">
            Digital Experiences
          </h2>
          <div className="flex items-center justify-center space-x-4">
            <div className="h-px w-12 bg-[#FF0000]/40"></div>
            <p className="text-white/30 font-mono text-[10px] uppercase tracking-[0.6em]">How it works?</p>
            <div className="h-px w-12 bg-[#FF0000]/40"></div>
          </div>
        </div>

        {/* Pipeline Container - scaled for mobile */}
        <div className="flex justify-center">
          <div
            className="relative origin-center"
            style={{
              width: '400px',
              height: '420px',
              transform: 'scale(var(--pipeline-scale, 1))'
            }}
          >
          {/* Top Row - Organizers/Hosts - positions via CSS vars */}
          <div className="absolute top-0 -translate-x-1/2 z-10" style={{ left: 'var(--icon-1)' }}>
            <PipelineNode title="Organizer" />
          </div>
          <div className="absolute top-0 -translate-x-1/2 z-10" style={{ left: 'var(--icon-2)' }}>
            <PipelineNode title="Host" />
          </div>
          <div className="absolute top-0 -translate-x-1/2 z-10" style={{ left: 'var(--icon-3)' }}>
            <PipelineNode title="Organizer" />
          </div>
          <div className="absolute top-0 -translate-x-1/2 z-10" style={{ left: 'var(--icon-4)' }}>
            <PipelineNode title="Host" />
          </div>

          {/* SVG Lines */}
          <svg
            className="absolute top-[65px] left-0 w-full pointer-events-none"
            viewBox="0 0 400 290"
            style={{ height: '290px' }}
          >
            <defs>
              <linearGradient id="flow-grad-red-v" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FF0000" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#FF0000" stopOpacity="1" />
                <stop offset="100%" stopColor="#FF0000" stopOpacity="0.2" />
              </linearGradient>
              <linearGradient id="flow-grad-green-v" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#10b981" stopOpacity="0.2" />
                <stop offset="50%" stopColor="#10b981" stopOpacity="1" />
                <stop offset="100%" stopColor="#10b981" stopOpacity="0.2" />
              </linearGradient>
              <style>{`
                @keyframes flow-red {
                  0% { stroke-dashoffset: 200; }
                  100% { stroke-dashoffset: 0; }
                }
                @keyframes flow-green {
                  0% { stroke-dashoffset: 200; }
                  100% { stroke-dashoffset: 0; }
                }
                .red-line {
                  stroke-dasharray: 12 188;
                  animation: ${isActive ? 'flow-red 2.5s linear infinite' : 'none'};
                }
                .green-line {
                  stroke-dasharray: 12 188;
                  animation: ${isActive ? 'flow-green 2.5s linear infinite' : 'none'};
                }
              `}</style>
            </defs>

            {/* Background lines - Top to Center */}
            <g opacity="0.12">
              <path d={`M ${linePos.p1} 0 Q ${linePos.p1} 72, 200 145`} stroke="white" strokeWidth="1" fill="none" />
              <path d={`M ${linePos.p2} 0 Q ${linePos.p2} 72, 200 145`} stroke="white" strokeWidth="1" fill="none" />
              <path d={`M ${linePos.p3} 0 Q ${linePos.p3} 72, 200 145`} stroke="white" strokeWidth="1" fill="none" />
              <path d={`M ${linePos.p4} 0 Q ${linePos.p4} 72, 200 145`} stroke="white" strokeWidth="1" fill="none" />
            </g>

            {/* Animated RED lines - From node 1 (left) */}
            <path d={`M ${linePos.p1} 0 Q ${linePos.p1} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '0s' }} />
            <path d={`M ${linePos.p1} 0 Q ${linePos.p1} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-0.5s' }} />
            <path d={`M ${linePos.p1} 0 Q ${linePos.p1} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-1s' }} />

            {/* Animated RED lines - From node 2 */}
            <path d={`M ${linePos.p2} 0 Q ${linePos.p2} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-0.625s' }} />
            <path d={`M ${linePos.p2} 0 Q ${linePos.p2} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-1.125s' }} />
            <path d={`M ${linePos.p2} 0 Q ${linePos.p2} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-1.625s' }} />

            {/* Animated RED lines - From node 3 */}
            <path d={`M ${linePos.p3} 0 Q ${linePos.p3} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-1.25s' }} />
            <path d={`M ${linePos.p3} 0 Q ${linePos.p3} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-1.75s' }} />
            <path d={`M ${linePos.p3} 0 Q ${linePos.p3} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-2.25s' }} />

            {/* Animated RED lines - From node 4 (right) */}
            <path d={`M ${linePos.p4} 0 Q ${linePos.p4} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-1.875s' }} />
            <path d={`M ${linePos.p4} 0 Q ${linePos.p4} 72, 200 145`} stroke="url(#flow-grad-red-v)" strokeWidth="2" fill="none" className="red-line" style={{ animationDelay: '-2.375s' }} />

            {/* Background lines - Center to Bottom */}
            <g opacity="0.12">
              <path d={`M 200 145 Q 200 218, ${linePos.p1} 290`} stroke="white" strokeWidth="1" fill="none" />
              <path d={`M 200 145 Q 200 218, ${linePos.p2} 290`} stroke="white" strokeWidth="1" fill="none" />
              <path d={`M 200 145 Q 200 218, ${linePos.p3} 290`} stroke="white" strokeWidth="1" fill="none" />
              <path d={`M 200 145 Q 200 218, ${linePos.p4} 290`} stroke="white" strokeWidth="1" fill="none" />
            </g>

            {/* GREEN lines burst - synced with red arrival at center */}
            <path d={`M 200 145 Q 200 218, ${linePos.p1} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.25s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p2} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.25s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p3} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.25s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p4} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.25s' }} />

            {/* Wave 2 */}
            <path d={`M 200 145 Q 200 218, ${linePos.p1} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.75s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p2} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.75s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p3} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.75s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p4} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-1.75s' }} />

            {/* Wave 3 */}
            <path d={`M 200 145 Q 200 218, ${linePos.p1} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-2.25s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p2} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-2.25s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p3} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-2.25s' }} />
            <path d={`M 200 145 Q 200 218, ${linePos.p4} 290`} stroke="url(#flow-grad-green-v)" strokeWidth="2" fill="none" className="green-line" style={{ animationDelay: '-2.25s' }} />
          </svg>

          {/* Center - Logo - positioned exactly between the two line intersections */}
          <div className="absolute left-1/2 top-[210px] -translate-x-1/2 -translate-y-1/2 z-20">
            <span className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tighter text-white whitespace-nowrap">
              EVNT<span className="text-[#FF0000]">.</span>UZ
            </span>
          </div>

          {/* Bottom Row - Users - positions via CSS vars */}
          <div className="absolute top-[355px] -translate-x-1/2" style={{ left: 'var(--icon-1)' }}>
            <PipelineNode title="Users" isUser />
          </div>
          <div className="absolute top-[355px] -translate-x-1/2" style={{ left: 'var(--icon-2)' }}>
            <PipelineNode title="Users" isUser />
          </div>
          <div className="absolute top-[355px] -translate-x-1/2" style={{ left: 'var(--icon-3)' }}>
            <PipelineNode title="Users" isUser />
          </div>
          <div className="absolute top-[355px] -translate-x-1/2" style={{ left: 'var(--icon-4)' }}>
            <PipelineNode title="Users" isUser />
          </div>
        </div>
        </div>

        {/* CSS for responsive scaling and icon positions */}
        <style>{`
          /* Mobile (<450px) - ФИНАЛЬНЫЕ ЗНАЧЕНИЯ, НЕ МЕНЯТЬ */
          @media (max-width: 450px) {
            :root {
              --pipeline-scale: 0.85;
              --icon-1: 55px;   /* ФИНАЛЬНОЕ */
              --icon-2: 140px;  /* ФИНАЛЬНОЕ */
              --icon-3: 225px;  /* ФИНАЛЬНОЕ */
              --icon-4: 310px;  /* ФИНАЛЬНОЕ */
            }
          }
          /* Tablet (450-640px) - можешь менять эти значения */
          @media (min-width: 450px) and (max-width: 640px) {
            :root {
              --pipeline-scale: 0.95;
              --icon-1: 28px;
              --icon-2: 138px;
              --icon-3: 252px;
              --icon-4: 365px;
            }
          }
          /* Desktop (641px+) */
          @media (min-width: 641px) {
            :root {
              --pipeline-scale: 1;
              --icon-1: 28px;
              --icon-2: 138px;
              --icon-3: 252px;
              --icon-4: 365px;
            }
          }
        `}</style>
      </div>

      <div className="absolute inset-0 pointer-events-none opacity-[0.03] mix-blend-screen bg-[url('https://grainy-gradients.vercel.app/noise.svg')]"></div>
    </section>
  );
};

export default PipelineSection;
