import React, { useRef, useEffect, useMemo } from 'react';

interface NetworkParticlesProps {
  isAnimating: boolean;
}

export const NetworkParticles: React.FC<NetworkParticlesProps> = ({ isAnimating }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const animationRef = useRef<number>(0);
  const particlesRef = useRef<Array<{
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
  }>>([]);

  const CONNECTION_DISTANCE = 150;

  useMemo(() => {
    const particles: typeof particlesRef.current = [];
    const numParticles = 50;
    for (let i = 0; i < numParticles; i++) {
      particles.push({
        x: Math.random() * 100,
        y: Math.random() * 100,
        vx: (Math.random() - 0.5) * 0.02,
        vy: (Math.random() - 0.5) * 0.02,
        size: Math.random() * 2 + 1.5,
      });
    }
    particlesRef.current = particles;
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const resizeCanvas = () => {
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.scale(dpr, dpr);
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);

    const animate = () => {
      if (!canvas || !ctx) return;

      ctx.clearRect(0, 0, width, height);

      const particles = particlesRef.current;

      if (isAnimating) {
        particles.forEach((p) => {
          p.x += p.vx;
          p.y += p.vy;

          if (p.x < 0 || p.x > 100) p.vx *= -1;
          if (p.y < 0 || p.y > 100) p.vy *= -1;

          p.x = Math.max(0, Math.min(100, p.x));
          p.y = Math.max(0, Math.min(100, p.y));
        });
      }

      // Draw connecting lines
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];
        const p1x = (p1.x / 100) * width;
        const p1y = (p1.y / 100) * height;

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const p2x = (p2.x / 100) * width;
          const p2y = (p2.y / 100) * height;

          const dx = p1x - p2x;
          const dy = p1y - p2y;
          const distance = Math.sqrt(dx * dx + dy * dy);

          if (distance < CONNECTION_DISTANCE) {
            const opacity = (1 - distance / CONNECTION_DISTANCE) * 0.15;
            ctx.beginPath();
            ctx.moveTo(p1x, p1y);
            ctx.lineTo(p2x, p2y);
            ctx.strokeStyle = `rgba(0, 0, 0, ${opacity})`;
            ctx.lineWidth = 1;
            ctx.stroke();
          }
        }
      }

      // Draw triangles
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];
        const p1x = (p1.x / 100) * width;
        const p1y = (p1.y / 100) * height;

        for (let j = i + 1; j < particles.length; j++) {
          const p2 = particles[j];
          const p2x = (p2.x / 100) * width;
          const p2y = (p2.y / 100) * height;

          const d12 = Math.sqrt((p1x - p2x) ** 2 + (p1y - p2y) ** 2);
          if (d12 > CONNECTION_DISTANCE * 0.8) continue;

          for (let k = j + 1; k < particles.length; k++) {
            const p3 = particles[k];
            const p3x = (p3.x / 100) * width;
            const p3y = (p3.y / 100) * height;

            const d13 = Math.sqrt((p1x - p3x) ** 2 + (p1y - p3y) ** 2);
            const d23 = Math.sqrt((p2x - p3x) ** 2 + (p2y - p3y) ** 2);

            if (d13 < CONNECTION_DISTANCE * 0.8 && d23 < CONNECTION_DISTANCE * 0.8) {
              const avgDist = (d12 + d13 + d23) / 3;
              const opacity = (1 - avgDist / (CONNECTION_DISTANCE * 0.8)) * 0.03;

              ctx.beginPath();
              ctx.moveTo(p1x, p1y);
              ctx.lineTo(p2x, p2y);
              ctx.lineTo(p3x, p3y);
              ctx.closePath();
              ctx.fillStyle = `rgba(0, 0, 0, ${opacity})`;
              ctx.fill();
            }
          }
        }
      }

      // Draw particles
      particles.forEach((p) => {
        const px = (p.x / 100) * width;
        const py = (p.y / 100) * height;

        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fillStyle = 'rgba(0, 0, 0, 0.25)';
        ctx.fill();
      });

      animationRef.current = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener('resize', resizeCanvas);
      cancelAnimationFrame(animationRef.current);
    };
  }, [isAnimating]);

  return (
    <canvas
      ref={canvasRef}
      className="absolute inset-0 w-full h-full pointer-events-none"
      style={{ zIndex: 1 }}
    />
  );
};

export default NetworkParticles;
