import { useEffect, useState } from 'react';

export interface CountdownTime {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  totalRemainingMs: number;
  isComplete: boolean;
}

function parseLocalTargetDate(isoString: string): number {
  const match = isoString.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})$/
  );
  if (match) {
    const [, y, m, d, hh, mm, ss] = match;
    return new Date(
      Number(y),
      Number(m) - 1,
      Number(d),
      Number(hh),
      Number(mm),
      Number(ss),
      0
    ).getTime();
  }
  return new Date(isoString).getTime();
}

function computeRemaining(targetMs: number): CountdownTime {
  const now = Date.now();
  const diff = Math.max(0, targetMs - now);

  if (diff <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      totalRemainingMs: 0,
      isComplete: true,
    };
  }

  const totalSeconds = Math.floor(diff / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    totalRemainingMs: diff,
    isComplete: false,
  };
}

/**
 * Accurate local-timezone countdown synchronized to wall-clock second boundaries
 * to eliminate drift and jitter.
 */
export function useCountdown(targetDateISO: string): CountdownTime {
  const targetMs = parseLocalTargetDate(targetDateISO);
  const [timeLeft, setTimeLeft] = useState<CountdownTime>(() =>
    computeRemaining(targetMs)
  );

  useEffect(() => {
    let timeoutId: number | undefined;
    let cancelled = false;

    const tick = () => {
      if (cancelled) return;
      const next = computeRemaining(targetMs);
      setTimeLeft(next);
      if (!next.isComplete) {
        const msIntoSecond = Date.now() % 1000;
        const delay = 1005 - msIntoSecond;
        timeoutId = window.setTimeout(tick, delay);
      }
    };

    tick();

    const handleVisibility = () => {
      if (!document.hidden) {
        if (timeoutId !== undefined) window.clearTimeout(timeoutId);
        tick();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      cancelled = true;
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [targetMs]);

  return timeLeft;
}
