import React from 'react';
import { AbsoluteFill, Audio, Img, OffthreadVideo, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { FONTS } from './kit.js';

/**
 * The hybrid proofs (A1 "The Note", B1 "The Onion's Second Key"): generated pictures and paid video shots laid on a
 * timeline, with every word drawn here. Nothing a model drew is allowed to carry lettering: the note on the fridge is
 * a blank card in every source and is lettered by `NoteLayer`, statically or along a tracked quad.
 * All times are seconds on the film's own clock; all geometry is in 1080x1920 px.
 */
export type Keys = Array<[number, number]>;
export interface MediaLayer {
  type: 'media'; src: string; kind: 'image' | 'video'; from: number; to: number;
  /** Where the picture sits; default the whole frame. */
  rect?: [number, number, number, number];
  /** Start offset into a video, seconds. */
  startAt?: number;
  zoom?: [number, number]; origin?: [number, number];
  shake?: Array<[number, number]>; wipeIn?: number; fadeIn?: number; fadeOut?: number; opacity?: Keys;
  /** Translation keys in px (a drop travelling, a plume rising). */
  dx?: Keys; dy?: Keys;
}
export interface NoteLayer {
  type: 'note'; from: number; to: number; lines: string[];
  box?: [number, number, number, number];
  /** Per-frame corners (tl, tr, br, bl) of the blank card, frame 0 = `from`, at `trackFps`. */
  track?: Array<Array<[number, number]> | null>; trackFps?: number;
  /** The film's zoom on the picture under the note, so a static note rides the same push. */
  zoom?: [number, number]; origin?: [number, number]; shake?: Array<[number, number]>; doodle?: boolean; paper?: string;
}
export interface TextLayer {
  type: 'text'; from: number; to: number; text: string; x: number; y: number; w: number; size: number;
  font?: 'serif' | 'sans' | 'bold'; color?: string; bg?: string; align?: 'left' | 'center' | 'right';
  /** Seconds, both ends (default 0.25); `fadeIn` / `fadeOut` override one end, and 0 means no ramp at all: the text is fully opaque on its first (or last) frame, so two titles can hand over with no frame between them. */
  fade?: number; fadeIn?: number; fadeOut?: number;
}
export interface RectLayer { type: 'rect'; from: number; to: number; x: number; y: number; w: number; h: number; color: string; opacity?: Keys; radius?: number; border?: string }
export interface DropletLayer { type: 'droplets'; from: number; to: number; x: number; y: number; n: number; seed: number; spread: number; speed: number; color?: string }
export interface ArrowLayer { type: 'arrow'; from: number; to: number; d: string; draw: number; color?: string; width?: number; dash?: boolean }
/** `fadeIn` / `fadeOut`: seconds (default 0.12); a tiny value is a hard cut, so two captions can hand over with no dark gap. */
export interface CaptionLayer { type: 'caption'; from: number; to: number; text: string; y?: number; fadeIn?: number; fadeOut?: number }
/** A recomposite applied to a whole layer about the frame's top-left: scale `s`, then move by (tx, ty) px. A note, a plate overlay or a tracked card wrapped in the SAME affine as the picture under it stays glued to it. */
export interface Affine { s: number; tx: number; ty: number }
/** The affine that scales about the point (ox, oy), given as fractions of the 1080x1920 frame. */
export const aboutPoint = (s: number, ox: number, oy: number): Affine => ({ s, tx: ox * 1080 * (1 - s), ty: oy * 1920 * (1 - s) + 0 });
/** Where a point of the unscaled picture lands under an affine. */
export const mapPoint = (a: Affine, x: number, y: number): [number, number] => [x * a.s + a.tx, y * a.s + a.ty];
export type Layer = (MediaLayer | NoteLayer | TextLayer | RectLayer | DropletLayer | ArrowLayer | CaptionLayer) & { affine?: Affine };
export type EndLine = string | { text: string; size: number; bold?: boolean; gap?: number };
/** `image`: a picture under the text (lower half of the frame), `top`: where the title starts. */
/** `brand`: the real product mark (a staged image) beside the wordmark in the product's heading face, a line under the picture. */
export interface EndBrand { icon: string; name: string; line: string; top?: number }
export interface EndCard { from: number; title: string; subtitle: string; lines: EndLine[]; brand?: EndBrand; bg?: string; accent?: string; ink?: string; top?: number; image?: { src: string; rect: [number, number, number, number]; radius?: number } }
/** `draftLabel`: an unapproved preview carries this banner on every frame. */
export interface HybridFilmProps { layers: Layer[]; end: EndCard; audio: string | null; draftLabel?: string }

const FPS = 30;
const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));
export function keyAt(keys: Keys | undefined, t: number, dflt = 1): number {
  if (!keys || keys.length === 0) return dflt;
  const first = keys[0]!, last = keys[keys.length - 1]!;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < keys.length; i++) {
    const [t1, v1] = keys[i]!;
    if (t <= t1) { const [t0, v0] = keys[i - 1]!; return v0 + (v1 - v0) * ((t - t0) / Math.max(1e-6, t1 - t0)); }
  }
  return last[1];
}
/** A deterministic shake: two sines per axis, decaying over the window. */
export function shakeAt(windows: Array<[number, number]> | undefined, local: number): [number, number] {
  for (const [a, b] of windows ?? []) {
    if (local >= a && local <= b) { const k = 1 - (local - a) / Math.max(1e-6, b - a); return [Math.sin(local * 71) * 9 * k + Math.sin(local * 37) * 4 * k, Math.cos(local * 63) * 7 * k]; }
  }
  return [0, 0];
}
const push = (zoom: [number, number] | undefined, from: number, to: number, t: number): number => {
  const [a, b] = zoom ?? [1, 1]; const p = clamp((t - from) / Math.max(1e-6, to - from));
  return a + (b - a) * (p * p * (3 - 2 * p));
};

/** The 3D matrix that maps a w x h element onto quad (tl, tr, br, bl): the square-to-quad homography. */
export function quadMatrix(w: number, h: number, q: Array<[number, number]>): string {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q as [[number, number], [number, number], [number, number], [number, number]];
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const den = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / den, hh = (dx1 * sy - sx * dy1) / den;
  const a = x1 - x0 + g * x1, b = x3 - x0 + hh * x3, d = y1 - y0 + g * y1, e = y3 - y0 + hh * y3;
  // unit square -> quad, then scale the element to the unit square
  const m = [a / w, d / w, 0, g / w, b / h, e / h, 0, hh / h, 0, 0, 1, 0, x0, y0, 0, 1];
  return `matrix3d(${m.map((v) => v.toFixed(9)).join(',')})`;
}
/** A missing tracked frame borrows from its neighbours (linear) when both exist within 6 frames, otherwise hides. */
export function trackAt(track: Array<Array<[number, number]> | null>, i: number): Array<[number, number]> | null {
  if (i < 0 || i >= track.length) return null;
  if (track[i]) return track[i];
  let a = i - 1; while (a >= 0 && !track[a] && i - a <= 6) a--;
  let b = i + 1; while (b < track.length && !track[b] && b - i <= 6) b++;
  const qa = a >= 0 ? track[a] : null, qb = b < track.length ? track[b] : null;
  if (!qa || !qb) return null;
  const k = (i - a) / (b - a);
  return qa.map(([x, y], j) => [x + (qb[j]![0] - x) * k, y + (qb[j]![1] - y) * k] as [number, number]);
}

const Media: React.FC<{ l: MediaLayer; t: number }> = ({ l, t }) => {
  const local = t - l.from;
  const s = push(l.zoom, l.from, l.to, t);
  const [ox, oy] = l.origin ?? [0.5, 0.5];
  const [sx, sy] = shakeAt(l.shake, local);
  let op = keyAt(l.opacity, t, 1);
  if (l.fadeIn) op *= clamp(local / l.fadeIn);
  if (l.fadeOut) op *= clamp((l.to - t) / l.fadeOut);
  const wipe = l.wipeIn ? clamp(local / l.wipeIn) : 1;
  const [x, y, w, h] = l.rect ?? [0, 0, 1080, 1920];
  const tx = sx + keyAt(l.dx, t, 0), ty = sy + keyAt(l.dy, t, 0);
  const style: React.CSSProperties = { position: 'absolute', left: x, top: y, width: w, height: h, objectFit: 'cover', transform: `translate(${tx}px,${ty}px) scale(${s})`, transformOrigin: `${ox * 100}% ${oy * 100}%` };
  return (
    <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', opacity: op, clipPath: wipe < 1 ? `inset(0 0 0 ${(1 - wipe) * 100}%)` : undefined }}>
      {l.kind === 'image'
        ? <Img src={staticFile(l.src)} style={style} />
        : <OffthreadVideo src={staticFile(l.src)} muted startFrom={Math.round((l.startAt ?? 0) * FPS)} style={style} />}
    </div>
  );
};

const NOTE_FONT = "Noteworthy, 'Marker Felt', 'Comic Sans MS', cursive";
const NoteFace: React.FC<{ w: number; h: number; lines: string[]; doodle?: boolean; paper?: string }> = ({ w, h, lines, doodle, paper }) => {
  // Ink only: every source already carries the blank card, so the lettering lands on the painted paper.
  const size = Math.min(h / (lines.length + (doodle ? 1.6 : 0.9)), w / 4.2);
  return (
    <div style={{ width: w, height: h, background: paper ?? 'transparent', position: 'relative', overflow: 'hidden', fontFamily: NOTE_FONT, color: '#2B2B33', lineHeight: 1.0, mixBlendMode: 'multiply' }}>
      <div style={{ position: 'absolute', left: w * 0.1, top: h * 0.12, fontSize: size, fontWeight: 700 }}>
        {lines.slice(0, -1).map((s, i) => <div key={i}>{s}</div>)}
      </div>
      <div style={{ position: 'absolute', right: w * 0.12, bottom: h * 0.07, fontSize: size * 0.8 }}>{lines[lines.length - 1]}</div>
      {doodle && (
        <svg width={w * 0.34} height={h * 0.24} viewBox="0 0 34 24" style={{ position: 'absolute', left: w * 0.12, bottom: h * 0.08 }}>
          <path d="M2 21 L30 21 L30 12 Z" fill="none" stroke="#2B2B33" strokeWidth={1.6} strokeLinejoin="round" />
          <path d="M8 18 L28 18" stroke="#C0392B" strokeWidth={1.4} />
          <circle cx={29} cy={8} r={2.6} fill="#C0392B" />
        </svg>
      )}
    </div>
  );
};
const Note: React.FC<{ l: NoteLayer; t: number; f: number }> = ({ l, t, f }) => {
  if (l.track) {
    const i = Math.round((t - l.from) * (l.trackFps ?? FPS));
    const q = trackAt(l.track, i);
    if (!q) return null;
    const W = 200, H = 260;
    return <div style={{ position: 'absolute', left: 0, top: 0, width: W, height: H, transformOrigin: '0 0', transform: quadMatrix(W, H, q) }}><NoteFace w={W} h={H} lines={l.lines} doodle={l.doodle} paper={l.paper} /></div>;
  }
  const [x0, y0, x1, y1] = l.box!;
  const s = push(l.zoom, l.from, l.to, t);
  const [ox, oy] = l.origin ?? [0.5, 0.5];
  const [sx, sy] = shakeAt(l.shake, t - l.from);
  // the note rides the picture's push: scale its box about the same origin
  const cx = ox * 1080, cy = oy * 1920;
  const map = (x: number, y: number): [number, number] => [cx + (x - cx) * s + sx, cy + (y - cy) * s + sy];
  const [a, b] = map(x0, y0); const [c, d] = map(x1, y1);
  void f;
  return <div style={{ position: 'absolute', left: a, top: b }}><NoteFace w={c - a} h={d - b} lines={l.lines} doodle={l.doodle} paper={l.paper} /></div>;
};

const FONT_OF = { serif: "'Instrument Serif'", sans: 'Inter', bold: 'Inter' } as const;
/** A ramp of `d` seconds over `x` seconds into it; d <= 0 is no ramp (opaque from the first instant). */
const ramp = (x: number, d: number): number => (d <= 0 ? 1 : clamp(x / d));
/** The opacity of a text layer at film time `t`. Pure, so a test can walk every frame and find a dropout. */
export function textOpacity(l: Pick<TextLayer, 'from' | 'to' | 'fade' | 'fadeIn' | 'fadeOut'>, t: number): number {
  if (t < l.from || t >= l.to) return 0;
  return ramp(t - l.from, l.fadeIn ?? l.fade ?? 0.25) * ramp(l.to - t, l.fadeOut ?? l.fade ?? 0.25);
}
const Text: React.FC<{ l: TextLayer; t: number }> = ({ l, t }) => {
  const op = textOpacity(l, t);
  return (
    <div style={{ position: 'absolute', left: l.x, top: l.y, width: l.w, textAlign: l.align ?? 'center', opacity: op }}>
      <span style={{ display: 'inline-block', fontFamily: FONT_OF[l.font ?? 'sans'], fontWeight: l.font === 'bold' ? 600 : 400, fontSize: l.size, lineHeight: 1.15, color: l.color ?? '#FFF6E6', background: l.bg, padding: l.bg ? '10px 22px' : undefined, borderRadius: l.bg ? 18 : undefined, whiteSpace: 'pre-line' }}>{l.text}</span>
    </div>
  );
};
const Caption: React.FC<{ l: CaptionLayer; t: number }> = ({ l, t }) => {
  const op = ramp(t - l.from, l.fadeIn ?? 0.12) * ramp(l.to - t, l.fadeOut ?? 0.12);
  return (
    <div style={{ position: 'absolute', left: 40, right: 40, top: l.y ?? 1500, display: 'flex', justifyContent: 'center', opacity: op }}>
      <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 46, lineHeight: 1.2, color: '#FFF6E6', textAlign: 'center', padding: '12px 28px', borderRadius: 26, background: 'rgba(8,12,24,0.74)', whiteSpace: 'pre-line' }}>{l.text}</div>
    </div>
  );
};
/** Seeded droplets: each leaves the cut with its own angle and speed and falls under gravity. */
export function droplets(l: DropletLayer, t: number): Array<{ x: number; y: number; r: number; o: number }> {
  let s = l.seed >>> 0; const rnd = (): number => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
  const out: Array<{ x: number; y: number; r: number; o: number }> = [];
  for (let i = 0; i < l.n; i++) {
    const start = l.from + rnd() * Math.min(0.6, (l.to - l.from) / 2), ang = -Math.PI / 2 + (rnd() - 0.5) * l.spread, v = l.speed * (0.5 + rnd()), r = 3 + rnd() * 5;
    const k = t - start; if (k < 0) continue;
    const x = l.x + Math.cos(ang) * v * k, y = l.y + Math.sin(ang) * v * k + 0.5 * 900 * k * k;
    out.push({ x, y, r, o: clamp(1 - k / 1.4) });
  }
  return out;
}

export const HybridFilm: React.FC<HybridFilmProps> = ({ layers, end, audio, draftLabel }) => {
  const f = useCurrentFrame(); const t = f / FPS;
  const e = clamp((t - end.from) / 0.45);
  return (
    <AbsoluteFill style={{ background: '#0B1220' }}>
      <style>{FONTS}</style>
      {layers.map((l, i) => {
        const seq = (child: React.ReactNode): React.ReactNode => (
          <Sequence key={i} from={Math.round(l.from * FPS)} durationInFrames={Math.max(1, Math.round((l.to - l.from) * FPS))} layout="none">
            {l.affine ? <div style={{ position: 'absolute', inset: 0, transformOrigin: '0 0', transform: `translate(${l.affine.tx}px,${l.affine.ty}px) scale(${l.affine.s})` }}>{child}</div> : child}
          </Sequence>
        );
        if (l.type === 'media') return seq(<Media l={l} t={t} />);
        if (l.type === 'note') return seq(<Note l={l} t={t} f={f} />);
        if (l.type === 'text') return seq(<Text l={l} t={t} />);
        if (l.type === 'caption') return seq(<Caption l={l} t={t} />);
        if (l.type === 'rect') return seq(<div style={{ position: 'absolute', left: l.x, top: l.y, width: l.w, height: l.h, background: l.color, borderRadius: l.radius, border: l.border, boxSizing: 'border-box', opacity: keyAt(l.opacity, t, 1) }} />);
        if (l.type === 'arrow') {
          const p = clamp((t - l.from) / Math.max(1e-6, l.draw));
          return seq(<svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}><path d={l.d} fill="none" stroke={l.color ?? '#FFF6E6'} strokeWidth={l.width ?? 8} strokeLinecap="round" pathLength={1} strokeDasharray={l.dash ? '0.04 0.03' : `${p} 1`} opacity={l.dash ? p : 1} /></svg>);
        }
        return seq(<svg width={1080} height={1920} style={{ position: 'absolute', inset: 0 }}>{droplets(l, t).map((d, j) => <circle key={j} cx={d.x} cy={d.y} r={d.r} fill={l.color ?? 'rgba(200,230,255,0.9)'} opacity={d.o} />)}</svg>);
      })}
      <div style={{ position: 'absolute', inset: 0, background: end.bg ?? '#0B1220', opacity: 0.97 * e }} />
      {end.image && <Img src={staticFile(end.image.src)} style={{ position: 'absolute', left: end.image.rect[0], top: end.image.rect[1], width: end.image.rect[2], height: end.image.rect[3], objectFit: 'cover', borderRadius: end.image.radius ?? 0, opacity: e }} />}
      {end.brand && (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: end.brand.top ?? 64, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24, opacity: e }}>
            <Img src={staticFile(end.brand.icon)} style={{ width: 104, height: 104 }} />
            <div style={{ fontFamily: "'Instrument Serif'", fontWeight: 600, fontSize: 96, lineHeight: 1.0, letterSpacing: '-0.01em', color: end.ink ?? '#FFF6E6' }}>{end.brand.name}</div>
          </div>
          <div style={{ position: 'absolute', left: 40, right: 40, top: 1838, textAlign: 'center', opacity: e, fontFamily: 'Inter', fontWeight: 600, fontSize: 42, lineHeight: 1.2, color: end.ink ?? '#FFF6E6' }}>{end.brand.line}</div>
        </>
      )}
      <div style={{ position: 'absolute', left: 40, right: 40, top: end.top ?? 560, textAlign: 'center', opacity: e, color: end.ink ?? '#FFF6E6' }}>
        <div style={{ fontFamily: "'Instrument Serif'", fontSize: 140, lineHeight: 1.0 }}>{end.title}</div>
        {end.subtitle && <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: 52, marginTop: 24, color: end.accent ?? '#E8A184' }}>{end.subtitle}</div>}
        <div style={{ marginTop: end.image ? 60 : 110 }}>
          {end.lines.map((l, i) => { const o = typeof l === 'string' ? { text: l, size: 42 } : l; return <div key={i} style={{ fontFamily: 'Inter', fontWeight: (o as { bold?: boolean }).bold ? 600 : 400, fontSize: o.size, lineHeight: 1.3, whiteSpace: 'pre', marginTop: (o as { gap?: number }).gap ?? 18, color: end.ink ?? 'rgba(255,246,230,0.9)' }}>{o.text}</div>; })}
        </div>
      </div>
      {draftLabel && <div style={{ position: 'absolute', left: 24, right: 24, top: 24, height: 54, borderRadius: 10, background: 'rgba(179,38,30,0.92)', color: '#fff', fontFamily: 'Inter', fontWeight: 600, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{draftLabel}</div>}
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
