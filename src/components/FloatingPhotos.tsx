import React, { useEffect, useRef, useState } from 'react';
import { MemoryPhoto } from '../config/birthdayConfig';
import { ParallaxRefValue } from '../hooks/useParallax';
import { getImageCandidates } from '../utils/imageFallback';
import './FloatingPhotos.css';

interface FloatingPhotosProps {
  photos: MemoryPhoto[];
  visible: boolean;
  skipIntro: boolean;
  parallaxRef: React.MutableRefObject<ParallaxRefValue>;
  reducedMotion: boolean;
  celebrationPhase: number;
  onSelectPhoto: (photo: MemoryPhoto) => void;
}

interface DriftParams {
  freqX: number;
  freqY: number;
  freqRot: number;
  freqScale: number;
  ampX: number;
  ampY: number;
  ampRot: number;
  phase: number;
}

interface CardInteractionState {
  offsetX: number;
  offsetY: number;
  vx: number;
  vy: number;
  tiltX: number;
  tiltY: number;
  targetTiltX: number;
  targetTiltY: number;
  dragging: boolean;
  dragStartX: number;
  dragStartY: number;
  dragBaseX: number;
  dragBaseY: number;
  movedDistance: number;
  pointerId: number | null;
}

export const FloatingPhotos: React.FC<FloatingPhotosProps> = ({
  photos,
  visible,
  skipIntro,
  parallaxRef,
  reducedMotion,
  celebrationPhase,
  onSelectPhoto,
}) => {
  const cardRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const sheenRefs = useRef<Array<HTMLDivElement | null>>([]);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [photoAspects, setPhotoAspects] = useState<Record<string, number>>({});
  const [resolvedSrcs, setResolvedSrcs] = useState<Record<string, string>>({});
  const fallbackIndexRef = useRef<Record<string, number>>({});

  const [isMobile, setIsMobile] = useState<boolean>(() =>
    typeof window !== 'undefined' ? window.innerWidth < 768 : false
  );

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const visiblePhotos = isMobile
    ? photos.filter((p) => !p.hideOnMobile)
    : photos;

  const driftParamsRef = useRef<DriftParams[]>([]);
  if (driftParamsRef.current.length !== photos.length) {
    driftParamsRef.current = photos.map((_, idx) => ({
      freqX: 0.22 + (idx % 5) * 0.055,
      freqY: 0.28 + ((idx + 2) % 4) * 0.06,
      freqRot: 0.19 + (idx % 3) * 0.05,
      freqScale: 0.16 + (idx % 4) * 0.04,
      ampX: 8 + (idx % 3) * 5,
      ampY: 10 + ((idx + 1) % 3) * 5,
      ampRot: 1.8 + (idx % 3) * 0.8,
      phase: idx * 1.37,
    }));
  }

  const interactionRef = useRef<Record<string, CardInteractionState>>({});
  const getCardState = (id: string): CardInteractionState => {
    if (!interactionRef.current[id]) {
      interactionRef.current[id] = {
        offsetX: 0,
        offsetY: 0,
        vx: 0,
        vy: 0,
        tiltX: 0,
        tiltY: 0,
        targetTiltX: 0,
        targetTiltY: 0,
        dragging: false,
        dragStartX: 0,
        dragStartY: 0,
        dragBaseX: 0,
        dragBaseY: 0,
        movedDistance: 0,
        pointerId: null,
      };
    }
    return interactionRef.current[id];
  };

  const cursorPosRef = useRef<{ x: number; y: number; active: boolean }>({
    x: -9999,
    y: -9999,
    active: false,
  });

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      cursorPosRef.current = { x: e.clientX, y: e.clientY, active: true };
    };
    const onLeave = () => {
      cursorPosRef.current.active = false;
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    document.addEventListener('mouseleave', onLeave);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.removeEventListener('mouseleave', onLeave);
    };
  }, []);

  useEffect(() => {
    if (!visible) return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!document.hidden) {
        const t = now * 0.001;
        const { x: px, y: py } = parallaxRef.current;
        const inCollage = celebrationPhase === 5;
        const vw = window.innerWidth;
        const vh = window.innerHeight;
        const cursor = cursorPosRef.current;

        visiblePhotos.forEach((photo, idx) => {
          const el = cardRefs.current[idx];
          if (!el) return;

          const state = getCardState(photo.id);
          const isHovered = hoveredId === photo.id;
          const d = driftParamsRef.current[idx % driftParamsRef.current.length];
          const pos = isMobile && photo.mobilePos ? photo.mobilePos : photo.desktopPos;
          const baseX = (pos.x / 100) * vw;
          const baseY = (pos.y / 100) * vh;

          if (inCollage) {
            const angle = (idx / visiblePhotos.length) * Math.PI * 2 - Math.PI / 2;
            const rx = Math.min(vw * 0.31, 320);
            const ry = Math.min(vh * 0.24, 190);
            const targetX = vw * 0.5 + Math.cos(angle) * rx;
            const targetY = vh * 0.45 + Math.sin(angle) * ry;

            el.style.transform = `translate3d(${targetX - baseX}px, ${
              targetY - baseY
            }px, 0) rotate(${Math.sin(angle) * 6}deg) scale(1.04)`;
            return;
          }

          state.tiltX += (state.targetTiltX - state.tiltX) * 0.14;
          state.tiltY += (state.targetTiltY - state.tiltY) * 0.14;

          if (!state.dragging) {
            state.offsetX += state.vx * dt;
            state.offsetY += state.vy * dt;
            state.vx *= 0.92;
            state.vy *= 0.92;

            state.vx += -state.offsetX * 0.65 * dt;
            state.vy += -state.offsetY * 0.65 * dt;

            const curScreenX = baseX + state.offsetX;
            const curScreenY = baseY + state.offsetY;
            if (curScreenX < 55) state.vx += (55 - curScreenX) * 14 * dt;
            if (curScreenX > vw - 55) state.vx += (vw - 55 - curScreenX) * 14 * dt;
            if (curScreenY < 60) state.vy += (60 - curScreenY) * 14 * dt;
            if (curScreenY > vh - 60) state.vy += (vh - 60 - curScreenY) * 14 * dt;

            if (cursor.active && !isHovered && !reducedMotion) {
              const dx = curScreenX - cursor.x;
              const dy = curScreenY - cursor.y;
              const dist = Math.hypot(dx, dy);
              if (dist < 140 && dist > 1) {
                const force = (1 - dist / 140) * 110 * dt;
                state.vx += (dx / dist) * force;
                state.vy += (dy / dist) * force;
              }
            }
          }

          if (reducedMotion) {
            const rot = isHovered || state.dragging ? 0 : photo.rotation;
            const scale = state.dragging ? 1.09 : isHovered ? 1.12 : 1;
            el.style.transform = `translate3d(${state.offsetX}px, ${state.offsetY}px, 0) rotate(${rot}deg) scale(${scale})`;
            return;
          }

          const driftScale = state.dragging ? 0.15 : isHovered ? 0.25 : 1;
          const driftX = Math.sin(t * d.freqX + d.phase) * d.ampX * driftScale;
          const driftY = Math.cos(t * d.freqY + d.phase * 1.1) * d.ampY * driftScale;
          const driftRot = Math.sin(t * d.freqRot + d.phase) * d.ampRot * driftScale;
          const depthBreathing =
            state.dragging
              ? 1.08
              : isHovered
                ? 1.13
                : 1 + Math.sin(t * d.freqScale + d.phase) * 0.032;

          const parX = state.dragging ? 0 : px * 24 * photo.depth;
          const parY = state.dragging ? 0 : py * 18 * photo.depth;
          const rotZ =
            state.dragging || isHovered
              ? state.vx * 0.012
              : photo.rotation + driftRot;

          el.style.transform = `perspective(760px) translate3d(${(
            state.offsetX +
            driftX +
            parX
          ).toFixed(2)}px, ${(state.offsetY + driftY + parY).toFixed(
            2
          )}px, 0) rotateX(${state.tiltX.toFixed(2)}deg) rotateY(${state.tiltY.toFixed(
            2
          )}deg) rotateZ(${rotZ.toFixed(2)}deg) scale(${depthBreathing.toFixed(3)})`;
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [
    visible,
    visiblePhotos,
    parallaxRef,
    reducedMotion,
    hoveredId,
    celebrationPhase,
    isMobile,
  ]);

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLButtonElement>,
    photo: MemoryPhoto
  ) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    const state = getCardState(photo.id);
    state.dragging = true;
    state.pointerId = e.pointerId;
    state.dragStartX = e.clientX;
    state.dragStartY = e.clientY;
    state.dragBaseX = state.offsetX;
    state.dragBaseY = state.offsetY;
    state.movedDistance = 0;
    state.vx = 0;
    state.vy = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingId(photo.id);
  };

  const handleCardPointerMove = (
    e: React.PointerEvent<HTMLButtonElement>,
    photo: MemoryPhoto,
    index: number
  ) => {
    const state = getCardState(photo.id);
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / Math.max(1, rect.width) - 0.5;
    const relY = (e.clientY - rect.top) / Math.max(1, rect.height) - 0.5;

    state.targetTiltY = relX * 16;
    state.targetTiltX = -relY * 16;

    const sheenEl = sheenRefs.current[index];
    if (sheenEl) {
      const gx = (relX + 0.5) * 100;
      const gy = (relY + 0.5) * 100;
      sheenEl.style.background = `radial-gradient(circle at ${gx}% ${gy}%, rgba(255, 249, 241, 0.36) 0%, rgba(245, 185, 156, 0.14) 40%, transparent 72%)`;
    }

    if (state.dragging && state.pointerId === e.pointerId) {
      const dx = e.clientX - state.dragStartX;
      const dy = e.clientY - state.dragStartY;
      const prevOffX = state.offsetX;
      const prevOffY = state.offsetY;
      state.offsetX = state.dragBaseX + dx;
      state.offsetY = state.dragBaseY + dy;
      state.vx = (state.offsetX - prevOffX) * 28;
      state.vy = (state.offsetY - prevOffY) * 28;
      state.movedDistance = Math.max(state.movedDistance, Math.hypot(dx, dy));
    }
  };

  const handleCardPointerUp = (
    e: React.PointerEvent<HTMLButtonElement>,
    photo: MemoryPhoto
  ) => {
    const state = getCardState(photo.id);
    if (!state.dragging) return;
    state.dragging = false;
    state.pointerId = null;
    setDraggingId(null);

    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }

    if (state.movedDistance < 7) {
      const effectiveSrc = resolvedSrcs[photo.id] || photo.src;
      onSelectPhoto({ ...photo, src: effectiveSrc });
    }
  };

  const handleCardPointerLeave = (photo: MemoryPhoto, index: number) => {
    const state = getCardState(photo.id);
    state.targetTiltX = 0;
    state.targetTiltY = 0;
    const sheenEl = sheenRefs.current[index];
    if (sheenEl) {
      sheenEl.style.background = '';
    }
    if (!isMobile) setHoveredId(null);
  };

  const handleImgLoad = (
    photo: MemoryPhoto,
    e: React.SyntheticEvent<HTMLImageElement>
  ) => {
    const { naturalWidth, naturalHeight } = e.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      const ratio = naturalWidth / naturalHeight;
      setPhotoAspects((prev) =>
        prev[photo.id] === ratio ? prev : { ...prev, [photo.id]: ratio }
      );
    }
  };

  const handleImgError = (photo: MemoryPhoto) => {
    const candidates = getImageCandidates(photo.src);
    const nextIdx = (fallbackIndexRef.current[photo.id] ?? 0) + 1;
    if (nextIdx < candidates.length) {
      fallbackIndexRef.current[photo.id] = nextIdx;
      setResolvedSrcs((prev) => ({ ...prev, [photo.id]: candidates[nextIdx] }));
    }
  };

  return (
    <div
      className={`floating-photos-layer ${visible ? 'is-visible' : ''} ${
        celebrationPhase === 5 ? 'is-collage' : ''
      }`}
      aria-label="Floating memory photographs"
    >
      {visiblePhotos.map((photo, index) => {
        const pos = isMobile && photo.mobilePos ? photo.mobilePos : photo.desktopPos;
        const entranceDelay = skipIntro ? index * 70 : 450 + index * 240;
        const isHovered = hoveredId === photo.id;
        const isDragging = draggingId === photo.id;
        const ratio = photoAspects[photo.id] ?? 1;
        // Scale width smoothly by sqrt(ratio) so portrait and landscape cards have balanced visual area
        const areaScale = Math.max(0.76, Math.min(1.28, Math.sqrt(ratio)));
        const activeSrc = resolvedSrcs[photo.id] || photo.src;

        return (
          <div
            key={photo.id}
            className={`polaroid-anchor polaroid-size--${photo.size}`}
            style={{
              left: `${pos.x}%`,
              top: `${pos.y}%`,
              zIndex: isDragging ? 52 : isHovered ? 48 : Math.round(18 + photo.depth * 8),
              transitionDelay: `${entranceDelay}ms`,
            }}
          >
            <button
              ref={(el) => {
                cardRefs.current[index] = el;
              }}
              type="button"
              className={`polaroid-card ${isHovered ? 'is-hovered' : ''} ${
                isDragging ? 'is-dragging' : ''
              } ${photo.depth < 0.85 ? 'is-far' : ''}`}
              style={
                {
                  '--aspect-scale': areaScale.toFixed(3),
                } as React.CSSProperties
              }
              onPointerEnter={() => !isMobile && setHoveredId(photo.id)}
              onPointerLeave={() => handleCardPointerLeave(photo, index)}
              onPointerDown={(e) => handleCardPointerDown(e, photo)}
              onPointerMove={(e) => handleCardPointerMove(e, photo, index)}
              onPointerUp={(e) => handleCardPointerUp(e, photo)}
              onPointerCancel={(e) => handleCardPointerUp(e, photo)}
              onFocus={() => setHoveredId(photo.id)}
              onBlur={() => setHoveredId(null)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelectPhoto({ ...photo, src: activeSrc });
                }
              }}
              aria-label={`Memory: ${photo.caption}. Drag to move or click to view larger.`}
            >
              <div
                className="polaroid-photo-wrap"
                style={{ aspectRatio: String(ratio) }}
              >
                <img
                  src={activeSrc}
                  alt={photo.caption}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  className="polaroid-img"
                  onLoad={(e) => handleImgLoad(photo, e)}
                  onError={() => handleImgError(photo)}
                />
                <div
                  ref={(el) => {
                    sheenRefs.current[index] = el;
                  }}
                  className="polaroid-sun-sheen"
                  aria-hidden="true"
                />
              </div>

              <div className="polaroid-caption-strip">
                <span className="polaroid-caption-text">{photo.caption}</span>
              </div>
            </button>
          </div>
        );
      })}
    </div>
  );
};
