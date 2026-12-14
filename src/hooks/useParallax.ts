import { useEffect, useRef } from 'react';

export interface ParallaxRefValue {
  /** Normalized [-1, 1] pointer coordinates smoothed via damping */
  x: number;
  y: number;
}

/**
 * Tracks pointer movement (and gentle ambient drift on touch devices)
 * inside a mutable ref so 60 FPS animation loops read smooth parallax
 * without triggering React re-renders.
 */
export function useParallax(enabled = true) {
  const targetRef = useRef<ParallaxRefValue>({ x: 0, y: 0 });
  const currentRef = useRef<ParallaxRefValue>({ x: 0, y: 0 });

  useEffect(() => {
    if (!enabled) {
      targetRef.current = { x: 0, y: 0 };
      currentRef.current = { x: 0, y: 0 };
      return;
    }

    const handlePointerMove = (e: PointerEvent) => {
      const nx = (e.clientX / Math.max(1, window.innerWidth)) * 2 - 1;
      const ny = (e.clientY / Math.max(1, window.innerHeight)) * 2 - 1;
      targetRef.current.x = Math.max(-1, Math.min(1, nx));
      targetRef.current.y = Math.max(-1, Math.min(1, ny));
    };

    const handlePointerLeave = () => {
      targetRef.current.x = 0;
      targetRef.current.y = 0;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    let rafId = 0;
    const smoothLoop = () => {
      if (!document.hidden) {
        currentRef.current.x += (targetRef.current.x - currentRef.current.x) * 0.06;
        currentRef.current.y += (targetRef.current.y - currentRef.current.y) * 0.06;
      }
      rafId = requestAnimationFrame(smoothLoop);
    };
    rafId = requestAnimationFrame(smoothLoop);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('mouseleave', handlePointerLeave);
    };
  }, [enabled]);

  return currentRef;
}
