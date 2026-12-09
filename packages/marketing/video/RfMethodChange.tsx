import React from 'react';
import { AbsoluteFill, Audio, Img, Sequence, staticFile, useCurrentFrame } from 'remotion';
import { getLength } from '@remotion/paths';
import { Brand, FONTS, fadeIn } from './kit.js';
import { EASE, ease } from './premium/motion.js';
import { cameraAt, type CameraKey } from './premium/Stage.js';
import { MarginNote, PEN, handEllipse, handLine } from './premium/RedPen.js';
import { ANCHOR, BEATS, CAP, END, END_LINES, NOTE_ZONE, WIN, type Beat, type Pen } from './rfMethodChangeScript.js';

/** "The step that had to change": real-pixel macro crops of the recorded Cook with AI capture, read under a camera path, with a red-pen layer.
 * Dark proof-desk ground (the other RecipeFix films sit on cream). Nothing is redrawn: each window is the capture's own pixels, cropped and zoomed;
 * the pen marks, headlines and notes are typeset around it. Pen marks live in capture space, so they ride the camera.
 */
export interface RfMethodChangeProps { audio: string | null }

const INK = '#1F1A17', DESK = '#2A2320', CORAL = '#E8A184', CREAM = '#F5EDE4';
const SERIF = "'Instrument Serif', serif", SANS = 'Inter, sans-serif';
const XFADE = 9;

const Stroke: React.FC<{ d: string; p: number; width: number }> = ({ d, p, width }) => {
  if (p <= 0) return null;
  const len = getLength(d);
  return <path d={d} fill="none" stroke={PEN} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={`${len} ${len}`} strokeDashoffset={len * (1 - p)} opacity={0.95} />;
};

const PenMark: React.FC<{ pen: Pen; scale: number }> = ({ pen, scale }) => {
  const f = useCurrentFrame();
  const p = ease(f, [pen.at, pen.at + (pen.dur ?? (pen.kind === 'circle' ? 20 : 12))], [0, 1], EASE.pen);
  const d = pen.kind === 'circle' ? handEllipse(pen.c!, pen.rx!, pen.ry!, pen.seed) : handLine(pen.a!, pen.b!, pen.seed, 1.6);
  return <Stroke d={d} p={p} width={7 / scale} />;
};

/** The macro window: the capture's pixels under an eased camera, pen marks in capture space. */
const Window: React.FC<{ beat: Beat }> = ({ beat }) => {
  const f = useCurrentFrame();
  const base = { x: 0, y: 0, scale: WIN.w / CAP.w };
  const anchor: [number, number] = [ANCHOR.x, ANCHOR.y];
  const keys: CameraKey[] = beat.camera.map((c) => ({ at: c.at, dur: c.dur, focus: c.focus, zoom: c.zoom, anchor }));
  const cam = cameraAt(f, keys, base);
  const s = base.scale * cam.zoom;
  const tx = anchor[0] - cam.focus[0] * s;
  const ty = anchor[1] - cam.focus[1] * s;
  const o = ease(f, [beat.from === 0 ? -XFADE : 0, beat.from === 0 ? 0 : XFADE], [0, 1], EASE.inOut);
  return (
    <div style={{ position: 'absolute', left: WIN.x, top: WIN.y, width: WIN.w, height: WIN.h, borderRadius: 22, overflow: 'hidden', background: '#F7F4ED', opacity: o, WebkitMaskImage: 'linear-gradient(to bottom, transparent 0, #000 34px, #000 calc(100% - 34px), transparent 100%)', boxShadow: '0 22px 60px rgba(0,0,0,0.5), 0 0 0 3px rgba(245,237,228,0.16)' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: CAP.w, height: CAP.h, transformOrigin: '0 0', transform: `translate(${tx}px, ${ty}px) scale(${s})` }}>
        <Img src={staticFile(beat.still)} style={{ width: CAP.w, height: CAP.h, display: 'block' }} />
        <svg width={CAP.w} height={CAP.h} viewBox={`0 0 ${CAP.w} ${CAP.h}`} style={{ position: 'absolute', inset: 0, overflow: 'visible' }}>
          {beat.pens.map((p, i) => <PenMark key={i} pen={p} scale={s} />)}
        </svg>
      </div>
    </div>
  );
};

const Head: React.FC<{ beat: Beat }> = ({ beat }) => {
  const f = useCurrentFrame();
  const z = beat.from === 0 ? -40 : 0; // the cover is complete on frame 0
  const k = ease(f, [z, 14 + z], [0, 1], EASE.settle);
  const l2 = ease(f, [6 + z, 20 + z], [0, 1], EASE.settle);
  return (
    <div style={{ position: 'absolute', left: HEAD_X, top: 270, width: 780 }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 3.4, color: CORAL, opacity: k }}>{beat.kicker}</div>
      <div style={{ marginTop: 14, fontFamily: SERIF, fontSize: 86, lineHeight: 1.02, color: CREAM, opacity: k, transform: `translateY(${(1 - k) * 22}px)` }}>{beat.head[0]}</div>
      <div style={{ fontFamily: SERIF, fontStyle: 'italic', fontSize: 86, lineHeight: 1.02, color: CORAL, opacity: l2, transform: `translateY(${(1 - l2) * 22}px)` }}>{beat.head[1]}</div>
    </div>
  );
};
const HEAD_X = 124;

const Notes: React.FC<{ beat: Beat }> = ({ beat }) => {
  const f = useCurrentFrame();
  const first = beat.statement ? beat.statement.at : Math.min(...beat.notes.map((n) => n.at));
  const tag = ease(f, [first - 8, first + 4], [0, 1], EASE.settle);
  const sf = beat.statement ? fadeIn(f, beat.statement.at, 12) : 0;
  const w = NOTE_ZONE.x1 - NOTE_ZONE.x0, h = NOTE_ZONE.y1 - NOTE_ZONE.y0;
  return (
    <div style={{ position: 'absolute', left: NOTE_ZONE.x0, top: NOTE_ZONE.y0, width: w, height: h, borderRadius: 18, background: 'rgba(250,247,240,0.97)', boxShadow: '0 -6px 26px rgba(0,0,0,0.35)', opacity: tag, transform: `translateY(${(1 - tag) * 18}px)` }}>
      {beat.notes.map((n, i) => <MarginNote key={i} text={n.text} x={30} y={20} width={900} at={n.at} out={n.out} size={n.size ?? 52} rotate={-0.8} />)}
      {beat.statement ? (
        <div style={{ position: 'absolute', left: 30, top: 14, width: 900, fontFamily: SANS, fontWeight: 600, fontSize: 38, lineHeight: 1.3, color: INK, opacity: sf, transform: `translateY(${(1 - sf) * 12}px)` }}>{beat.statement.text}</div>
      ) : null}
    </div>
  );
};

const BeatView: React.FC<{ beat: Beat }> = ({ beat }) => (
  <>
    <Sequence from={beat.from} durationInFrames={beat.frames + (beat.id === 'numbers' ? 0 : XFADE)} layout="none"><Window beat={beat} /></Sequence>
    <Sequence from={beat.from} durationInFrames={beat.frames} layout="none"><Head beat={beat} /><Notes beat={beat} /></Sequence>
  </>
);

const EndCard: React.FC = () => {
  const f = useCurrentFrame();
  const a = ease(f, [0, 16], [0, 1], EASE.settle);
  const b = ease(f, [12, 28], [0, 1], EASE.settle);
  const c = ease(f, [30, 44], [0, 1], EASE.settle);
  const d = ease(f, [END.disclosureAt - END.from, END.disclosureAt - END.from + 14], [0, 1], EASE.settle);
  const drift = ease(f, [0, END.frames], [0, -10], EASE.inOut);
  return (
    <div style={{ position: 'absolute', left: HEAD_X, top: 380, width: 800, transform: `translateY(${drift}px)` }}>
      <div style={{ fontFamily: SANS, fontWeight: 600, fontSize: 34, letterSpacing: 3.4, color: CORAL, opacity: a }}>FREE AND PLUS</div>
      <div style={{ marginTop: 16, fontFamily: SERIF, fontSize: 108, lineHeight: 1.0, color: CREAM, opacity: a, transform: `translateY(${(1 - a) * 24}px)` }}>{END_LINES.head1}</div>
      <div style={{ marginTop: 22, fontFamily: SERIF, fontStyle: 'italic', fontSize: 76, lineHeight: 1.04, color: CORAL, opacity: b, transform: `translateY(${(1 - b) * 24}px)` }}>Adapting a recipe<br />is free to start.</div>
      <div style={{ marginTop: 36, display: 'flex', alignItems: 'center', gap: 34, opacity: c }}>
        <Brand wordmark="RecipeFix" mark="brand/recipefix-mark-512.png" size={96} />
        <span style={{ fontFamily: SANS, fontWeight: 600, fontSize: 40, color: CREAM }}>{END_LINES.url}</span>
      </div>
      <div style={{ marginTop: 16, fontFamily: SANS, fontSize: 36, color: 'rgba(245,237,228,0.88)', opacity: c }}>{END_LINES.product}</div>
      <div style={{ marginTop: 90, borderTop: '2px solid rgba(245,237,228,0.25)', paddingTop: 26, fontFamily: SANS, fontSize: 42, lineHeight: 1.3, color: 'rgba(245,237,228,0.94)', opacity: d }}>{END_LINES.disclosure}</div>
    </div>
  );
};

export const RfMethodChange: React.FC<RfMethodChangeProps> = ({ audio }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(130% 90% at 50% 30%, ${DESK} 0%, ${INK} 65%, #151110 100%)` }}>
      <style>{FONTS + `@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;src:url('${staticFile('fonts/InstrumentSerif-Italic.woff2')}') format('woff2');font-display:block}`}</style>
      <div style={{ position: 'absolute', left: 0, top: 0, height: 10, width: (1080 * f) / 1199, background: '#C1714F', zIndex: 20 }} />
      {BEATS.map((b) => <BeatView key={b.id} beat={b} />)}
      <Sequence from={END.from} durationInFrames={END.frames} layout="none"><EndCard /></Sequence>
      {audio ? <Audio src={staticFile(audio)} /> : null}
    </AbsoluteFill>
  );
};
