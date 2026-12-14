import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { Sparkles } from 'lucide-react';
import { birthdayConfig } from '../config/birthdayConfig';
import './IntroScreen.css';

interface IntroScreenProps {
  onBeginTransition: () => void;
  onComplete: (skipped: boolean) => void;
  reducedMotion: boolean;
}

export const IntroScreen: React.FC<IntroScreenProps> = ({
  onBeginTransition,
  onComplete,
  reducedMotion,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const line1Ref = useRef<HTMLParagraphElement>(null);
  const line2Ref = useRef<HTMLParagraphElement>(null);
  const buttonWrapRef = useRef<HTMLDivElement>(null);
  const [isLeaving, setIsLeaving] = useState(false);

  useEffect(() => {
    if (reducedMotion) {
      gsap.set([line1Ref.current, line2Ref.current, buttonWrapRef.current], {
        opacity: 1,
        y: 0,
      });
      return;
    }

    const tl = gsap.timeline();
    tl.fromTo(
      line1Ref.current,
      { opacity: 0, y: 18, filter: 'blur(6px)' },
      { opacity: 1, y: 0, filter: 'blur(0px)', duration: 1.5, ease: 'power3.out' }
    )
      .fromTo(
        line2Ref.current,
        { opacity: 0, y: 18, filter: 'blur(6px)' },
        {
          opacity: 1,
          y: 0,
          filter: 'blur(0px)',
          duration: 1.5,
          ease: 'power3.out',
        },
        '+=0.85'
      )
      .fromTo(
        buttonWrapRef.current,
        { opacity: 0, y: 14, scale: 0.96 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 1.1,
          ease: 'power2.out',
        },
        '+=0.6'
      );

    return () => {
      tl.kill();
    };
  }, [reducedMotion]);

  const handleEnter = (skipped = false) => {
    if (isLeaving) return;
    setIsLeaving(true);
    onBeginTransition();

    if (reducedMotion || skipped) {
      gsap.to(containerRef.current, {
        opacity: 0,
        duration: 0.55,
        ease: 'power2.out',
        onComplete: () => onComplete(skipped),
      });
      return;
    }

    const exitTl = gsap.timeline({
      onComplete: () => onComplete(false),
    });

    exitTl
      .to([line1Ref.current, line2Ref.current, buttonWrapRef.current], {
        opacity: 0,
        y: -14,
        filter: 'blur(4px)',
        stagger: 0.08,
        duration: 0.85,
        ease: 'power2.inOut',
      })
      .to(
        containerRef.current,
        {
          opacity: 0,
          duration: 0.9,
          ease: 'power2.out',
        },
        '-=0.35'
      );
  };

  return (
    <section
      ref={containerRef}
      className="intro-screen"
      aria-label="Introduction"
    >
      <div className="intro-sun-halo" aria-hidden="true" />

      <div className="intro-content">
        <p ref={line1Ref} className="intro-line intro-line--primary">
          {birthdayConfig.intro.firstLine}
        </p>

        <p ref={line2Ref} className="intro-line intro-line--secondary">
          {birthdayConfig.intro.secondLine}
        </p>

        <div ref={buttonWrapRef} className="intro-cta-wrap">
          <button
            type="button"
            className="intro-enter-btn"
            onClick={() => handleEnter(false)}
            disabled={isLeaving}
          >
            <Sparkles size={16} className="intro-btn-icon" aria-hidden="true" />
            <span>{birthdayConfig.intro.enterButtonText}</span>
          </button>
        </div>
      </div>

      <button
        type="button"
        className="intro-skip-btn"
        onClick={() => handleEnter(true)}
        disabled={isLeaving}
      >
        {birthdayConfig.intro.skipButtonText}
      </button>
    </section>
  );
};
