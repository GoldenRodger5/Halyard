import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Brand, FONTS } from './kit.js';

/** Six kitchen numbers worth knowing: USDA FSIS safe minimum internal temperatures. One number per slide, a full-bleed colour field,
 * one giant Instrument Serif numeral, one short line and a thermometer scale. Frame index = slide index (0..6); slide 7 is the cheat sheet.
 * Every figure is from the USDA FSIS Safe Minimum Internal Temperature Chart; nothing here is advice beyond that chart.
 */
export interface RfNumberDeckProps { [k: string]: never }

const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';
const W = 1080;
const NUM: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1' };

export interface Poster { id: string; n: number; temp: number; line: string; sub?: string; bg: string; fg: string; accent: string; tube: string; food: string }
export const POSTERS: Poster[] = [
  { id: 'poultry', n: 1, temp: 165, line: 'All poultry, including ground.', bg: '#C1714F', fg: '#1F1A17', accent: '#F5EDE4', tube: '#1F1A17', food: 'Poultry' },
  { id: 'ground', n: 2, temp: 160, line: 'Ground beef, pork, veal and lamb.', bg: '#F4B83B', fg: '#1F1A17', accent: '#1F1A17', tube: '#1F1A17', food: 'Ground meats' },
  { id: 'steaks', n: 3, temp: 145, line: 'Steaks, chops and roasts.', sub: 'Then rest at least 3 minutes.', bg: '#A9C3A2', fg: '#1F1A17', accent: '#1F1A17', tube: '#1F1A17', food: 'Beef, pork, veal and lamb steaks, chops, roasts' },
  { id: 'fish', n: 4, temp: 145, line: 'Fish and shellfish.', bg: '#1F1A17', fg: '#F5EDE4', accent: '#F4B83B', tube: '#F4B83B', food: 'Fish and shellfish' },
  { id: 'eggs', n: 5, temp: 160, line: 'Eggs and egg dishes.', bg: '#A65336', fg: '#F5EDE4', accent: '#F4B83B', tube: '#F5EDE4', food: 'Egg dishes' },
  { id: 'leftovers', n: 6, temp: 165, line: 'Leftovers and casseroles.', bg: '#4F6B52', fg: '#F5EDE4', accent: '#F4B83B', tube: '#F5EDE4', food: 'Leftovers and casseroles' },
];
export const CHEAT_ROWS: Array<[number, string, string]> = [
  [165, 'Poultry', 'all poultry, including ground'],
  [160, 'Ground meats', 'beef, pork, veal and lamb'],
  [145, 'Steaks, chops, roasts', 'beef, pork, veal, lamb; rest at least 3 minutes'],
  [145, 'Fish and shellfish', ''],
  [160, 'Eggs and egg dishes', ''],
  [165, 'Leftovers and casseroles', ''],
];

const X0 = 270, X1 = 1000, T0 = 100, T1 = 180;
const px = (t: number) => X0 + ((t - T0) / (T1 - T0)) * (X1 - X0);

/** The thermometer: a big bulb and tube filled to the number, ticks every 5 degrees F, labels every 20. */
const Scale: React.FC<{ temp: number; fg: string; tube: string; accent: string; y: number }> = ({ temp, fg, tube, accent, y }) => (
  <svg width={W} height={320} style={{ position: 'absolute', left: 0, top: y }}>
    <rect x={130} y={108} width={1010 - 130} height={84} rx={42} fill="none" stroke={fg} strokeWidth={6} />
    <circle cx={130} cy={150} r={84} fill={tube} stroke={fg} strokeWidth={6} />
    <rect x={130} y={122} width={px(temp) - 130} height={56} rx={28} fill={tube} />
    {Array.from({ length: (T1 - T0) / 5 + 1 }, (_, i) => T0 + i * 5).map((t) => {
      const major = t % 20 === 0;
      return (
        <g key={t}>
          <line x1={px(t)} x2={px(t)} y1={212} y2={major ? 262 : 236} stroke={fg} strokeWidth={major ? 5 : 3} />
          {major ? <text x={px(t)} y={312} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={36} fill={fg} style={NUM}>{t}</text> : null}
        </g>
      );
    })}
    <path d={`M${px(temp)} 100 l-22 -38 h44 z`} fill={accent} stroke={fg} strokeWidth={4} strokeLinejoin="round" />
    <line x1={px(temp)} x2={px(temp)} y1={100} y2={212} stroke={accent} strokeWidth={9} strokeLinecap="round" />
  </svg>
);

const PosterSlide: React.FC<{ p: Poster }> = ({ p }) => (
  <AbsoluteFill style={{ background: p.bg, color: p.fg }}>
    {/* The field steps down in two tonal bands (ink or cream at 12 and 24 percent), like a ruler base the thermometer stands on. */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: 855, height: 270, background: p.fg, opacity: 0.12 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: 1125, bottom: 0, background: p.fg, opacity: 0.24 }} />
    <div style={{ position: 'absolute', left: 70, top: 64, right: 70, display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3.4, textTransform: 'uppercase', ...NUM }}>
      <span>Six kitchen numbers</span><span>{p.n} / 6</span>
    </div>
    {p.n === 1 ? <div style={{ position: 'absolute', left: 70, top: 128, fontFamily: SANS, fontSize: 40, lineHeight: 1.25, width: 560, opacity: 0.92 }}>Worth knowing before the next roast.</div> : null}
    <div style={{ position: 'absolute', left: 50, top: 150, display: 'flex', alignItems: 'flex-start', lineHeight: 1, whiteSpace: 'nowrap' }}>
      <span style={{ fontFamily: SERIF, fontSize: 600, letterSpacing: -14, lineHeight: 0.92, marginTop: p.n === 1 ? 60 : 20 }}>{p.temp}</span>
      <span style={{ fontFamily: SERIF, fontSize: 190, marginTop: p.n === 1 ? 110 : 70, marginLeft: 16, color: p.accent }}>°F</span>
    </div>
    <div style={{ position: 'absolute', left: 70, top: 740, width: 940 }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 62, lineHeight: 1.1, letterSpacing: -1.2 }}>{p.line}</div>
      {p.sub ? <div style={{ marginTop: 14, display: 'inline-block', fontFamily: SANS, fontWeight: 600, fontSize: 40, padding: '10px 26px', borderRadius: 999, border: `4px solid ${p.fg}` }}>{p.sub}</div> : null}
    </div>
    <Scale temp={p.temp} fg={p.fg} tube={p.tube} accent={p.accent} y={925} />
    <div style={{ position: 'absolute', left: 70, right: 70, bottom: 50, fontFamily: SANS, fontSize: 28, lineHeight: 1.3, opacity: 0.88 }}>Source: USDA FSIS, Safe Minimum Internal Temperature Chart.</div>
    {p.n === 1 ? (
      <div style={{ position: 'absolute', right: 70, top: 130, display: 'flex', alignItems: 'center', gap: 16, padding: '12px 26px', border: `4px solid ${p.fg}`, borderRadius: 999, fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3.2 }}>
        SWIPE
        <svg width="46" height="22" viewBox="0 0 46 22"><path d="M2 11 H42 M32 3 L42 11 L32 19" fill="none" stroke={p.fg} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    ) : null}
  </AbsoluteFill>
);

const Cheat: React.FC = () => (
  <AbsoluteFill style={{ background: '#F5EDE4', color: '#1F1A17' }}>
    <div style={{ position: 'absolute', left: 70, top: 60, width: 940 }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3.4, color: '#A65336', textTransform: 'uppercase' }}>Save this</div>
      <div style={{ marginTop: 10, fontFamily: SERIF, fontSize: 92, lineHeight: 1.0 }}>Safe minimum internal temperatures</div>
    </div>
    <div style={{ position: 'absolute', left: 70, top: 300, width: 940, ...NUM }}>
      {CHEAT_ROWS.map(([t, food, note], i) => {
        const p = POSTERS[i]!;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 26, height: 132, borderTop: i === 0 ? '4px solid #1F1A17' : '2px solid rgba(31,26,23,0.3)', borderBottom: i === CHEAT_ROWS.length - 1 ? '4px solid #1F1A17' : undefined }}>
            <div style={{ width: 22, alignSelf: 'stretch', background: p.bg, margin: '12px 0', borderRadius: 4 }} />
            <div style={{ width: 250, fontFamily: SERIF, fontSize: 110, lineHeight: 1, letterSpacing: -3 }}>{t}<span style={{ fontSize: 50, color: '#A65336', marginLeft: 6 }}>°F</span></div>
            <div style={{ flex: 1, lineHeight: 1.15 }}>
              <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 38, letterSpacing: -0.5 }}>{food}</div>
              {note ? <div style={{ marginTop: 4, fontFamily: SANS, fontSize: 28, color: 'rgba(31,26,23,0.78)' }}>{note}</div> : null}
            </div>
          </div>
        );
      })}
    </div>
    <div style={{ position: 'absolute', left: 70, right: 70, bottom: 54, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', gap: 30 }}>
      <div style={{ fontFamily: SANS, fontSize: 28, lineHeight: 1.32, color: 'rgba(31,26,23,0.86)', maxWidth: 640 }}>Source: USDA FSIS, Safe Minimum Internal Temperature Chart (fsis.usda.gov). Temperatures as measured with a food thermometer.</div>
      <Brand wordmark="RecipeFix" mark="brand/recipefix-mark-512.png" size={54} color="#1F1A17" />
    </div>
  </AbsoluteFill>
);

export const RfNumberDeck: React.FC<RfNumberDeckProps> = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      <style>{FONTS}</style>
      {f < POSTERS.length ? <PosterSlide p={POSTERS[f]!} /> : <Cheat />}
    </AbsoluteFill>
  );
};
