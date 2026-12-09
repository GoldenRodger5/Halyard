import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { FONTS } from './kit.js';
import { CHEAT_ROWS_V4, Cheat, SOURCE_LINES } from './RfNumberDeck.js';

/** v4 of the temperature carousel (review F160c27e1): six slides, six layouts, one progression. The cover asks which number is which;
 * then the numbers go from highest to lowest (165, 160, 145 with its rest), then the twist that some foods have no number at all, then the cheat sheet.
 * Every figure, food and cue is on the FoodSafety.gov Safe Minimum Internal Temperature Chart (reviewed Nov 21, 2024), read by a person on 2026-12-08
 * (SOURCE_CHECK_20261208.md). The 145 slide names the species (F0287c62f) and says a poultry roast is 165. Body copy is 34 px or larger (F6ae46290).
 */
export interface RfNumberDeckV4Props { [k: string]: never }

const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';
const INK = '#1F1A17', CREAM = '#F5EDE4', TERRA = '#C1714F', SAFFRON = '#F4B83B', SAGE = '#A9C3A2', DEEP = '#A65336';
/** The colour key of slides 1-5, reused by the cheat sheet so the slide people save keeps it (F6307bb1b): 165 terracotta, 160 saffron, 145 sage, no number dashed. */
export const TEMP_COLOUR = (t: number | null): string | null => (t === 165 ? TERRA : t === 160 ? SAFFRON : t === 145 ? SAGE : null);
const NUM: React.CSSProperties = { fontVariantNumeric: 'tabular-nums', fontFeatureSettings: '"tnum" 1' };
const H = 1350, BAND = 1200;

const Frame: React.FC<{ bg: string; fg: string; n: number; children: React.ReactNode }> = ({ bg, fg, n, children }) => (
  <AbsoluteFill style={{ background: bg, color: fg }}>
    <div style={{ position: 'absolute', left: 70, top: 60, right: 70, display: 'flex', justifyContent: 'space-between', fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3.4, textTransform: 'uppercase', ...NUM }}>
      <span>Three temperatures, six food groups</span><span>{n} / 6</span>
    </div>
    {children}
    <div style={{ position: 'absolute', left: 0, right: 0, top: BAND, bottom: 0, background: INK, opacity: 0.6 }} />
    <div style={{ position: 'absolute', left: 70, top: BAND + 28, width: 940, fontFamily: SANS, fontSize: 27, lineHeight: 1.3, color: CREAM }}>{SOURCE_LINES.map((l) => <div key={l}>{l}</div>)}</div>
  </AbsoluteFill>
);
const Big: React.FC<{ t: number; size?: number; accent: string; style?: React.CSSProperties }> = ({ t, size = 360, accent, style }) => (
  <div style={{ display: 'flex', alignItems: 'flex-start', lineHeight: 0.9, whiteSpace: 'nowrap', ...style }}>
    <span style={{ fontFamily: SERIF, fontSize: size, letterSpacing: -10, ...NUM }}>{t}</span>
    <span style={{ fontFamily: SERIF, fontSize: size * 0.32, marginTop: size * 0.1, marginLeft: 10, color: accent }}>°F</span>
  </div>
);


/** The three numbers on one ruler, the current one marked: it ties slides 2 to 5 together as one descent (165, 160, 145). */
const Ruler: React.FC<{ active: number; fg: string; mark: string }> = ({ active, fg, mark }) => {
  const x = (t: number) => 70 + ((t - 140) / 30) * 940;
  return (
    <svg width={1080} height={150} style={{ position: 'absolute', left: 0, top: 1040 }}>
      <line x1={70} x2={1010} y1={60} y2={60} stroke={fg} strokeWidth={6} strokeLinecap="round" opacity={0.5} />
      {Array.from({ length: 31 }, (_, i) => 140 + i).map((t) => <line key={t} x1={x(t)} x2={x(t)} y1={60} y2={t % 5 === 0 ? 84 : 72} stroke={fg} strokeWidth={3} opacity={0.5} />)}
      {[145, 160, 165].map((t) => (
        <g key={t}>
          <circle cx={x(t)} cy={60} r={t === active ? 26 : 12} fill={t === active ? mark : fg} stroke={fg} strokeWidth={t === active ? 5 : 0} />
          <text x={x(t)} y={132} textAnchor="middle" fontFamily={SANS} fontWeight={t === active ? 700 : 500} fontSize={t === active ? 40 : 32} fill={fg} opacity={t === active ? 1 : 0.7} style={NUM}>{t}°F</text>
        </g>
      ))}
    </svg>
  );
};

/** 1. Cover: three colour tiles, one per number, each with a question mark where the foods will go; the question is which food goes with which. */
const Cover: React.FC = () => {
  const tiles: Array<[number, string, string]> = [[165, TERRA, INK], [160, SAFFRON, INK], [145, SAGE, INK]];
  return (
    <Frame bg={INK} fg={CREAM} n={1}>
      <div style={{ position: 'absolute', left: 70, top: 150, width: 940 }}>
        <div style={{ fontFamily: SERIF, fontSize: 150, lineHeight: 0.95 }}>Three numbers.</div>
        <div style={{ fontFamily: SERIF, fontSize: 150, lineHeight: 0.95, color: SAFFRON }}>Six food groups.</div>
      </div>
      <div style={{ position: 'absolute', left: 70, right: 70, top: 500, height: 420, display: 'flex', gap: 24 }}>
        {tiles.map(([t, bg, fg]) => (
          <div key={t} style={{ flex: 1, background: bg, color: fg, borderRadius: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontFamily: SERIF, fontSize: 150, lineHeight: 1, letterSpacing: -4, ...NUM }}>{t}</div>
            <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 40 }}>°F</div>
            <div style={{ marginTop: 18, fontFamily: SERIF, fontSize: 110, lineHeight: 1, opacity: 0.85 }}>?</div>
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', left: 70, right: 70, top: 960, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 50, lineHeight: 1.18 }}>Which one is your chicken?<br />Your burger? Your fish?</div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 16, padding: '12px 26px', border: `4px solid ${CREAM}`, borderRadius: 999, fontFamily: SANS, fontWeight: 600, fontSize: 32, letterSpacing: 3.2 }}>
          SWIPE<svg width="46" height="22" viewBox="0 0 46 22"><path d="M2 11 H42 M32 3 L42 11 L32 19" fill="none" stroke={CREAM} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </div>
      </div>
    </Frame>
  );
};

/** 2. 165: the top number covers two groups, shown as two stacked cards. */
const S165: React.FC = () => (
  <Frame bg={TERRA} fg={INK} n={2}>
    <div style={{ position: 'absolute', left: 70, top: 120, fontFamily: SANS, fontWeight: 600, fontSize: 40 }}>The highest number</div>
    <Big t={165} accent={CREAM} style={{ position: 'absolute', left: 50, top: 180 }} />
    {[['Poultry', 'All of it, including ground.'], ['Leftovers and casseroles', 'Any leftovers. Casseroles with or without meat.']].map(([h, b], i) => (
      <div key={h} style={{ position: 'absolute', left: 70, right: 70, top: 540 + i * 250, height: 230, background: CREAM, borderRadius: 24, padding: '34px 40px', boxSizing: 'border-box' }}>
        <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 58, letterSpacing: -1 }}>{h}</div>
        <div style={{ marginTop: 12, fontFamily: SANS, fontSize: 38, lineHeight: 1.2 }}>{b}</div>
      </div>
    ))}
    <Ruler active={165} fg={INK} mark={CREAM} />
  </Frame>
);

/** 3. 160: split in two columns, with whole eggs as the footnote that has no number. */
const S160: React.FC = () => (
  <Frame bg={SAFFRON} fg={INK} n={3}>
    <Big t={160} accent={DEEP} style={{ position: 'absolute', left: 50, top: 110 }} />
    <div style={{ position: 'absolute', left: 70, right: 70, top: 500, display: 'flex', gap: 30 }}>
      {[['Ground meats', 'Beef, pork, veal and lamb.'], ['Egg dishes', 'Like frittata and quiche.']].map(([h, b]) => (
        <div key={h} style={{ flex: 1, borderTop: `8px solid ${INK}`, paddingTop: 26 }}>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 54, lineHeight: 1.05, letterSpacing: -1 }}>{h}</div>
          <div style={{ marginTop: 16, fontFamily: SANS, fontSize: 40, lineHeight: 1.2 }}>{b}</div>
        </div>
      ))}
    </div>
    <div style={{ position: 'absolute', left: 70, right: 70, top: 830, padding: '26px 34px', border: `4px dashed ${INK}`, borderRadius: 20, fontFamily: SANS, fontSize: 38, lineHeight: 1.25 }}>
      <b>Whole eggs have no number.</b> Cook until the yolk and white are firm.
    </div>
    <Ruler active={160} fg={INK} mark={DEEP} />
  </Frame>
);

/** 4. 145 and the rest: the species named, a three-minute rest dial, and the poultry-roast exception. */
const S145: React.FC = () => (
  <Frame bg={SAGE} fg={INK} n={4}>
    <Big t={145} size={300} accent={CREAM} style={{ position: 'absolute', left: 50, top: 110 }} />
    <svg width={260} height={260} style={{ position: 'absolute', right: 70, top: 130 }}>
      <circle cx={130} cy={130} r={110} fill="none" stroke={INK} strokeWidth={8} opacity={0.25} />
      <path d="M130 20 A110 110 0 1 1 34.7 185" fill="none" stroke={INK} strokeWidth={14} strokeLinecap="round" />
      <text x={130} y={140} textAnchor="middle" fontFamily={SERIF} fontSize={96} fill={INK}>3</text>
      <text x={130} y={186} textAnchor="middle" fontFamily={SANS} fontWeight={600} fontSize={30} fill={INK}>min rest</text>
    </svg>
    <div style={{ position: 'absolute', left: 70, right: 70, top: 520 }}>
      <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 66, lineHeight: 1.08, letterSpacing: -1 }}>Steaks, chops and roasts</div>
      <div style={{ marginTop: 14, fontFamily: SANS, fontSize: 46, lineHeight: 1.22 }}>of beef, pork, veal, lamb, bison and goat. Raw ham too.</div>
      <div style={{ marginTop: 26, fontFamily: SANS, fontWeight: 600, fontSize: 46 }}>Then rest 3 minutes.</div>
    </div>
    <div style={{ position: 'absolute', left: 70, right: 70, top: 880, padding: '28px 36px', background: INK, color: CREAM, borderRadius: 20, fontFamily: SANS, fontSize: 44, lineHeight: 1.25 }}>
      A chicken or turkey roast is poultry: <b style={{ color: SAFFRON }}>165°F</b>.
    </div>
    <Ruler active={145} fg={INK} mark={CREAM} />
  </Frame>
);

/** 5. The twist: fish has a number, shellfish has none; the cues get the whole slide. */
const SShell: React.FC = () => (
  <Frame bg={INK} fg={CREAM} n={5}>
    <div style={{ position: 'absolute', left: 70, right: 70, top: 130, display: 'flex', alignItems: 'center', gap: 34 }}>
      <Big t={145} size={200} accent={SAFFRON} />
      <div style={{ fontFamily: SANS, fontSize: 38, lineHeight: 1.22 }}><b style={{ fontSize: 54 }}>Fish.</b><br />Or until it flakes and is no longer translucent.</div>
    </div>
    <div style={{ position: 'absolute', left: 70, right: 70, top: 400, borderTop: `3px solid rgba(245,237,228,0.45)`, paddingTop: 36 }}>
      <div style={{ fontFamily: SERIF, fontSize: 112, lineHeight: 1, color: SAFFRON }}>Shellfish: no number.</div>
      <div style={{ marginTop: 14, fontFamily: SANS, fontSize: 42 }}>Look for these instead.</div>
      {[['Shrimp, lobster, crab, scallops', 'until opaque'], ['Clams, oysters, mussels', 'until the shells open']].map(([f, cue]) => (
        <div key={f} style={{ marginTop: 40, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', gap: 20, borderBottom: '2px solid rgba(245,237,228,0.3)', paddingBottom: 18 }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 46, lineHeight: 1.15, width: 540 }}>{f}</div>
          <div style={{ fontFamily: SANS, fontWeight: 700, fontSize: 46, color: SAFFRON, textAlign: 'right' }}>{cue}</div>
        </div>
      ))}
    </div>
    <Ruler active={145} fg={CREAM} mark={SAFFRON} />
  </Frame>
);

export const RfNumberDeckV4: React.FC<RfNumberDeckV4Props> = () => {
  const f = useCurrentFrame();
  const slides = [<Cover key="c" />, <S165 key="a" />, <S160 key="b" />, <S145 key="d" />, <SShell key="e" />, <Cheat key="s" rows={CHEAT_ROWS_V4} barColor={TEMP_COLOUR} />];
  return <AbsoluteFill><style>{FONTS}</style>{slides[Math.min(f, slides.length - 1)]}</AbsoluteFill>;
};
