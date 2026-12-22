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
  /** Set the type size by hand, for the one line that has to stop a thumb. */
  size?: number;
}

export interface AppDemoProps {
  look: AppLook;
  footage: { dir: string; frames: number; width: number; height: number };
  /** The camera leans towards a point (0..1 of the screen) and back. */
  camera: Array<{ frame: number; x: number; y: number; zoom: number }>;
  captions: DemoCaption[];
  /** `over` sets captions on the footage. `above` gives them their own band and slides the app below it, for a light or busy app. */
  layout: 'over' | 'above';
  /** Where a finger touched, in shares of the footage. */
  taps: Array<{ frame: number; x: number; y: number }>;
  end: { from: number; image: string; logo: string; line: string; url: string; name?: string; on: 'light' | 'dark' };
  audio: string | null;
  frames: number;
  /** Where captions start, so they can clear a clock or score at the top of the app. */
  captionTop?: number;
  /** `spoken` sets a commentator's words smaller, in the accent face. `dare` is the large default. */
  captionStyle?: 'dare' | 'spoken';
}

const ease = Easing.bezier(0.3, 0, 0.1, 1);

export const Fonts: React.FC<{ look: AppLook }> = ({ look }) => (
  <style>{`
    @font-face{font-family:AppDisplay;src:url(${staticFile(look.display.file)});font-weight:100 900}
    @font-face{font-family:AppAccent;src:url(${staticFile(look.accent.file)});font-weight:100 900}
  `}</style>
);

export const Caption: React.FC<{ c: DemoCaption; look: AppLook; band: number | null; top?: number; spoken?: boolean }> = ({ c, look, band, top = 200, spoken = false }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = c.text.split(' ');
  const hot = new Set((c.hot ?? []).map((w) => w.toLowerCase()));
  const longest = Math.max(...words.map((w) => w.length));
  const size = c.size ?? (spoken ? 82 : (band && c.text.length > 26 ? 0.82 : 1) * (c.text.length <= 12 ? 168 : c.text.length <= 26 ? 128 : longest > 9 ? 96 : 108));
  const out = interpolate(f, [c.to - c.from - 5, c.to - c.from], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <div style={{ position: 'absolute', left: 90, right: 90, ...(band ? { top: 120, height: band - 150, display: 'flex', alignItems: 'center', justifyContent: 'center' } : { top }), opacity: out, textAlign: 'center', textWrap: 'balance', fontFamily: spoken ? 'AppAccent' : 'AppDisplay', fontWeight: spoken ? look.accent.weight : look.display.weight, fontSize: size, lineHeight: spoken ? 1.1 : 1.02, letterSpacing: spoken ? '-0.01em' : '-0.025em', color: look.paper, textShadow: '0 3px 30px rgba(4,8,28,.75), 0 2px 4px rgba(4,8,28,.6)' }}>
      <div>{words.map((w, i) => {
        const s = spring({ frame: f - i * 2, fps, config: { damping: 15, stiffness: 210, mass: 0.7 } });
        const isHot = hot.has(w.replace(/[.,!?]/g, '').toLowerCase());
        return (
          <span key={i} style={{ display: 'inline-block', marginRight: '0.24em', transform: `translateY(${(1 - s) * 46}px) scale(${0.86 + 0.14 * s})`, opacity: Math.min(1, s * 1.4), color: isHot ? look.hot : undefined }}>
            {w}
          </span>
        );
      })}</div>
    </div>
  );
};

/** A fingertip: it presses, and the ring it leaves opens out. */
export const Tap: React.FC<{ x: number; y: number; colour: string }> = ({ x, y, colour }) => {
  const f = useCurrentFrame();
  const press = interpolate(f, [0, 5, 9, 16], [0.4, 1, 0.82, 1.05], { extrapolateRight: 'clamp' });
  const gone = interpolate(f, [9, 18], [1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const ring = interpolate(f, [6, 20], [0.7, 2.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: ease });
  const at = { position: 'absolute' as const, left: x - 54, top: y - 54, width: 108, height: 108, borderRadius: '50%' };
  return (
    <>
      <div style={{ ...at, transform: `scale(${press})`, opacity: gone * Math.min(1, (f + 1) / 4), background: 'rgba(255,255,255,.62)', boxShadow: '0 6px 26px rgba(0,0,0,.35), inset 0 0 0 4px rgba(255,255,255,.9)' }} />
      <div style={{ ...at, transform: `scale(${ring})`, opacity: f < 6 ? 0 : gone, border: `5px solid ${colour}` }} />
    </>
  );
};

export const EndCard: React.FC<{ end: AppDemoProps['end']; look: AppLook }> = ({ end, look }) => {
  const f = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  if (f < end.from) return null;
  const arrive = spring({ frame: f - end.from, fps, config: { damping: 200, stiffness: 90 } });
  const [endGround, endInk] = end.on === 'dark' ? [look.ink, look.paper] : [look.paper, look.ink];
  const drift = interpolate(f, [end.from, end.from + 90], [1.16, 1.07], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  return (
    <AbsoluteFill style={{ opacity: interpolate(f, [end.from, end.from + 10], [0, 1], { extrapolateRight: 'clamp' }) }}>
      <Img src={staticFile(end.image)} style={{ position: 'absolute', width, height, objectFit: 'cover', transform: `scale(${drift})` }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${endGround}00 20%, ${endGround}b8 58%, ${endGround}f2 100%)` }} />
      <div style={{ position: 'absolute', left: 100, right: 100, top: 1010, textAlign: 'center', transform: `translateY(${(1 - arrive) * 60}px)`, opacity: arrive }}>
        {end.name ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 30, fontFamily: 'AppDisplay', fontWeight: look.display.weight, fontSize: 104, color: endInk }}>
            <Img src={staticFile(end.logo)} style={{ width: 132 }} />
            {end.name}
          </div>
        ) : (
          <Img src={staticFile(end.logo)} style={{ width: 640, display: 'inline-block' }} />
        )}
        <div style={{ marginTop: 44, fontFamily: 'AppAccent', fontStyle: look.accent.italic ? 'italic' : 'normal', fontWeight: look.accent.weight, fontSize: 64, lineHeight: 1.12, color: endInk }}>{end.line}</div>
        <div style={{ marginTop: 30, fontFamily: 'AppDisplay', fontWeight: 600, fontSize: 40, letterSpacing: '0.02em', color: look.hot }}>{end.url}</div>
      </div>
    </AbsoluteFill>
  );
};

export const AppDemo: React.FC<AppDemoProps> = ({ look, footage, camera, captions, layout, taps, end, audio, captionTop, captionStyle }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const keys = camera.length > 1 ? camera : [{ frame: 0, x: 0.5, y: 0.5, zoom: 1 }, { frame: 1, x: 0.5, y: 0.5, zoom: 1 }];
  const at = keys.map((k) => k.frame);
  const opt = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const, easing: ease };
  const zoom = interpolate(f, at, keys.map((k) => k.zoom), opt);
  const x = interpolate(f, at, keys.map((k) => k.x), opt);
  const y = interpolate(f, at, keys.map((k) => k.y), opt);
  const tall = (width * footage.height) / footage.width;
  const top = layout === 'above' ? height - tall : 0;
  const shot = Math.min(f, footage.frames - 1);
  return (
    <AbsoluteFill style={{ background: look.ink, overflow: 'hidden' }}>
      <Fonts look={look} />
      {f < end.from + 12 && (
        <div style={{ position: 'absolute', left: 0, top, width, height: tall, overflow: 'hidden', borderRadius: top ? '56px 56px 0 0' : 0 }}>
          <div style={{ width, height: tall, transformOrigin: `${x * 100}% ${y * 100}%`, transform: `scale(${zoom})` }}>
            <Img src={staticFile(`${footage.dir}/${String(shot).padStart(5, '0')}.jpg`)} style={{ width, height: tall, display: 'block' }} />
            {taps.map((t) => (
              // The finger lands before the app answers, as it does in life.
              <Sequence key={t.frame} from={t.frame - 7} durationInFrames={21} layout="none">
                <Tap x={t.x * width} y={t.y * tall} colour={look.hot} />
              </Sequence>
            ))}
          </div>
        </div>
      )}
      {layout === 'over' && <AbsoluteFill style={{ background: captionTop ? `linear-gradient(180deg, transparent ${captionTop - 60}px, ${look.ink}a6 ${captionTop + 20}px, ${look.ink}a6 ${captionTop + 150}px, transparent ${captionTop + 330}px)` : `linear-gradient(180deg, ${look.ink}d9 0%, ${look.ink}99 18%, transparent 36%)`, opacity: f < end.from ? 1 : 0 }} />}
      {captions.map((c) => (
        <Sequence key={c.from} from={c.from} durationInFrames={Math.max(1, c.to - c.from)} layout="none">
          <Caption c={c} look={look} band={top || null} top={captionTop} spoken={captionStyle === 'spoken'} />
        </Sequence>
      ))}
      <EndCard end={end} look={look} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
