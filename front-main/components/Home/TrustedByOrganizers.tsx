import React from 'react';

const REVIEWS = [
  {
    name: "Alexey Petrov",
    role: "Lead Coordinator, TechFest",
    text: "EVNT.UZ completely transformed how we track participant activity. The real-time signals are a game changer for sponsors.",
    avatar: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&h=100&fit=crop&crop=face"
  },
  {
    name: "Elena Ivanova",
    role: "University Director of Placement",
    text: "The institutional validation badges have given our students a competitive edge that simply didn't exist before.",
    avatar: "https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&h=100&fit=crop&crop=face"
  },
  {
    name: "Murad Kasimov",
    role: "Founder, Startup Grind Tashkent",
    text: "Minimalist, powerful, and effective. Finally a platform that understands the high-tech needs of modern event organizers.",
    avatar: "https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=100&h=100&fit=crop&crop=face"
  },
  {
    name: "Sarah Chen",
    role: "Talent Acquisition, Global Tech",
    text: "We've hired three lead developers directly through the EVNT pipeline. The data verification is impeccable.",
    avatar: "https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&h=100&fit=crop&crop=face"
  },
  {
    name: "Dmitry Sokolov",
    role: "Event Architect",
    text: "Scaling our conferences became effortless once we integrated the automated credentialing system.",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&h=100&fit=crop&crop=face"
  },
  {
    name: "Nigora Alieva",
    role: "Academic Dean",
    text: "A bridge between student passion and professional reality. It is exactly what our ecosystem needed.",
    avatar: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&h=100&fit=crop&crop=face"
  }
];

const ReviewCard: React.FC<{ review: typeof REVIEWS[0] }> = ({ review }) => (
  <div
    className="flex-shrink-0 w-[280px] sm:w-[320px] md:w-[450px] h-[220px] sm:h-[250px] md:h-[280px] p-5 sm:p-6 md:p-8 mx-2 sm:mx-3 md:mx-4 bg-white border border-black/10 hover:border-[#FF0000]/30 transition-all group rounded-xl flex flex-col"
    style={{ boxShadow: '0 4px 20px rgba(0, 0, 0, 0.08)' }}
  >
    <div className="flex items-center space-x-3 sm:space-x-4 mb-4 sm:mb-5 md:mb-6">
      <img
        src={review.avatar}
        alt={review.name}
        className="w-10 h-10 sm:w-11 sm:h-11 md:w-12 md:h-12 rounded-full object-cover ring-2 ring-black/5 group-hover:ring-[#FF0000]/30 transition-all"
      />
      <div>
        <h4 className="text-xs sm:text-sm font-black uppercase tracking-tighter text-black group-hover:text-[#FF0000] transition-colors">{review.name}</h4>
        <p className="text-[8px] sm:text-[9px] md:text-[10px] font-mono text-black/40 uppercase tracking-widest">{review.role}</p>
      </div>
    </div>
    <p className="text-sm sm:text-base md:text-xl font-medium leading-tight text-black italic flex-grow">
      "{review.text}"
    </p>
    <div className="mt-auto h-px w-12 bg-[#FF0000]/40 group-hover:w-full transition-all duration-700"></div>
  </div>
);

export const TrustedByOrganizers: React.FC = () => {
  return (
    <section className="bg-white py-32 md:py-48 overflow-hidden">
      <div className="max-w-[1500px] mx-auto px-6 mb-20 text-center md:text-left">
        <div className="flex items-center space-x-4 mb-4 justify-center md:justify-start">
          <div className="w-12 h-px bg-[#FF0000]"></div>
          <span className="font-mono text-[10px] text-[#FF0000] uppercase tracking-[0.4em] font-bold">SOCIAL PROOF</span>
        </div>
        <h2 className="text-5xl md:text-8xl font-black uppercase tracking-tighter leading-none">
          <span className="text-black">TRUSTED BY</span> <br />
          <span className="text-[#FF0000]">ORGANIZERS.</span>
        </h2>
      </div>

      <div className="relative">
        <div className="flex animate-scroll-left hover:[animation-play-state:paused] w-max">
          {[...REVIEWS, ...REVIEWS].map((review, i) => (
            <ReviewCard key={i} review={review} />
          ))}
        </div>

        <div className="absolute inset-y-0 left-0 w-32 bg-gradient-to-r from-white to-transparent z-10 pointer-events-none"></div>
        <div className="absolute inset-y-0 right-0 w-32 bg-gradient-to-l from-white to-transparent z-10 pointer-events-none"></div>
      </div>

      <style>{`
        @keyframes scroll-left {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
        .animate-scroll-left {
          animation: scroll-left 40s linear infinite;
        }
      `}</style>
    </section>
  );
};

export default TrustedByOrganizers;
