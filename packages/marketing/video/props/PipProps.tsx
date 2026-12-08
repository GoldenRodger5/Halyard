import React from 'react';
import { CREAM, INK } from './KitchenProps.js';

/** More original kitchen props for Pip episodes (egg, bowl, scale, recipe card, cookies). World-space SVG; every prop is
 * bottom-anchored on its (x, y) so it sits on the counter at y~1040. Frame-driven by the caller; no assets, no network.
 */
const SH = '#183E38';

export const Cleaver: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({ x, y, angle = 0, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} strokeLinejoin="round">
  <path d="M-62 0H62L62-150Q0-166-62-150Z" fill="#DCE9E4" stroke={INK} strokeWidth="7"/>
  <path d="M-46-14H46" stroke="#FFFFFF" strokeWidth="9" strokeLinecap="round" opacity=".7"/>
  <circle cx="34" cy="-120" r="10" fill="none" stroke={INK} strokeWidth="5"/>
  <rect x="-18" y="-290" width="36" height="142" rx="16" fill="#E7A978" stroke={INK} strokeWidth="7"/>
</g>;

export const Note: React.FC<{ x: number; y: number; angle?: number; scale?: number; tick?: number; label?: string }> = ({ x, y, angle = 0, scale = 1, tick = 0, label = '½ an egg' }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
  <rect x="-179" y="-132" width="358" height="267" rx="8" fill={SH} opacity="0.2" transform="translate(10 14)"/>
  <path d="M-180-130 L180-130 L172 135 L-180 127Z" fill={CREAM} stroke={INK} strokeWidth="6"/>
  <rect x="-43" y="-153" width="86" height="46" rx="5" fill="#E7B882" transform="rotate(-6)"/>
  <text textAnchor="middle" y="-62" fontFamily="Inter" fontWeight="600" fontSize="25" fill="#725D50">RECIPE SAYS</text>
  <text textAnchor="middle" y="27" fontFamily="Lilita One" fontSize="77" fill={INK}>{label}</text>
  <path d="M-109 73 L105 73 M-109 96 L52 96" stroke="#B9AA8F" strokeWidth="5"/>
  {tick > 0 && <path d="M90 58 L116 84 L162 19" fill="none" stroke="#297B68" strokeWidth="12" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="160" strokeDashoffset={160 * (1 - tick)}/>}
</g>;

/** A plain brown-shelled egg: no face, so the audience can tell it from Pip. */
export const PlainEgg: React.FC<{ x: number; y: number; scale?: number; angle?: number }> = ({ x, y, scale = 1, angle = 0 }) => <g transform={`translate(${x} ${y}) rotate(${angle} 0 -50) scale(${scale})`}>
  <ellipse cx="0" cy="4" rx="46" ry="9" fill={SH} opacity=".3"/>
  <path d="M0-112C-34-112-62-62-62-26C-62 12-34 28 0 28C34 28 62 12 62-26C62-62 34-112 0-112Z" fill="#E9BE8B" stroke={INK} strokeWidth="6"/>
  <path d="M-38-62Q-26-88-8-98" fill="none" stroke="#FFE9C7" strokeWidth="9" strokeLinecap="round" opacity=".85"/>
  <ellipse cx="-30" cy="-6" rx="3" ry="2" fill="#B98558" opacity=".6"/><ellipse cx="24" cy="-14" rx="3" ry="2" fill="#B98558" opacity=".6"/>
</g>;

export const Shell: React.FC<{ x: number; y: number; angle?: number; scale?: number; flip?: boolean }> = ({ x, y, angle = 0, scale = 1, flip }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${flip ? -scale : scale} ${scale})`}>
  <path d="M-34-4Q-40-44 0-62Q40-44 34-4L22-14L10-2L-4-14L-16-2Z" fill="#E9BE8B" stroke={INK} strokeWidth="5" strokeLinejoin="round"/>
</g>;

/** Mixing bowl. `mix` 0..1 blends yolk into white; `batter` shows cookie dough with chips instead. */
export const MixBowl: React.FC<{ x: number; y: number; scale?: number; mix?: number; yolk?: number; batter?: number; chips?: boolean; angle?: number; level?: number; uid?: string; frame?: number }> = ({ x, y, scale = 1, mix = 0, yolk = 0, batter = 0, chips = false, angle = 0, level = 0.5, uid = 'bowl', frame = 0 }) => {
  const white = '#FFF3CF', mixed = '#F4C84F', dough = '#D9B073';
  const base = batter > 0 ? dough : mix > 0.5 ? mixed : white;
  const top = 140 - 190 * level;
  return <g transform={`translate(${x} ${y - 139 * scale}) rotate(${angle} 0 130) scale(${scale})`}>
    <ellipse cx="0" cy={139} rx="170" ry="18" fill={SH} opacity=".32" transform={`rotate(${-angle} 0 139)`}/>
    <defs><clipPath id={`${uid}-clip`}><path d="M-192-55 Q-178 134 0 139 Q178 134 192-55Z"/></clipPath></defs>
    <path d="M-192-55 Q-178 134 0 139 Q178 134 192-55Z" fill="#DCF0E5" stroke={INK} strokeWidth="8"/>
    <g clipPath={`url(#${uid}-clip)`}>
      <rect x="-196" y={top} width="392" height="220" fill={base}/>
      {batter === 0 && mix > 0 && mix <= 0.5 && <rect x="-196" y={top} width="392" height="220" fill={mixed} opacity={mix * 2}/>}
      {batter === 0 && yolk > 0 && mix < 0.6 && <ellipse cx="0" cy={top + 28} rx={52 * yolk * (1 - mix)} ry={30 * yolk * (1 - mix)} fill="#EC9C2C" stroke="#C7741A" strokeWidth="3"/>}
      {batter === 0 && mix > 0 && <g transform={`rotate(${frame * 22} 0 ${top + 24})`} fill="none" stroke={mix < 0.7 ? '#F1A52E' : '#FFF0A8'} strokeWidth="8" opacity={Math.min(0.85, mix * 2)} strokeLinecap="round"><ellipse cx="0" cy={top + 24} rx="108" ry="22"/><path d={`M-80 ${top + 12}Q5 ${top - 18} 90 ${top + 36}`}/></g>}
      {chips && [[-90, 14], [-30, 30], [30, 10], [88, 24], [-60, 52], [60, 56], [0, 62]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={(top + 18) + cy! * 0.6} rx="13" ry="8" fill="#4A2A1E" stroke="#2E1812" strokeWidth="2"/>)}
    </g>
    <ellipse cy="-55" rx="195" ry="35" fill="none" stroke={INK} strokeWidth="8"/>
    <path d="M-145 20 Q-136 75-98 98" stroke="#FFF" opacity="0.68" strokeWidth="14" fill="none" strokeLinecap="round"/>
  </g>;
};

/** Digital kitchen scale: platform, body and LCD. `text` is the reading. */
export const KScale: React.FC<{ x: number; y: number; scale?: number; text: string; glow?: number; children?: React.ReactNode }> = ({ x, y, scale = 1, text, glow = 0, children }) => <g transform={`translate(${x} ${y}) scale(${scale})`}>
  <ellipse cx="0" cy="6" rx="190" ry="14" fill={SH} opacity=".32"/>
  <rect x="-170" y="-92" width="340" height="92" rx="22" fill="#F0A56B" stroke={INK} strokeWidth="7"/>
  <rect x="-110" y="-76" width="220" height="50" rx="9" fill="#27363A" stroke={INK} strokeWidth="5"/>
  <text x="0" y="-38" textAnchor="middle" fontFamily="Lilita One" fontSize="42" fill="#9BF2C3" letterSpacing="2" opacity={0.85 + glow * 0.15}>{text}</text>
  <rect x="-140" y="-112" width="280" height="24" rx="12" fill="#F7D6B5" stroke={INK} strokeWidth="6"/>
  <g transform="translate(0 -112)">{children}</g>
</g>;

export const Cup: React.FC<{ x: number; y: number; scale?: number; level?: number; mark?: boolean; angle?: number }> = ({ x, y, scale = 1, level = 0, mark, angle = 0 }) => <g transform={`translate(${x} ${y}) rotate(${angle} 0 -50) scale(${scale})`}>
  <defs><clipPath id="cup-clip"><path d="M-54-120H54L46 0H-46Z"/></clipPath></defs>
  <path d="M-54-120H54L46 0H-46Z" fill="#E4F4F0" fillOpacity=".75" stroke={INK} strokeWidth="6" strokeLinejoin="round"/>
  <g clipPath="url(#cup-clip)"><rect x="-60" y={-level * 118} width="120" height="130" fill="#F4C84F"/><rect x="-60" y={-level * 118} width="120" height="8" fill="#FFE38C"/></g>
  <path d="M54-104Q96-100 92-64Q88-28 50-30" fill="none" stroke={INK} strokeWidth="9" strokeLinecap="round"/>
  {mark && <path d="M-54-60H-20M-54-60" stroke="#C1432E" strokeWidth="6" strokeLinecap="round"/>}
</g>;

/** Pantry staple, tall enough to read at a glance. kind: flour | sugar | butter | chips. */
export const Staple: React.FC<{ x: number; y: number; kind: 'flour' | 'sugar' | 'butter' | 'chips'; scale?: number; pop?: number }> = ({ x, y, kind, scale = 1, pop = 1 }) => {
  const label = { flour: 'FLOUR', sugar: 'SUGAR', butter: 'BUTTER', chips: 'CHIPS' }[kind];
  const body = { flour: '#F4EBD6', sugar: '#E8F1F5', butter: '#F7DB6A', chips: '#8A4B35' }[kind];
  return <g transform={`translate(${x} ${y}) scale(${scale * pop})`}>
    <ellipse cx="0" cy="4" rx="64" ry="10" fill={SH} opacity=".3"/>
    {kind === 'butter'
      ? <g><path d="M-64 0V-52L-40-76H64V0Z" fill={body} stroke={INK} strokeWidth="6" strokeLinejoin="round"/><path d="M-64-52H40L64-76M40-52V0" fill="none" stroke={INK} strokeWidth="5"/><text x="-12" y="-16" textAnchor="middle" fontFamily="Lilita One" fontSize="26" fill="#A5731F">BUTTER</text></g>
      : kind === 'sugar'
        ? <g><rect x="-52" y="-120" width="104" height="120" rx="22" fill={body} stroke={INK} strokeWidth="6"/><rect x="-44" y="-142" width="88" height="28" rx="10" fill="#7DB6C9" stroke={INK} strokeWidth="6"/><rect x="-36" y="-92" width="72" height="48" rx="8" fill="#FFF" stroke="#7DB6C9" strokeWidth="3"/><text y="-58" textAnchor="middle" fontFamily="Lilita One" fontSize="24" fill="#3A6A7C">SUGAR</text></g>
        : <g><path d="M-56 0L-62-130H62L56 0Z" fill={body} stroke={INK} strokeWidth="6" strokeLinejoin="round"/><path d="M-62-130L-52-150H52L62-130" fill={kind === 'flour' ? '#E1D3B3' : '#6E3A29'} stroke={INK} strokeWidth="6" strokeLinejoin="round"/><rect x="-42" y="-100" width="84" height="46" rx="8" fill="#FFF5DA" stroke={INK} strokeWidth="3"/><text y="-68" textAnchor="middle" fontFamily="Lilita One" fontSize="26" fill={INK}>{label}</text></g>}
  </g>;
};

export const FlourPuff: React.FC<{ x: number; y: number; t: number; scale?: number }> = ({ x, y, t, scale = 1 }) => {
  const k = Math.min(1, Math.max(0, t));
  return <g transform={`translate(${x} ${y - 60 * k}) scale(${scale * (0.5 + k)})`} opacity={Math.max(0, 1 - k) * 0.92}>
    {[[-30, 0, 30], [10, -18, 36], [38, 8, 28], [-8, 14, 26]].map(([cx, cy, r], i) => <circle key={i} cx={cx} cy={cy} r={r} fill="#FBF4E4" stroke="#EADFC6" strokeWidth="3"/>)}
  </g>;
};

export const Cookie: React.FC<{ x: number; y: number; r?: number; gold?: number }> = ({ x, y, r = 46, gold = 1 }) => <g transform={`translate(${x} ${y})`}>
  <ellipse cx="0" cy="2" rx={r + 4} ry="9" fill={SH} opacity=".3"/>
  <ellipse cx="0" cy={-r * 0.46} rx={r} ry={r * 0.52} fill={gold > 0.5 ? '#D89A4F' : '#EBC78F'} stroke={INK} strokeWidth="5"/>
  <ellipse cx="-8" cy={-r * 0.58} rx={r * 0.62} ry={r * 0.26} fill="#EDB873" opacity=".6"/>
  {[[-18, -4], [14, -2], [-2, -r * 0.7], [24, -r * 0.62], [-26, -r * 0.5]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy! - 4} rx="7" ry="5" fill="#4A2A1E"/>)}
</g>;

/** The failed bake: one tray-wide cookie. `t` 0..1 spreads it. */
export const GiantCookie: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const w = 120 + 250 * Math.min(1, Math.max(0, t));
  return <g transform={`translate(${x} ${y})`}>
    <rect x={-w - 40} y="-16" width={(w + 40) * 2} height="18" rx="9" fill="#B9C3C9" stroke={INK} strokeWidth="6"/>
    <ellipse cx="0" cy="-34" rx={w} ry={34 + 12 * t} fill="#D89A4F" stroke={INK} strokeWidth="6"/>
    <ellipse cx="-20" cy="-44" rx={w * 0.7} ry="14" fill="#EDB873" opacity=".6"/>
    {[[-0.7, -34], [-0.3, -24], [0.1, -44], [0.45, -28], [0.75, -36], [-0.55, -46], [0.3, -50], [-0.05, -24]].map(([px, py], i) => <ellipse key={i} cx={px! * w * 0.85} cy={py} rx="11" ry="7" fill="#4A2A1E"/>)}
  </g>;
};

export const Tray: React.FC<{ x: number; y: number; w?: number; children?: React.ReactNode }> = ({ x, y, w = 320, children }) => <g transform={`translate(${x} ${y})`}>
  <ellipse cx="0" cy="6" rx={w / 2 + 10} ry="10" fill={SH} opacity=".3"/>
  <rect x={-w / 2} y="-16" width={w} height="18" rx="9" fill="#B9C3C9" stroke={INK} strokeWidth="6"/>
  {children}
</g>;

export const Pencil: React.FC<{ x: number; y: number; angle?: number; scale?: number }> = ({ x, y, angle = 0, scale = 1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`} strokeLinejoin="round">
  <path d="M0 0L-9-28H9Z" fill="#F2D3A3" stroke={INK} strokeWidth="4"/><path d="M0 0L-3-10H3Z" fill={INK}/>
  <rect x="-9" y="-130" width="18" height="102" fill="#F0B63A" stroke={INK} strokeWidth="5"/><rect x="-9" y="-150" width="18" height="20" rx="5" fill="#E88D8D" stroke={INK} strokeWidth="5"/>
</g>;

export interface CardLine { n: number; text: string }
export const RECIPE_STEPS: readonly CardLine[] = [
  { n: 1, text: 'Whisk eggs' }, { n: 2, text: 'Add flour' }, { n: 3, text: 'Add sugar' }, { n: 4, text: 'Melt butter' }, { n: 5, text: 'Fold in chips' }, { n: 6, text: 'CHILL DOUGH 2 HRS' }, { n: 7, text: 'Bake 11 min' },
];
/** The recipe card. `checked` ticks steps 1..checked; `reveal6` slides step six into view; `circled` draws a pencil circle round it. */
export const RecipeCard: React.FC<{ x: number; y: number; scale?: number; angle?: number; checked?: number; reveal6?: number; circled?: number; flash?: number; read?: number }> = ({ x, y, scale = 1, angle = 0, checked = 0, reveal6 = 1, circled = 0, flash = 0, read = -1 }) => <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${scale})`}>
  <rect x="-212" y="-292" width="440" height="610" rx="16" fill={SH} opacity=".24" transform="translate(12 16)"/>
  <rect x="-220" y="-300" width="440" height="610" rx="14" fill={CREAM} stroke={INK} strokeWidth="7"/>
  <rect x="-60" y="-326" width="120" height="48" rx="6" fill="#E7B882" transform="rotate(-4)"/>
  <text x="0" y="-232" textAnchor="middle" fontFamily="Lilita One" fontSize="52" fill="#C1432E">COOKIES</text>
  <path d="M-170-206H170" stroke="#B9AA8F" strokeWidth="5"/>
  {RECIPE_STEPS.map((s, i) => {
    const y0 = -148 + i * 74, six = s.n === 6, hot = six && (flash > 0 || circled > 0);
    const op = six ? reveal6 : 1;
    return <g key={s.n} opacity={op} transform={six ? `translate(${(1 - reveal6) * 60} 0)` : undefined}>
      {Math.floor(read) === i && read >= 0 && <rect x="-204" y={y0 - 38} width="408" height="58" rx="10" fill="#FFE27A" opacity=".75"/>}
      {six && flash > 0 && <rect x="-204" y={y0 - 38} width="408" height="62" rx="10" fill="#E2573F" opacity={0.25 + 0.35 * flash}/>}
      <text x="-186" y={y0} fontFamily="Lilita One" fontSize="40" fill={hot ? '#C1432E' : '#8E7A63'}>{s.n}</text>
      <text x="-146" y={y0} fontFamily={six ? 'Lilita One' : 'Inter'} fontWeight={600} fontSize={36} fill={hot ? '#C1432E' : INK}>{s.text}</text>
      {s.n <= checked && <path d={`M150 ${y0 - 16}l16 18 34-40`} fill="none" stroke="#297B68" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round"/>}
      {six && circled > 0 && <ellipse cx="-4" cy={y0 - 12} rx="212" ry="40" fill="none" stroke="#2F6FD0" strokeWidth="8" strokeLinecap="round" strokeDasharray="1000" strokeDashoffset={1000 * (1 - circled)} transform={`rotate(-1.5 -4 ${y0 - 12})`}/>}
    </g>;
  })}
</g>;

/** Toaster oven. `open` 0..1 drops the door; `glow` lights the window; children are drawn inside the window (clipped). */
export const Oven: React.FC<{ x: number; y: number; open?: number; glow?: number; children?: React.ReactNode }> = ({ x, y, open = 0, glow = 0, children }) => <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
  <ellipse cx="0" cy="6" rx="170" ry="13" fill={SH} opacity=".3"/>
  <rect x="-150" y="-230" width="300" height="230" rx="22" fill="#C9D3D8" stroke={INK} strokeWidth="7"/>
  <rect x="-128" y="-214" width="256" height="30" rx="8" fill="#AEBBC2" stroke={INK} strokeWidth="5"/>
  {[-80, 0, 80].map((kx) => <circle key={kx} cx={kx} cy="-199" r="9" fill="#27363A" stroke={INK} strokeWidth="3"/>)}
  <defs><clipPath id="oven-win"><rect x="-112" y="-168" width="224" height="132" rx="12"/></clipPath></defs>
  <rect x="-112" y="-168" width="224" height="132" rx="12" fill={glow > 0 ? '#C8601E' : '#27363A'} stroke={INK} strokeWidth="6"/>
  <g clipPath="url(#oven-win)">{glow > 0 && <rect x="-112" y="-168" width="224" height="132" fill="#FFB347" opacity={0.35 + 0.35 * glow}/>}{children}</g>
  {open < 0.5
    ? <g opacity={1 - open * 2}><rect x="-112" y="-168" width="224" height="132" rx="12" fill="#BFE3EA" opacity=".28"/><path d="M-90-150L-40-150L-80-50L-100-50Z" fill="#FFF" opacity=".25"/><rect x="-80" y="-30" width="160" height="12" rx="6" fill="#27363A" stroke={INK} strokeWidth="3"/></g>
    : <g><path d="M-112-36H112L126-6H-126Z" fill="#AEBBC2" stroke={INK} strokeWidth="6"/><rect x="-80" y="-34" width="160" height="8" rx="4" fill="#27363A"/></g>}
</g>;

/** Fridge: `open` 0..1 swings the door aside; children (e.g. a bowl) are drawn inside the cabinet when open. */
export const Fridge: React.FC<{ x: number; y: number; open?: number; children?: React.ReactNode }> = ({ x, y, open = 0, children }) => <g transform={`translate(${x} ${y})`} strokeLinejoin="round">
  <ellipse cx="0" cy="6" rx="130" ry="12" fill={SH} opacity=".3"/>
  <rect x="-110" y="-520" width="220" height="520" rx="20" fill="#E7EEF0" stroke={INK} strokeWidth="7"/>
  <rect x="-92" y="-500" width="184" height="480" rx="10" fill={open > 0.1 ? '#DFF3F6' : '#E7EEF0'} stroke={open > 0.1 ? INK : 'none'} strokeWidth="4"/>
  {open > 0.1 && <g><path d="M-92-300H92M-92-170H92" stroke="#A9C7CE" strokeWidth="6"/><g>{children}</g></g>}
  <g transform={`translate(-110 0) scale(${1 - open * 0.78} 1)`}>
    <rect x="0" y="-520" width="220" height="520" rx="20" fill="#F4F8F9" stroke={INK} strokeWidth="7"/>
    <path d="M0-330H220" stroke="#C5D3D8" strokeWidth="6"/><rect x="176" y="-460" width="14" height="90" rx="7" fill="#9AA8AF" stroke={INK} strokeWidth="3"/><rect x="176" y="-300" width="14" height="140" rx="7" fill="#9AA8AF" stroke={INK} strokeWidth="3"/>
  </g>
</g>;

export const Dough: React.FC<{ x: number; y: number; r?: number }> = ({ x, y, r = 30 }) => <g transform={`translate(${x} ${y})`}>
  <ellipse cx="0" cy="2" rx={r + 3} ry="7" fill={SH} opacity=".3"/>
  <ellipse cx="0" cy={-r * 0.55} rx={r} ry={r * 0.62} fill="#E3C28F" stroke={INK} strokeWidth="4"/>
  {[[-8, -4], [10, -2], [0, -r * 0.8]].map(([cx, cy], i) => <ellipse key={i} cx={cx} cy={cy! - 3} rx="5" ry="3.5" fill="#4A2A1E"/>)}
</g>;
