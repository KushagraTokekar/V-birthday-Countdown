import React, { useEffect } from 'react';
import { RotateCcw, Sparkles } from 'lucide-react';
import { birthdayConfig } from '../config/birthdayConfig';
import './BirthdayCelebration.css';

interface BirthdayCelebrationProps {
  active: boolean;
  phase: number; // 0..6
  isPreviewMode: boolean;
  onPhaseChange: (phase: number) => void;
  onExitPreview: () => void;
}

export const BirthdayCelebration: React.FC<BirthdayCelebrationProps> = ({
  active,
  phase,
  isPreviewMode,
  onPhaseChange,
  onExitPreview,
}) => {
  useEffect(() => {
    if (!active) {
      onPhaseChange(0);
      return;
    }

    // Sequenced 6-Phase Midnight Cinematic Climax
    onPhaseChange(1); // Sand particles lift into the sky

    const t2 = window.setTimeout(() => onPhaseChange(2), 1800); // Gather golden core
    const t3 = window.setTimeout(() => onPhaseChange(3), 3400); // Burst + HAPPY BIRTHDAY, VANSHIKA!
    const t4 = window.setTimeout(() => onPhaseChange(4), 4800); // Brighter golden sky & clouds
    const t5 = window.setTimeout(() => onPhaseChange(5), 6200); // Floating photos form memory collage
    const t6 = window.setTimeout(() => onPhaseChange(6), 9600); // Return photos & show heartfelt letter

    return () => {
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearTimeout(t4);
      window.clearTimeout(t5);
      window.clearTimeout(t6);
    };
  }, [active, onPhaseChange]);

  if (!active) return null;

  return (
    <section
      className={`celebration-overlay phase-${phase}`}
      aria-label="Birthday Celebration"
    >
      {/* Phase 2: Radiant Golden Core Gathering */}
      {phase === 2 && <div className="celebration-core-orb" aria-hidden="true" />}

      {/* Phase 3+: Headline Reveal */}
      {phase >= 3 && (
        <div className="celebration-headline-wrap">
          <div className="celebration-badge">
            <Sparkles size={14} aria-hidden="true" />
            <span>December 25, 2026</span>
          </div>
          <h1 className="celebration-headline">
            {birthdayConfig.celebration.headline}
          </h1>
        </div>
      )}

      {/* Phase 6: Personalized Birthday Letter */}
      {phase >= 6 && (
        <article className="celebration-letter-card">
          {birthdayConfig.celebration.paragraphs.map((para, i) => (
            <p key={i} className="celebration-letter-paragraph">
              {para}
            </p>
          ))}
          <p className="celebration-letter-closing">
            {birthdayConfig.celebration.closing}
          </p>

          {isPreviewMode && (
            <div className="celebration-preview-actions">
              <button
                type="button"
                className="celebration-return-btn"
                onClick={onExitPreview}
              >
                <RotateCcw size={14} aria-hidden="true" />
                <span>Return to Countdown</span>
              </button>
            </div>
          )}
        </article>
      )}
    </section>
  );
};
