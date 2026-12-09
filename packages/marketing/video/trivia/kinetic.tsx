import React from 'react';
import { spring, useCurrentFrame } from 'remotion';

/** Editorial motion-graphics primitives for puzzle/quiz films. Frame-driven, original, reusable. */
export const POP = { damping: 12, stiffness: 190, mass: 0.7 } as const;

/** Lines of words that slam in at given frames. `at` may be negative so frame 0 is already settled. */
export const KineticType: React.FC<{ lines: ReadonlyArray<ReadonlyArray<{ t: string; at: number; color?: string }>>; x?: number; y: number; size?: number; lineGap?: number; font?: string; ink?: string; anchor?: 'middle' | 'start' }> = ({ lines, x = 540, y, size = 112, lineGap = 1.02, font = 'Lilita One', ink = '#FFF5DA', anchor = 'middle' }) => {
  const f = useCurrentFrame();
  return <g fontFamily={font} fontSize={size} textAnchor={anchor}>
    {lines.map((line, row) => {
      const widths = line.map((w) => w.t.length * size * 0.6 + size * 0.36);
      const total = widths.reduce((a, b) => a + b, 0);
      let cursor = anchor === 'middle' ? x - total / 2 : x;
      return <g key={row}>{line.map((w, i) => {
        const s = spring({ frame: f - w.at, fps: 30, config: POP });
        const left = cursor; cursor += widths[i]!;
        const cx = left + widths[i]! / 2;
        return <g key={i} transform={`translate(${cx} ${y + row * size * lineGap}) scale(${0.55 + 0.45 * s}) translate(0 ${(1 - s) * 26})`} opacity={Math.min(1, Math.max(0, (f - w.at + 3) / 4))}><text textAnchor="middle" fill={w.color ?? ink} stroke="#12141C" strokeWidth={size * 0.09} paintOrder="stroke" strokeLinejoin="round">{w.t}</text></g>;
      })}</g>;
    })}
  </g>;
};

/** A countdown ring: the arc drains over `seconds`, and each whole number pops once. */
export const CountdownRing: React.FC<{ x: number; y: number; r: number; start: number; seconds: number; color?: string }> = ({ x, y, r, start, seconds, color = '#FFD76A' }) => {
  const f = useCurrentFrame();
  const t = (f - start) / 30;
  if (t < 0) return null;
  const left = Math.max(0, seconds - t);
  const shown = Math.min(seconds, Math.ceil(left || 0));
  const within = (t % 1);
  const pop = spring({ frame: Math.round(within * 30), fps: 30, config: { damping: 9, stiffness: 240, mass: 0.6 } });
  const circ = 2 * Math.PI * r;
  return <g transform={`translate(${x} ${y})`} opacity={t > seconds + 0.2 ? 0 : 1}>
    <circle r={r} fill="#171B27" stroke="#2D3447" strokeWidth="26"/>
    <circle r={r} fill="none" stroke={color} strokeWidth="26" strokeLinecap="round" strokeDasharray={circ} strokeDashoffset={circ * (1 - left / seconds)} transform="rotate(-90)"/>
    {left > 0 && <text textAnchor="middle" y={r * 0.38} fontFamily="Lilita One" fontSize={r * 1.15} fill="#FFF5DA" transform={`scale(${0.75 + 0.25 * pop})`} style={{ transformOrigin: '0 0' }}>{shown}</text>}
  </g>;
};

/** A rubber stamp that slams down and settles. */
export const RevealStamp: React.FC<{ x: number; y: number; at: number; text: string; color?: string; size?: number; angle?: number }> = ({ x, y, at, text, color = '#FF5A6E', size = 84, angle = -8 }) => {
  const f = useCurrentFrame();
  const s = spring({ frame: f - at, fps: 30, config: { damping: 11, stiffness: 260, mass: 0.7 } });
  if (f < at) return null;
  const w = text.length * size * 0.52 + 70;
  return <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${1.9 - 0.9 * s})`} opacity={Math.min(1, (f - at + 1) / 3)}>
    <rect x={-w / 2} y={-size * 0.78} width={w} height={size * 1.4} rx="16" fill="#12141C" stroke={color} strokeWidth="10"/>
    <text textAnchor="middle" y={size * 0.22} fontFamily="Lilita One" fontSize={size} fill={color} letterSpacing="3">{text}</text>
  </g>;
};

export const PuzzleBackground: React.FC<{ glow?: string }> = ({ glow = '#3A2A55' }) => <g>
  <defs>
    <radialGradient id="pz-glow" cx=".5" cy=".28" r=".75"><stop stopColor={glow}/><stop offset="1" stopColor="#12141C"/></radialGradient>
    <pattern id="pz-dots" width="54" height="54" patternUnits="userSpaceOnUse"><circle cx="27" cy="27" r="3" fill="#FFF5DA" opacity=".07"/></pattern>
  </defs>
  <rect width="1080" height="1920" fill="url(#pz-glow)"/><rect width="1080" height="1920" fill="url(#pz-dots)"/>
</g>;

/** The market table under a puzzle: planks, a front rim and whatever props sit on it. Decor only (no essential text), so the lower frame is picture, not background.
 * Rim at y 1500; planks run to the bottom edge. Props are children drawn at their own coordinates, sitting around y 1650. */
export const PuzzleTable: React.FC<{ children?: React.ReactNode }> = ({ children }) => <g data-decor="puzzle-table">
  {[[1500, '#C99A66'], [1636, '#B58656'], [1772, '#9E7048']].map(([y, c]) => <rect key={y as number} x="0" y={y as number} width="1080" height="150" fill={c as string} stroke="#5E4129" strokeWidth="6"/>)}
  <rect x="0" y="1488" width="1080" height="26" fill="#EBD1A5" stroke="#5E4129" strokeWidth="5"/>
  <path d="M0 1500H1080" stroke="#12141C" strokeWidth="10" opacity=".35"/>
  {children}
</g>;
