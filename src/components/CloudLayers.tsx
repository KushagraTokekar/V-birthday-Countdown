import React, { useEffect, useRef } from 'react';
import { ParallaxRefValue } from '../hooks/useParallax';
import './CloudLayers.css';

interface CloudLayersProps {
  parallaxRef: React.MutableRefObject<ParallaxRefValue>;
  isTransitioning: boolean;
  isCelebrating: boolean;
  reducedMotion: boolean;
}

export const CloudLayers: React.FC<CloudLayersProps> = ({
  parallaxRef,
  isTransitioning,
  isCelebrating,
  reducedMotion,
}) => {
  const layerBackRef = useRef<HTMLDivElement>(null);
  const layerMidRef = useRef<HTMLDivElement>(null);
  const layerFrontRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (reducedMotion) return;
    let rafId = 0;

    const tick = () => {
      if (!document.hidden) {
        const { x, y } = parallaxRef.current;
        if (layerBackRef.current) {
          layerBackRef.current.style.transform = `translate3d(${x * -14}px, ${y * -8}px, 0)`;
        }
        if (layerMidRef.current) {
          layerMidRef.current.style.transform = `translate3d(${x * -26}px, ${y * -14}px, 0)`;
        }
        if (layerFrontRef.current) {
          layerFrontRef.current.style.transform = `translate3d(${x * -40}px, ${y * -20}px, 0)`;
        }
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [parallaxRef, reducedMotion]);

  return (
    <div
      className={`cloud-stage ${isCelebrating ? 'is-celebrating' : ''}`}
      aria-hidden="true"
    >
      {/* Back Soft Lavender-Peach Horizon Clouds */}
      <div className="cloud-parallax-wrap" ref={layerBackRef}>
        <div className="cloud-layer cloud-layer--back" />
      </div>

      {/* Middle Champagne & Sunlit Clouds */}
      <div className="cloud-parallax-wrap" ref={layerMidRef}>
        <div className="cloud-layer cloud-layer--mid" />
      </div>

      {/* Foreground Warm Cloud Wisps */}
      <div className="cloud-parallax-wrap" ref={layerFrontRef}>
        <div className="cloud-layer cloud-layer--front" />
      </div>

      {/* Cinematic Cloud Sweep during "Enter Our Little Universe" */}
      {isTransitioning && <div className="cloud-sweep-veil" />}
    </div>
  );
};
