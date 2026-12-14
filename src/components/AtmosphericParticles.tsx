import React, { useEffect, useRef } from 'react';
import { ParallaxRefValue } from '../hooks/useParallax';

export type AtmosphereMode = 'ambient' | 'converge' | 'gather' | 'celebrate';

interface AtmosphericParticlesProps {
  mode: AtmosphereMode;
  densityMultiplier: number;
  speedMultiplier: number;
  parallaxRef: React.MutableRefObject<ParallaxRefValue>;
  reducedMotion: boolean;
}

interface DustParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  alpha: number;
  twinkleSpeed: number;
  twinkleOffset: number;
  color: string;
  isConfetti: boolean;
  rot: number;
  rotSpeed: number;
}

const PALETTE = [
  '255, 249, 241', // Cloud white
  '244, 228, 199', // Champagne
  '245, 185, 156', // Warm peach
  '216, 180, 119', // Muted gold
  '185, 169, 216', // Soft lavender
];

export const AtmosphericParticles: React.FC<AtmosphericParticlesProps> = ({
  mode,
  densityMultiplier,
  speedMultiplier,
  parallaxRef,
  reducedMotion,
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const modeRef = useRef<AtmosphereMode>(mode);
  const prevModeRef = useRef<AtmosphereMode>(mode);

  useEffect(() => {
    prevModeRef.current = modeRef.current;
    modeRef.current = mode;
  }, [mode]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isMobile = width < 768;
    const baseCount = isMobile ? 65 : 135;
    const count = Math.max(25, Math.round(baseCount * densityMultiplier));

    const particles: DustParticle[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.25,
      vy: -(0.15 + Math.random() * 0.42),
      size: 1 + Math.random() * 2.8,
      alpha: 0.2 + Math.random() * 0.58,
      twinkleSpeed: 0.8 + Math.random() * 2.2,
      twinkleOffset: Math.random() * Math.PI * 2,
      color: PALETTE[idx % PALETTE.length],
      isConfetti: idx % 5 === 0,
      rot: Math.random() * Math.PI * 2,
      rotSpeed: (Math.random() - 0.5) * 0.05,
    }));

    let lastBurstMode: AtmosphereMode = modeRef.current;
    let rafId = 0;
    let lastTime = performance.now();

    const render = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000) * speedMultiplier;
      lastTime = now;

      if (document.hidden) {
        rafId = requestAnimationFrame(render);
        return;
      }

      const currentMode = modeRef.current;

      // Trigger golden burst impulse when transitioning into celebrate
      if (currentMode === 'celebrate' && lastBurstMode !== 'celebrate') {
        const cx = width * 0.5;
        const cy = height * 0.44;
        for (const p of particles) {
          const angle = Math.atan2(p.y - cy, p.x - cx) + (Math.random() - 0.5) * 0.6;
          const speed = 160 + Math.random() * 340;
          p.vx = Math.cos(angle) * speed;
          p.vy = Math.sin(angle) * speed - 60;
        }
      }
      lastBurstMode = currentMode;

      ctx.clearRect(0, 0, width, height);

      const px = parallaxRef.current.x * 16;
      const py = parallaxRef.current.y * 12;
      const cx = width * 0.5;
      const cy = height * 0.46;
      const t = now * 0.001;

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];

        if (!reducedMotion) {
          if (currentMode === 'converge' || currentMode === 'gather') {
            const dx = cx - p.x;
            const dy = cy - p.y;
            const dist = Math.hypot(dx, dy) + 1;
            const pull = currentMode === 'gather' ? 320 : 190;
            // Gentle spiral inward
            p.vx += (dx / dist) * pull * dt - (dy / dist) * 45 * dt;
            p.vy += (dy / dist) * pull * dt + (dx / dist) * 45 * dt;
            p.vx *= 0.94;
            p.vy *= 0.94;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
          } else if (currentMode === 'celebrate') {
            p.vx *= 0.975;
            p.vy = p.vy * 0.975 + 14 * dt; // very gentle floaty fall after burst
            p.x += (p.vx + Math.sin(t * 1.4 + p.twinkleOffset) * 16) * dt;
            p.y += p.vy * dt;
            p.rot += p.rotSpeed;

            if (p.y > height + 20) {
              p.y = -14;
              p.x = Math.random() * width;
              p.vy = 20 + Math.random() * 45;
              p.vx = (Math.random() - 0.5) * 35;
            }
          } else {
            // Ambient sky dust
            p.x += (p.vx * 24 + Math.sin(t * 0.6 + p.twinkleOffset) * 8) * dt;
            p.y += p.vy * 28 * dt;

            if (p.y < -15) {
              p.y = height + 15;
              p.x = Math.random() * width;
            }
            if (p.x < -15) p.x = width + 15;
            if (p.x > width + 15) p.x = -15;
          }
        }

        const twinkle =
          0.55 + 0.45 * Math.sin(t * p.twinkleSpeed + p.twinkleOffset);
        const alpha = Math.min(1, p.alpha * twinkle * (currentMode === 'celebrate' ? 1.25 : 1));
        const drawX = p.x + px * (0.4 + p.size * 0.15);
        const drawY = p.y + py * (0.4 + p.size * 0.15);

        if (currentMode === 'celebrate' && p.isConfetti) {
          ctx.save();
          ctx.translate(drawX, drawY);
          ctx.rotate(p.rot);
          ctx.fillStyle = `rgba(${p.color}, ${alpha})`;
          ctx.fillRect(-p.size * 1.3, -p.size * 0.55, p.size * 2.6, p.size * 1.1);
          ctx.restore();
        } else {
          // Soft sunlit mote with subtle bloom
          const r = p.size * (currentMode === 'gather' ? 1.35 : 1);
          const grad = ctx.createRadialGradient(drawX, drawY, 0, drawX, drawY, r * 2.5);
          grad.addColorStop(0, `rgba(${p.color}, ${alpha})`);
          grad.addColorStop(0.45, `rgba(${p.color}, ${alpha * 0.45})`);
          grad.addColorStop(1, `rgba(${p.color}, 0)`);
          ctx.fillStyle = grad;
          ctx.beginPath();
          ctx.arc(drawX, drawY, r * 2.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [densityMultiplier, speedMultiplier, parallaxRef, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 14,
      }}
    />
  );
};
