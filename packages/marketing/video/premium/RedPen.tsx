/**
 * The red pen: RecipeFix's annotation motif (strike-throughs, circled lines,
 * margin notes in an italic hand), drawn on deterministically.
 *
 * Two coordinate spaces:
 * - <PenStrike>, <PenCircle>, <PenUnderline>, <PenTick> are SVG children of a
 *   <ScreenStage>: footage pixels, so they ride the camera. Their stroke width
 *   is given in CANVAS pixels and divided by the stage scale, so a 6 px pen
 *   stays 6 px whether the camera is wide or close.
 * - <MarginNote> and <PenArrow> live on the canvas; an arrow can point at a
 *   footage point and follows it through camera moves (useStage().toCanvas).
 *
 * Every wobble comes from a seeded PRNG: renders are identical frame to frame
 * and run to run (Remotion may render frames out of order, in parallel tabs).
 */
import React from 'react';
import { getLength } from '@remotion/paths';
import { useCurrentFrame } from 'remotion';
import { EASE, ease, seeded } from './motion.js';
import { useStage } from './Stage.js';

/** The app's own annotation ink, sampled from the iOS capture (#A04828 ± 1 step). */
export const PEN = '#A3492A';
/** Pen-coloured TEXT is darkened to keep thin italic strokes at WCAG AA on paper (7:1 on #F7F4ED; #A3492A measured 3.98:1 on OCR boxes). */
export const PEN_TEXT = '#8A3A1F';

interface Timing {
  /** Frame the stroke starts (relative to the enclosing Sequence). */
  at: number;
  /** Frames to draw it. */
  dur?: number;
  /** Optional frame it fades out by. */
  out?: number;
  seed?: number;
  /** Canvas-pixel stroke width. */
  width?: number;
  color?: string;
}

function useDraw({ at, dur = 14, out }: Timing): { p: number; opacity: number } {
  const f = useCurrentFrame();
  const p = ease(f, [at, at + dur], [0, 1], EASE.pen);
  const opacity = out === undefined ? 1 : ease(f, [out - 8, out], [1, 0], EASE.exit);
  return { p, opacity };
}

const Stroke: React.FC<{ d: string; p: number; opacity: number; width: number; color: string }> = ({ d, p, opacity, width, color }) => {
  if (p <= 0 || opacity <= 0) return null;
  const len = getLength(d);
  return <path d={d} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - p)} opacity={opacity * 0.94} />;
};

/** Catmull-Rom through points → smooth cubic path. */
function smooth(pts: Array<[number, number]>): string {
  if (pts.length < 2) return '';
  let d = `M ${pts[0]![0].toFixed(1)} ${pts[0]![1].toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)]!;
    const p1 = pts[i]!;
    const p2 = pts[i + 1]!;
    const p3 = pts[Math.min(pts.length - 1, i + 2)]!;
    const c1: [number, number] = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: [number, number] = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
  }
  return d;
}

/** A hand-pulled line from a to b: slight bow, wobble, and a lifted end. */
export function handLine(a: [number, number], b: [number, number], seed = 1, wobble = 1): string {
  const r = seeded(seed);
  const n = 6;
  const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const nx = -(b[1] - a[1]) / (len || 1);
  const ny = (b[0] - a[0]) / (len || 1);
  const bow = (r() - 0.5) * len * 0.025 * wobble;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const off = Math.sin(t * Math.PI) * bow + (r() - 0.5) * len * 0.006 * wobble;
    pts.push([a[0] + (b[0] - a[0]) * t + nx * off, a[1] + (b[1] - a[1]) * t + ny * off]);
  }
  return smooth(pts);
}

/** A loose hand-drawn ellipse that overshoots its start, like a real circled line. */
export function handEllipse(c: [number, number], rx: number, ry: number, seed = 1, turns = 1.12): string {
  const r = seeded(seed);
  const start = -Math.PI * (0.55 + r() * 0.2);
  const n = 28;
  const pts: Array<[number, number]> = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const a = start + t * turns * Math.PI * 2;
    const k = 1 + (r() - 0.5) * 0.05 + t * 0.04; // drifts outward a little as the hand comes round
    pts.push([c[0] + Math.cos(a) * rx * k, c[1] + Math.sin(a) * ry * k]);
  }
  return smooth(pts);
}

export const PenStrike: React.FC<Timing & { from: [number, number]; to: [number, number] }> = ({ from, to, ...t }) => {
  const { scale } = useStage();
  const { p, opacity } = useDraw(t);
  return <Stroke d={handLine(from, to, t.seed ?? 3)} p={p} opacity={opacity} width={(t.width ?? 6) / scale} color={t.color ?? PEN} />;
};

export const PenUnderline: React.FC<Timing & { from: [number, number]; to: [number, number] }> = ({ from, to, ...t }) => {
  const { scale } = useStage();
  const { p, opacity } = useDraw({ dur: 12, ...t });
  return <Stroke d={handLine(from, to, t.seed ?? 5, 1.6)} p={p} opacity={opacity} width={(t.width ?? 6) / scale} color={t.color ?? PEN} />;
};

export const PenCircle: React.FC<Timing & { center: [number, number]; rx: number; ry: number }> = ({ center, rx, ry, ...t }) => {
  const { scale } = useStage();
  const { p, opacity } = useDraw({ dur: 20, ...t });
  return <Stroke d={handEllipse(center, rx, ry, t.seed ?? 7)} p={p} opacity={opacity} width={(t.width ?? 6) / scale} color={t.color ?? PEN} />;
};

/** The app's margin tick (✓), drawn as two strokes. */
export const PenTick: React.FC<Timing & { at: number; origin: [number, number]; size: number }> = ({ origin, size, ...t }) => {
  const { scale } = useStage();
  const { p, opacity } = useDraw({ dur: 10, ...t });
  const [x, y] = origin;
  const d = smooth([
    [x, y + size * 0.55],
    [x + size * 0.28, y + size * 0.95],
    [x + size * 0.95, y],
  ]);
  return <Stroke d={d} p={p} opacity={opacity} width={(t.width ?? 6) / scale} color={t.color ?? PEN} />;
};

/**
 * A canvas-space arrow from a canvas point to a FOOTAGE point (it follows the
 * camera). Drawn as a curved shaft, then a two-stroke head.
 */
export const PenArrow: React.FC<Timing & { from: [number, number]; toFootage: [number, number]; bend?: number; stop?: number }> = ({ from, toFootage, bend = 0.25, stop = 18, ...t }) => {
  const { toCanvas } = useStage();
  const { p, opacity } = useDraw({ dur: 16, ...t });
  const tip0 = toCanvas(toFootage);
  const dx = tip0[0] - from[0];
  const dy = tip0[1] - from[1];
  const L = Math.hypot(dx, dy) || 1;
  const tip: [number, number] = [tip0[0] - (dx / L) * stop, tip0[1] - (dy / L) * stop];
  const mid: [number, number] = [(from[0] + tip[0]) / 2 - (dy / L) * L * bend, (from[1] + tip[1]) / 2 + (dx / L) * L * bend];
  const shaft = `M ${from[0]} ${from[1]} Q ${mid[0]} ${mid[1]} ${tip[0]} ${tip[1]}`;
  // Head direction = tangent at the tip (from the control point).
  const hx = tip[0] - mid[0];
  const hy = tip[1] - mid[1];
  const hl = Math.hypot(hx, hy) || 1;
  const ux = hx / hl;
  const uy = hy / hl;
  const head = 22;
  const left = `M ${tip[0] - ux * head - uy * head * 0.55} ${tip[1] - uy * head + ux * head * 0.55} L ${tip[0]} ${tip[1]} L ${tip[0] - ux * head + uy * head * 0.55} ${tip[1] - uy * head - ux * head * 0.55}`;
  const w = t.width ?? 5;
  const headP = Math.max(0, (p - 0.8) / 0.2);
  return (
    <svg style={{ position: 'absolute', inset: 0, overflow: 'visible', pointerEvents: 'none' }} width="100%" height="100%">
      <Stroke d={shaft} p={Math.min(1, p / 0.8)} opacity={opacity} width={w} color={t.color ?? PEN} />
      <Stroke d={left} p={headP} opacity={opacity} width={w} color={t.color ?? PEN} />
    </svg>
  );
};

/**
 * A margin note in the pen's italic hand (Instrument Serif Italic, the face
 * the app writes its own replacements in), revealed left to right as if
 * written. ~22 characters a second unless `dur` is given.
 */
export const MarginNote: React.FC<{
  text: string;
  x: number;
  y: number;
  at: number;
  dur?: number;
  out?: number;
  size?: number;
  width?: number;
  rotate?: number;
  color?: string;
  align?: 'left' | 'right' | 'center';
  /** A paper tag behind the note, for a label that sits over footage. */
  tag?: boolean;
}> = ({ text, x, y, at, dur, out, size = 44, width = 420, rotate = -2, color = PEN_TEXT, align = 'left', tag = false }) => {
  const f = useCurrentFrame();
  const d = dur ?? Math.max(10, Math.round((text.length / 22) * 30));
  const p = ease(f, [at, at + d], [0, 1], EASE.inOut);
  const o = out === undefined ? 1 : ease(f, [out - 8, out], [1, 0], EASE.exit);
  if (p <= 0 || o <= 0) return null;
  return (
    <div
      style={{
        position: 'absolute',
        left: x,
        top: y,
        width,
        fontFamily: 'Instrument Serif',
        fontStyle: 'italic',
        fontSize: size,
        lineHeight: 1.12,
        color,
        textAlign: align,
        transform: `rotate(${rotate}deg)`,
        transformOrigin: '0 50%',
        // Reveal by a soft-edged mask moving left to right, line by line reading order is approximated by width.
        WebkitMaskImage: `linear-gradient(to right, #000 ${p * 112 - 12}%, transparent ${p * 112}%)`,
        maskImage: `linear-gradient(to right, #000 ${p * 112 - 12}%, transparent ${p * 112}%)`,
        opacity: o,
        ...(tag ? { background: 'rgba(250,247,240,0.96)', padding: `${size * 0.14}px ${size * 0.36}px`, borderRadius: size * 0.2, boxShadow: '0 4px 14px rgba(60,35,20,0.18)', width: 'auto', display: 'inline-block', whiteSpace: 'nowrap' } : {}),
      }}
    >
      {text}
    </div>
  );
};
