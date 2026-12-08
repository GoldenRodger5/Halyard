import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';

/** RecipeFix product media: real app screens (cropped and panned, never redrawn), the brand's red-pen moves in typography,
 * and one end card. Scenes are data, so one composition serves the intro, the before/after, the Cook with AI story and the reel.
 * Every word on screen comes from the props, which come from the evidence pack and recorded results.
 */
export const CREAM = '#F7F1E6', PAPER = '#FFFDF8', TERRA = '#B4502B', INK = '#2B1F19', MUTED = '#7A6A5E', LINE = '#E2D5C1';

export interface Crop { x: number; y: number; w: number }
export interface Mark { x: number; y: number; w: number; h: number; at: number }
export interface HeadWord { t: string; em?: boolean }
export type RfScene =
  | { id: string; kind: 'shot'; kicker?: string; head?: HeadWord[][]; src: string; srcW: number; srcH: number; video?: { start: number; rate: number }; crop0: Crop; crop1: Crop; marks?: Mark[] }
  | { id: string; kind: 'redpen'; kicker: string; pairs: Array<{ old: string; next: string }>; foot?: string }
  | { id: string; kind: 'stepdiff'; kicker: string; before: string; after: string; hi: string[]; note: string; beforeLabel: string; afterLabel: string }
  | { id: string; kind: 'end'; mark: string; line: string; sub: string; plus?: string; fine: string };

export interface RfProductProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[]; scenes: RfScene[] }

export const RF_FONTS = `
@font-face{font-family:'Inter';font-weight:400;src:url('${staticFile('fonts/Inter-Regular.woff')}') format('woff');font-display:block}
@font-face{font-family:'Inter';font-weight:600;src:url('${staticFile('fonts/Inter-SemiBold.woff')}') format('woff');font-display:block}
@font-face{font-family:'Instrument Serif';font-weight:400;font-style:normal;src:url('${staticFile('fonts/InstrumentSerif-Regular.ttf')}') format('truetype');font-display:block}
@font-face{font-family:'Instrument Serif';font-weight:400;font-style:italic;src:url('${staticFile('fonts/InstrumentSerif-Italic.woff2')}') format('woff2');font-display:block}
`;
const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';

const Ground: React.FC<{ children?: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 0%, #FBF6EC 0%, ${CREAM} 60%, #F1E7D6 100%)` }}>{children}</AbsoluteFill>;

const Kicker: React.FC<{ text: string; y?: number }> = ({ text, y = 286 }) => {
  const f = useCurrentFrame();
  const a = ease(f, [2, 14], [0, 1], EASE.settle);
  return <div style={{ position: 'absolute', left: 120, right: 180, top: y, opacity: a, transform: `translateY(${(1 - a) * 12}px)`, fontFamily: SANS, fontWeight: 600, fontSize: 28, letterSpacing: 4, color: TERRA, textTransform: 'uppercase' }}>{text}</div>;
};

const Head: React.FC<{ lines: HeadWord[][]; y: number; size: number }> = ({ lines, y, size }) => {
  const f = useCurrentFrame();
  let k = 0;
  return <div style={{ position: 'absolute', left: 120, right: 160, top: y, fontFamily: SERIF, fontSize: size, lineHeight: 1.02, color: INK }}>
    {lines.map((line, r) => <div key={r}>{line.map((w, i) => {
      const at = 3 + k++ * 3, a = ease(f, [at, at + 12], [0, 1], EASE.settle);
      return <span key={i} style={{ display: 'inline-block', marginRight: '0.26em', opacity: a, transform: `translateY(${(1 - a) * 26}px)`, fontStyle: w.em ? 'italic' : 'normal', color: w.em ? TERRA : INK }}>{w.t}</span>;
    })}</div>)}
  </div>;
};

const WX = 100, WW = 840;
const Shot: React.FC<{ s: Extract<RfScene, { kind: 'shot' }>; frames: number }> = ({ s, frames }) => {
  const f = useCurrentFrame();
  const hasHead = Boolean(s.head), wy = hasHead ? 560 : 360, wh = 1270 - wy;
  const t = ease(f, [0, Math.max(30, frames - 8)], [0, 1], EASE.camera);
  const c: Crop = { x: s.crop0.x + (s.crop1.x - s.crop0.x) * t, y: s.crop0.y + (s.crop1.y - s.crop0.y) * t, w: s.crop0.w + (s.crop1.w - s.crop0.w) * t };
  const k = WW / c.w, inA = ease(f, [0, 9], [0, 1], EASE.settle), lift = (1 - inA) * 40;
  const media = { position: 'absolute' as const, left: -c.x * k, top: -c.y * k, width: s.srcW * k, height: s.srcH * k };
  return <Ground>
    {s.kicker && <Kicker text={s.kicker}/>}
    {s.head && <Head lines={s.head} y={336} size={86}/>}
    <div style={{ position: 'absolute', left: WX, top: wy + lift, width: WW, height: wh, borderRadius: 34, overflow: 'hidden', background: PAPER, boxShadow: '0 22px 60px #2B1F1938, 0 0 0 2px #E2D5C1', opacity: inA }}>
      {s.video ? <OffthreadVideo src={staticFile(s.src)} startFrom={Math.round(s.video.start * 30)} playbackRate={s.video.rate} muted style={media}/> : <Img src={staticFile(s.src)} style={media}/>}
      {(s.marks ?? []).map((m, i) => {
        const a = ease(f, [m.at, m.at + 14], [0, 1], EASE.pen);
        if (a <= 0) return null;
        return <div key={i} style={{ position: 'absolute', left: (m.x - c.x) * k - 10, top: (m.y - c.y) * k - 8, width: (m.w * k + 20) * a, height: m.h * k + 16, border: `5px solid ${TERRA}`, borderRadius: 14, background: '#B4502B14', boxSizing: 'border-box' }}/>;
      })}
    </div>
  </Ground>;
};

const RedPen: React.FC<{ s: Extract<RfScene, { kind: 'redpen' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  const n = s.pairs.length, gap = n > 2 ? 0 : 40;
  return <Ground>
    <Kicker text={s.kicker}/>
    <div style={{ position: 'absolute', left: 120, right: 160, top: 380, display: 'flex', flexDirection: 'column', gap: 46 + gap }}>
      {s.pairs.map((p, i) => {
        const at = 8 + i * 46, a = ease(f, [at - 6, at + 6], [0, 1], EASE.settle), w = ease(f, [at + 20, at + 44], [0, 1], EASE.pen);
        return <div key={i} style={{ opacity: a }}>
          <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', fontFamily: SERIF, fontSize: 58, lineHeight: 1.12, color: MUTED }}>
            <span style={{ position: 'relative', display: 'inline-block' }}>{p.old}</span>
            <div style={{ position: 'absolute', left: 0, top: '52%', height: 6, width: `${ease(f, [at + 8, at + 22], [0, 100], EASE.pen)}%`, background: TERRA, borderRadius: 3, maxWidth: '100%' }}/>
          </div>
          <div style={{ marginTop: 12, fontFamily: SERIF, fontStyle: 'italic', fontSize: 74, lineHeight: 1.06, color: TERRA, clipPath: `inset(0 ${100 - w * 100}% 0 0)` }}>{p.next}</div>
        </div>;
      })}
    </div>
    {s.foot && <div style={{ position: 'absolute', left: 120, right: 180, top: 1222, fontFamily: SANS, fontSize: 26, color: MUTED, opacity: ease(f, [60, 76], [0, 1], EASE.settle) }}>{s.foot}</div>}
  </Ground>;
};

const Marked: React.FC<{ text: string; hi: string[]; at: number }> = ({ text, hi, at }) => {
  const f = useCurrentFrame();
  const re = new RegExp(`(${hi.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g');
  return <>{text.split(re).map((part, i) => {
    const idx = hi.indexOf(part);
    if (idx < 0) return <React.Fragment key={i}>{part}</React.Fragment>;
    const a = ease(f, [at + idx * 14, at + idx * 14 + 16], [0, 1], EASE.pen);
    return <span key={i} style={{ background: `linear-gradient(${TERRA}33,${TERRA}33) 0 90% / ${a * 100}% 100% no-repeat`, color: a > 0.5 ? TERRA : INK, fontWeight: 600 }}>{part}</span>;
  })}</>;
};

const StepDiff: React.FC<{ s: Extract<RfScene, { kind: 'stepdiff' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  const a1 = ease(f, [0, 12], [0, 1], EASE.settle), a2 = ease(f, [26, 40], [0, 1], EASE.settle), a3 = ease(f, [92, 110], [0, 1], EASE.settle);
  const label = { fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 3, textTransform: 'uppercase' as const };
  return <Ground>
    <Kicker text={s.kicker}/>
    <div style={{ position: 'absolute', left: 100, width: 840, top: 340, padding: '24px 30px', borderRadius: 26, background: PAPER, boxShadow: '0 0 0 2px #E2D5C1', opacity: a1, transform: `translateY(${(1 - a1) * 30}px)` }}>
      <div style={{ ...label, color: MUTED }}>{s.beforeLabel}</div>
      <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 30, lineHeight: 1.36, color: MUTED }}>{s.before}</div>
    </div>
    <div style={{ position: 'absolute', left: 100, width: 840, top: 700, padding: '24px 30px', borderRadius: 26, background: PAPER, boxShadow: `0 0 0 3px ${TERRA}`, opacity: a2, transform: `translateY(${(1 - a2) * 40}px)` }}>
      <div style={{ ...label, color: TERRA }}>{s.afterLabel}</div>
      <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 30, lineHeight: 1.36, color: INK }}><Marked text={s.after} hi={s.hi} at={50}/></div>
    </div>
    <div style={{ position: 'absolute', left: 100, width: 840, top: 1096, display: 'flex', gap: 18, alignItems: 'flex-start', opacity: a3, transform: `translateY(${(1 - a3) * 20}px)` }}>
      <svg width="46" height="46" viewBox="0 0 46 46" style={{ flex: '0 0 46px', marginTop: 6 }}><path d="M6 24 L18 36 L40 8" fill="none" stroke={TERRA} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="70" strokeDashoffset={70 * (1 - ease(f, [96, 112], [0, 1], EASE.pen))}/></svg>
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 40, lineHeight: 1.12, color: TERRA }}>{s.note}</div>
    </div>
  </Ground>;
};

const End: React.FC<{ s: Extract<RfScene, { kind: 'end' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  const a = (at: number) => ease(f, [at, at + 14], [0, 1], EASE.settle);
  const up = (at: number) => ({ opacity: a(at), transform: `translateY(${(1 - a(at)) * 24}px)` });
  return <Ground>
    <div style={{ position: 'absolute', left: 120, right: 180, top: 360, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      <Img src={staticFile(s.mark)} style={{ width: 190, height: 190, borderRadius: 44, ...up(0) }}/>
      <div style={{ marginTop: 26, fontFamily: SERIF, fontSize: 150, lineHeight: 1, color: INK, ...up(6) }}>Recipe<span style={{ fontStyle: 'italic', color: TERRA }}>Fix</span></div>
      <div style={{ marginTop: 22, fontFamily: SERIF, fontSize: 62, lineHeight: 1.08, color: INK, ...up(14) }}>{s.line}</div>
      {s.plus && <div style={{ marginTop: 26, fontFamily: SANS, fontWeight: 600, fontSize: 34, color: TERRA, ...up(22) }}>{s.plus}</div>}
      <div style={{ marginTop: 26, fontFamily: SANS, fontSize: 34, color: MUTED, ...up(26) }}>{s.sub}</div>
      <div style={{ marginTop: 34, padding: '14px 40px', borderRadius: 999, background: TERRA, color: '#FFFFFF', fontFamily: SANS, fontWeight: 600, fontSize: 40, ...up(32) }}>recipefix.app</div>
      <div style={{ marginTop: 40, fontFamily: SANS, fontSize: 25, lineHeight: 1.4, color: MUTED, ...up(40) }}>{s.fine}</div>
    </div>
  </Ground>;
};

export const RfProduct: React.FC<RfProductProps> = ({ beats, audio, captions, scenes }) => <AbsoluteFill style={{ background: CREAM }}>
  <style>{RF_FONTS}</style>
  {scenes.map((s) => {
    const b = beats.find((x) => x.id === s.id);
    if (!b) return null;
    return <Sequence key={s.id} from={b.from} durationInFrames={b.frames}>
      {s.kind === 'shot' ? <Shot s={s} frames={b.frames}/> : s.kind === 'redpen' ? <RedPen s={s}/> : s.kind === 'stepdiff' ? <StepDiff s={s}/> : <End s={s}/>}
    </Sequence>;
  })}
  <KineticCaptions cues={captions} accent="#FFB48A" plate="#2B1F19F0" emphasis={[]} pop={false} wordGap={0.22}/>
  {audio ? <Audio src={staticFile(audio)}/> : null}
</AbsoluteFill>;

/** Carousel slides, 1080x1350. Frame n is slide n (the same convention as the other still decks). */
export type RfSlide =
  | { kind: 'cover'; kicker: string; head: HeadWord[][]; sub: string }
  | { kind: 'redpen'; kicker: string; pairs: Array<{ old: string; next: string }>; foot?: string }
  | { kind: 'text'; kicker: string; before?: string; after?: string; hi?: string[]; note?: string; beforeLabel?: string; afterLabel?: string }
  | { kind: 'shot'; kicker: string; caption: string; src: string; srcW: number; srcH: number; crop: Crop }
  | { kind: 'big'; kicker: string; head: HeadWord[][]; sub: string }
  | { kind: 'end'; mark: string; line: string; sub: string; plus?: string; fine: string };
export interface RfCarouselProps { slides: RfSlide[]; total: number }

const SlideShell: React.FC<{ n: number; total: number; kicker: string; children: React.ReactNode }> = ({ n, total, kicker, children }) => <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 0%, #FBF6EC 0%, ${CREAM} 60%, #F1E7D6 100%)` }}>
  <div style={{ position: 'absolute', left: 90, top: 84, fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 4, color: TERRA, textTransform: 'uppercase' }}>{kicker}</div>
  <div style={{ position: 'absolute', right: 90, top: 84, fontFamily: SANS, fontSize: 26, color: MUTED }}>{n} / {total}</div>
  {children}
  <div style={{ position: 'absolute', left: 90, bottom: 70, fontFamily: SERIF, fontSize: 40, color: INK }}>Recipe<span style={{ fontStyle: 'italic', color: TERRA }}>Fix</span></div>
</AbsoluteFill>;

export const RfCarousel: React.FC<RfCarouselProps> = ({ slides, total }) => {
  const frame = useCurrentFrame();
  const s = slides[Math.min(frame, slides.length - 1)];
  if (!s) return <AbsoluteFill style={{ background: CREAM }}/>;
  const n = Math.min(frame, slides.length - 1) + 1;
  const hd = (lines: HeadWord[][], size: number) => lines.map((line, r) => <div key={r}>{line.map((w, i) => <span key={i} style={{ marginRight: '0.26em', fontStyle: w.em ? 'italic' : 'normal', color: w.em ? TERRA : INK }}>{w.t}</span>)}</div>);
  return <AbsoluteFill><style>{RF_FONTS}</style>
    {s.kind === 'end' ? <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 0%, #FBF6EC 0%, ${CREAM} 60%, #F1E7D6 100%)`, alignItems: 'center', justifyContent: 'center', textAlign: 'center' }}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 90px' }}>
        <Img src={staticFile(s.mark)} style={{ width: 170, height: 170, borderRadius: 40 }}/>
        <div style={{ marginTop: 22, fontFamily: SERIF, fontSize: 140, lineHeight: 1, color: INK }}>Recipe<span style={{ fontStyle: 'italic', color: TERRA }}>Fix</span></div>
        <div style={{ marginTop: 20, fontFamily: SERIF, fontSize: 62, lineHeight: 1.08, color: INK }}>{s.line}</div>
        {s.plus && <div style={{ marginTop: 24, fontFamily: SANS, fontWeight: 600, fontSize: 34, color: TERRA }}>{s.plus}</div>}
        <div style={{ marginTop: 24, fontFamily: SANS, fontSize: 34, color: MUTED }}>{s.sub}</div>
        <div style={{ marginTop: 32, padding: '14px 40px', borderRadius: 999, background: TERRA, color: '#fff', fontFamily: SANS, fontWeight: 600, fontSize: 40 }}>recipefix.app</div>
        <div style={{ marginTop: 36, fontFamily: SANS, fontSize: 25, lineHeight: 1.4, color: MUTED }}>{s.fine}</div>
      </div>
    </AbsoluteFill> : <SlideShell n={n} total={total} kicker={s.kicker}>
      {s.kind === 'cover' && <div style={{ position: 'absolute', left: 90, right: 90, top: 300 }}>
        <div style={{ fontFamily: SERIF, fontSize: 132, lineHeight: 1.02 }}>{hd(s.head, 132)}</div>
        <div style={{ marginTop: 44, fontFamily: SANS, fontSize: 38, lineHeight: 1.4, color: MUTED }}>{s.sub}</div>
        <div style={{ marginTop: 40, width: 220, height: 7, background: TERRA, borderRadius: 4 }}/>
      </div>}
      {s.kind === 'big' && <div style={{ position: 'absolute', left: 90, right: 90, top: 300 }}>
        <div style={{ fontFamily: SERIF, fontSize: 110, lineHeight: 1.04 }}>{hd(s.head, 110)}</div>
        <div style={{ marginTop: 44, fontFamily: SANS, fontSize: 38, lineHeight: 1.4, color: MUTED }}>{s.sub}</div>
      </div>}
      {s.kind === 'redpen' && <div style={{ position: 'absolute', left: 90, right: 90, top: 230, display: 'flex', flexDirection: 'column', gap: 56 }}>
        {s.pairs.map((p, i) => <div key={i}>
          <div style={{ position: 'relative', display: 'inline-block', fontFamily: SERIF, fontSize: 56, lineHeight: 1.12, color: MUTED }}>{p.old}<div style={{ position: 'absolute', left: 0, right: 0, top: '52%', height: 6, background: TERRA, borderRadius: 3 }}/></div>
          <div style={{ marginTop: 10, fontFamily: SERIF, fontStyle: 'italic', fontSize: 70, lineHeight: 1.06, color: TERRA }}>{p.next}</div>
        </div>)}
        {s.foot && <div style={{ fontFamily: SANS, fontSize: 30, color: MUTED }}>{s.foot}</div>}
      </div>}
      {s.kind === 'text' && <div style={{ position: 'absolute', left: 90, right: 90, top: 200, display: 'flex', flexDirection: 'column', gap: 28 }}>
        {s.before && <div style={{ padding: '24px 30px', borderRadius: 26, background: PAPER, boxShadow: '0 0 0 2px #E2D5C1' }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 3, color: MUTED, textTransform: 'uppercase' }}>{s.beforeLabel}</div>
          <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 40, lineHeight: 1.34, color: MUTED }}>{s.before}</div></div>}
        {s.after && <div style={{ padding: '24px 30px', borderRadius: 26, background: PAPER, boxShadow: `0 0 0 3px ${TERRA}` }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 3, color: TERRA, textTransform: 'uppercase' }}>{s.afterLabel}</div>
          <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 40, lineHeight: 1.34, color: INK }}>{s.hi ? s.after.split(new RegExp(`(${s.hi.map((h) => h.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')).map((p, i) => s.hi!.includes(p) ? <span key={i} style={{ background: `${TERRA}33`, color: TERRA, fontWeight: 600 }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>) : s.after}</div></div>}
        {s.note && <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 54, lineHeight: 1.12, color: TERRA }}>{s.note}</div>}
      </div>}
      {s.kind === 'shot' && (() => {
        const W = 900, H = 820, k = W / s.crop.w;
        return <div style={{ position: 'absolute', left: 90, top: 190 }}>
          <div style={{ width: W, height: H, borderRadius: 34, overflow: 'hidden', position: 'relative', background: PAPER, boxShadow: '0 22px 60px #2B1F1938, 0 0 0 2px #E2D5C1' }}>
            <Img src={staticFile(s.src)} style={{ position: 'absolute', left: -s.crop.x * k, top: -s.crop.y * k, width: s.srcW * k, height: s.srcH * k }}/>
          </div>
          <div style={{ marginTop: 34, fontFamily: SERIF, fontSize: 56, lineHeight: 1.1, color: INK }}>{s.caption}</div>
        </div>;
      })()}
    </SlideShell>}
  </AbsoluteFill>;
};
