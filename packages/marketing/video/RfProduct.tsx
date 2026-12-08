import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, interpolate, staticFile, useCurrentFrame } from 'remotion';
import { KineticCaptions, type KineticCue } from './KineticCaptions.js';
import { ease, EASE } from './premium/motion.js';
import type { NarrationBeat } from '../src/localNarration.js';
import { LAYOUT, captionTopFor } from './rfLayout.js';
import { typesetFractions as tf } from './rfTypeset.js';

/** RecipeFix product media: real app screens (cropped and panned, never redrawn), the brand's red-pen moves in typography,
 * and one end card. Scenes are data, so one composition serves the intro, the before/after, the Cook with AI story, the reel and the week film.
 * Every word on screen comes from the props, which come from the evidence pack and recorded results.
 *
 * Layout (1080x1920), v2: kicker at y250; the caption plate sits at the top of the content area (y300, or y530 under a headline) so it never covers the
 * screen; the screen window starts below it and runs off the bottom of the frame (the bottom 320 px is platform UI, so only more of the same screen is there);
 * essential text stays left of x960. Frame 0 of the first scene is fully drawn: it is the cover.
 */
export const CREAM = '#F7F1E6', PAPER = '#FFFDF8', TERRA = '#B4502B', INK = '#2B1F19', MUTED = '#7A6A5E', LINE = '#E2D5C1';

export interface Crop { x: number; y: number; w: number }
export interface Mark { x: number; y: number; w: number; h: number; at: number; /** frame, relative to the part's start, where the mark fades out (the recording scrolls on) */ to?: number; /** appear by fading in whole instead of drawing on left to right (a half-drawn box can cross text) */ fade?: boolean }
export interface HeadWord { t: string; em?: boolean }
/** A real screen peeking up from the bottom edge of a typeset scene (so the lower half carries the app, not empty cream). */
export interface Strip { src: string; srcW: number; srcH: number; crop: Crop; top: number }
/** A second real screen cut in part-way through a shot (frame `at` of the scene), so one beat can show two captures honestly. */
export interface ShotPart { at: number; src: string; srcW: number; srcH: number; crop0: Crop; crop1: Crop; marks?: Mark[]; kicker?: string; video?: { start: number; rate: number }; h?: number }
export type RfScene =
  | { id: string; kind: 'shot'; kicker?: string; head?: HeadWord[][]; pair?: { old: string; next: string }; big?: boolean; note?: string; strap?: string; h?: number; /** a 1000 px window (left 40) so app text renders larger; a number sets the width (centred on the 1080 frame) */ wide?: boolean | number; then?: ShotPart; src: string; srcW: number; srcH: number; video?: { start: number; rate: number }; crop0: Crop; crop1: Crop; marks?: Mark[] }
  | { id: string; kind: 'redpen'; kicker: string; pairs: Array<{ old: string; next: string }>; foot?: string }
  | { id: string; kind: 'stepdiff'; kicker: string; before: string; after: string; hi: string[]; note: string; beforeLabel: string; afterLabel: string; strip?: Strip }
  | { id: string; kind: 'end'; mark: string; line: string; sub: string; plus?: string; fine: string; strip?: Strip; lowStrip?: Strip; quick?: boolean; /** where the caption plate sits on this end card (default LAYOUT.capTopEnd) */ capTop?: number };

export interface RfProductProps { beats: NarrationBeat[]; frames: number; audio: string | null; captions: KineticCue[]; scenes: RfScene[] }

export const RF_FONTS = `
@font-face{font-family:'Inter';font-weight:400;src:url('${staticFile('fonts/Inter-Regular.woff')}') format('woff');font-display:block}
@font-face{font-family:'Inter';font-weight:600;src:url('${staticFile('fonts/Inter-SemiBold.woff')}') format('woff');font-display:block}
@font-face{font-family:'Instrument Serif';font-weight:400;font-style:normal;src:url('${staticFile('fonts/InstrumentSerif-Regular.ttf')}') format('truetype');font-display:block}
@font-face{font-family:'Instrument Serif';font-weight:400;font-style:italic;src:url('${staticFile('fonts/InstrumentSerif-Italic.woff2')}') format('woff2');font-display:block}
`;
const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';

const First = React.createContext(false);
/** A first scene is its own cover: nothing fades in, so frame 0 is already the finished frame. */
const useA = (f: number, from: number, to: number, curve: Parameters<typeof ease>[3] = EASE.settle) => (React.useContext(First) ? 1 : ease(f, [from, to], [0, 1], curve));

const Ground: React.FC<{ children?: React.ReactNode }> = ({ children }) => <AbsoluteFill style={{ background: `radial-gradient(120% 80% at 50% 0%, #FBF6EC 0%, ${CREAM} 60%, #F1E7D6 100%)` }}>{children}</AbsoluteFill>;

const Kicker: React.FC<{ text: string }> = ({ text }) => {
  const f = useCurrentFrame();
  const a = useA(f, 2, 14);
  return <div style={{ position: 'absolute', left: LAYOUT.left, right: 60, top: LAYOUT.kickerY, opacity: a, transform: `translateY(${(1 - a) * 12}px)`, fontFamily: SANS, fontWeight: 600, fontSize: 26, letterSpacing: 3, color: TERRA, textTransform: 'uppercase', whiteSpace: 'nowrap' }}>{text}</div>;
};

const Head: React.FC<{ lines: HeadWord[][]; y: number; size: number }> = ({ lines, y, size }) => {
  const f = useCurrentFrame();
  let k = 0;
  return <div style={{ position: 'absolute', left: LAYOUT.left, right: 120, top: y, fontFamily: SERIF, fontSize: size, lineHeight: 1.02, color: INK }}>
    {lines.map((line, r) => <div key={r}>{line.map((w, i) => {
      const a = useA(f, 3 + k * 3, 15 + k++ * 3);
      return <span key={i} style={{ display: 'inline-block', marginRight: '0.26em', opacity: a, transform: `translateY(${(1 - a) * 26}px)`, fontStyle: w.em ? 'italic' : 'normal', color: w.em ? TERRA : INK }}>{w.t}</span>;
    })}</div>)}
  </div>;
};

/** The red-pen move as a headline: the old line struck through, the new one written in terracotta. */
const PairHead: React.FC<{ old: string; next: string; y: number; big?: boolean }> = ({ old, next, y, big }) => {
  const f = useCurrentFrame();
  const a = useA(f, 0, 10), strike = useA(f, 6, 20, EASE.pen), w = useA(f, 14, 32, EASE.pen);
  const short = next.length <= 28, oldSize = big ? 68 : short ? 64 : 54, nextSize = big ? 82 : short ? 84 : 62;
  return <div style={{ position: 'absolute', left: LAYOUT.left, right: 120, top: y, opacity: a }}>
    <div style={{ position: 'relative', display: 'inline-block', fontFamily: SERIF, fontSize: oldSize, lineHeight: 1.1, color: MUTED }}>{tf(old)}
      <div style={{ position: 'absolute', left: 0, top: '54%', height: 6, width: `${strike * 100}%`, background: TERRA, borderRadius: 3 }}/></div>
    <div style={{ marginTop: 6, fontFamily: SERIF, fontStyle: 'italic', fontSize: nextSize, lineHeight: 1.04, color: TERRA, clipPath: `inset(0 ${100 - w * 100}% 0 0)` }}>{tf(next)}</div>
  </div>;
};

const StripWindow: React.FC<{ strip: Strip }> = ({ strip }) => {
  const k = LAYOUT.width / strip.crop.w, h = 1920 - strip.top;
  const y = Math.min(strip.crop.y, Math.max(0, strip.srcH - h / k));
  return <div style={{ position: 'absolute', left: LAYOUT.left, top: strip.top, width: LAYOUT.width, height: h, borderRadius: '34px 34px 0 0', overflow: 'hidden', background: PAPER, boxShadow: '0 -10px 50px #2B1F1930, 0 0 0 2px #E2D5C1' }}>
    <Img src={staticFile(strip.src)} style={{ position: 'absolute', left: -strip.crop.x * k, top: -y * k, width: strip.srcW * k, height: strip.srcH * k }}/>
  </div>;
};

const Shot: React.FC<{ s: Extract<RfScene, { kind: 'shot' }>; frames: number }> = ({ s, frames }) => {
  const f = useCurrentFrame();
  const under = Boolean(s.head || s.pair), wy = under ? LAYOUT.windowTopUnderHead : LAYOUT.windowTop, WW = typeof s.wide === 'number' ? s.wide : s.wide ? 1000 : LAYOUT.width, WL = s.wide ? Math.round((1080 - WW) / 2) : LAYOUT.left;
  // a second real capture can be cut in part-way; each part pans on its own clock
  const cut = Boolean(s.then && f >= s.then.at);
  const part = cut ? s.then! : s;
  // a window normally runs off the bottom of the frame; `h` makes it a card of that height (a picture that must end at a clean edge)
  const wh = part.h ?? 1920 - wy;
  const lo = cut ? s.then!.at : 0, hi = cut ? Math.max(lo + 12, frames - 8) : s.then ? s.then.at : Math.max(30, frames - 8);
  const t = ease(f, [lo, hi], [0, 1], EASE.camera);
  const w = part.crop0.w + (part.crop1.w - part.crop0.w) * t, k = WW / w;
  // the window runs off the bottom of the frame, so the picture must not end above it: clamp the crop to the source
  const maxY = Math.max(0, part.srcH - wh / k);
  const c: Crop = { x: part.crop0.x + (part.crop1.x - part.crop0.x) * t, y: Math.min(maxY, part.crop0.y + (part.crop1.y - part.crop0.y) * t), w };
  const inA = useA(f, 0, 9), lift = (1 - inA) * 40, swap = cut && !part.video ? ease(f, [lo, lo + 8], [0, 1], EASE.settle) : 1;
  const media = { position: 'absolute' as const, left: -c.x * k, top: -c.y * k, width: part.srcW * k, height: part.srcH * k, opacity: swap };
  const kicker = cut && s.then!.kicker ? s.then!.kicker : s.kicker;
  return <Ground>
    {kicker && <Kicker text={kicker}/>}
    {s.head && <Head lines={s.head} y={296} size={92}/>}
    {s.pair && <PairHead old={s.pair.old} next={s.pair.next} y={292} big={s.big}/>}
    {s.note && <div style={{ position: 'absolute', left: LAYOUT.left, right: 120, top: LAYOUT.windowTopUnderHead - 52, fontFamily: SANS, fontWeight: 600, fontSize: 34, lineHeight: 1.2, color: MUTED }}>{s.note}</div>}
    <div style={{ position: 'absolute', left: WL, top: wy + lift, width: WW, height: wh, borderRadius: part.h ? 34 : '34px 34px 0 0', overflow: 'hidden', background: PAPER, boxShadow: '0 -10px 50px #2B1F1930, 0 0 0 2px #E2D5C1', opacity: inA }}>
      {(cut ? part.video : s.video) ? <OffthreadVideo src={staticFile(part.src)} startFrom={Math.round((cut ? part.video! : s.video!).start * 30)} playbackRate={(cut ? part.video! : s.video!).rate} muted style={media}/> : <Img src={staticFile(part.src)} style={media}/>}
      {(part.marks ?? []).map((m, i) => {
        const a = ease(f, [lo + m.at, lo + m.at + 14], [0, 1], EASE.pen) * (m.to === undefined ? 1 : 1 - ease(f, [lo + m.to, lo + m.to + 8], [0, 1], EASE.settle));
        if (a <= 0) return null;
        return <div key={i} style={{ position: 'absolute', left: (m.x - c.x) * k - 10, top: (m.y - c.y) * k - 8, width: (m.w * k + 20) * (m.fade ? 1 : a), opacity: m.fade ? a : 1, height: m.h * k + 16, border: `5px solid ${TERRA}`, borderRadius: 14, background: '#B4502B14', boxSizing: 'border-box' }}/>;
      })}
    </div>
    {s.strap && <div style={{ position: 'absolute', left: 150, width: 780, top: 1384, boxSizing: 'border-box', padding: '16px 26px', borderRadius: 26, background: '#10161AEE', color: '#FFE9A8', fontFamily: SANS, fontWeight: 700, fontSize: 46, lineHeight: 1.18, textAlign: 'center', opacity: inA }}>{s.strap}</div>}
  </Ground>;
};

const RedPen: React.FC<{ s: Extract<RfScene, { kind: 'redpen' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  const n = s.pairs.length, gap = n > 2 ? 60 : 90;
  return <Ground>
    <Kicker text={s.kicker}/>
    <div style={{ position: 'absolute', left: LAYOUT.left, width: 880, top: LAYOUT.contentTop + 20, display: 'flex', flexDirection: 'column', gap }}>
      {s.pairs.map((p, i) => {
        const at = 4 + i * 24, a = ease(f, [at - 4, at + 4], [0, 1], EASE.settle), w = ease(f, [at + 12, at + 30], [0, 1], EASE.pen);
        return <div key={i} style={{ opacity: a }}>
          <div style={{ position: 'relative', display: 'inline-block', maxWidth: '100%', fontFamily: SERIF, fontSize: 66, lineHeight: 1.12, color: MUTED }}>
            <span style={{ position: 'relative', display: 'inline-block' }}>{tf(p.old)}</span>
            <div style={{ position: 'absolute', left: 0, top: '52%', height: 6, width: `${ease(f, [at + 4, at + 14], [0, 100], EASE.pen)}%`, background: TERRA, borderRadius: 3, maxWidth: '100%' }}/>
          </div>
          <div style={{ marginTop: 10, fontFamily: SERIF, fontStyle: 'italic', fontSize: 90, lineHeight: 1.03, color: TERRA, clipPath: `inset(0 ${100 - w * 100}% 0 0)` }}>{tf(p.next)}</div>
        </div>;
      })}
      {s.foot && <div style={{ fontFamily: SANS, fontSize: 32, lineHeight: 1.3, color: MUTED, opacity: ease(f, [60, 72], [0, 1], EASE.settle) }}>{s.foot}</div>}
    </div>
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
  const a1 = ease(f, [0, 12], [0, 1], EASE.settle), a2 = ease(f, [10, 22], [0, 1], EASE.settle), a3 = ease(f, [58, 74], [0, 1], EASE.settle);
  const label = { fontFamily: SANS, fontWeight: 600, fontSize: s.strip ? 24 : 26, letterSpacing: 3, textTransform: 'uppercase' as const };
  const card = { padding: s.strip ? '16px 28px 20px' : '22px 30px 26px', borderRadius: 26, background: PAPER }, body = s.strip ? 36 : 41, gap = s.strip ? 16 : 22;
  return <Ground>
    <Kicker text={s.kicker}/>
    <div style={{ position: 'absolute', left: LAYOUT.left, width: LAYOUT.width, top: LAYOUT.contentTop, display: 'flex', flexDirection: 'column', gap }}>
      <div style={{ ...card, boxShadow: '0 0 0 2px #E2D5C1', opacity: a1, transform: `translateY(${(1 - a1) * 30}px)` }}>
        <div style={{ ...label, color: MUTED }}>{s.beforeLabel}</div>
        <div style={{ marginTop: 8, fontFamily: SANS, fontSize: body, lineHeight: 1.3, color: MUTED }}>{tf(s.before)}</div>
      </div>
      <div style={{ ...card, boxShadow: `0 0 0 3px ${TERRA}`, opacity: a2, transform: `translateY(${(1 - a2) * 40}px)` }}>
        <div style={{ ...label, color: TERRA }}>{s.afterLabel}</div>
        <div style={{ marginTop: 8, fontFamily: SANS, fontSize: body, lineHeight: 1.3, color: INK }}><Marked text={tf(s.after)} hi={s.hi.map(tf)} at={28}/></div>
      </div>
      <div style={{ display: 'flex', gap: 18, alignItems: 'flex-start', opacity: a3, transform: `translateY(${(1 - a3) * 20}px)` }}>
        <svg width="46" height="46" viewBox="0 0 46 46" style={{ flex: '0 0 46px', marginTop: 4 }}><path d="M6 24 L18 36 L40 8" fill="none" stroke={TERRA} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="70" strokeDashoffset={70 * (1 - ease(f, [62, 78], [0, 1], EASE.pen))}/></svg>
        <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: s.strip ? 36 : 40, lineHeight: 1.12, color: TERRA }}>{s.note}</div>
      </div>
    </div>
    {s.strip && <StripWindow strip={s.strip}/>}
  </Ground>;
};

const End: React.FC<{ s: Extract<RfScene, { kind: 'end' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  // quick: every element is already drawn within a few frames, so a cut into the card never lands on a near-empty frame
  const a = (at: number) => s.quick ? ease(f, [at / 6 - 6, at / 6], [0, 1], EASE.settle) : ease(f, [at, at + 14], [0, 1], EASE.settle);
  const up = (at: number) => ({ opacity: a(at), transform: `translateY(${(1 - a(at)) * 24}px)` });
  const big = !s.strip;
  return <Ground>
    <div style={{ position: 'absolute', left: LAYOUT.left, width: LAYOUT.width, top: s.strip ? 600 : 340, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
      <Img src={staticFile(s.mark)} style={{ width: s.strip ? 130 : 180, height: s.strip ? 130 : 180, borderRadius: s.strip ? 30 : 42, ...up(0) }}/>
      <div style={{ marginTop: s.strip ? 12 : 20, fontFamily: SERIF, fontSize: s.strip ? 110 : 148, lineHeight: 1, color: INK, ...up(6) }}>Recipe<span style={{ fontStyle: 'italic', color: TERRA }}>Fix</span></div>
      <div style={{ marginTop: s.strip ? 12 : 22, fontFamily: SERIF, fontSize: s.strip ? 54 : 62, lineHeight: 1.08, color: INK, ...up(14) }}>{s.line}</div>
      {s.plus && <div style={{ marginTop: s.strip ? 14 : 24, fontFamily: SANS, fontWeight: 600, fontSize: s.strip ? 32 : 38, color: TERRA, ...up(22) }}>{s.plus}</div>}
      <div style={{ marginTop: s.strip ? 8 : 20, fontFamily: SANS, fontSize: s.strip ? 32 : 38, color: MUTED, ...up(26) }}>{s.sub}</div>
      <div style={{ marginTop: s.strip ? 18 : 30, padding: s.strip ? '10px 36px' : '14px 44px', borderRadius: 999, background: TERRA, color: '#FFFFFF', fontFamily: SANS, fontWeight: 600, fontSize: s.strip ? 36 : 42, ...up(32) }}>recipefix.app</div>
      {/* the disclosure: set large (the check asks for 34 px of text height on the 1080 frame) and kept inside the platform safe zone */}
      <div style={{ marginTop: s.strip ? 18 : 40, fontFamily: SANS, fontSize: big ? 46 : 26, lineHeight: 1.26, color: big ? INK : MUTED, ...up(40) }}>{s.fine}</div>
    </div>
    {(s.strip ?? s.lowStrip) && <StripWindow strip={(s.strip ?? s.lowStrip)!}/>}
  </Ground>;
};

export const RfProduct: React.FC<RfProductProps> = ({ beats, audio, captions, scenes }) => {
  const sceneAt = (frame: number) => { const b = beats.find((x) => frame >= x.from && frame < x.from + x.frames); return scenes.find((s) => s.id === b?.id); };
  // the first cue is on screen from frame 0, so the cover frame already carries the hook line
  const placed = captions.map((c, i) => ({ ...c, start: i === 0 ? 0 : c.start, top: captionTopFor(sceneAt(c.start)) }));
  return <AbsoluteFill style={{ background: CREAM }}>
    <style>{RF_FONTS}</style>
    {scenes.map((s, i) => {
      const b = beats.find((x) => x.id === s.id);
      if (!b) return null;
      return <Sequence key={s.id} from={b.from} durationInFrames={b.frames}>
        <First.Provider value={i === 0}>
          {s.kind === 'shot' ? <Shot s={s} frames={b.frames}/> : s.kind === 'redpen' ? <RedPen s={s}/> : s.kind === 'stepdiff' ? <StepDiff s={s}/> : <End s={s}/>}
        </First.Provider>
      </Sequence>;
    })}
    <KineticCaptions cues={placed} accent="#FFB48A" plate="#2B1F19F0" emphasis={[]} pop={false} wordGap={0.22}/>
    {audio ? <Audio src={staticFile(audio)}/> : null}
  </AbsoluteFill>;
};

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
          <div style={{ position: 'relative', display: 'inline-block', fontFamily: SERIF, fontSize: 56, lineHeight: 1.12, color: MUTED }}>{tf(p.old)}<div style={{ position: 'absolute', left: 0, right: 0, top: '52%', height: 6, background: TERRA, borderRadius: 3 }}/></div>
          <div style={{ marginTop: 10, fontFamily: SERIF, fontStyle: 'italic', fontSize: 70, lineHeight: 1.06, color: TERRA }}>{tf(p.next)}</div>
        </div>)}
        {s.foot && <div style={{ fontFamily: SANS, fontSize: 30, color: MUTED }}>{s.foot}</div>}
      </div>}
      {s.kind === 'text' && <div style={{ position: 'absolute', left: 90, right: 90, top: 200, display: 'flex', flexDirection: 'column', gap: 28 }}>
        {s.before && <div style={{ padding: '24px 30px', borderRadius: 26, background: PAPER, boxShadow: '0 0 0 2px #E2D5C1' }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 3, color: MUTED, textTransform: 'uppercase' }}>{s.beforeLabel}</div>
          <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 40, lineHeight: 1.34, color: MUTED }}>{tf(s.before)}</div></div>}
        {s.after && <div style={{ padding: '24px 30px', borderRadius: 26, background: PAPER, boxShadow: `0 0 0 3px ${TERRA}` }}>
          <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 24, letterSpacing: 3, color: TERRA, textTransform: 'uppercase' }}>{s.afterLabel}</div>
          <div style={{ marginTop: 10, fontFamily: SANS, fontSize: 40, lineHeight: 1.34, color: INK }}>{s.hi ? tf(s.after).split(new RegExp(`(${s.hi.map((h) => tf(h).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')})`, 'g')).map((p, i) => s.hi!.map(tf).includes(p) ? <span key={i} style={{ background: `${TERRA}33`, color: TERRA, fontWeight: 600 }}>{p}</span> : <React.Fragment key={i}>{p}</React.Fragment>) : tf(s.after)}</div></div>}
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
