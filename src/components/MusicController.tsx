import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import './MusicController.css';

interface MusicControllerProps {
  src: string;
  trackTitle: string;
  targetVolume: number;
  externalPlaySignal: number; // Increments only after explicit user interaction
}

export const MusicController: React.FC<MusicControllerProps> = ({
  src,
  trackTitle,
  targetVolume,
  externalPlaySignal,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fadeTimerRef = useRef<number | undefined>(undefined);
  const synthCtxRef = useRef<AudioContext | null>(null);
  const synthTimerRef = useRef<number | undefined>(undefined);
  const [isPlaying, setIsPlaying] = useState(false);
  const [usingSynthFallback, setUsingSynthFallback] = useState(false);

  const stopSynthPad = useCallback(() => {
    if (synthTimerRef.current) {
      window.clearInterval(synthTimerRef.current);
      synthTimerRef.current = undefined;
    }
    if (synthCtxRef.current) {
      synthCtxRef.current.close().catch(() => {});
      synthCtxRef.current = null;
    }
  }, []);

  // Gentle sunset ambient chord synthesizer fallback if external file fails
  const startSynthPad = useCallback(() => {
    stopSynthPad();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    synthCtxRef.current = ctx;

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, ctx.currentTime);
    master.gain.exponentialRampToValueAtTime(0.16, ctx.currentTime + 2.2);
    master.connect(ctx.destination);

    // Warm Fmaj9 -> Cmaj7 -> Dm9 -> Bbmaj7 sunset progression
    const chords = [
      [174.61, 220.0, 261.63, 329.63, 392.0],
      [130.81, 196.0, 246.94, 293.66, 329.63],
      [146.83, 220.0, 261.63, 329.63, 349.23],
      [116.54, 174.61, 220.0, 261.63, 293.66],
    ];
    let step = 0;

    const playChord = () => {
      const now = ctx.currentTime;
      const notes = chords[step % chords.length];
      step++;

      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = idx === 0 ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(750, now);

        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.06 / notes.length, now + 1.4);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 5.6);

        osc.connect(filter);
        filter.connect(g);
        g.connect(master);

        osc.start(now + idx * 0.14);
        osc.stop(now + 5.8);
      });
    };

    playChord();
    synthTimerRef.current = window.setInterval(playChord, 5200);
    setUsingSynthFallback(true);
  }, [stopSynthPad]);

  const fadeAudioTo = useCallback(
    (goal: number, onDone?: () => void) => {
      const el = audioRef.current;
      if (!el) return;
      if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);

      fadeTimerRef.current = window.setInterval(() => {
        const diff = goal - el.volume;
        if (Math.abs(diff) <= 0.03) {
          el.volume = goal;
          window.clearInterval(fadeTimerRef.current);
          fadeTimerRef.current = undefined;
          onDone?.();
          return;
        }
        el.volume = Math.max(0, Math.min(1, el.volume + Math.sign(diff) * 0.03));
      }, 45);
    },
    []
  );

  const startPlayback = useCallback(async () => {
    const el = audioRef.current;
    if (!el) {
      startSynthPad();
      setIsPlaying(true);
      return;
    }

    try {
      el.volume = 0.01;
      await el.play();
      fadeAudioTo(targetVolume);
      setIsPlaying(true);
    } catch {
      startSynthPad();
      setIsPlaying(true);
    }
  }, [fadeAudioTo, startSynthPad, targetVolume]);

  const pausePlayback = useCallback(() => {
    if (usingSynthFallback) {
      stopSynthPad();
      setIsPlaying(false);
      return;
    }

    const el = audioRef.current;
    if (!el) return;
    fadeAudioTo(0, () => {
      el.pause();
    });
    setIsPlaying(false);
  }, [fadeAudioTo, stopSynthPad, usingSynthFallback]);

  const toggleSound = () => {
    if (isPlaying) {
      pausePlayback();
    } else {
      startPlayback();
    }
  };

  // Start gentle ambient audio after user clicks "Enter Our Little Universe"
  useEffect(() => {
    if (externalPlaySignal > 0 && !isPlaying) {
      startPlayback();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [externalPlaySignal]);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) window.clearInterval(fadeTimerRef.current);
      stopSynthPad();
    };
  }, [stopSynthPad]);

  return (
    <div className="music-controller">
      <audio ref={audioRef} src={src} loop preload="metadata" />
      <button
        type="button"
        className={`hud-pill music-toggle-btn ${isPlaying ? 'is-playing' : ''}`}
        onClick={toggleSound}
        aria-label={isPlaying ? `Mute ${trackTitle}` : `Play ${trackTitle}`}
        aria-pressed={isPlaying}
        title={isPlaying ? `Playing: ${trackTitle}` : `Play ${trackTitle}`}
      >
        {isPlaying ? (
          <>
            <Volume2 size={15} aria-hidden="true" />
            <span className="music-bars" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span className="music-label">Sound On</span>
          </>
        ) : (
          <>
            <VolumeX size={15} aria-hidden="true" />
            <span className="music-label">Sound Off</span>
          </>
        )}
      </button>
    </div>
  );
};
