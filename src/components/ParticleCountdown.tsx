import React, { useEffect, useRef } from 'react';
import { CountdownTime } from '../hooks/useCountdown';
import './ParticleCountdown.css';

interface ParticleCountdownProps {
  timeLeft: CountdownTime;
  started: boolean;
  skipIntro: boolean;
  densityMultiplier: number;
  speedMultiplier: number;
  reducedMotion: boolean;
  isCelebrating: boolean;
}

interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  tx: number;
  ty: number;
  size: number;
  alpha: number;
  color: string;
  slotIndex: number; // -1 for loose bed/wind sand grains
  phase: number;
  disturbed: number; // 0..1 cursor disturbance level
}

interface DigitSlot {
  char: string;
  cx: number;
  cy: number;
  reliefAlpha: number;
  regroupAt: number;
  group: 'days' | 'hours' | 'minutes' | 'seconds';
}

interface DigitTemplate {
  points: Float32Array;
  grooveCanvas: HTMLCanvasElement;
  width: number;
  height: number;
}

interface TrailPoint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

const SAND_PALETTE = [
  '232, 74, 74',   // warm crimson sand
  '206, 52, 58',   // deep terracotta red
  '244, 108, 96',  // sunlit coral-red
  '168, 34, 44',   // rich ruby grain
  '255, 168, 152', // rose-red specular highlight grain
  '128, 22, 32',   // deep shadow grain
];

function pad2(n: number): string {
  return String(Math.max(0, n)).padStart(2, '0');
}

function buildDigitTemplate(
  char: string,
  boxW: number,
  boxH: number,
  grainsPerDigit: number
): DigitTemplate {
  const pad = 16;
  const w = Math.ceil(boxW + pad * 2);
  const h = Math.ceil(boxH + pad * 2);

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = w;
  rawCanvas.height = h;
  const rawCtx = rawCanvas.getContext('2d')!;

  const fontSize = Math.round(boxH * 0.86);
  rawCtx.font = `italic 700 ${fontSize}px "Playfair Display", "Cormorant Garamond", Georgia, serif`;
  rawCtx.textAlign = 'center';
  rawCtx.textBaseline = 'middle';
  rawCtx.fillStyle = '#ffffff';
  rawCtx.fillText(char, w / 2, h / 2 + fontSize * 0.03);

  const srcImg = rawCtx.getImageData(0, 0, w, h);
  const srcData = srcImg.data;
  const organicMask = new Uint8ClampedArray(w * h);

  for (let y = 2; y < h - 2; y++) {
    for (let x = 2; x < w - 2; x++) {
      const wobbleX = Math.round(Math.sin(y * 0.34 + x * 0.09) * 1.4);
      const wobbleY = Math.round(Math.cos(x * 0.31 + y * 0.11) * 1.3);
      const sx = Math.max(0, Math.min(w - 1, x + wobbleX));
      const sy = Math.max(0, Math.min(h - 1, y + wobbleY));
      organicMask[y * w + x] = srcData[(sy * w + sx) * 4 + 3];
    }
  }

  const grooveCanvas = document.createElement('canvas');
  grooveCanvas.width = w;
  grooveCanvas.height = h;
  const gCtx = grooveCanvas.getContext('2d')!;
  const grooveImg = gCtx.createImageData(w, h);
  const gData = grooveImg.data;

  for (let y = 3; y < h - 3; y++) {
    for (let x = 3; x < w - 3; x++) {
      const idx = y * w + x;
      const a = organicMask[idx] / 255;
      const aUpLeft = organicMask[(y - 2) * w + (x - 2)] / 255;
      const aDownRight = organicMask[(y + 2) * w + (x + 2)] / 255;
      const out = idx * 4;

      if (a > 0.25) {
        const innerShadow = Math.max(0, 1 - aUpLeft) * 0.85 + 0.28;
        const grainNoise =
          (((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1) + 1) % 1;
        const shade = Math.min(1, innerShadow + grainNoise * 0.16);
        gData[out] = Math.round(118 - shade * 42);
        gData[out + 1] = Math.round(24 - shade * 14);
        gData[out + 2] = Math.round(30 - shade * 16);
        gData[out + 3] = Math.round(a * (96 + shade * 88));
      } else if (aUpLeft > 0.3 && a < 0.25) {
        const rim = Math.min(1, aUpLeft - a);
        gData[out] = 255;
        gData[out + 1] = 172;
        gData[out + 2] = 158;
        gData[out + 3] = Math.round(rim * 118);
      } else if (aDownRight > 0.3 && a < 0.25) {
        const rim = Math.min(1, aDownRight - a);
        gData[out] = 224;
        gData[out + 1] = 92;
        gData[out + 2] = 84;
        gData[out + 3] = Math.round(rim * 54);
      }
    }
  }
  gCtx.putImageData(grooveImg, 0, 0);

  const candidates: Array<{ x: number; y: number }> = [];
  for (let y = 2; y < h - 2; y += 2) {
    for (let x = 2; x < w - 2; x += 2) {
      if (organicMask[y * w + x] > 110) {
        candidates.push({
          x: x - w / 2 + (Math.random() - 0.5) * 2.2,
          y: y - h / 2 + (Math.random() - 0.5) * 2.2,
        });
      }
    }
  }

  const points = new Float32Array(grainsPerDigit * 2);
  if (candidates.length > 0) {
    for (let i = 0; i < grainsPerDigit; i++) {
      const pick = candidates[Math.floor(Math.random() * candidates.length)];
      points[i * 2] = pick.x;
      points[i * 2 + 1] = pick.y;
    }
  }

  return { points, grooveCanvas, width: w, height: h };
}

function buildSandBed(width: number, height: number): HTMLCanvasElement {
  const bed = document.createElement('canvas');
  bed.width = width;
  bed.height = height;
  const ctx = bed.getContext('2d')!;

  const rad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.54,
    width * 0.08,
    width * 0.5,
    height * 0.54,
    width * 0.54
  );
  rad.addColorStop(0, 'rgba(198, 62, 62, 0.50)');
  rad.addColorStop(0.55, 'rgba(176, 46, 54, 0.30)');
  rad.addColorStop(0.85, 'rgba(225, 86, 82, 0.14)');
  rad.addColorStop(1, 'rgba(225, 86, 82, 0)');

  ctx.fillStyle = rad;
  ctx.fillRect(0, 0, width, height);

  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  for (let y = 14; y < height; y += 16) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= width; x += 28) {
      ctx.lineTo(x, y + Math.sin(x * 0.025 + y * 0.2) * 3.2);
    }
    ctx.strokeStyle = 'rgba(255, 185, 172, 0.11)';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  const speckCount = Math.min(9000, Math.round((width * height) / 14));
  for (let i = 0; i < speckCount; i++) {
    const sx = Math.random() * width;
    const sy = Math.random() * height;
    const dx = (sx - width * 0.5) / (width * 0.5);
    const dy = (sy - height * 0.52) / (height * 0.48);
    const dist = dx * dx + dy * dy;
    if (dist > 0.92) continue;

    const fade = Math.max(0, 1 - dist);
    const bright = Math.random() > 0.45;
    ctx.fillStyle = bright
      ? `rgba(255, 178, 166, ${0.16 * fade})`
      : `rgba(122, 24, 34, ${0.18 * fade})`;
    ctx.fillRect(sx, sy, 1.4, 1.4);
  }
  ctx.restore();

  return bed;
}

export const ParticleCountdown: React.FC<ParticleCountdownProps> = ({
  timeLeft,
  started,
  skipIntro,
  densityMultiplier,
  speedMultiplier,
  reducedMotion,
  isCelebrating,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const timeRef = useRef(timeLeft);
  const startedRef = useRef(started);
  const celebratingRef = useRef(isCelebrating);

  useEffect(() => {
    timeRef.current = timeLeft;
  }, [timeLeft]);

  useEffect(() => {
    startedRef.current = started;
  }, [started]);

  useEffect(() => {
    celebratingRef.current = isCelebrating;
  }, [isCelebrating]);

  useEffect(() => {
    const wrap = wrapRef.current;
    const canvas = canvasRef.current;
    if (!wrap || !canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let isCompact = false;
    let grainsPerDigit = 340;
    let digitBoxW = 72;
    let digitBoxH = 104;

    const templates = new Map<string, DigitTemplate>();
    let sandBedCanvas: HTMLCanvasElement | null = null;
    // Offscreen groove composite layer so cursor trail can locally erase/distort engraved sand
    const grooveLayerCanvas = document.createElement('canvas');
    const grooveLayerCtx = grooveLayerCanvas.getContext('2d')!;

    let slots: DigitSlot[] = [];
    let grains: Grain[] = [];
    let labelPositions: Array<{ text: string; x: number; y: number }> = [];
    let colonPositions: Array<{ x: number; y: number }> = [];

    // Cursor / touch sand distortion state
    const pointer = {
      active: false,
      x: -9999,
      y: -9999,
      prevX: -9999,
      prevY: -9999,
      vx: 0,
      vy: 0,
      speed: 0,
    };
    const trail: TrailPoint[] = [];

    const updatePointer = (clientX: number, clientY: number) => {
      const rect = canvas.getBoundingClientRect();
      const lx = clientX - rect.left;
      const ly = clientY - rect.top;
      const inside = lx >= -40 && lx <= rect.width + 40 && ly >= -40 && ly <= rect.height + 40;

      if (!inside) {
        pointer.active = false;
        return;
      }

      if (!pointer.active) {
        pointer.prevX = lx;
        pointer.prevY = ly;
      } else {
        pointer.prevX = pointer.x;
        pointer.prevY = pointer.y;
      }

      pointer.x = lx;
      pointer.y = ly;
      pointer.vx = Math.max(-90, Math.min(90, lx - pointer.prevX));
      pointer.vy = Math.max(-90, Math.min(90, ly - pointer.prevY));
      pointer.speed = Math.hypot(pointer.vx, pointer.vy);
      pointer.active = true;

      if (pointer.speed > 1.2) {
        trail.push({
          x: lx,
          y: ly,
          vx: pointer.vx,
          vy: pointer.vy,
          age: 0,
        });
        if (trail.length > 48) {
          trail.shift();
        }
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
    };

    const handlePointerDown = (e: PointerEvent) => {
      updatePointer(e.clientX, e.clientY);
      // Gentle finger press ripple in sand
      if (pointer.active) {
        trail.push({ x: pointer.x, y: pointer.y, vx: 0, vy: -8, age: 0 });
      }
    };

    const handlePointerLeave = () => {
      pointer.active = false;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    canvas.addEventListener('pointerdown', handlePointerDown, { passive: true });
    document.addEventListener('mouseleave', handlePointerLeave);

    const getTemplate = (ch: string): DigitTemplate => {
      const key = `${ch}_${digitBoxW}_${digitBoxH}`;
      let tpl = templates.get(key);
      if (!tpl) {
        tpl = buildDigitTemplate(ch, digitBoxW, digitBoxH, grainsPerDigit);
        templates.set(key, tpl);
      }
      return tpl;
    };

    const layoutAndRebuild = () => {
      const rect = wrap.getBoundingClientRect();
      width = Math.max(300, Math.round(rect.width));
      height = Math.max(180, Math.round(rect.height));
      dpr = Math.min(window.devicePixelRatio || 1, 2);

      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      grooveLayerCanvas.width = width;
      grooveLayerCanvas.height = height;

      isCompact = width < 620;
      const isTablet = width >= 620 && width < 960;

      if (isCompact) {
        digitBoxW = Math.min(54, Math.floor(width * 0.14));
        digitBoxH = Math.round(digitBoxW * 1.42);
        grainsPerDigit = Math.max(140, Math.round(190 * densityMultiplier));
      } else if (isTablet) {
        digitBoxW = Math.min(64, Math.floor(width * 0.085));
        digitBoxH = Math.round(digitBoxW * 1.45);
        grainsPerDigit = Math.max(210, Math.round(290 * densityMultiplier));
      } else {
        digitBoxW = Math.min(78, Math.floor(width * 0.082));
        digitBoxH = Math.round(digitBoxW * 1.44);
        grainsPerDigit = Math.max(260, Math.round(400 * densityMultiplier));
      }

      templates.clear();
      sandBedCanvas = buildSandBed(width, height);

      const t = timeRef.current;
      const dStr = t.days >= 100 ? String(t.days) : pad2(t.days);
      const hStr = pad2(t.hours);
      const mStr = pad2(t.minutes);
      const sStr = pad2(t.seconds);

      const newSlots: DigitSlot[] = [];
      labelPositions = [];
      colonPositions = [];

      const digitGap = isCompact ? digitBoxW * 0.88 : digitBoxW * 0.94;

      if (isCompact) {
        const row1Y = height * 0.30;
        const row2Y = height * 0.72;
        const leftCenter = width * 0.28;
        const rightCenter = width * 0.72;

        const pushGroup = (
          str: string,
          cx: number,
          cy: number,
          group: DigitSlot['group'],
          label: string
        ) => {
          const halfSpan = ((str.length - 1) * digitGap) / 2;
          for (let i = 0; i < str.length; i++) {
            newSlots.push({
              char: str[i],
              cx: cx - halfSpan + i * digitGap,
              cy,
              reliefAlpha: startedRef.current ? 1 : 0,
              regroupAt: 0,
              group,
            });
          }
          labelPositions.push({ text: label, x: cx, y: cy + digitBoxH * 0.55 });
        };

        pushGroup(dStr, leftCenter, row1Y, 'days', 'DAYS');
        pushGroup(hStr, rightCenter, row1Y, 'hours', 'HOURS');
        pushGroup(mStr, leftCenter, row2Y, 'minutes', 'MINUTES');
        pushGroup(sStr, rightCenter, row2Y, 'seconds', 'SECONDS');
      } else {
        const centerY = height * 0.44;
        const groupGap = digitBoxW * 0.78;
        const groups: Array<{
          str: string;
          group: DigitSlot['group'];
          label: string;
        }> = [
          { str: dStr, group: 'days', label: 'DAYS' },
          { str: hStr, group: 'hours', label: 'HOURS' },
          { str: mStr, group: 'minutes', label: 'MINUTES' },
          { str: sStr, group: 'seconds', label: 'SECONDS' },
        ];

        const groupWidths = groups.map(
          (g) => (g.str.length - 1) * digitGap + digitBoxW
        );
        const totalW =
          groupWidths.reduce((acc, v) => acc + v, 0) +
          groupGap * (groups.length - 1);

        let cursorX = width * 0.5 - totalW * 0.5;
        groups.forEach((g, idx) => {
          const gW = groupWidths[idx];
          const groupCenter = cursorX + gW * 0.5;
          const firstDigitCenter = cursorX + digitBoxW * 0.5;

          for (let i = 0; i < g.str.length; i++) {
            newSlots.push({
              char: g.str[i],
              cx: firstDigitCenter + i * digitGap,
              cy: centerY,
              reliefAlpha: startedRef.current ? 1 : 0,
              regroupAt: 0,
              group: g.group,
            });
          }

          labelPositions.push({
            text: g.label,
            x: groupCenter,
            y: centerY + digitBoxH * 0.63,
          });

          if (idx < groups.length - 1) {
            colonPositions.push({
              x: cursorX + gW + groupGap * 0.5,
              y: centerY - 2,
            });
          }
          cursorX += gW + groupGap;
        });
      }

      slots = newSlots;

      const nextGrains: Grain[] = [];
      slots.forEach((slot, sIdx) => {
        const tpl = getTemplate(slot.char);
        for (let i = 0; i < grainsPerDigit; i++) {
          const tx = slot.cx + tpl.points[i * 2];
          const ty = slot.cy + tpl.points[i * 2 + 1];
          const scatterSpread = skipIntro ? 0 : 180;
          nextGrains.push({
            x: tx + (Math.random() - 0.5) * scatterSpread,
            y: ty + (Math.random() - 0.5) * scatterSpread - (skipIntro ? 0 : 40),
            vx: (Math.random() - 0.5) * 40,
            vy: (Math.random() - 0.5) * 30,
            tx,
            ty,
            size: 0.95 + Math.random() * 1.55,
            alpha: 0.55 + Math.random() * 0.45,
            color: SAND_PALETTE[i % SAND_PALETTE.length],
            slotIndex: sIdx,
            phase: Math.random() * Math.PI * 2,
            disturbed: 0,
          });
        }
      });

      // Loose surface sand grains across the entire sand bed (interactive to cursor!)
      const bedGrainCount = Math.round((isCompact ? 110 : 280) * densityMultiplier);
      for (let i = 0; i < bedGrainCount; i++) {
        const bx = width * (0.06 + Math.random() * 0.88);
        const by = height * (0.14 + Math.random() * 0.72);
        nextGrains.push({
          x: bx,
          y: by,
          vx: 10 + Math.random() * 18,
          vy: (Math.random() - 0.5) * 6,
          tx: bx,
          ty: by,
          size: 0.9 + Math.random() * 1.45,
          alpha: 0.25 + Math.random() * 0.42,
          color: SAND_PALETTE[i % SAND_PALETTE.length],
          slotIndex: -1,
          phase: Math.random() * Math.PI * 2,
          disturbed: 0,
        });
      }

      grains = nextGrains;
    };

    layoutAndRebuild();

    let resizeTimer: number | undefined;
    const handleResize = () => {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(layoutAndRebuild, 160);
    };
    window.addEventListener('resize', handleResize);

    document.fonts?.ready.then(() => {
      templates.clear();
      layoutAndRebuild();
    });

    let lastFormatted = '';
    let celebrationReleased = false;
    let rafId = 0;
    let lastNow = performance.now();

    const frame = (now: number) => {
      const dt = Math.min(0.045, (now - lastNow) / 1000) * speedMultiplier;
      lastNow = now;

      if (document.hidden) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      const tSec = now * 0.001;

      // Decay cursor speed & sand wake trail points
      pointer.vx *= 0.88;
      pointer.vy *= 0.88;
      pointer.speed = Math.hypot(pointer.vx, pointer.vy);
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt;
        if (trail[i].age > 1.35) {
          trail.splice(i, 1);
        }
      }

      // Sync target digits & scatter changed digit slots
      const cur = timeRef.current;
      const dStr = cur.days >= 100 ? String(cur.days) : pad2(cur.days);
      const fullStr =
        dStr + pad2(cur.hours) + pad2(cur.minutes) + pad2(cur.seconds);

      if (fullStr.length !== slots.length) {
        layoutAndRebuild();
      } else if (
        fullStr !== lastFormatted &&
        startedRef.current &&
        !celebratingRef.current
      ) {
        for (let sIdx = 0; sIdx < slots.length; sIdx++) {
          const nextChar = fullStr[sIdx];
          if (slots[sIdx].char !== nextChar) {
            slots[sIdx].char = nextChar;
            slots[sIdx].reliefAlpha = 0.08;
            slots[sIdx].regroupAt = now + (reducedMotion ? 0 : 280);

            const tpl = getTemplate(nextChar);
            const windAngle = Math.sin(tSec * 0.35) * 0.45 - 0.15;
            const gustX = Math.cos(windAngle) * 165;
            const gustY = Math.sin(windAngle) * 95 - 55;

            let ptCursor = 0;
            for (let gIdx = 0; gIdx < grains.length; gIdx++) {
              const g = grains[gIdx];
              if (g.slotIndex !== sIdx) continue;

              const tx = slots[sIdx].cx + tpl.points[ptCursor * 2];
              const ty = slots[sIdx].cy + tpl.points[ptCursor * 2 + 1];
              g.tx = tx;
              g.ty = ty;
              ptCursor++;

              if (!reducedMotion) {
                const radialAngle = Math.atan2(
                  g.y - slots[sIdx].cy,
                  g.x - slots[sIdx].cx
                );
                const burst = 75 + Math.random() * 145;
                g.vx +=
                  Math.cos(radialAngle) * burst +
                  gustX * (0.45 + Math.random() * 0.7);
                g.vy +=
                  Math.sin(radialAngle) * burst +
                  gustY * (0.45 + Math.random() * 0.7);
              } else {
                g.x = tx;
                g.y = ty;
              }
            }
          }
        }
        lastFormatted = fullStr;
      }

      if (celebratingRef.current && !celebrationReleased) {
        celebrationReleased = true;
        for (let i = 0; i < grains.length; i++) {
          const g = grains[i];
          g.vx = (Math.random() - 0.5) * 95;
          g.vy = -(90 + Math.random() * 190);
        }
      } else if (!celebratingRef.current && celebrationReleased) {
        celebrationReleased = false;
      }

      ctx.clearRect(0, 0, width, height);

      // 1. Draw warm sandy bed
      if (sandBedCanvas) {
        ctx.save();
        ctx.globalAlpha = celebratingRef.current ? 0.25 : 0.92;
        ctx.drawImage(sandBedCanvas, 0, 0);
        ctx.restore();
      }

      if (!startedRef.current) {
        rafId = requestAnimationFrame(frame);
        return;
      }

      // 2. Render engraved sand grooves onto offscreen composite & carve cursor wake distortion
      if (!celebratingRef.current) {
        grooveLayerCtx.clearRect(0, 0, width, height);
        for (let sIdx = 0; sIdx < slots.length; sIdx++) {
          const slot = slots[sIdx];
          if (now >= slot.regroupAt) {
            slot.reliefAlpha = Math.min(1, slot.reliefAlpha + dt * 1.9);
          }
          const tpl = getTemplate(slot.char);
          grooveLayerCtx.save();
          grooveLayerCtx.globalAlpha = slot.reliefAlpha * 0.94;
          grooveLayerCtx.drawImage(
            tpl.grooveCanvas,
            slot.cx - tpl.width * 0.5,
            slot.cy - tpl.height * 0.5
          );
          grooveLayerCtx.restore();
        }

        // Locally erase/distort engraved sand grooves where cursor sweeps through
        if (!reducedMotion && (pointer.active || trail.length > 0)) {
          grooveLayerCtx.save();
          grooveLayerCtx.globalCompositeOperation = 'destination-out';
          if (pointer.active) {
            const brushR = isCompact ? 38 : 54;
            const g = grooveLayerCtx.createRadialGradient(
              pointer.x,
              pointer.y,
              4,
              pointer.x,
              pointer.y,
              brushR
            );
            g.addColorStop(0, 'rgba(0,0,0,0.85)');
            g.addColorStop(0.55, 'rgba(0,0,0,0.45)');
            g.addColorStop(1, 'rgba(0,0,0,0)');
            grooveLayerCtx.fillStyle = g;
            grooveLayerCtx.beginPath();
            grooveLayerCtx.arc(pointer.x, pointer.y, brushR, 0, Math.PI * 2);
            grooveLayerCtx.fill();
          }
          for (const tp of trail) {
            const fade = Math.max(0, 1 - tp.age / 1.15);
            if (fade <= 0) continue;
            const r = (isCompact ? 28 : 42) * (0.5 + fade * 0.5);
            const g = grooveLayerCtx.createRadialGradient(
              tp.x,
              tp.y,
              2,
              tp.x,
              tp.y,
              r
            );
            g.addColorStop(0, `rgba(0,0,0,${0.7 * fade})`);
            g.addColorStop(1, 'rgba(0,0,0,0)');
            grooveLayerCtx.fillStyle = g;
            grooveLayerCtx.beginPath();
            grooveLayerCtx.arc(tp.x, tp.y, r, 0, Math.PI * 2);
            grooveLayerCtx.fill();
          }
          grooveLayerCtx.restore();
        }

        ctx.drawImage(grooveLayerCanvas, 0, 0);

        // Draw subtle finger-in-sand wake ripple along cursor trail
        if (!reducedMotion && trail.length > 1) {
          for (let i = 1; i < trail.length; i++) {
            const tp = trail[i];
            const prev = trail[i - 1];
            const fade = Math.max(0, 1 - tp.age / 1.2);
            if (fade <= 0 || Math.hypot(tp.x - prev.x, tp.y - prev.y) > 90) continue;
            ctx.save();
            ctx.lineCap = 'round';
            ctx.strokeStyle = `rgba(116, 22, 32, ${0.22 * fade})`;
            ctx.lineWidth = 14 * fade;
            ctx.beginPath();
            ctx.moveTo(prev.x, prev.y);
            ctx.lineTo(tp.x, tp.y);
            ctx.stroke();

            ctx.strokeStyle = `rgba(255, 176, 162, ${0.24 * fade})`;
            ctx.lineWidth = 5 * fade;
            ctx.beginPath();
            ctx.moveTo(prev.x + 2, prev.y + 3);
            ctx.lineTo(tp.x + 2, tp.y + 3);
            ctx.stroke();
            ctx.restore();
          }
        }

        // Separator colons
        ctx.save();
        ctx.fillStyle = 'rgba(244, 118, 112, 0.72)';
        ctx.shadowColor = 'rgba(105, 18, 28, 0.65)';
        ctx.shadowBlur = 4;
        ctx.shadowOffsetX = -1;
        ctx.shadowOffsetY = -1;
        for (const col of colonPositions) {
          ctx.beginPath();
          ctx.arc(col.x, col.y - 12, 2.4, 0, Math.PI * 2);
          ctx.arc(col.x, col.y + 12, 2.4, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // Countdown labels with high-contrast twilight pill backing
        ctx.save();
        const labelFontSize = isCompact ? 10 : 12;
        ctx.font = `600 ${labelFontSize}px "DM Sans", sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        for (const lbl of labelPositions) {
          const spaced = lbl.text.split('').join(' ');
          const textW = ctx.measureText(spaced).width;
          const pillW = textW + (isCompact ? 18 : 24);
          const pillH = isCompact ? 20 : 24;
          const px = lbl.x - pillW * 0.5;
          const py = lbl.y;

          ctx.fillStyle = 'rgba(22, 17, 38, 0.68)';
          ctx.strokeStyle = 'rgba(255, 214, 204, 0.34)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.roundRect(px, py, pillW, pillH, pillH * 0.5);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = '#fffdf9';
          ctx.fillText(spaced, lbl.x, py + pillH * 0.52);
        }
        ctx.restore();
      }

      // 3. Simulate & render sand grains with interactive cursor distortion
      const windShift = Math.sin(tSec * 0.42) * 18 + Math.cos(tSec * 0.19) * 10;
      const brushRadius = isCompact ? 56 : 78;
      const brushRadiusSq = brushRadius * brushRadius;

      for (let i = 0; i < grains.length; i++) {
        const g = grains[i];
        g.disturbed = Math.max(0, g.disturbed - dt * 1.4);

        // Apply cursor sand-parting & wake force
        if (pointer.active && !reducedMotion && !celebratingRef.current) {
          const dx = g.x - pointer.x;
          const dy = g.y - pointer.y;
          const distSq = dx * dx + dy * dy;
          if (distSq < brushRadiusSq && distSq > 0.01) {
            const dist = Math.sqrt(distSq);
            const strength = 1 - dist / brushRadius;
            const nx = dx / dist;
            const ny = dy / dist;

            // Radial parting + cursor sweep wake + upward swirl
            const push = (260 + pointer.speed * 14) * strength * strength;
            g.vx += (nx * push + pointer.vx * 18 * strength) * dt * 3.8;
            g.vy += (ny * push + pointer.vy * 18 * strength - 26 * strength) * dt * 3.8;
            g.disturbed = Math.min(1, g.disturbed + strength * 0.85);
          }
        }

        if (g.slotIndex === -1) {
          // Loose sand grains across the dune
          if (!reducedMotion) {
            g.x += (g.vx + windShift) * dt;
            g.y += (g.vy + Math.sin(tSec * 1.4 + g.phase) * 7) * dt;
            g.vx = g.vx * 0.96 + (10 + (i % 7) * 2) * 0.04;
            g.vy *= 0.94;
            if (g.x > width + 12) g.x = -10;
            if (g.x < -12) g.x = width + 10;
            if (g.y < 10) g.y = height - 15;
            if (g.y > height - 10) g.y = 15;
          }
          ctx.fillStyle = `rgba(${g.color}, ${Math.min(1, g.alpha + g.disturbed * 0.35)})`;
          ctx.fillRect(g.x, g.y, g.size + g.disturbed * 0.6, g.size + g.disturbed * 0.6);
          continue;
        }

        if (celebratingRef.current) {
          g.vx += Math.sin(tSec * 1.8 + g.phase) * 28 * dt;
          g.vy -= 42 * dt;
          g.x += g.vx * dt;
          g.y += g.vy * dt;
          g.alpha = Math.max(0, g.alpha - dt * 0.34);
        } else if (!reducedMotion) {
          const slot = slots[g.slotIndex];
          const scattering = now < slot.regroupAt;

          if (scattering) {
            g.vx += windShift * 0.8 * dt;
            g.vy += (Math.sin(tSec * 4 + g.phase) * 18 - 12) * dt;
            g.vx *= 0.94;
            g.vy *= 0.94;
            g.x += g.vx * dt;
            g.y += g.vy * dt;
          } else {
            // Spring back into carved sand digit (slower recovery when freshly disturbed)
            const dx = g.tx - g.x;
            const dy = g.ty - g.y;
            const stiffness = g.disturbed > 0.25 ? 7.5 : 13.5;
            g.vx = (g.vx + dx * stiffness * dt * 6.8) * 0.81;
            g.vy = (g.vy + dy * stiffness * dt * 6.8) * 0.81;
            g.x += g.vx * dt;
            g.y += g.vy * dt;
          }
        } else {
          g.x = g.tx;
          g.y = g.ty;
        }

        if (g.alpha > 0.02) {
          const jitter =
            !celebratingRef.current && !reducedMotion
              ? Math.sin(tSec * 2.1 + g.phase) * 0.25
              : 0;
          const drawSize = g.size + g.disturbed * 0.55;
          ctx.fillStyle = `rgba(${g.color}, ${Math.min(1, g.alpha + g.disturbed * 0.28)})`;
          ctx.fillRect(g.x + jitter, g.y, drawSize, drawSize);
        }
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
      window.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('mouseleave', handlePointerLeave);
      if (resizeTimer) window.clearTimeout(resizeTimer);
    };
  }, [densityMultiplier, speedMultiplier, reducedMotion, skipIntro]);

  return (
    <section
      className={`sand-countdown-section ${started ? 'is-visible' : ''} ${
        isCelebrating ? 'is-celebrating' : ''
      }`}
      aria-label="Countdown to December 25, 2026"
    >
      <div className="sand-countdown-eyebrow">
        <span>Counting down to December 25, 2026</span>
      </div>
      <div className="sand-countdown-canvas-wrap" ref={wrapRef}>
        <canvas ref={canvasRef} className="sand-countdown-canvas" />
      </div>
      <p className="sr-only" aria-live="off">
        {timeLeft.days} days, {timeLeft.hours} hours, {timeLeft.minutes} minutes,{' '}
        {timeLeft.seconds} seconds remaining until December 25, 2026.
      </p>
    </section>
  );
};
