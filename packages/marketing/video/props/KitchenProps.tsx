import React from 'react';

/** Original reusable kitchen props for Pip episodes. World-space SVG, frame-driven, no assets. */
export const INK = '#302238';
export const CREAM = '#FFF5DA';

export const CuttingBoard: React.FC<{ x: number; y: number; w?: number }> = ({ x, y, w = 360 }) => <g transform={`translate(${x} ${y})`}>
  <ellipse cx="0" cy="30" rx={w / 2 + 18} ry="12" fill="#183E38" opacity=".32"/>
  <rect x={-w / 2} y="0" width={w} height="26" rx="8" fill="#D6B28A" stroke={INK} strokeWidth="6"/>
  <rect x={-w / 2 + 12} y="4" width={w - 24} height="7" rx="3" fill="#F2DDB8"/>
  <ellipse cx={w / 2 - 28} cy="14" rx="9" ry="4" fill="#A67C54"/>
</g>;

/** A seared steak lying on its board. `cut` 0..1 opens a clean slice at `cutAt`, showing the interior. */
export const Steak: React.FC<{ x: number; y: number; cut?: number; cutAt?: number; id?: string }> = ({ x, y, cut = 0, cutAt = 70, id = 'steak' }) => {
  const body = 'M-170 0Q-192-62-126-98Q-10-128 124-100Q196-66 170 0Q0 18-170 0Z';
  const gap = cut * 42;
  const marks = [-96, -52, -8, 36, 80, 122];
  const Piece: React.FC<{ clip: string; dx: number; rot: number }> = ({ clip, dx, rot }) => <g transform={`translate(${dx} ${-rot * 0.7}) rotate(${rot} ${cutAt} 0)`} clipPath={`url(#${clip})`}>
    <path d={body} fill={`url(#${id}-crust)`} stroke={INK} strokeWidth="7" strokeLinejoin="round"/>
    <path d="M-150-22Q-30-6 150-24" stroke="#EAD3A5" strokeWidth="9" fill="none" opacity=".55" strokeLinecap="round"/>
    {marks.map((m) => <path key={m} d={`M${m} -108L${m + 30} -14`} stroke="#3C1D18" strokeWidth="9" strokeLinecap="round" opacity=".55"/>)}
    <path d="M-120-78Q-60-104 10-106" stroke="#D68A5C" strokeWidth="8" fill="none" opacity=".6" strokeLinecap="round"/>
  </g>;
  return <g transform={`translate(${x} ${y})`}>
    <defs>
      <linearGradient id={`${id}-crust`} x2="0" y2="1"><stop stopColor="#B25B36"/><stop offset=".55" stopColor="#7C3A27"/><stop offset="1" stopColor="#4F2419"/></linearGradient>
      <clipPath id={`${id}-l`}><rect x="-260" y="-140" width={260 + cutAt} height="200"/></clipPath>
      <clipPath id={`${id}-r`}><rect x={cutAt} y="-140" width="260" height="200"/></clipPath>
    </defs>
    <ellipse cx="0" cy="6" rx="190" ry="12" fill="#183E38" opacity=".28"/>
    <Piece clip={`${id}-l`} dx={-gap * 0.35} rot={-cut * 2.2}/>
    <Piece clip={`${id}-r`} dx={gap * 0.65} rot={cut * 5.5}/>
    {cut > 0.05 && <g opacity={Math.min(1, cut * 3)}>
      <path d={`M${cutAt - gap * 0.35} -4Q${cutAt - gap * 0.35 + 2} -52 ${cutAt - gap * 0.35 - 2} -104L${cutAt - gap * 0.35 - 8} -100Q${cutAt - gap * 0.35 - 12} -44 ${cutAt - gap * 0.35 - 8} -6Z`} fill="#C6685D" stroke={INK} strokeWidth="2"/>
      <path d={`M${cutAt + gap * 0.65} -6Q${cutAt + gap * 0.65 + 6} -44 ${cutAt + gap * 0.65 + 2} -104L${cutAt + gap * 0.65 + 8} -100Q${cutAt + gap * 0.65 + 14} -44 ${cutAt + gap * 0.65 + 10} -4Z`} fill="#C6685D" stroke={INK} strokeWidth="2"/>
    </g>}
  </g>;
};

/** Rising scent/steam wisps. */
export const Steam: React.FC<{ x: number; y: number; frame: number; count?: number; opacity?: number; rise?: number }> = ({ x, y, frame, count = 4, opacity = 0.85, rise = 170 }) => <g>
  {Array.from({ length: count }, (_, i) => {
    const t = ((frame * 1.7 + i * (rise / count) * 1.0) % rise) / rise;
    const sway = Math.sin(frame * 0.09 + i * 1.9) * 16 * t;
    return <path key={i} transform={`translate(${x + (i - (count - 1) / 2) * 62 + sway} ${y - t * rise})`} d="M0 0Q16-20 0-40Q-16-60 0-80" fill="none" stroke={CREAM} strokeWidth={12 - t * 6} strokeLinecap="round" opacity={opacity * Math.sin(Math.PI * Math.min(1, t * 1.05)) * 0.8}/>;
  })}
</g>;

export const Knife: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({ x, y, angle = 0, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} stroke={INK} strokeWidth="6" strokeLinejoin="round">
  <path d="M-12 -4L12 -4L9 -72L-9 -72Z" fill="#8A5A3A"/>
  <path d="M-13 -4L13 -4L13 4L-13 4Z" fill="#C9CFD2"/>
  <path d="M-13 4L13 4Q16 70 2 128L-13 118Z" fill="#E7EEF0"/>
  <path d="M5 14Q7 60 -1 104" stroke="#FFFFFF" strokeWidth="5" fill="none" opacity=".8"/>
</g>;

export const Fork: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({ x, y, angle = 0, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} stroke={INK} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round">
  <path d="M-8 -4L8 -4L7 -70L-7 -70Z" fill="#8A5A3A"/>
  <path d="M-24 6H24" stroke="#C9CFD2" strokeWidth="14"/>
  <path d="M-22 6V70M0 6V74M22 6V70" stroke="#E7EEF0" strokeWidth="9" fill="none"/>
</g>;

export const SweatDrop: React.FC<{ x: number; y: number; t: number; size?: number }> = ({ x, y, t, size = 1 }) => <g transform={`translate(${x} ${y + t * 58 * size}) scale(${size})`} opacity={Math.max(0, 1 - t * 0.9)}>
  <path d="M0-20Q18 4 0 14Q-18 4 0-20Z" fill="#9CDCD9" stroke={INK} strokeWidth="4"/>
</g>;

/** A digital kitchen timer. `text` is the LCD reading; `ringing` shakes it and emits rays. */
export const KitchenTimer: React.FC<{ x: number; y: number; scale?: number; text: string; ringing?: number; frame: number; fill?: number }> = ({ x, y, scale = 1, text, ringing = 0, frame, fill = 1 }) => {
  const shake = ringing > 0 ? Math.sin(frame * 2.2) * 4 * ringing : 0;
  return <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <ellipse cx="0" cy="8" rx="104" ry="12" fill="#183E38" opacity=".32"/>
    <g transform={`rotate(${shake} 0 0)`}>
      {ringing > 0 && [-1, 0, 1].map((s) => <g key={s} opacity={ringing * (0.55 + 0.45 * Math.sin(frame * 1.6 + s))}><path d={`M${s * 76} -168L${s * 110} -208M${s * 40} -178L${s * 54} -224`} stroke="#F3CA65" strokeWidth="9" strokeLinecap="round"/></g>)}
      <rect x="-92" y="-140" width="184" height="140" rx="30" fill="#E2573F" stroke={INK} strokeWidth="7"/>
      <rect x="-70" y="-122" width="140" height="64" rx="12" fill="#27363A" stroke={INK} strokeWidth="5"/>
      <text x="0" y="-72" textAnchor="middle" fontFamily="Lilita One" fontSize="58" fill="#9BF2C3" letterSpacing="2">{text}</text>
      <rect x="-70" y="-44" width="140" height="10" rx="5" fill="#8E2F23"/>
      <rect x="-70" y="-44" width={140 * fill} height="10" rx="5" fill="#FFD76A"/>
      <circle cx="-44" cy="-18" r="9" fill="#FFF5DA" stroke={INK} strokeWidth="4"/><circle cx="0" cy="-18" r="9" fill="#FFF5DA" stroke={INK} strokeWidth="4"/><circle cx="44" cy="-18" r="9" fill="#FFF5DA" stroke={INK} strokeWidth="4"/>
      <path d="M-82-140Q0-168 82-140" fill="none" stroke="#FF9078" strokeWidth="8" strokeLinecap="round" opacity=".6"/>
    </g>
  </g>;
};

export const Sparkle: React.FC<{ x: number; y: number; s?: number; t: number }> = ({ x, y, s = 1, t }) => <g transform={`translate(${x} ${y}) scale(${s * Math.max(0, Math.sin(Math.PI * Math.min(1, Math.max(0, t))))}) rotate(${t * 40})`}>
  <path d="M0-26Q4-4 26 0Q4 4 0 26Q-4 4-26 0Q-4-4 0-26Z" fill="#FFE27A" stroke={INK} strokeWidth="3"/>
</g>;

export const HangingSign: React.FC<{ x: number; y: number; w: number; h: number; angle?: number; children: React.ReactNode }> = ({ x, y, w, h, angle = 0, children }) => <g transform={`translate(${x} ${y}) rotate(${angle} 0 -${h / 2 + 90})`}>
  <path d={`M${-w / 3} ${-h / 2}L0 ${-h / 2 - 90}L${w / 3} ${-h / 2}`} fill="none" stroke={INK} strokeWidth="6"/>
  <rect x={-w / 2} y={-h / 2} width={w} height={h} rx="16" fill={CREAM} stroke={INK} strokeWidth="7"/>
  {children}
</g>;
