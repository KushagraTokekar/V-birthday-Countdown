import React, { useEffect, useRef } from 'react';
import { ParallaxRefValue } from '../hooks/useParallax';
import { BlueprintReveal } from './BlueprintReveal';
import './MainBackground.css';

interface MainBackgroundProps {
  photoSrc: string;
  blueprintSrc?: string;
  revealed: boolean;
  skipAnimation: boolean;
  blueprintDurationMs: number;
  parallaxRef: React.MutableRefObject<ParallaxRefValue>;
  reducedMotion: boolean;
  isCelebrating: boolean;
}

export const MainBackground: React.FC<MainBackgroundProps> = ({
  photoSrc,
  blueprintSrc,
  revealed,
  skipAnimation,
  blueprintDurationMs,
  parallaxRef,
  reducedMotion,
  isCelebrating,
}) => {
  const anchorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const tick = () => {
      if (!document.hidden && anchorRef.current) {
        const { x, y } = parallaxRef.current;
        anchorRef.current.style.transform = `translate3d(${x * -9}px, ${y * -6}px, 0)`;
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [parallaxRef, reducedMotion]);

  return (
    <div
      className={`main-bg-anchor ${revealed ? 'is-revealed' : ''}`}
      ref={anchorRef}
    >
      <div className="main-bg-ambient-glow" aria-hidden="true" />
      <BlueprintReveal
        photoSrc={photoSrc}
        blueprintSrc={blueprintSrc}
        started={revealed}
        skipAnimation={skipAnimation}
        durationMs={blueprintDurationMs}
        reducedMotion={reducedMotion}
        isCelebrating={isCelebrating}
      />
    </div>
  );
};
