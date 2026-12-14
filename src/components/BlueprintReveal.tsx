import React, { useEffect, useRef, useState } from 'react';
import { getImageCandidates } from '../utils/imageFallback';
import './BlueprintReveal.css';

interface BlueprintRevealProps {
  photoSrc: string;
  blueprintSrc?: string;
  started: boolean;
  skipAnimation: boolean;
  durationMs: number;
  reducedMotion: boolean;
  isCelebrating: boolean;
}

function renderSobelBlueprint(
  img: HTMLImageElement,
  canvas: HTMLCanvasElement
) {
  const targetW = 720;
  const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
  const targetH = Math.max(240, Math.round(targetW * aspect));

  canvas.width = targetW;
  canvas.height = targetH;

  const off = document.createElement('canvas');
  off.width = targetW;
  off.height = targetH;
  const offCtx = off.getContext('2d');
  const ctx = canvas.getContext('2d');
  if (!offCtx || !ctx) return;

  offCtx.drawImage(img, 0, 0, targetW, targetH);
  let pixels: Uint8ClampedArray;
  try {
    pixels = offCtx.getImageData(0, 0, targetW, targetH).data;
  } catch {
    ctx.fillStyle = '#1f1b35';
    ctx.fillRect(0, 0, targetW, targetH);
    return;
  }

  const gray = new Float32Array(targetW * targetH);
  for (let i = 0; i < targetW * targetH; i++) {
    const idx = i * 4;
    gray[i] =
      0.299 * pixels[idx] +
      0.587 * pixels[idx + 1] +
      0.114 * pixels[idx + 2];
  }

  const out = ctx.createImageData(targetW, targetH);
  const outData = out.data;

  for (let y = 1; y < targetH - 1; y++) {
    for (let x = 1; x < targetW - 1; x++) {
      const i = y * targetW + x;
      const gx =
        -gray[i - targetW - 1] +
        gray[i - targetW + 1] -
        2 * gray[i - 1] +
        2 * gray[i + 1] -
        gray[i + targetW - 1] +
        gray[i + targetW + 1];
      const gy =
        -gray[i - targetW - 1] -
        2 * gray[i - targetW] -
        gray[i - targetW + 1] +
        gray[i + targetW - 1] +
        2 * gray[i + targetW] +
        gray[i + targetW + 1];

      const mag = Math.min(255, Math.sqrt(gx * gx + gy * gy) * 1.15);
      const lum = gray[i] / 255;
      const edge = mag > 26 ? Math.min(1, (mag - 26) / 145) : 0;

      const outIdx = i * 4;
      const baseR = 29 + lum * 26;
      const baseG = 24 + lum * 24;
      const baseB = 52 + lum * 40;

      outData[outIdx] = Math.min(255, baseR + edge * 218);
      outData[outIdx + 1] = Math.min(255, baseG + edge * 198);
      outData[outIdx + 2] = Math.min(255, baseB + edge * 172);
      outData[outIdx + 3] = 255;
    }
  }

  ctx.putImageData(out, 0, 0);

  ctx.strokeStyle = 'rgba(244, 228, 199, 0.10)';
  ctx.lineWidth = 1;
  const step = 36;
  ctx.beginPath();
  for (let x = step; x < targetW; x += step) {
    ctx.moveTo(x + 0.5, 0);
    ctx.lineTo(x + 0.5, targetH);
  }
  for (let y = step; y < targetH; y += step) {
    ctx.moveTo(0, y + 0.5);
    ctx.lineTo(targetW, y + 0.5);
  }
  ctx.stroke();

  ctx.strokeStyle = 'rgba(216, 180, 119, 0.22)';
  for (let x = step * 3; x < targetW; x += step * 3) {
    for (let y = step * 3; y < targetH; y += step * 3) {
      ctx.beginPath();
      ctx.moveTo(x - 5, y);
      ctx.lineTo(x + 5, y);
      ctx.moveTo(x, y - 5);
      ctx.lineTo(x, y + 5);
      ctx.stroke();
    }
  }
}

export const BlueprintReveal: React.FC<BlueprintRevealProps> = ({
  photoSrc,
  blueprintSrc,
  started,
  skipAnimation,
  durationMs,
  reducedMotion,
  isCelebrating,
}) => {
  const blueprintCanvasRef = useRef<HTMLCanvasElement>(null);
  const [resolvedSrc, setResolvedSrc] = useState(photoSrc);
  const [naturalSize, setNaturalSize] = useState<{ w: number; h: number }>({
    w: 16,
    h: 9,
  });
  const [imageLoaded, setImageLoaded] = useState(false);
  const [blueprintReady, setBlueprintReady] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [phase, setPhase] = useState<1 | 2 | 3 | 4 | 5>(1);

  // Load main photo (with extension fallback) & adapt frame to its natural aspect ratio
  useEffect(() => {
    let active = true;
    const candidates = getImageCandidates(photoSrc);
    let idx = 0;

    const tryLoad = () => {
      if (!active || idx >= candidates.length) return;
      const candidate = candidates[idx++];
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        if (!active) return;
        setResolvedSrc(candidate);
        if (img.naturalWidth > 0 && img.naturalHeight > 0) {
          setNaturalSize({ w: img.naturalWidth, h: img.naturalHeight });
        }
        setImageLoaded(true);
        if (blueprintCanvasRef.current) {
          renderSobelBlueprint(img, blueprintCanvasRef.current);
          setBlueprintReady(true);
        }
      };
      img.onerror = tryLoad;
      img.src = candidate;
    };

    tryLoad();
    return () => {
      active = false;
    };
  }, [photoSrc]);

  useEffect(() => {
    if (!started) return;

    if (skipAnimation || reducedMotion) {
      setScanProgress(1);
      setPhase(5);
      return;
    }

    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / durationMs);

      if (t < 0.18) {
        setPhase(1);
        setScanProgress(0);
      } else if (t < 0.44) {
        setPhase(2);
        setScanProgress(0);
      } else if (t < 0.88) {
        setPhase(t < 0.65 ? 3 : 4);
        const sweepT = (t - 0.44) / 0.44;
        const eased =
          sweepT < 0.5
            ? 4 * sweepT * sweepT * sweepT
            : 1 - Math.pow(-2 * sweepT + 2, 3) / 2;
        setScanProgress(eased);
      } else {
        setPhase(5);
        setScanProgress(1);
      }

      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [started, skipAnimation, durationMs, reducedMotion]);

  const scanPct = `${(scanProgress * 100).toFixed(2)}%`;
  const ratioNum = naturalSize.w / Math.max(1, naturalSize.h);

  return (
    <div
      className={`blueprint-stage phase-${phase} ${
        isCelebrating ? 'is-celebrating' : ''
      }`}
      style={
        {
          '--scan-pct': scanPct,
          '--photo-ratio': `${naturalSize.w} / ${naturalSize.h}`,
          '--photo-ratio-num': ratioNum.toFixed(4),
        } as React.CSSProperties
      }
    >
      <div className="blueprint-frame">
        {/* PHASE 1: Darkened Technical Blueprint */}
        <div
          className={`blueprint-base-layer ${
            blueprintReady ? 'is-ready' : ''
          }`}
        >
          {blueprintSrc && !blueprintReady && (
            <img
              src={blueprintSrc}
              alt=""
              className="blueprint-fallback-img"
            />
          )}
          <canvas
            ref={blueprintCanvasRef}
            className="blueprint-sobel-canvas"
            aria-hidden="true"
          />
          <div className="blueprint-tech-grid" aria-hidden="true" />
        </div>

        {/* PHASE 2: Fine SVG Contour & Wireframe Tracing */}
        <svg
          className="blueprint-wireframe-svg"
          viewBox="0 0 800 450"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <rect
            x="24"
            y="24"
            width="752"
            height="402"
            rx="12"
            className="wire-trace wire-trace--outer"
          />
          <line x1="0" y1="225" x2="800" y2="225" className="wire-trace wire-trace--axis" />
          <line x1="400" y1="0" x2="400" y2="450" className="wire-trace wire-trace--axis" />
          <circle cx="400" cy="210" r="145" className="wire-trace wire-trace--arc" />
          <path
            d="M 110 340 Q 260 220 400 250 T 690 315"
            className="wire-trace wire-trace--contour"
          />
          <path
            d="M 160 140 Q 320 95 480 120 T 680 175"
            className="wire-trace wire-trace--contour"
          />
        </svg>

        {/* PHASE 4 & 5: Revealed Original Photograph in its exact natural format */}
        <div
          className={`photo-reveal-layer ${imageLoaded ? 'is-loaded' : ''}`}
          style={{
            clipPath: `inset(0 calc(100% - ${scanPct}) 0 0)`,
          }}
        >
          <img
            src={resolvedSrc}
            alt="A cherished golden-hour memory together"
            className="main-memory-photo"
          />
          <div className="photo-sunset-grade" aria-hidden="true" />
        </div>

        {/* PHASE 3: Luminous Golden Scanning Beam */}
        {phase >= 3 && phase < 5 && (
          <div
            className="golden-scan-beam"
            style={{ left: scanPct }}
            aria-hidden="true"
          />
        )}

        <div className="blueprint-feather-mask" aria-hidden="true" />
      </div>
    </div>
  );
};
