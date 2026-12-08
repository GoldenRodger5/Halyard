import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame } from 'remotion';
import { CREAM, INK, LINE, MUTED, PAPER, RF_FONTS, TERRA, type Crop, type HeadWord } from './RfProduct.js';
import { typesetFractions, typesetQuantities } from './rfTypeset.js';
/** Typeset fractions, and keep a number with its unit so "50 g" and "641 cal" never split across lines. */
const tf = (t: string): string => typesetFractions(t).replace(/(\d) (g|cal|min|in|cups?|calories|minutes)\b/g, '$1\u00A0$2');
import { FONTS } from './kit.js';
import { FRUIT_LABEL, FruitArt, type FruitId } from './trivia/FruitArt.js';
import { EggCharacter, type EggPose } from './characters/EggCharacter.js';
import { KScale, MixBowl } from './props/PipProps.js';

/** Still decks and single images for the RecipeFix campaign (round two, 2026-12-08).
 * Slides are blocks stacked in a column, so a slide is data. Every word comes from the evidence pack, a recorded result or a fetched source;
 * every screen is cropped, never redrawn. Rules: body 34 px or more, no dash glyphs, the lower half carries content (a screen, a card or a colour band).
 * Fractions go through `typesetFractions` so a mixed number can never read "11/2".
 */
const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';
const W = 1080, H = 1350, PAD = 80;

export interface Mark { x: number; y: number; w: number; h: number }
export interface Shot { src: string; srcW: number; srcH: number; crop: Crop; h: number; marks?: Mark[] }
export interface BandLine { text: string; size?: number; serif?: boolean; italic?: boolean; weight?: number; color?: string; mt?: number }
export type Block =
  | { t: 'head'; lines: HeadWord[][]; size?: number; mt?: number }
  | { t: 'sub'; text: string; size?: number; color?: string; mt?: number }
  | { t: 'pair'; old: string; next: string; oldSize?: number; nextSize?: number; mt?: number }
  | { t: 'card'; label: string; text: string; hi?: string[]; tone?: 'plain' | 'terra'; size?: number; mt?: number }
  | { t: 'rows'; rows: Array<{ qty: string; name: string; from: string }>; mt?: number; size?: number; fromSize?: number; gap?: number }
  | { t: 'aisles'; aisles: Array<{ name: string; lines: string[]; col?: 0 | 1 }>; mt?: number; size?: number }
  | { t: 'shot'; shot: Shot; mt?: number }
  | { t: 'point'; n: number; head: string; body: string; mt?: number; hs?: number }
  | { t: 'note'; text: string; size?: number; mt?: number }
  | { t: 'fine'; text: string; size?: number; mt?: number }
  | { t: 'pill'; text: string; mt?: number; size?: number }
  | { t: 'logo'; mark: string; mt?: number }
  | { t: 'wordmark'; size?: number; mt?: number }
  | { t: 'big'; text: string; size: number; caption?: string; mt?: number }
  | { t: 'scale'; text: string; mt?: number }
  | { t: 'pans'; mt?: number }
  | { t: 'flex' };
export interface DeckSlide {
  kicker: string; blocks: Block[];
  band?: { tone: 'terra' | 'ink'; h: number; lines: BandLine[]; align?: 'left' | 'center' };
  /** A real screen running off the bottom edge. */
  bleed?: Shot;
  /** The small RecipeFix wordmark at the foot of the slide. Utility decks leave it for the last slide. */
  brand?: boolean;
  center?: boolean;
  top?: number;
}
export interface RfDeckProps { slides: DeckSlide[]; total: number }

const Hd: React.FC<{ lines: HeadWord[][]; size: number }> = ({ lines, size }) => <div style={{ fontFamily: SERIF, fontSize: size, lineHeight: 1.0, color: INK }}>
  {lines.map((line, r) => <div key={r}>{line.map((w, i) => <span key={i} style={{ marginRight: '0.24em', fontStyle: w.em ? 'italic' : 'normal', color: w.em ? TERRA : INK }}>{tf(w.t)}</span>)}</div>)}
</div>;

const Marked: React.FC<{ text: string; hi?: string[] }> = ({ text, hi }) => {
  const t = tf(text);
  if (!hi?.length) return <>{t}</>;
  const keys = hi.map(tf);
  const re = new RegExp(`(${keys.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return <>{t.split(re).map((p, i) => keys.includes(p) ? <span key={i} style={{ background: `${TERRA}33`, color: TERRA, fontWeight: 600 }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>)}</>;
};

const ShotWindow: React.FC<{ shot: Shot; bleed?: boolean }> = ({ shot, bleed }) => {
  const k = (W - 2 * 60) / shot.crop.w;
  return <div style={{ position: 'relative', width: W - 2 * 60, height: shot.h, borderRadius: bleed ? '34px 34px 0 0' : 34, overflow: 'hidden', background: PAPER, boxShadow: `0 18px 54px #2B1F1936, 0 0 0 2px ${LINE}` }}>
    <Img src={staticFile(shot.src)} style={{ position: 'absolute', left: -shot.crop.x * k, top: -shot.crop.y * k, width: shot.srcW * k, height: shot.srcH * k }}/>
    {(shot.marks ?? []).map((m, i) => <div key={i} style={{ position: 'absolute', left: (m.x - shot.crop.x) * k - 10, top: (m.y - shot.crop.y) * k - 8, width: m.w * k + 20, height: m.h * k + 16, border: `6px solid ${TERRA}`, borderRadius: 18, background: `${TERRA}14`, boxSizing: 'border-box' }}/>)}
  </div>;
};

const BlockView: React.FC<{ b: Block }> = ({ b }) => {
  const mt = 'mt' in b && b.mt !== undefined ? b.mt : 28;
  switch (b.t) {
    case 'flex': return <div style={{ flex: 1 }}/>;
    case 'head': return <div style={{ marginTop: mt }}><Hd lines={b.lines} size={b.size ?? 132}/></div>;
    case 'sub': return <div style={{ marginTop: mt, fontFamily: SANS, fontSize: b.size ?? 42, lineHeight: 1.34, color: b.color ?? MUTED }}>{tf(b.text)}</div>;
    case 'pair': return <div style={{ marginTop: mt }}>
      <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', fontFamily: SERIF, fontSize: b.oldSize ?? 60, lineHeight: 1.1, color: MUTED }}>{tf(b.old)}<div style={{ position: 'absolute', left: 0, right: 0, top: '54%', height: 6, background: TERRA, borderRadius: 3 }}/></div>
      <div style={{ marginTop: 8, fontFamily: SERIF, fontStyle: 'italic', fontSize: b.nextSize ?? 78, lineHeight: 1.04, color: TERRA }}>{tf(b.next)}</div>
    </div>;
    case 'card': {
      const terra = b.tone === 'terra';
      return <div style={{ marginTop: mt, padding: '24px 32px 28px', borderRadius: 28, background: PAPER, boxShadow: terra ? `0 0 0 4px ${TERRA}` : `0 0 0 2px ${LINE}` }}>
        <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 28, letterSpacing: 3, textTransform: 'uppercase', color: terra ? TERRA : MUTED }}>{b.label}</div>
        <div style={{ marginTop: 10, fontFamily: SANS, fontSize: b.size ?? 38, lineHeight: 1.34, color: terra ? INK : MUTED }}><Marked text={b.text} hi={b.hi}/></div>
      </div>;
    }
    case 'aisles': return <div style={{ marginTop: mt, display: 'flex', gap: 16, alignItems: 'flex-start' }}>
      {[0, 1].map((c) => <div key={c} style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {b.aisles.filter((a) => (a.col ?? 0) === c).map((a, i) => <div key={i} style={{ padding: '10px 20px 12px', borderRadius: 20, background: PAPER, boxShadow: `0 0 0 2px ${LINE}` }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 3, textTransform: 'uppercase', color: TERRA }}>{a.name} · {a.lines.length}</div>
          <div style={{ marginTop: 4, fontFamily: SANS, fontSize: b.size ?? 28, lineHeight: 1.18, color: INK }}>{a.lines.map((l, k) => <div key={k} style={{ marginTop: k ? 3 : 0 }}>{typesetQuantities(l)}</div>)}</div>
        </div>)}
      </div>)}
    </div>;
    case 'rows': return <div style={{ marginTop: mt, display: 'flex', flexDirection: 'column', gap: b.gap ?? 18 }}>
      {b.rows.map((r, i) => <div key={i} style={{ padding: b.size ? '14px 30px 16px' : '20px 30px 22px', borderRadius: 24, background: PAPER, boxShadow: `0 0 0 2px ${LINE}` }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 22 }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: b.size ?? 52, color: INK }}>{typesetQuantities(r.qty)}</div>
          <div style={{ fontFamily: SANS, fontSize: b.size ?? 52, color: INK }}>{r.name}</div>
        </div>
        {r.from && <div style={{ marginTop: 6, fontFamily: SANS, fontSize: b.fromSize ?? 38, lineHeight: 1.28, color: TERRA, fontWeight: 600 }}>{r.from}</div>}
      </div>)}
    </div>;
    case 'shot': return <div style={{ marginTop: mt }}><ShotWindow shot={b.shot}/></div>;
    case 'point': return <div style={{ marginTop: mt, display: 'flex', gap: 30, alignItems: 'flex-start' }}>
      <div style={{ flex: '0 0 96px', height: 96, borderRadius: 48, background: TERRA, color: '#fff', fontFamily: SERIF, fontSize: 70, lineHeight: '96px', textAlign: 'center' }}>{b.n}</div>
      <div>
        <div style={{ fontFamily: SERIF, fontSize: b.hs ?? 88, lineHeight: 1.0, color: INK }}>{tf(b.head)}</div>
        <div style={{ marginTop: 12, fontFamily: SANS, fontSize: 44, lineHeight: 1.32, color: MUTED }}>{tf(b.body)}</div>
      </div>
    </div>;
    case 'note': return <div style={{ marginTop: mt, fontFamily: SERIF, fontStyle: 'italic', fontSize: b.size ?? 52, lineHeight: 1.12, color: TERRA }}>{tf(b.text)}</div>;
    case 'fine': return <div style={{ marginTop: mt, fontFamily: SANS, fontSize: b.size ?? 32, lineHeight: 1.38, color: MUTED }}>{tf(b.text)}</div>;
    case 'pill': return <div style={{ marginTop: mt }}><span style={{ display: 'inline-block', padding: b.size ? '12px 34px' : '10px 30px', borderRadius: 999, background: TERRA, color: '#fff', fontFamily: SANS, fontWeight: 600, fontSize: b.size ?? 36 }}>{tf(b.text)}</span></div>;
    case 'wordmark': return <div style={{ marginTop: mt }}><Wordmark color={INK} em={TERRA} size={b.size ?? 140}/></div>;
    case 'big': return <div style={{ marginTop: mt }}>
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: b.size, lineHeight: 0.95, color: TERRA }}>{tf(b.text)}</div>
      {b.caption && <div style={{ marginTop: 8, fontFamily: SANS, fontWeight: 600, fontSize: 44, lineHeight: 1.2, color: INK }}>{tf(b.caption)}</div>}
    </div>;
    case 'scale': return <div style={{ marginTop: mt }}><svg width={920} height={420} viewBox="0 0 920 420">
      <g transform="translate(460 412) scale(2.0)"><KScale x={0} y={0} scale={1} text={b.text} glow={1}/></g>
      <g transform="translate(460 150)"><MixBowl x={0} y={0} scale={0.85} level={0.3} yolk={0} mix={1} uid="deck-bowl" frame={0}/></g>
    </svg></div>;
    case 'pans': return <div style={{ marginTop: mt }}><svg width={920} height={400} viewBox="0 0 920 400">
      <rect x="10" y="30" width="360" height="340" rx="26" fill={PAPER} stroke={INK} strokeWidth="8"/>
      <text x="190" y="190" textAnchor="middle" fontFamily={SANS} fontWeight="600" fontSize="60" fill={INK}>9 × 13 in</text>
      <text x="190" y="256" textAnchor="middle" fontFamily={SANS} fontSize="44" fill={MUTED}>halved</text>
      <path d="M400 200H500" stroke={TERRA} strokeWidth="14" strokeLinecap="round"/><path d="M470 160L510 200L470 240" stroke={TERRA} strokeWidth="14" strokeLinecap="round" strokeLinejoin="round" fill="none"/>
      <circle cx="710" cy="200" r="170" fill={PAPER} stroke={TERRA} strokeWidth="8"/>
      <text x="710" y="190" textAnchor="middle" fontFamily={SANS} fontWeight="600" fontSize="54" fill={TERRA}>9 or 8 in</text>
      <text x="710" y="252" textAnchor="middle" fontFamily={SANS} fontSize="44" fill={MUTED}>round pan</text>
    </svg></div>;
    case 'logo': return <div style={{ marginTop: mt }}><Img src={staticFile(b.mark)} style={{ width: 150, height: 150, borderRadius: 36 }}/></div>;
  }
};

export const Wordmark: React.FC<{ color: string; em: string; size?: number }> = ({ color, em, size = 40 }) => <span style={{ fontFamily: SERIF, fontSize: size, color }}>Recipe<span style={{ fontStyle: 'italic', color: em }}>Fix</span></span>;

export const RfDeck: React.FC<RfDeckProps> = ({ slides, total }) => {
  const frame = useCurrentFrame();
  const i = Math.min(frame, slides.length - 1), s = slides[i];
  if (!s) return <AbsoluteFill style={{ background: CREAM }}/>;
  const bottom = s.bleed ? s.bleed.h + 30 : s.band ? s.band.h + 30 : 100;
  return <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 0%, #FBF6EC 0%, ${CREAM} 60%, #F1E7D6 100%)` }}>
    <style>{RF_FONTS}</style>
    <div style={{ position: 'absolute', left: PAD, top: 70, fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 4, color: TERRA, textTransform: 'uppercase' }}>{s.kicker}</div>
    <div style={{ position: 'absolute', right: PAD, top: 70, fontFamily: SANS, fontSize: 30, color: MUTED }}>{i + 1} / {total}</div>
    <div style={{ position: 'absolute', left: PAD, right: PAD, top: s.top ?? 150, bottom, display: 'flex', flexDirection: 'column', justifyContent: s.center ? 'center' : 'flex-start', alignItems: s.center ? 'center' : 'stretch', textAlign: s.center ? 'center' : 'left' }}>
      {s.blocks.map((b, k) => <BlockView key={k} b={b}/>)}
    </div>
    {s.bleed && <div style={{ position: 'absolute', left: 60, bottom: 0 }}><ShotWindow shot={s.bleed} bleed/></div>}
    {s.band && <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: s.band.h, background: s.band.tone === 'terra' ? TERRA : INK, padding: '0 80px', display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: s.band.align === 'center' ? 'center' : 'flex-start', textAlign: s.band.align === 'center' ? 'center' : 'left' }}>
      {s.band.lines.map((l, k) => <div key={k} style={{ marginTop: l.mt ?? (k ? 12 : 0), fontFamily: l.serif ? SERIF : SANS, fontStyle: l.italic ? 'italic' : 'normal', fontWeight: l.weight ?? (l.serif ? 400 : 600), fontSize: l.size ?? 42, lineHeight: 1.18, color: l.color ?? '#FFF8EE' }}>{tf(l.text)}</div>)}
      {s.brand && <div style={{ position: 'absolute', right: 80, bottom: 26 }}><Wordmark color="#FFF8EE" em="#FFD2B8" size={40}/></div>}
    </div>}
    {s.brand && !s.band && !s.bleed && <div style={{ position: 'absolute', left: PAD, bottom: 44 }}><Wordmark color={INK} em={TERRA}/></div>}
  </AbsoluteFill>;
};

/* ------------------------------------------------------------------------------------------------------------------------------ */
/* Single images. One spec renders at 1080x1350 and again at 1600x900 (a second framing of the same art, not a crop of pixels).     */

export type RfImageSpec =
  | { kind: 'pair'; kicker: string; old: string; next: string; why: string; context: string; band: BandLine[] }
  | { kind: 'step'; kicker: string; before: string; after: string; hi: string[]; beforeLabel: string; afterLabel: string; note: string; band: BandLine[] }
  | { kind: 'trivia'; tag: string; title: string[]; accent: string; lines: string[]; linesWide?: string[] }
  | { kind: 'pip'; title: string[]; steps: Array<{ n: number; text: string }>; source: string; scaleText: string; pose: EggPose };
export interface RfImageProps { spec: RfImageSpec; wide: boolean }

const Band: React.FC<{ lines: BandLine[]; h: number; wide: boolean }> = ({ lines, h, wide }) => <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: h, background: TERRA, padding: wide ? '0 90px' : '0 80px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
  {lines.map((l, k) => <div key={k} style={{ marginTop: k ? (l.mt ?? 10) : 0, fontFamily: l.serif ? SERIF : SANS, fontStyle: l.italic ? 'italic' : 'normal', fontWeight: l.weight ?? (l.serif ? 400 : 600), fontSize: l.size ?? 42, lineHeight: 1.18, color: l.color ?? '#FFF8EE' }}>{tf(l.text)}</div>)}
</div>;

const PairImage: React.FC<{ s: Extract<RfImageSpec, { kind: 'pair' }>; wide: boolean }> = ({ s, wide }) => {
  const bandH = wide ? 250 : 340;
  return <>
    <div style={{ position: 'absolute', left: wide ? 90 : PAD, top: wide ? 56 : 70, fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 4, color: TERRA, textTransform: 'uppercase' }}>{s.kicker}</div>
    <div style={{ position: 'absolute', left: wide ? 90 : PAD, right: wide ? 90 : PAD, top: wide ? 130 : 170 }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: MUTED, textTransform: 'uppercase' }}>As written</div>
      <div style={{ position: 'relative', display: 'inline-block', marginTop: 8, fontFamily: SERIF, fontSize: wide ? 76 : 88, lineHeight: 1.1, color: MUTED }}>{tf(s.old)}<div style={{ position: 'absolute', left: 0, right: 0, top: '54%', height: 7, background: TERRA, borderRadius: 4 }}/></div>
      <div style={{ marginTop: wide ? 22 : 40, fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 3, color: TERRA, textTransform: 'uppercase' }}>Rewritten</div>
      <div style={{ marginTop: 6, fontFamily: SERIF, fontStyle: 'italic', fontSize: wide ? 96 : 126, lineHeight: 1.02, color: TERRA }}>{tf(s.next)}</div>
      <div style={{ marginTop: wide ? 20 : 34, fontFamily: SANS, fontSize: wide ? 40 : 44, lineHeight: 1.32, color: INK }}>{tf(s.why)}</div>
      <div style={{ marginTop: wide ? 10 : 18, fontFamily: SANS, fontSize: wide ? 36 : 38, lineHeight: 1.34, color: MUTED }}>{tf(s.context)}</div>
    </div>
    <Band lines={s.band} h={bandH} wide={wide}/>
  </>;
};

const StepImage: React.FC<{ s: Extract<RfImageSpec, { kind: 'step' }>; wide: boolean }> = ({ s, wide }) => {
  const bandH = wide ? 190 : 250;
  const card = (label: string, text: string, terra: boolean, hi?: string[]) => <div style={{ flex: 1, padding: '22px 30px 26px', borderRadius: 28, background: PAPER, boxShadow: terra ? `0 0 0 4px ${TERRA}` : `0 0 0 2px ${LINE}` }}>
    <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 28, letterSpacing: 3, textTransform: 'uppercase', color: terra ? TERRA : MUTED }}>{label}</div>
    <div style={{ marginTop: 10, fontFamily: SANS, fontSize: wide ? 40 : 37, lineHeight: 1.32, color: terra ? INK : MUTED }}><Marked text={text} hi={hi}/></div>
  </div>;
  return <>
    <div style={{ position: 'absolute', left: wide ? 90 : PAD, top: wide ? 40 : 70, fontFamily: SANS, fontWeight: 600, fontSize: 30, letterSpacing: 4, color: TERRA, textTransform: 'uppercase' }}>{s.kicker}</div>
    <div style={{ position: 'absolute', left: wide ? 60 : 60, right: wide ? 60 : 60, top: wide ? 100 : 130, bottom: bandH + 26, display: 'flex', flexDirection: wide ? 'row' : 'column', gap: 26 }}>
      {card(s.beforeLabel, s.before, false)}
      {card(s.afterLabel, s.after, true, s.hi)}
    </div>
    <Band lines={s.band} h={bandH} wide={wide}/>
  </>;
};

const TRIVIA_INK = '#12141C', LIME = '#C6F24E', AMBER = '#FFD76A', PINK = '#FF5A6E', TCREAM = '#FFF5DA';
const FRUITS: readonly FruitId[] = ['banana', 'tomato', 'watermelon', 'strawberry'];
const TriviaImage: React.FC<{ s: Extract<RfImageSpec, { kind: 'trivia' }>; wide: boolean }> = ({ s, wide }) => {
  const w = wide ? 1600 : 1080, h = wide ? 900 : 1350;
  const cards = wide ? [[1010, 290], [1370, 290], [1010, 620], [1370, 620]] : [[300, 690], [780, 690], [300, 1010], [780, 1010]];
  const cw = wide ? 330 : 440, ch = wide ? 300 : 310;
  const title = (lines: string[], x: number, y: number, size: number, anchor: 'start' | 'middle') => lines.map((l, r) => <text key={r} x={x} y={y + r * size * 1.02} textAnchor={anchor} fontFamily="Lilita One" fontSize={size} fill={r === lines.length - 1 ? PINK : TCREAM} stroke={TRIVIA_INK} strokeWidth={size * 0.09} paintOrder="stroke" strokeLinejoin="round">{l}</text>);
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
    <defs>
      <radialGradient id="tv-glow" cx=".5" cy=".28" r=".85"><stop stopColor="#3A2A55"/><stop offset="1" stopColor={TRIVIA_INK}/></radialGradient>
      <pattern id="tv-dots" width="54" height="54" patternUnits="userSpaceOnUse"><circle cx="27" cy="27" r="3" fill={TCREAM} opacity=".07"/></pattern>
    </defs>
    <rect width={w} height={h} fill="url(#tv-glow)"/><rect width={w} height={h} fill="url(#tv-dots)"/>
    <rect x={wide ? 80 : 380} y={wide ? 50 : 70} width="340" height="64" rx="32" fill={LIME}/>
    <text x={wide ? 250 : 550} y={wide ? 98 : 118} textAnchor="middle" fontFamily="Lilita One" fontSize="42" fill={TRIVIA_INK} letterSpacing="4">{s.tag}</text>
    {wide ? title(s.title, 80, 290, 124, 'start') : title(s.title, 540, 270, 140, 'middle')}
    {cards.map(([x, y], i) => {
      const id = FRUITS[i]!, art = Math.min(cw, ch) / 330 * 1.12;
      return <g key={id} transform={`translate(${x} ${y}) rotate(${[-1.5, 1.5, 1, -1][i]})`}>
        <rect x={-cw / 2} y={-ch / 2} width={cw} height={ch} rx="34" fill="#1E2331" stroke={['#FFD76A', '#FF5A6E', '#7BE0A0', '#C6F24E'][i]} strokeWidth="6"/>
        <g transform={`translate(0 -26) scale(${art})`}><FruitArt id={id}/></g>
        <text y={ch / 2 - 26} textAnchor="middle" fontFamily="Lilita One" fontSize={wide ? 40 : 46} fill={TCREAM} letterSpacing="2">{FRUIT_LABEL[id]}</text>
      </g>;
    })}
    {(wide ? (s.linesWide ?? s.lines) : s.lines).map((l, r, all) => <text key={r} x={wide ? 80 : 540} y={wide ? 640 + r * 66 : 1262 + r * 64} textAnchor={wide ? 'start' : 'middle'} fontFamily="Inter" fontWeight="600" fontSize={wide ? 46 : 46} fill={r === all.length - 1 ? AMBER : TCREAM}>{l}</text>)}
  </svg>;
};

const PIP_LINE = '#302238';
const PipImage: React.FC<{ s: Extract<RfImageSpec, { kind: 'pip' }>; wide: boolean }> = ({ s, wide }) => {
  const w = wide ? 1600 : 1080, h = wide ? 900 : 1350;
  const f = useCurrentFrame();
  const counter = wide ? 640 : 800;
  const px = wide ? 250 : 270, py = counter - 70, ps = wide ? 1.0 : 1.18;
  const sx = wide ? 640 : 790, sy = counter - 30;
  const cardX = wide ? 800 : 60, cardY = wide ? 150 : 930, cardW = wide ? 720 : 960, cardH = wide ? 520 : 340;
  return <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`}>
    <defs><linearGradient id="pw-wall" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#2E6B5E"/><stop offset="1" stopColor="#245A4F"/></linearGradient></defs>
    <rect width={w} height={h} fill="url(#pw-wall)"/>
    {Array.from({ length: Math.ceil(w / 180) }, (_, i) => <path key={i} d={`M${i * 180} 0V${counter}`} stroke="#1F4F45" strokeWidth="4" opacity=".6"/>)}
    {Array.from({ length: Math.ceil(counter / 180) }, (_, i) => <path key={i} d={`M0 ${i * 180}H${w}`} stroke="#1F4F45" strokeWidth="4" opacity=".6"/>)}
    <rect x="0" y={counter - 20} width={w} height="26" fill="#EBD1A5" stroke="#5E4129" strokeWidth="5"/>
    <rect x="0" y={counter + 6} width={w} height={h - counter} fill="#C99A66"/>
    <rect x="0" y={counter + (h - counter) * 0.62} width={w} height={(h - counter) * 0.38} fill="#9E7048" stroke="#5E4129" strokeWidth="6"/>
    {s.title.map((l, r) => <text key={r} x={wide ? 90 : 540} y={(wide ? 150 : 190) + r * (wide ? 112 : 128)} textAnchor={wide ? 'start' : 'middle'} fontFamily="Lilita One" fontSize={wide ? 104 : 120} fill={r === 0 ? AMBER : TCREAM} stroke={PIP_LINE} strokeWidth="11" paintOrder="stroke" strokeLinejoin="round">{l}</text>)}
    <ellipse cx={px} cy={counter + 8} rx={120 * ps} ry="20" fill="#183E38" opacity=".3"/>
    <g transform={`translate(${px} ${py + 72}) scale(${ps})`}><EggCharacter id="stillpip" pose={s.pose} frame={f} look={1}/></g>
    <KScale x={sx} y={counter + 4} scale={wide ? 1.0 : 1.15} text={s.scaleText} glow={1}/>
    <MixBowl x={sx} y={counter - 112} scale={wide ? 0.62 : 0.72} level={0.3} yolk={0} mix={1} uid="still-bowl" frame={f}/>
    <foreignObject x={cardX} y={cardY} width={cardW} height={cardH}>
      <div style={{ width: cardW, height: cardH, boxSizing: 'border-box', padding: wide ? '36px 40px' : '26px 40px', borderRadius: 30, background: '#1B1621F2', boxShadow: `0 0 0 4px ${AMBER}`, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: wide ? 26 : 14 }}>
        {s.steps.map((st) => <div key={st.n} style={{ display: 'flex', alignItems: 'center', gap: 24 }}>
          <div style={{ flex: '0 0 62px', height: 62, borderRadius: 31, background: AMBER, color: TRIVIA_INK, fontFamily: 'Lilita One', fontSize: 40, lineHeight: '62px', textAlign: 'center' }}>{st.n}</div>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: wide ? 42 : 42, lineHeight: 1.22, color: TCREAM }}>{st.text}</div>
        </div>)}
        <div style={{ fontFamily: SANS, fontSize: 34, color: '#C9BFAE', marginTop: wide ? 10 : 4 }}>{s.source}</div>
      </div>
    </foreignObject>
  </svg>;
};

export const RfImage: React.FC<RfImageProps> = ({ spec, wide }) => {
  const w = wide ? 1600 : 1080, h = wide ? 900 : 1350;
  const inner = spec.kind === 'trivia' ? <TriviaImage s={spec} wide={wide}/> : spec.kind === 'pip' ? <PipImage s={spec} wide={wide}/> : spec.kind === 'pair' ? <PairImage s={spec} wide={wide}/> : <StepImage s={spec} wide={wide}/>;
  const flat = spec.kind === 'pair' || spec.kind === 'step';
  return <AbsoluteFill style={{ width: w, height: h, background: flat ? `radial-gradient(120% 80% at 50% 0%, #FBF6EC 0%, ${CREAM} 60%, #F1E7D6 100%)` : TRIVIA_INK }}>
    <style>{RF_FONTS + FONTS}</style>{inner}
  </AbsoluteFill>;
};
