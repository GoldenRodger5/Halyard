import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { Brand, FONTS } from './kit.js';

/** Three temperatures across six food groups: the FoodSafety.gov safe minimum internal temperature chart (last reviewed Nov 21, 2024). One number per slide, a full-bleed colour field,
 * one giant Instrument Serif numeral, one short line and a thermometer scale. Frame index = slide index (0..6); slide 7 is the cheat sheet.
 * Every figure and cue is on that chart (read by a person 2026-12-08, SOURCE_CHECK_20261208.md); nothing here is advice beyond it.
 */
export interface RfNumberDeckProps { [k: string]: never }

const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';
const W = 1080;
const NUM: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1' };

export interface Poster { id: string; n: number; temp: number; line: string; sub?: string; shellfish?: { head: string; body: string }; bg: string; fg: string; accent: string; tube: string }
/** Every number and cue here is on the FoodSafety.gov Safe Minimum Internal Temperature Chart (last reviewed Nov 21, 2024), read by a person on 2026-12-08.
 * Fish has a number; shellfish has only doneness cues, so it never gets one. Egg dishes have 160; whole eggs have only a doneness cue. */
export const POSTERS: Poster[] = [
  { id: 'poultry', n: 1, temp: 165, line: 'All poultry, including ground.', bg: '#C1714F', fg: '#1F1A17', accent: '#F5EDE4', tube: '#1F1A17' },
  { id: 'ground', n: 2, temp: 160, line: 'Ground beef, pork,\nveal and lamb.', bg: '#F4B83B', fg: '#1F1A17', accent: '#1F1A17', tube: '#1F1A17' },
  { id: 'steaks', n: 3, temp: 145, line: 'Steaks, chops and roasts.', sub: 'Then rest 3 minutes.', bg: '#A9C3A2', fg: '#1F1A17', accent: '#1F1A17', tube: '#1F1A17' },
  { id: 'fish', n: 4, temp: 145, line: 'Fish.', sub: 'Or until it flakes and is no longer translucent.', shellfish: { head: 'Shellfish: no temperature.', body: 'Shrimp, lobster, crab and scallops: until opaque. Clams, oysters and mussels: until the shells open.' }, bg: '#1F1A17', fg: '#F5EDE4', accent: '#F4B83B', tube: '#F4B83B' },
  { id: 'eggs', n: 5, temp: 160, line: 'Egg dishes, like\nfrittata and quiche.', sub: 'Whole eggs: cook until the yolk and white are firm.', bg: '#A65336', fg: '#F5EDE4', accent: '#F4B83B', tube: '#F5EDE4' },
  { id: 'leftovers', n: 6, temp: 165, line: 'Leftovers and casseroles.', bg: '#4F6B52', fg: '#F5EDE4', accent: '#F4B83B', tube: '#F5EDE4' },
];
export const SOURCE_LINES = ['Source: FoodSafety.gov', 'Safe Minimum Internal Temperature Chart, reviewed Nov 21, 2024'];
/** [temperature or null, food, notes, colour bar]. The shellfish row has no number on the chart, so it has none here. */
export const CHEAT_ROWS: Array<[number | null, string, string[], number | null]> = [
  [165, 'Poultry', ['all poultry, including ground'], 0],
  [160, 'Ground meats', ['beef, pork, veal and lamb'], 1],
  [145, 'Steaks, chops, roasts', ['beef, pork, veal, lamb; rest 3 minutes'], 2],
  [145, 'Fish', ['or until it flakes and is no longer translucent'], 3],
  [null, 'Shellfish', ['Shrimp, lobster, crab, scallops: until opaque.', 'Clams, oysters, mussels: until the shells open.'], 3],
  [160, 'Egg dishes', ['like frittata and quiche; whole eggs: cook until the yolk and white are firm'], 4],
  [165, 'Leftovers and casseroles', [], 5],
];
/** v4 cheat sheet rows: the 145 row names every species on the chart (F0287c62f). Same chart, same numbers. */
export const CHEAT_ROWS_V4: typeof CHEAT_ROWS = CHEAT_ROWS.map((r) => (r[1] === 'Steaks, chops, roasts' ? [145, 'Steaks, chops, roasts', ['beef, pork, veal, lamb, bison, goat, raw ham; rest 3 minutes'], 2] : r));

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

/** Vertical plan (1350 high): numeral to about y 560, text block bottom-anchored at TEXT_BOTTOM, thermometer from SCALE_Y, source block from SOURCE_Y on a dark base band (v3: the band is ink on every poster and the source line is cream, so it clears 4.5:1 on all six fields; scale and source moved down 40 to 60 px to use the old empty strip). No copy crosses a tonal band edge. */
const SCALE_Y = 872, TEXT_BOTTOM = 868, BAND1 = 878, BAND2 = 1200, SOURCE_Y = 1220;
export const SOURCE_INK = '#F5EDE4', BASE_BAND = { color: '#1F1A17', opacity: 0.6 };

const SourceBlock: React.FC<{ top: number; width: number }> = ({ top, width }) => (
  <div style={{ position: 'absolute', left: 70, top, width, fontFamily: SANS, fontSize: 27, lineHeight: 1.3, color: SOURCE_INK }}>
    {SOURCE_LINES.map((l) => <div key={l}>{l}</div>)}
  </div>
);

const PosterSlide: React.FC<{ p: Poster }> = ({ p }) => (
  <AbsoluteFill style={{ background: p.bg, color: p.fg }}>
    {/* The field steps down in two tonal bands (ink or cream at 12 and 24 percent), like a ruler base the thermometer stands on. */}
    <div style={{ position: 'absolute', left: 0, right: 0, top: BAND1, height: BAND2 - BAND1, background: p.fg, opacity: 0.12 }} />
    <div style={{ position: 'absolute', left: 0, right: 0, top: BAND2, bottom: 0, background: BASE_BAND.color, opacity: BASE_BAND.opacity }} />
    <div style={{ position: 'absolute', left: 70, top: 64, right: 70, display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3.4, textTransform: 'uppercase', ...NUM }}>
      <span>Three temperatures, six food groups</span><span>{p.n} / 6</span>
    </div>
    {p.n === 1 ? <div style={{ position: 'absolute', left: 70, top: 128, fontFamily: SANS, fontSize: 40, lineHeight: 1.25, width: 560, opacity: 0.92 }}>Worth knowing before the next roast.</div> : null}
    <div style={{ position: 'absolute', left: 50, top: 120, display: 'flex', alignItems: 'flex-start', lineHeight: 1, whiteSpace: 'nowrap' }}>
      <span style={{ fontFamily: SERIF, fontSize: 520, letterSpacing: -12, lineHeight: 0.92, marginTop: p.n === 1 ? 125 : 20 }}>{p.temp}</span>
      <span style={{ fontFamily: SERIF, fontSize: 165, marginTop: p.n === 1 ? 165 : 60, marginLeft: 14, color: p.accent }}>°F</span>
    </div>
    <div style={{ position: 'absolute', left: 70, width: 940, bottom: 1350 - TEXT_BOTTOM, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 62, lineHeight: 1.1, letterSpacing: -1.2, whiteSpace: 'pre-line' }}>{p.line}</div>
      {p.sub ? <div style={{ marginTop: 14, paddingLeft: 20, borderLeft: `6px solid ${p.accent}`, fontFamily: SANS, fontWeight: 500, fontSize: 36, lineHeight: 1.2 }}>{p.sub}</div> : null}
      {p.shellfish ? (
        <div style={{ marginTop: 22, paddingTop: 14, borderTop: '3px solid rgba(245,237,228,0.45)' }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 32, lineHeight: 1.2, color: p.accent }}>{p.shellfish.head}</div>
          <div style={{ marginTop: 6, fontFamily: SANS, fontWeight: 400, fontSize: 29, lineHeight: 1.28 }}>{p.shellfish.body}</div>
        </div>
      ) : null}
    </div>
    <Scale temp={p.temp} fg={p.fg} tube={p.tube} accent={p.accent} y={SCALE_Y} />
    <SourceBlock top={SOURCE_Y} width={940} />
    {p.n === 1 ? (
      <div style={{ position: 'absolute', right: 70, top: 130, display: 'flex', alignItems: 'center', gap: 16, padding: '12px 26px', border: `4px solid ${p.fg}`, borderRadius: 999, fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3.2 }}>
        SWIPE
        <svg width="46" height="22" viewBox="0 0 46 22"><path d="M2 11 H42 M32 3 L42 11 L32 19" fill="none" stroke={p.fg} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
      </div>
    ) : null}
  </AbsoluteFill>
);

/** `barColor` lets a deck key the row bars to its own colour code (v4 keys them to the temperature, F6307bb1b); `null` draws a dashed outline. */
export const Cheat: React.FC<{ rows?: typeof CHEAT_ROWS; barColor?: (t: number | null) => string | null }> = ({ rows = CHEAT_ROWS, barColor }) => (
  <AbsoluteFill style={{ background: '#F5EDE4', color: '#1F1A17' }}>
    <div style={{ position: 'absolute', left: 70, top: 56, width: 940 }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3.4, color: '#A65336', textTransform: 'uppercase' }}>Save this</div>
      <div style={{ marginTop: 6, fontFamily: SERIF, fontSize: 80, lineHeight: 1.0 }}>Safe minimum internal temperatures</div>
    </div>
    <div style={{ position: 'absolute', right: 70, top: 52 }}><Brand wordmark="RecipeFix" mark="brand/recipefix-mark-512.png" size={50} color="#1F1A17" /></div>
    <div style={{ position: 'absolute', left: 70, top: 278, width: 940, ...NUM }}>
      {rows.map(([t, food, notes, bar], i) => (
        <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 24, minHeight: 104, padding: '10px 0', borderTop: i === 0 ? '4px solid #1F1A17' : '2px solid rgba(31,26,23,0.3)', borderBottom: i === rows.length - 1 ? '4px solid #1F1A17' : undefined }}>
          {barColor
            ? (() => { const c = barColor(t); return <div style={{ width: 22, alignSelf: 'stretch', boxSizing: 'border-box', background: c ?? 'transparent', border: c ? undefined : '3px dashed #1F1A17', borderRadius: 4 }} />; })()
            : <div style={{ width: 22, alignSelf: 'stretch', background: bar === null ? 'transparent' : POSTERS[bar]!.bg, opacity: t === null ? 0.5 : 1, borderRadius: 4 }} />}
          {t === null
            ? <div style={{ width: 214, fontFamily: SERIF, fontSize: 56, lineHeight: 1, color: '#A65336' }}>no °F</div>
            : <div style={{ width: 214, fontFamily: SERIF, fontSize: 92, lineHeight: 1, letterSpacing: -3 }}>{t}<span style={{ fontSize: 44, color: '#A65336', marginLeft: 6 }}>°F</span></div>}
          <div style={{ flex: 1, lineHeight: 1.15 }}>
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 38, letterSpacing: -0.5 }}>{food}</div>
            {notes.map((n) => <div key={n} style={{ marginTop: 3, fontFamily: SANS, fontSize: 27, lineHeight: 1.18, color: 'rgba(31,26,23,0.82)' }}>{n}</div>)}
          </div>
        </div>
      ))}
    </div>
    <div style={{ position: 'absolute', left: 70, right: 70, top: 1160, fontFamily: SANS, fontSize: 27, lineHeight: 1.3, color: 'rgba(31,26,23,0.9)' }}>{SOURCE_LINES.map((l) => <div key={l}>{l}</div>)}</div>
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
