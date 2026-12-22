/**
 * A demo film cut from a real recording of the app.
 *
 * The footage is the app itself. This adds only what an editor would: a camera
 * that leans in when something new appears, large captions in the app's own
 * type, and an end card made from the app's own art.
 */
import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export interface AppLook {
  /** Font files in public/, already copied by the maker. */
  display: { file: string; weight: number };
  accent: { file: string; weight: number; italic?: boolean };
  ink: string;
  paper: string;
  hot: string;
}

export interface DemoCaption {
  from: number;
  to: number;
  text: string;
  hot?: string[];
}

export interface AppDemoProps {
  look: AppLook;
  footage: { dir: string; frames: number; width: number; height: number };
  /** The camera leans towards a point (0..1 of the screen) and back. */
  camera: Array<{ frame: number; x: number; y: number; zoom: number }>;
  captions: DemoCaption[];
  end: { from: number; image: string; logo: string; line: string; url: string };
  audio: string | null;
  frames: number;
}

const ease = Easing.bezier(0.3, 0, 0.1, 1);

const Fonts: React.FC<{ look: AppLook }> = ({ look }) => (
  <style>{`
    @font-face{font-family:AppDisplay;src:url(${staticFile(look.display.file)});font-weight:100 900}
    @font-face{font-family:AppAccent;src:url(${staticFile(look.accent.file)});font-weight:100 900}
  `}</style>
);

export const Caption: React.FC<{ c: DemoCaption; look: AppLook }> = ({ c, look }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = c.text.split(' ');
  const hot = new Set((c.hot ?? []).map((w) => w.toLowerCase()));
  const longest = Math.max(...words.map((w) => w.length));
  const size = c.text.length <= 12 ? 168 : c.text.length <= 26 ? 128 : longest > 9 ? 96 : 108;
  const out = interpolate(f, [c.to - c.from - 5, c.to - c.from], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, top: 200, opacity: out, textAlign: 'center', textWrap: 'balance', fontFamily: 'AppDisplay', fontWeight: look.display.weight, fontSize: size, lineHeight: 1.02, letterSpacing: '-0.025em', color: look.paper, textShadow: '0 3px 30px rgba(4,8,28,.75), 0 2px 4px rgba(4,8,28,.6)' }}>
      {words.map((w, i) => {
        const s = spring({ frame: f - i * 2, fps, config: { damping: 15, stiffness: 210, mass: 0.7 } });
        const isHot = hot.has(w.replace(/[.,!?]/g, '').toLowerCase());
        return (
          <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', transform: `translateY(${(1 - s) * 46}px) scale(${0.86 + 0.14 * s})`, opacity: Math.min(1, s * 1.4), color: isHot ? look.hot : undefined }}>
            {w}
          </span>
        );
      })}
    </div>
  );
};

export const AppDemo: React.FC<AppDemoProps> = ({ look, footage, camera, captions, end, audio }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const keys = camera.length > 1 ? camera : [{ frame: 0, x: 0.5, y: 0.5, zoom: 1 }, { frame: 1, x: 0.5, y: 0.5, zoom: 1 }];
  const at = keys.map((k) => k.frame);
  const opt = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const, easing: ease };
  const zoom = interpolate(f, at, keys.map((k) => k.zoom), opt);
  const x = interpolate(f, at, keys.map((k) => k.x), opt);
  const y = interpolate(f, at, keys.map((k) => k.y), opt);
  const shot = Math.min(f, footage.frames - 1);
  const arrive = spring({ frame: f - end.from, fps, config: { damping: 200, stiffness: 90 } });
  const drift = interpolate(f, [end.from, end.from + 90], [1.12, 1.02], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ background: look.ink, overflow: 'hidden' }}>
      <Fonts look={look} />
      {f < end.from + 12 && (
        <Img src={staticFile(`${footage.dir}/${String(shot).padStart(5, '0')}.jpg`)} style={{ position: 'absolute', width, height, transformOrigin: `${x * 100}% ${y * 100}%`, transform: `scale(${zoom})` }} />
      )}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${look.ink}d9 0%, ${look.ink}99 18%, transparent 36%)`, opacity: f < end.from ? 1 : 0 }} />
      {captions.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={Math.max(1, c.to - c.from)} layout="none">
          <Caption c={c} look={look} />
        </Sequence>
      ))}
      {f >= end.from && (
        <AbsoluteFill style={{ opacity: interpolate(f, [end.from, end.from + 10], [0, 1], { extrapolateRight: 'clamp' }) }}>
          <Img src={staticFile(end.image)} style={{ position: 'absolute', width, height, objectFit: 'cover', transform: `scale(${drift})` }} />
          <AbsoluteFill style={{ background: `linear-gradient(180deg, ${look.ink}00 20%, ${look.ink}b0 62%, ${look.ink}e6 100%)` }} />
          <div style={{ position: 'absolute', left: 100, right: 100, top: 1010, textAlign: 'center', transform: `translateY(${(1 - arrive) * 60}px)`, opacity: arrive }}>
            <Img src={staticFile(end.logo)} style={{ width: 640, display: 'inline-block' }} />
            <div style={{ marginTop: 44, fontFamily: 'AppAccent', fontStyle: look.accent.italic ? 'italic' : 'normal', fontWeight: look.accent.weight, fontSize: 64, lineHeight: 1.12, color: look.paper }}>{end.line}</div>
            <div style={{ marginTop: 30, fontFamily: 'AppDisplay', fontWeight: 600, fontSize: 40, letterSpacing: '0.02em', color: look.hot }}>{end.url}</div>
          </div>
        </AbsoluteFill>
      )}
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
