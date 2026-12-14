import React, { useCallback, useMemo, useState } from 'react';
import { Sparkles, RotateCcw } from 'lucide-react';
import { birthdayConfig, MemoryPhoto } from './config/birthdayConfig';
import { useCountdown } from './hooks/useCountdown';
import { useParallax } from './hooks/useParallax';
import { useReducedMotion } from './hooks/useReducedMotion';
import { CloudLayers } from './components/CloudLayers';
import {
  AtmosphereMode,
  AtmosphericParticles,
} from './components/AtmosphericParticles';
import { IntroScreen } from './components/IntroScreen';
import { MainBackground } from './components/MainBackground';
import { ParticleCountdown } from './components/ParticleCountdown';
import { FloatingPhotos } from './components/FloatingPhotos';
import { PhotoLightbox } from './components/PhotoLightbox';
import { EmotionalMessages } from './components/EmotionalMessages';
import { BirthdayCelebration } from './components/BirthdayCelebration';
import { MusicController } from './components/MusicController';

export const App: React.FC = () => {
  const timeLeft = useCountdown(birthdayConfig.targetDateISO);
  const reducedMotion = useReducedMotion();
  const parallaxRef = useParallax(!reducedMotion);

  const [introDone, setIntroDone] = useState(false);
  const [introTransitioning, setIntroTransitioning] = useState(false);
  const [skippedIntro, setSkippedIntro] = useState(false);
  const [musicPlaySignal, setMusicPlaySignal] = useState(0);

  const [selectedPhoto, setSelectedPhoto] = useState<MemoryPhoto | null>(null);
  const [previewCelebration, setPreviewCelebration] = useState(false);
  const [celebrationPhase, setCelebrationPhase] = useState(0);
  const [blueprintReplayKey, setBlueprintReplayKey] = useState(0);

  const isCelebrating = timeLeft.isComplete || previewCelebration;

  const atmosphereMode: AtmosphereMode = useMemo(() => {
    if (isCelebrating) {
      if (celebrationPhase === 2) return 'gather';
      if (celebrationPhase >= 3) return 'celebrate';
      return 'ambient';
    }
    if (introTransitioning && !introDone) return 'converge';
    return 'ambient';
  }, [isCelebrating, celebrationPhase, introTransitioning, introDone]);

  const handleBeginIntroTransition = useCallback(() => {
    setIntroTransitioning(true);
  }, []);

  const handleIntroComplete = useCallback((skipped: boolean) => {
    setSkippedIntro(skipped);
    setIntroDone(true);
    setIntroTransitioning(false);
    if (!skipped) {
      setMusicPlaySignal((n) => n + 1);
    }
  }, []);

  const handleReplayReveal = () => {
    setSkippedIntro(false);
    setBlueprintReplayKey((k) => k + 1);
  };

  return (
    <div
      className={`app-shell ${isCelebrating ? 'is-celebrating' : ''}`}
      data-celebrating={isCelebrating}
    >
      {/* Atmospheric Sky Layers */}
      <CloudLayers
        parallaxRef={parallaxRef}
        isTransitioning={introTransitioning}
        isCelebrating={isCelebrating}
        reducedMotion={reducedMotion}
      />

      <div className="sun-rays-overlay" aria-hidden="true" />

      <AtmosphericParticles
        mode={atmosphereMode}
        densityMultiplier={birthdayConfig.animation.particleDensity}
        speedMultiplier={birthdayConfig.animation.speedMultiplier}
        parallaxRef={parallaxRef}
        reducedMotion={reducedMotion}
      />

      {/* Subtle Dedication Title */}
      <header
        className={`memory-header ${introDone ? 'is-visible' : ''}`}
        aria-label="Dedication"
      >
        <p className="memory-header-title">For {birthdayConfig.personName}</p>
        <p className="memory-header-sub">A sky full of memories</p>
      </header>

      {/* Top-Right HUD Controls (Sound + Subtle Midnight Preview / Replay) */}
      <nav className="hud-controls" aria-label="Experience controls">
        {introDone && !isCelebrating && (
          <>
            <button
              type="button"
              className="hud-pill"
              onClick={handleReplayReveal}
              title="Replay blueprint reconstruction"
            >
              <RotateCcw size={14} aria-hidden="true" />
              <span className="hud-pill-text">Replay Reveal</span>
            </button>

            <button
              type="button"
              className="hud-pill"
              onClick={() => setPreviewCelebration(true)}
              title="Preview midnight birthday celebration"
            >
              <Sparkles size={14} aria-hidden="true" />
              <span className="hud-pill-text">Dec 25 Preview</span>
            </button>
          </>
        )}

        <MusicController
          src={birthdayConfig.audio.src}
          trackTitle={birthdayConfig.audio.trackTitle}
          targetVolume={birthdayConfig.audio.volume}
          externalPlaySignal={musicPlaySignal}
        />
      </nav>

      {/* Main Centered Composition: Emotional Sky Message -> Blueprint Photo -> Sand Countdown */}
      <main className="main-stage">
        <EmotionalMessages
          messages={birthdayConfig.emotionalMessages}
          active={introDone}
          intervalMs={birthdayConfig.animation.messageIntervalMs}
          visibleMs={birthdayConfig.animation.messageVisibleMs}
          isCelebrating={isCelebrating}
        />

        <MainBackground
          key={blueprintReplayKey}
          photoSrc={birthdayConfig.media.mainBackgroundPhoto}
          blueprintSrc={birthdayConfig.media.blueprintPhoto}
          revealed={introDone}
          skipAnimation={skippedIntro && blueprintReplayKey === 0}
          blueprintDurationMs={birthdayConfig.animation.blueprintDurationMs}
          parallaxRef={parallaxRef}
          reducedMotion={reducedMotion}
          isCelebrating={isCelebrating}
        />

        <ParticleCountdown
          timeLeft={timeLeft}
          started={introDone}
          skipIntro={skippedIntro}
          densityMultiplier={birthdayConfig.animation.particleDensity}
          speedMultiplier={birthdayConfig.animation.speedMultiplier}
          reducedMotion={reducedMotion}
          isCelebrating={isCelebrating}
        />
      </main>

      {/* Floating Polaroid Memories */}
      <FloatingPhotos
        photos={birthdayConfig.media.floatingPhotos}
        visible={introDone}
        skipIntro={skippedIntro}
        parallaxRef={parallaxRef}
        reducedMotion={reducedMotion}
        celebrationPhase={celebrationPhase}
        onSelectPhoto={setSelectedPhoto}
      />

      {/* Fullscreen Lightbox Viewer */}
      <PhotoLightbox
        photos={birthdayConfig.media.floatingPhotos}
        activePhoto={selectedPhoto}
        onClose={() => setSelectedPhoto(null)}
        onChangePhoto={setSelectedPhoto}
      />

      {/* Midnight Celebration Climax */}
      <BirthdayCelebration
        active={isCelebrating}
        phase={celebrationPhase}
        isPreviewMode={previewCelebration && !timeLeft.isComplete}
        onPhaseChange={setCelebrationPhase}
        onExitPreview={() => setPreviewCelebration(false)}
      />

      {/* Introductory Sequence */}
      {!introDone && (
        <IntroScreen
          onBeginTransition={handleBeginIntroTransition}
          onComplete={handleIntroComplete}
          reducedMotion={reducedMotion}
        />
      )}

      {/* Cinematic Vignette & Film Grain */}
      <div className="cinematic-vignette" aria-hidden="true" />
      <div className="film-grain" aria-hidden="true" />
    </div>
  );
};

export default App;
