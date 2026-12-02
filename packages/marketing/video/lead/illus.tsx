/**
 * Original SVG illustration for the trivia episode. Flat shapes, ink outline,
 * the RecipeFix paper palette. No text inside the SVG: type is set in HTML so
 * the QA gate can read it. Nothing here depicts a real product or a real dish.
 */
import React from 'react';
import { handLine } from '../premium/RedPen.js';

const INK = '#1F1A17';
const PEN = '#A3492A';
const CREAM = '#F3E6CF';
const SW = 6;

export const Carton: React.FC<{ size?: number; band?: string; drop?: boolean }> = ({ size = 300, band = '#C9D8E4', drop = true }) => (
  <svg width={size} height={size * 1.25} viewBox="0 0 240 300" fill="none" strokeLinejoin="round" strokeLinecap="round">
    <polygon points="40,90 120,20 200,90" fill="#EDE7DB" stroke={INK} strokeWidth={SW} />
    <rect x="40" y="90" width="160" height="190" rx="8" fill="#FBF8F2" stroke={INK} strokeWidth={SW} />
    <rect x="40" y="150" width="160" height="70" fill={band} stroke={INK} strokeWidth={SW} />
    {drop ? <path d="M120 164 C 100 190 100 208 120 208 C 140 208 140 190 120 164 Z" fill="#FBF8F2" stroke={INK} strokeWidth={4} /> : null}
    <line x1="120" y1="20" x2="120" y2="90" stroke={INK} strokeWidth={4} />
  </svg>
);

export const Coconut: React.FC<{ size?: number }> = ({ size = 240 }) => (
  <svg width={size} height={size} viewBox="0 0 240 240" fill="none" strokeLinejoin="round" strokeLinecap="round">
    <circle cx="120" cy="120" r="100" fill="#7A4B2A" stroke={INK} strokeWidth={SW} />
    <circle cx="120" cy="120" r="76" fill="#FFF8EE" stroke={INK} strokeWidth={4} />
    <ellipse cx="120" cy="132" rx="46" ry="36" fill={CREAM} />
    <path d="M62 78 C 80 56 108 48 132 52" stroke="#FFFFFF" strokeWidth={8} opacity={0.8} />
  </svg>
);

export const Drop: React.FC<{ size?: number }> = ({ size = 220 }) => (
  <svg width={size} height={size} viewBox="0 0 240 240" fill="none" strokeLinejoin="round" strokeLinecap="round">
    <path d="M120 24 C 70 96 52 128 52 154 C 52 196 82 220 120 220 C 158 220 188 196 188 154 C 188 128 170 96 120 24 Z" fill="#B9D6EC" stroke={INK} strokeWidth={SW} />
    <path d="M92 156 C 92 174 102 184 116 188" stroke="#FFFFFF" strokeWidth={8} opacity={0.85} />
  </svg>
);

/** A skillet seen from the side-top with sauce in it; `bubbles` 0..1 drives how hard it is boiling. */
export const Pan: React.FC<{ size?: number; frame: number; bubbles: number }> = ({ size = 520, frame, bubbles }) => {
  const dots = [0, 1, 2, 3, 4, 5].map((i) => {
    const phase = ((frame * (0.8 + i * 0.13) + i * 17) % 40) / 40;
    return { x: 150 + i * 46 + (i % 2) * 10, y: 128 - phase * 54 * bubbles, r: (5 + (i % 3) * 3) * bubbles, o: bubbles * (1 - phase) };
  });
  return (
    <svg width={size} height={size * 0.5} viewBox="0 0 520 260" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <rect x="400" y="92" width="116" height="28" rx="14" fill="#4A3F37" stroke={INK} strokeWidth={SW} />
      <path d="M30 100 H 410 L 392 188 C 388 208 372 218 352 218 H 88 C 68 218 52 208 48 188 Z" fill="#8F8A84" stroke={INK} strokeWidth={SW} />
      <ellipse cx="220" cy="100" rx="190" ry="30" fill="#6E6A66" stroke={INK} strokeWidth={SW} />
      <ellipse cx="220" cy="102" rx="168" ry="22" fill={CREAM} />
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={Math.max(0.1, d.r)} fill="#FFFFFF" stroke={INK} strokeWidth={3} opacity={Math.max(0, d.o)} />
      ))}
    </svg>
  );
};

export const Flame: React.FC<{ size?: number; opacity: number; wobble: number }> = ({ size = 150, opacity, wobble }) => (
  <svg width={size} height={size * 1.2} viewBox="0 0 100 120" fill="none" style={{ opacity, transform: `scaleY(${1 + wobble * 0.05})`, transformOrigin: '50% 100%' }} strokeLinejoin="round" strokeLinecap="round">
    <path d="M50 8 C 62 34 88 52 84 82 C 80 104 64 114 50 114 C 36 114 18 104 16 82 C 14 56 40 40 50 8 Z" fill="#E4723A" stroke={INK} strokeWidth={5} />
    <path d="M50 58 C 58 74 70 82 66 98 C 63 108 56 112 50 112 C 44 112 36 108 34 98 C 32 84 44 74 50 58 Z" fill="#F6C65B" />
  </svg>
);

/** The red pen: a cross-out, drawn on over `p` 0..1. */
export const PenCross: React.FC<{ w: number; h: number; p: number }> = ({ w, h, p }) => {
  const a = handLine([w * 0.1, h * 0.1], [w * 0.9, h * 0.92], 11, 1.2);
  const b = handLine([w * 0.9, h * 0.08], [w * 0.12, h * 0.9], 12, 1.2);
  const pa = Math.min(1, p * 2);
  const pb = Math.max(0, p * 2 - 1);
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: 0, top: 0 }}>
      <path d={a} pathLength={1} stroke={PEN} strokeWidth={14} strokeDasharray={1} strokeDashoffset={1 - pa} />
      <path d={b} pathLength={1} stroke={PEN} strokeWidth={14} strokeDasharray={1} strokeDashoffset={1 - pb} />
    </svg>
  );
};

/** The red pen's tick, drawn on. */
export const PenTickMark: React.FC<{ size: number; p: number }> = ({ size, p }) => (
  <svg width={size} height={size} viewBox="0 0 100 100" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 54 C 24 62 32 74 38 86 C 54 56 72 32 92 14" pathLength={1} stroke={PEN} strokeWidth={11} strokeDasharray={1} strokeDashoffset={1 - p} />
  </svg>
);
