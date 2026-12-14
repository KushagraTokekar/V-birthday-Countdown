import React, { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { MemoryPhoto } from '../config/birthdayConfig';
import { getImageCandidates } from '../utils/imageFallback';
import './PhotoLightbox.css';

interface PhotoLightboxProps {
  photos: MemoryPhoto[];
  activePhoto: MemoryPhoto | null;
  onClose: () => void;
  onChangePhoto: (photo: MemoryPhoto) => void;
}

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  photos,
  activePhoto,
  onClose,
  onChangePhoto,
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const touchStartX = useRef<number | null>(null);
  const [fallbackIdx, setFallbackIdx] = useState(0);

  const activeIndex = activePhoto
    ? photos.findIndex((p) => p.id === activePhoto.id)
    : -1;

  useEffect(() => {
    setFallbackIdx(0);
  }, [activePhoto?.id, activePhoto?.src]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (activePhoto) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [activePhoto]);

  useEffect(() => {
    if (!activePhoto) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        const next = photos[(activeIndex + 1) % photos.length];
        if (next) onChangePhoto(next);
      } else if (e.key === 'ArrowLeft') {
        const prev = photos[(activeIndex - 1 + photos.length) % photos.length];
        if (prev) onChangePhoto(prev);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [activePhoto, activeIndex, photos, onChangePhoto]);

  const goPrev = () => {
    if (activeIndex < 0) return;
    onChangePhoto(photos[(activeIndex - 1 + photos.length) % photos.length]);
  };

  const goNext = () => {
    if (activeIndex < 0) return;
    onChangePhoto(photos[(activeIndex + 1) % photos.length]);
  };

  const candidates = activePhoto ? getImageCandidates(activePhoto.src) : [];
  const currentSrc =
    candidates[Math.min(fallbackIdx, Math.max(0, candidates.length - 1))] ||
    activePhoto?.src ||
    '';

  return (
    <dialog
      ref={dialogRef}
      className="photo-lightbox"
      aria-label={activePhoto ? activePhoto.caption : 'Memory viewer'}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === dialogRef.current) onClose();
      }}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        touchStartX.current = null;
        if (Math.abs(dx) > 48) {
          if (dx > 0) goPrev();
          else goNext();
        }
      }}
    >
      {activePhoto && (
        <div className="lightbox-inner">
          <button
            type="button"
            className="lightbox-close"
            onClick={onClose}
            aria-label="Close memory viewer"
          >
            <X size={20} />
          </button>

          <button
            type="button"
            className="lightbox-nav lightbox-nav--prev"
            onClick={goPrev}
            aria-label="Previous memory"
          >
            <ChevronLeft size={24} />
          </button>

          <figure className="lightbox-polaroid">
            <div className="lightbox-image-frame">
              <img
                src={currentSrc}
                alt={activePhoto.caption}
                className="lightbox-img"
                onError={() => {
                  if (fallbackIdx + 1 < candidates.length) {
                    setFallbackIdx((i) => i + 1);
                  }
                }}
              />
            </div>

            <figcaption className="lightbox-meta">
              {activePhoto.dateLabel && (
                <span className="lightbox-date">{activePhoto.dateLabel}</span>
              )}
              <p className="lightbox-caption">{activePhoto.caption}</p>
              <span className="lightbox-counter">
                {activeIndex + 1} / {photos.length}
              </span>
            </figcaption>
          </figure>

          <button
            type="button"
            className="lightbox-nav lightbox-nav--next"
            onClick={goNext}
            aria-label="Next memory"
          >
            <ChevronRight size={24} />
          </button>
        </div>
      )}
    </dialog>
  );
};
