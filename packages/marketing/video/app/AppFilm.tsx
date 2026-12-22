/**
 * A film that cuts between 3D shots and the real app on a phone lying in the
 * same place. The phone is a still drawn from straight above, so the recorded
 * screen drops into it square and stays as sharp as it was recorded.
 */
import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { Caption, Fonts, Tap, type AppLook, type DemoCaption } from './AppDemo.js';

export type FilmShot =
  /** `drawn` is the 3D frame it opens on; past `last` the picture stays where it is. */
  | { kind: 'scene'; from: number; to: number; drawn: number; last: number }
  | {
      kind: 'phone';
      from: number;
      to: number;
      still: string;
      /** Frame of the recording this shot starts on. */
      footageFrom: number;
      /** Film frames where the recording waits, and for how long. */
      holds: Array<{ frame: number; for: number }>;
      /** Leans, in film frames. x and y are shares of the phone's screen. */
      camera: Array<{ frame: number; x: number; y: number; zoom: number }>;
      taps: Array<{ frame: number; x: number; y: number }>;
    };

export interface AppFilmProps {
  look: AppLook;
  sceneDir: string;
  footageDir: string;
  /** Where the screen sits, in film pixels. */
  screen: { left: number; top: number; width: number; height: number; radius: number };
  shots: FilmShot[];
  captions: DemoCaption[];
  /** Small print that keeps the film honest, such as a wait that was cut. */
  notes: Array<{ from: number; to: number; text: string }>;
  end: { from: number; logo: string; line: string; url: string };
  /** Frames where a photo is taken. */
  flashes: number[];
  audio: string | null;
  frames: number;
}

const ease = Easing.bezier(0.3, 0, 0.1, 1);
const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };
const pad = (n: number) => String(n).padStart(5, '0');

const Phone: React.FC<{ s: Extract<FilmShot, { kind: 'phone' }>; p: AppFilmProps }> = ({ s, p }) => {
  const f = useCurrentFrame() + s.from;
  const { left, top, width, height, radius } = p.screen;
  const last = s.camera.at(-1) ?? { x: 0.5, y: 0.5, zoom: 1 };
  const keys = [{ frame: s.from, x: 0.5, y: 0.5, zoom: 1 }, ...s.camera, { ...last, frame: s.to + 1 }];
  const pick = (g: (k: (typeof keys)[number]) => number) => interpolate(f, keys.map((k) => k.frame), keys.map(g), { ...clamp, easing: ease });
  const zoom = pick((k) => k.zoom) * interpolate(f, [s.from, s.to], [1, 1.018]);
  const ox = left + pick((k) => k.x) * width;
  const oy = top + pick((k) => k.y) * height;
  const still = staticFile(s.still);
  const body: React.CSSProperties = { position: 'absolute', inset: 0, width: 1080, height: 1920 };
  const rim = 20;
  const waited = s.holds.reduce((n, h) => n + Math.min(h.for, Math.max(0, f - h.frame)), 0);
  return (
    <AbsoluteFill style={{ transform: `scale(${zoom})`, transformOrigin: `${ox}px ${oy}px` }}>
      <Img src={still} style={{ ...body, filter: 'blur(5px) brightness(.93)', transform: 'scale(1.012)' }} />
      <Img src={still} style={{ ...body, clipPath: `inset(${top - rim}px ${1080 - left - width - rim}px ${Math.max(0, 1920 - top - height - rim)}px ${left - rim}px round ${radius + rim - 2}px)` }} />
      <div style={{ position: 'absolute', left, top, width, height, borderRadius: radius, overflow: 'hidden' }}>
        <Img src={staticFile(`${p.footageDir}/${pad(s.footageFrom + f - s.from - waited)}.jpg`)} style={{ width, height, display: 'block' }} />
        <Img src={still} style={{ position: 'absolute', left: -left, top: -top, width: 1080, height: 1920, mixBlendMode: 'screen', opacity: 0.4 }} />
        {s.taps.map((t) => (
          <Sequence key={t.frame} from={t.frame - s.from - 7} durationInFrames={21} layout="none">
            <Tap x={t.x * width} y={t.y * height} colour={p.look.hot} />
          </Sequence>
        ))}
      </div>
    </AbsoluteFill>
  );
};

/** Every cut lands with a small push, so stills and moving shots join at the same speed. */
const Land: React.FC<{ first: boolean; children: React.ReactNode }> = ({ first, children }) => {
  const f = useCurrentFrame();
  const s = first ? 1 : interpolate(f, [0, 10], [1.07, 1], { ...clamp, easing: Easing.out(Easing.cubic) });
  return <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

const Scene: React.FC<{ dir: string; drawn: number; last: number }> = ({ dir, drawn, last }) => {
  const f = Math.min(last, useCurrentFrame() + drawn);
  return <Img src={staticFile(`${dir}/${pad(f)}.jpg`)} style={{ width: 1080, height: 1920 }} />;
};

export const AppFilm: React.FC<AppFilmProps> = (p) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { look, end } = p;
  const close = spring({ frame: f - end.from, fps, config: { damping: 200, stiffness: 80 } });
  const second = spring({ frame: f - end.from - 9, fps, config: { damping: 200, stiffness: 80 } });
  // Captions need less help over dark wood than over a page seen through a phone's edges.
  const onPhone = p.shots.some((s) => s.kind === 'phone' && f >= s.from && f < s.to);
  const quiet = interpolate(f, [end.from - 20, end.from], [1, 0], clamp);
  return (
    <AbsoluteFill style={{ background: look.ink, overflow: 'hidden' }}>
      <Fonts look={look} />
      {p.shots.map((s, i) => (
        <Sequence key={s.from} from={s.from} durationInFrames={s.to - s.from} layout="none">
          <Land first={i === 0}>{s.kind === 'scene' ? <Scene dir={p.sceneDir} drawn={s.drawn} last={s.last} /> : <Phone s={s} p={p} />}</Land>
        </Sequence>
      ))}
      <AbsoluteFill style={{ opacity: quiet, background: onPhone ? `linear-gradient(180deg, ${look.ink}f4 0%, ${look.ink}dc 16%, ${look.ink}70 23%, transparent 29%)` : `linear-gradient(180deg, ${look.ink}e6 0%, ${look.ink}b8 14%, ${look.ink}4d 22%, transparent 30%)` }} />
      {p.captions.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={Math.max(1, c.to - c.from)} layout="none">
          <Caption c={c} look={look} band={440} />
        </Sequence>
      ))}
      {p.notes.map((n) => (
        <div key={n.from} style={{ position: 'absolute', left: 0, right: 0, top: 1490, textAlign: 'center', opacity: interpolate(f, [n.from, n.from + 6, n.to - 6, n.to], [0, 1, 1, 0], clamp) }}>
          <span style={{ display: 'inline-block', padding: '12px 30px 15px', borderRadius: 40, background: `${look.ink}e0`, color: look.paper, fontFamily: 'AppAccent', fontStyle: look.accent.italic ? 'italic' : 'normal', fontSize: 40 }}>{n.text}</span>
        </div>
      ))}
      {p.flashes.map((at) => (
        <AbsoluteFill key={at} style={{ background: '#fff', opacity: interpolate(f, [at - 1, at, at + 9], [0, 0.92, 0], clamp) }} />
      ))}
      {f >= end.from && (
        <AbsoluteFill>
          <AbsoluteFill style={{ opacity: close, background: `linear-gradient(180deg, transparent 40%, ${look.ink}d9 56%, ${look.ink}f7 68%, ${look.ink} 100%)` }} />
          <div style={{ position: 'absolute', left: 90, right: 90, top: 1130, textAlign: 'center', transform: `translateY(${(1 - close) * 50}px)`, opacity: close }}>
            <Img src={staticFile(end.logo)} style={{ width: 700, display: 'inline-block' }} />
          </div>
          <div style={{ position: 'absolute', left: 90, right: 90, top: 1345, textAlign: 'center', transform: `translateY(${(1 - second) * 40}px)`, opacity: second, color: look.paper }}>
            <div style={{ fontFamily: 'AppAccent', fontStyle: look.accent.italic ? 'italic' : 'normal', fontSize: 88, lineHeight: 1.05 }}>{end.line}</div>
            <div style={{ marginTop: 26, fontFamily: 'AppDisplay', fontSize: 52, color: look.hot }}>{end.url}</div>
          </div>
        </AbsoluteFill>
      )}
      {p.audio && <Audio src={staticFile(p.audio)} />}
    </AbsoluteFill>
  );
};
