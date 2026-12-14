import React, { useEffect, useState } from 'react';
import { EmotionalMessage } from '../config/birthdayConfig';
import './EmotionalMessages.css';

interface EmotionalMessagesProps {
  messages: EmotionalMessage[];
  active: boolean;
  intervalMs: number;
  visibleMs: number;
  isCelebrating: boolean;
}

export const EmotionalMessages: React.FC<EmotionalMessagesProps> = ({
  messages,
  active,
  intervalMs,
  visibleMs,
  isCelebrating,
}) => {
  const [index, setIndex] = useState(0);
  const [phase, setPhase] = useState<'in' | 'out' | 'hidden'>('hidden');

  useEffect(() => {
    if (!active || isCelebrating || messages.length === 0) {
      setPhase('hidden');
      return;
    }

    let hideTimer: number | undefined;
    let cycleTimer: number | undefined;

    const showCurrent = () => {
      setPhase('in');
      hideTimer = window.setTimeout(() => {
        setPhase('out');
      }, visibleMs);
    };

    // Start gently after blueprint lines begin tracing
    const initialDelay = window.setTimeout(() => {
      showCurrent();
      cycleTimer = window.setInterval(() => {
        setIndex((prev) => (prev + 1) % messages.length);
        showCurrent();
      }, intervalMs);
    }, 1800);

    return () => {
      window.clearTimeout(initialDelay);
      if (hideTimer) window.clearTimeout(hideTimer);
      if (cycleTimer) window.clearInterval(cycleTimer);
    };
  }, [active, isCelebrating, messages, intervalMs, visibleMs]);

  if (!active || isCelebrating || messages.length === 0) return null;

  const current = messages[index];

  return (
    <div className="emotional-message-slot" aria-live="polite">
      <p
        key={current.id}
        className={`emotional-message-text is-${phase}`}
      >
        “{current.text}”
      </p>
    </div>
  );
};
