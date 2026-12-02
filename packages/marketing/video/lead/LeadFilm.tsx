/**
 * RecipeFix lead films (1080x1920, 30 fps): intro, trivia episode, long-form story.
 * One composition, driven entirely by props built in src/formats/lead.ts from the
 * narration timing. Product UI is shown ONLY from real captures (cropped lossless,
 * panned and zoomed); the trivia pictures are original SVG. Type on screen is never
 * smaller than the caption size (54 px) except inside a real capture.
 */
import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { EASE, ease } from '../premium/motion.js';
import { FontFaces, INK, INK_SOFT, PAPER, Wordmark } from '../premium/Cards.js';
import { handEllipse, handLine, PEN_TEXT } from '../premium/RedPen.js';
import { Carton, Coconut, Drop, Flame, Pan, PenCross, PenTickMark } from './illus.js';
import { CAPTION, type LeadCaption, type LeadPen, type LeadProps, type LeadScene } from './types.js';

const PEN = '#A3492A';
const SAFE_X = 120;
const SAFE_W = 780;
const SERIF = "'Instrument Serif'";

/** Instrument Serif has a thin stroke; a hairline of the same colour keeps it readable at the contrast gate. */
const serifBold = (size: number): React.CSSProperties => ({ fontFamily: SERIF, fontSize: size, lineHeight: 1.02, letterSpacing: -0.5, WebkitTextStroke: `${Math.max(1.6, size * 0.022).toFixed(2)}px currentColor`, color: INK });

const Em: React.FC<{ text: string; color?: string }> = ({ text, color = PEN_TEXT }) => (
  <>
    {text.split(/(\*[^*]+\*)/).filter(Boolean).map((p, i) => (p.startsWith('*') ? <span key={i} style={{ fontStyle: 'italic', color }}>{p.replace(/\*/g, '')}</span> : <React.Fragment key={i}>{p}</React.Fragment>))}
  </>
);

const useIn = (at: number, dur = 12) => {
  const f = useCurrentFrame();
  return ease(f, [at, at + dur], [0, 1], EASE.settle);
};

const Draw: React.FC<{ d: string; p: number; width?: number; color?: string }> = ({ d, p, width = 8, color = PEN }) => (
  <path d={d} pathLength={1} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={1} strokeDashoffset={1 - p} />
);

const PenMarks: React.FC<{ pens: LeadPen[]; W: number; H: number }> = ({ pens, W, H }) => {
  const f = useCurrentFrame();
  return (
    <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} style={{ position: 'absolute', left: 0, top: 0 }}>
      {pens.map((m, i) => {
        const p = ease(f, [m.at, m.at + 18], [0, 1], EASE.pen);
        if (p <= 0) return null;
        const x = m.x * W, y = m.y * H, w = m.w * W, h = m.h * H;
        if (m.kind === 'ring') return <Draw key={i} p={p} d={handEllipse([x + w / 2, y + h / 2], w * 0.56, h * 0.74, 7 + i)} />;
        if (m.kind === 'strike') return <Draw key={i} p={p} d={handLine([x, y + h / 2], [x + w, y + h / 2], 3 + i, 0.8)} />;
        return <Draw key={i} p={p} d={handLine([x, y + h], [x + w, y + h], 5 + i, 1.6)} />;
      })}
    </svg>
  );
};

/** A round plate crop of the named dish (a thumbnail, never full bleed). */
const Plate: React.FC<{ src: string; size: number; rot?: number; style?: React.CSSProperties }> = ({ src, size, rot = 6, style }) => {
  const a = useIn(6, 12);
  return (
    <div style={{ width: size, height: size, borderRadius: '50%', overflow: 'hidden', border: '9px solid #FFFFFF', boxSizing: 'border-box', boxShadow: '0 20px 44px rgba(31,26,23,0.30), 0 3px 8px rgba(31,26,23,0.16)', opacity: a, transform: `translateY(${(1 - a) * 30}px) rotate(${rot}deg)`, ...style }}>
      <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
    </div>
  );
};

/** The dish, full frame width (1080), top of the frame: a slow push of at most 1.1x, optional pen loop drawn round the dish. */
const Hero: React.FC<{ src: string; frames: number; ring?: boolean }> = ({ src, frames, ring }) => {
  const f = useCurrentFrame();
  const a = useIn(0, 6);
  const t = Math.min(1, f / Math.max(1, frames));
  const p = ring ? ease(f, [40, 66], [0, 1], EASE.pen) : 0;
  return (
    <div style={{ position: 'absolute', left: 0, top: -100, width: 1080, height: 800, overflow: 'hidden', opacity: a, boxShadow: '0 16px 40px rgba(31,26,23,0.28)' }}>
      <Img src={staticFile(src)} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 810, objectFit: 'cover', transform: `scale(${1 + 0.1 * t})`, transformOrigin: '50% 55%' }} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 10, background: '#FFFFFF' }} />
      {ring ? (
        <svg width={1080} height={800} viewBox="0 0 1080 800" style={{ position: 'absolute', left: 0, top: 0 }}>
          <Draw p={p} width={10} d={handEllipse([540, 470], 360, 190, 4)} />
        </svg>
      ) : null}
    </div>
  );
};

/** Rounded dish thumbnails in the label row above a capture card (they never overlap the card). */
const Thumbs: React.FC<{ srcs: string[]; top: number }> = ({ srcs, top }) => {
  const a = useIn(6, 12);
  const size = 128;
  const gap = srcs.length > 3 ? 10 : 14;
  const total = srcs.length * size + (srcs.length - 1) * gap;
  return (
    <div style={{ position: 'absolute', left: SAFE_X + SAFE_W - total, top, display: 'flex', gap, opacity: a, transform: `translateY(${(1 - a) * 20}px)` }}>
      {srcs.map((src, i) => (
        <div key={src} style={{ width: size, height: size, borderRadius: 22, overflow: 'hidden', border: '7px solid #FFFFFF', boxSizing: 'border-box', boxShadow: '0 14px 30px rgba(31,26,23,0.28)', transform: `rotate(${(i % 2 ? 3 : -3)}deg)` }}>
          <Img src={staticFile(src)} style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
        </div>
      ))}
    </div>
  );
};

const TitleScene: React.FC<{ s: Extract<LeadScene, { kind: 'title' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  const a = useIn(0, 14);
  const u = s.underline ? ease(f, [s.underline[0] ? 18 : 18, 36], [0, 1], EASE.pen) : 0;
  const cut = ease(f, [20, 38], [0, 1], EASE.pen);
  const now = useIn(44, 12);
  const photoTop = s.photo ? 730 : s.strike ? 410 : 520;
  const sub = useIn(30, 12);
  return (
    <AbsoluteFill>
      {s.photo ? <Hero src={s.photo} frames={150} ring /> : null}
      <div style={{ position: 'absolute', left: SAFE_X, top: photoTop, width: SAFE_W, opacity: a, transform: `translateY(${(1 - a) * 26}px)` }}>
        <div style={serifBold(s.photo ? 104 : 118)}><Em text={s.title} /></div>
                {s.sub ? <div style={{ marginTop: s.photo ? 28 : 40, fontFamily: 'Inter', fontWeight: 600, fontSize: 54, lineHeight: 1.2, color: INK_SOFT, opacity: s.photo ? sub : 1, transform: s.photo ? `translateY(${(1 - sub) * 14}px)` : undefined }}>{s.sub}</div> : null}
        {s.strike ? (
          <div style={{ marginTop: s.photo ? 30 : 56, position: 'relative', padding: '30px 36px', borderRadius: 28, background: '#FFFFFF', boxShadow: '0 0 0 2px rgba(31,26,23,0.12)', fontFamily: 'Inter', fontWeight: 600, fontSize: 54, lineHeight: 1.22 }}>
            <div style={{ position: 'relative', display: 'inline-block', color: INK_SOFT }}>
              {s.strike.old}
              <svg width={640} height={70} viewBox="0 0 640 70" style={{ position: 'absolute', left: 0, top: -4, overflow: 'visible' }}>
                <Draw p={cut} width={8} d={handLine([-6, 36], [610, 30], 11, 1.2)} />
              </svg>
            </div>
            <div style={{ marginTop: 14, color: PEN_TEXT, opacity: now, transform: `translateY(${(1 - now) * 12}px)` }}>{s.strike.now}</div>
          </div>
        ) : null}
      </div>
      {s.underline ? (
        <svg width={1080} height={1920} style={{ position: 'absolute', left: 0, top: 0 }}>
          <Draw p={u} width={9} d={handLine([s.underline[0], s.underline[1]], [s.underline[2], s.underline[3]], 21, 1.8)} />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

const ShotScene: React.FC<{ s: Extract<LeadScene, { kind: 'shot' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  const vw = s.vw ?? 1000;
  const vh = s.view.h;
  // half eased, half linear: the camera never comes to rest, so a held capture is not a frozen frame
  const t = 0.55 * ease(f, [0, s.frames], [0, 1], EASE.camera) + 0.45 * Math.min(1, f / Math.max(1, s.frames));
  const z = s.zoom[0] + (s.zoom[1] - s.zoom[0]) * t;
  const fx = s.focus[0][0] + (s.focus[1][0] - s.focus[0][0]) * t;
  const fy = s.focus[0][1] + (s.focus[1][1] - s.focus[0][1]) * t;
  const W = vw * z;
  const H = (W * s.image.h) / s.image.w;
  const left = Math.min(0, Math.max(vw - W, vw / 2 - fx * W));
  const top = Math.min(0, Math.max(vh - H, vh / 2 - fy * H));
  const a = useIn(0, 9);
  const beat = useIn(0, 12);
  const bt = Math.min(1, f / Math.max(1, s.frames));
  return (
    <AbsoluteFill>
      {s.bg ? <Img src={staticFile(s.bg)} style={{ position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${1.02 + 0.06 * bt})` }} /> : null}
      {s.beat ? (
        <div style={{ position: 'absolute', left: s.bg ? SAFE_X - 24 : SAFE_X, top: s.view.y - 124, ...serifBold(96), padding: s.bg ? '0 24px 8px' : 0, borderRadius: 22, background: s.bg ? PAPER : undefined, boxShadow: s.bg ? '0 10px 26px rgba(31,26,23,0.22)' : undefined, opacity: beat, transform: `translateY(${(1 - beat) * 16}px)` }}>
          <Em text={s.beat} />
        </div>
      ) : null}
      <div style={{ position: 'absolute', left: (1080 - vw) / 2, top: s.view.y, width: vw, height: vh, borderRadius: 30, overflow: 'hidden', background: '#FBF8F2', boxShadow: '0 18px 50px rgba(31,26,23,0.18), 0 0 0 2px rgba(31,26,23,0.08)', opacity: a, transform: `translateY(${(1 - a) * 22}px)` }}>
        <div style={{ position: 'absolute', left, top, width: W, height: H }}>
          <Img src={staticFile(s.image.src)} style={{ width: W, height: H, display: 'block' }} />
          {s.pens ? <PenMarks pens={s.pens} W={W} H={H} /> : null}
        </div>
      </div>
      {s.plate ? <Plate src={s.plate} size={132} rot={7} style={{ position: 'absolute', left: SAFE_X + SAFE_W - 132, top: s.view.y - 140 }} /> : null}
      {s.strip ? <Thumbs srcs={s.strip} top={s.view.y - 140} /> : null}
      {s.pan ? <PanStrip y={s.pan.y} offAt={s.pan.offAt} /> : null}
    </AbsoluteFill>
  );
};

/** Trivia method strip: a pan at a boil, then the heat goes off and the boil settles. */
const PanStrip: React.FC<{ y: number; offAt: number }> = ({ y, offAt }) => {
  const f = useCurrentFrame();
  const a = useIn(8, 14);
  const off = ease(f, [offAt, offAt + 14], [0, 1], EASE.settle);
  const tick = ease(f, [offAt + 10, offAt + 26], [0, 1], EASE.pen);
  return (
    <div style={{ position: 'absolute', left: 90, top: y, width: 900, height: 320, opacity: a }}>
      <div style={{ position: 'absolute', left: 190, top: 20 }}><Pan size={520} frame={f} bubbles={1 - off * 0.85} /></div>
      <div style={{ position: 'absolute', left: 345, top: 150, display: 'flex', gap: 20 }}>
        <Flame size={74} opacity={1 - off} wobble={Math.sin(f / 3)} />
        <Flame size={74} opacity={1 - off} wobble={Math.cos(f / 3)} />
        <Flame size={74} opacity={1 - off} wobble={Math.sin(f / 4)} />
      </div>
      <div style={{ position: 'absolute', left: 690, top: 40 }}><PenTickMark size={110} p={tick} /></div>
    </div>
  );
};

const OPTIONS = [
  { k: 'A', label: 'Skim milk', icon: <Carton size={96} band="#D5E0EA" drop={false} /> },
  { k: 'B', label: 'Full-fat coconut milk', icon: <Coconut size={118} /> },
  { k: 'C', label: 'Water', icon: <Drop size={110} /> },
];

const IllusScene: React.FC<{ s: Extract<LeadScene, { kind: 'illus' }> }> = ({ s }) => {
  const f = useCurrentFrame();
  if (s.illus === 'prompt') {
    const a = useIn(0, 14);
    const cross = ease(f, [34, 56], [0, 1], EASE.pen);
    const q = useIn(70, 16);
    return (
      <AbsoluteFill>
        {s.photo ? <Hero src={s.photo} frames={s.frames} /> : null}
        <div style={{ position: 'absolute', left: SAFE_X, top: 730, width: SAFE_W, opacity: a, transform: `translateY(${(1 - a) * 26}px)`, ...serifBold(104) }}>
          Swap out
          <br />
          <Em text="*heavy cream.*" />
        </div>
        <div style={{ position: 'absolute', left: 130, top: 1010, width: 208, height: 260 }}>
          <Carton size={208} />
          <PenCross w={208} h={260} p={cross} />
        </div>
        <div style={{ position: 'absolute', left: 400, top: 1050 }}><Pan size={380} frame={f} bubbles={0.6} /></div>
        <div style={{ position: 'absolute', left: 790, top: 980 + Math.sin(f / 9) * 8, opacity: q, fontFamily: SERIF, fontStyle: 'italic', fontSize: 160, color: PEN_TEXT, WebkitTextStroke: '3px currentColor', lineHeight: 1 }}>?</div>
      </AbsoluteFill>
    );
  }
  const reveal = s.revealAt ?? 99999;
  const r = ease(f, [reveal, reveal + 12], [0, 1], EASE.settle);
  const tick = ease(f, [reveal + 8, reveal + 24], [0, 1], EASE.pen);
  const head = useIn(0, 14);
  const bar = ease(f, [16, reveal], [1, 0], EASE.inOut);
  return (
    <AbsoluteFill>
      <div style={{ position: 'absolute', left: SAFE_X, top: 262, width: SAFE_W, opacity: head, ...serifBold(110) }}>{r > 0.5 ? <Em text="It's *B.*" /> : 'What replaces it?'}</div>
            <div style={{ position: 'absolute', left: 108, top: 405, width: 864, height: 14, borderRadius: 7, background: '#E4DACB', opacity: 1 - r }}>
        <div style={{ width: `${bar * 100}%`, height: '100%', borderRadius: 7, background: PEN }} />
      </div>
      {OPTIONS.map((o, i) => {
        const inn = ease(f, [8 + i * 6, 22 + i * 6], [0, 1], EASE.settle);
        const win = o.k === 'B';
        const dim = win ? 1 : 1 - 0.72 * r;
        const scale = win ? 1 + 0.03 * r : 1;
        return (
          <div key={o.k} style={{ position: 'absolute', left: 108, top: 452 + i * 232 + (1 - inn) * 30, width: 864, height: 204, borderRadius: 30, background: '#FFFFFF', boxShadow: win && r > 0 ? `0 0 0 ${3 + 4 * r}px ${PEN}` : '0 0 0 2px rgba(31,26,23,0.12)', opacity: inn * dim, transform: `scale(${scale})`, display: 'flex', alignItems: 'center', gap: 22, padding: '0 110px 0 32px', boxSizing: 'border-box' }}>
            <div style={{ width: 130, display: 'flex', justifyContent: 'center' }}>{o.icon}</div>
            <div style={{ fontFamily: SERIF, fontSize: 92, color: PEN_TEXT, WebkitTextStroke: '1.8px currentColor', width: 60 }}>{o.k}</div>
            <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 58, lineHeight: 1.1, color: INK, flex: 1 }}>{o.label}</div>
            {win ? <div style={{ position: 'absolute', right: 18, top: 10 }}><PenTickMark size={96} p={tick} /></div> : null}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

const EndScene: React.FC<{ s: Extract<LeadScene, { kind: 'end' }> }> = ({ s }) => {
  const a = useIn(0, 6);
  const b = useIn(2, 10);
  const c = useIn(8, 10);
  return (
    <AbsoluteFill>
      {s.photo ? <Hero src={s.photo} frames={s.frames ?? 150} /> : null}
      <div style={{ position: 'absolute', left: SAFE_X, top: s.photo ? 750 : 500, width: SAFE_W, textAlign: 'center' }}>
        <div style={{ opacity: a, transform: `translateY(${(1 - a) * 16}px)` }}><Wordmark size={96} /></div>
        <div style={{ marginTop: 44, ...serifBold(92), opacity: b, transform: `translateY(${(1 - b) * 16}px)` }}><Em text={s.line} /></div>
        <div style={{ marginTop: 52, fontFamily: 'Inter', fontWeight: 600, fontSize: 56, color: PEN_TEXT, opacity: c }}>recipefix.app</div>
      </div>
    </AbsoluteFill>
  );
};

const Captions: React.FC<{ captions: LeadCaption[] }> = ({ captions }) => {
  const f = useCurrentFrame();
  const c = captions.find((x) => f >= x.from && f < x.to);
  if (!c) return null;
  const o = Math.min(ease(f, [c.from, c.from + 4], [0, 1], EASE.settle), ease(f, [c.to - 2, c.to], [1, 0], EASE.exit));
  const rise = (1 - ease(f, [c.from, c.from + 8], [0, 1], EASE.settle)) * 14;
  return (
    <div style={{ position: 'absolute', left: CAPTION.x, width: CAPTION.width, bottom: 1920 - CAPTION.bottom, textAlign: 'center', opacity: o, transform: `translateY(${rise}px)` }}>
      <div style={{ display: 'inline-block', maxWidth: CAPTION.width, boxSizing: 'border-box', padding: '22px 30px', borderRadius: 24, background: 'rgb(31,26,23)', fontFamily: 'Inter', fontWeight: 600, fontSize: CAPTION.size, lineHeight: 1.18, color: '#FBF8F2' }}>
        <Em text={c.text} color="#F6B58A" />
      </div>
    </div>
  );
};

/** A slow push and lift so a held scene is never a frozen frame (the freeze gate is real). */
const Drift: React.FC<{ frames: number; dy?: number; children: React.ReactNode }> = ({ frames, dy = 0, children }) => {
  const f = useCurrentFrame();
  const t = Math.min(1, f / Math.max(1, frames));
  return <AbsoluteFill style={{ transform: `translateY(${dy - 18 * t}px) scale(${1 + 0.045 * t})`, transformOrigin: '50% 38%' }}>{children}</AbsoluteFill>;
};

export const LeadFilm: React.FC<LeadProps> = ({ scenes, captions, audio, grain }) => (
  <AbsoluteFill style={{ background: PAPER }}>
    <FontFaces />
    <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 44%, rgba(255,255,255,0) 42%, rgba(176,134,92,0.15) 100%)' }} />
    {grain ? <AbsoluteFill style={{ backgroundImage: `url(${staticFile(grain)})`, backgroundSize: '256px 256px' }} /> : null}
    {scenes.map((s) => (
      <Sequence key={s.id} from={s.from} durationInFrames={s.frames} layout="none">
        <AbsoluteFill>
          {s.kind === 'shot' ? <ShotScene s={s} /> : (
            <Drift frames={s.frames} dy={'photo' in s && s.photo ? 0 : s.kind === 'illus' ? 110 : s.kind === 'end' ? 140 : 70}>{s.kind === 'title' ? <TitleScene s={s} /> : s.kind === 'illus' ? <IllusScene s={s} /> : <EndScene s={s} />}</Drift>
          )}
        </AbsoluteFill>
      </Sequence>
    ))}
    <Captions captions={captions} />
    {audio ? <Audio src={staticFile(audio)} /> : null}
  </AbsoluteFill>
);
