import React from 'react';

export const GeometricBackground: React.FC = () => {
  // Generate wave paths - balanced waviness
  const generateWavePath = (
    yOffset: number,
    amplitude: number,
    frequency: number,
    phase: number = 0,
    width: number = 1920
  ): string => {
    let path = '';
    for (let x = -50; x <= width + 50; x += 8) {
      const wave1 = Math.sin((x * frequency * Math.PI * 1.8) / width + phase);
      const wave2 = Math.sin((x * frequency * Math.PI * 0.9) / width + phase * 1.5) * 0.4;
      const wave3 = Math.sin((x * frequency * Math.PI * 0.5) / width + phase * 2) * 0.2;
      const y = yOffset + (wave1 + wave2 + wave3) * amplitude;

      if (x === -50) {
        path += `M ${x} ${y}`;
      } else {
        path += ` L ${x} ${y}`;
      }
    }
    return path;
  };

  const waves = [
    // Background gray waves - very subtle
    { y: 10, amp: 4, freq: 1.2, phase: 0, color: 'rgba(180, 180, 185, 0.15)', width: 1 },
    { y: 20, amp: 5, freq: 1.0, phase: 1, color: 'rgba(170, 170, 175, 0.12)', width: 1 },
    { y: 35, amp: 6, freq: 0.8, phase: 2, color: 'rgba(160, 160, 165, 0.18)', width: 1.5 },

    // Mid-layer gray waves
    { y: 35, amp: 10, freq: 0.9, phase: 0.5, color: 'rgba(140, 140, 150, 0.2)', width: 1.5 },
    { y: 45, amp: -5, freq: 0.7, phase: 1.5, color: 'rgba(120, 120, 130, 0.22)', width: 2 },
    { y: 75, amp: 9, freq: 0.85, phase: 2.5, color: 'rgba(130, 130, 140, 0.18)', width: 1.5 },

    // Main accent waves - darker gray
    { y: 25, amp: 7, freq: 1.1, phase: 3, color: 'rgba(100, 100, 110, 0.25)', width: 2 },
    { y: 75, amp: 8, freq: 0.75, phase: 0.8, color: 'rgba(90, 90, 100, 0.2)', width: 2 },

    // Red accent waves - subtle
    { y: 35, amp: -9, freq: 0.65, phase: 1.2, color: 'rgba(255, 50, 50, 0.12)', width: 1.5 },
    { y: 65, amp: 5, freq: 0.95, phase: 2.2, color: 'rgba(255, 30, 30, 0.08)', width: 1 },

    // Foreground waves
    { y: 70, amp: 5, freq: 1.3, phase: 3.5, color: 'rgba(150, 150, 160, 0.12)', width: 1 },
    { y: 80, amp: 4, freq: 1.5, phase: 4, color: 'rgba(160, 160, 170, 0.1)', width: 1 },
    { y: 90, amp: 3, freq: 1.1, phase: 4.5, color: 'rgba(170, 170, 180, 0.08)', width: 1 },
  ];

  return (
    <div className="absolute inset-0 overflow-hidden pointer-events-none">
      {/* Soft gray background */}
      <div
        className="absolute inset-0"
        style={{
          background: 'linear-gradient(180deg, #f8f9fa 0%, #f3f4f6 50%, #eef0f2 100%)'
        }}
      />

      {/* SVG waves */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1920 100"
        preserveAspectRatio="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        {waves.map((wave, index) => (
          <path
            key={index}
            d={generateWavePath(wave.y, wave.amp, wave.freq, wave.phase)}
            fill="none"
            stroke={wave.color}
            strokeWidth={wave.width}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
    </div>
  );
};

export default GeometricBackground;
