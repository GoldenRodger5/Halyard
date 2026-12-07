/**
 * Branded type for product films: captions, title and end cards, and the
 * honest-trim marker. Instrument Serif for the voice, Inter for facts.
 *
 * Captions carry the film when it plays muted (App Store previews autoplay
 * muted), so each one is short, on screen long enough to read (owner rule:
 * 2.5 words a second plus a beat), and never claims more than the footage shows.
 */
import React from 'react';
import { Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EASE, ease, springIn } from './motion.js';
import { PEN_TEXT as PEN } from './RedPen.js';

export const INK = '#1F1A17';
export const INK_SOFT = '#5E534B';
export const PAPER = '#F7F4ED';

/** Font faces a premium film needs; the studio copies these files into public/fonts. */
export const PREMIUM_FONTS = (file: (f: string) => string) => `
@font-face{font-family:'Inter';font-weight:400;src:url('${file('fonts/Inter-Regular.woff')}') format('woff');font-display:block}
@font-face{font-family:'Inter';font-weight:600;src:url('${file('fonts/Inter-SemiBold.woff')}') format('woff');font-display:block}
@font-face{font-family:'Instrument Serif';font-style:normal;font-weight:400;src:url('${file('fonts/InstrumentSerif-Regular.ttf')}') format('truetype');font-display:block}
@font-face{font-family:'Instrument Serif';font-style:italic;font-weight:400;src:url('${file('fonts/InstrumentSerif-Italic.woff2')}') format('woff2');font-display:block}
`;

export const FontFaces: React.FC = () => <style>{PREMIUM_FONTS(staticFile)}</style>;

/** Seconds a line needs on screen: 2.5 words/s plus a 0.8 s beat (CREATIVE_STRATEGY §2.4). */
export const readSeconds = (text: string) => text.trim().split(/\s+/).length / 2.5 + 0.8;

/**
 * A film caption: optional Inter kicker, then a serif line whose words rise
 * into place one after another and settle (no bounce). Fades out at `out`.
 * An `*emphasis*` span is set in the pen's italic and colour.
 */
export const FilmCaption: React.FC<{
  text: string;
  kicker?: string;
  at: number;
  out?: number;
  x: number;
  y: number;
  width: number;
  size?: number;
  align?: 'left' | 'center';
  color?: string;
}> = ({ text, kicker, at, out, x, y, width, size = 76, align = 'left', color = INK }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const o = out === undefined ? 1 : ease(f, [out - 10, out], [1, 0], EASE.exit);
  if (f < at - 1 || o <= 0) return null;
  const parts = text.split(/(\*[^*]+\*)/).filter(Boolean);
  let wi = 0;
  const words = parts.flatMap((part) => {
    const em = part.startsWith('*') && part.endsWith('*');
    return part
      .replace(/^\*|\*$/g, '')
      .split(/(\s+)/)
      .filter((w) => w.length)
      .map((w) => ({ w, em, space: /^\s+$/.test(w) }));
  });
  const kp = kicker ? springIn(f, fps, at, 'settle') : 0;
  const lead = kicker ? 6 : 0;
  return (
    <div style={{ position: 'absolute', left: x, top: y, width, textAlign: align, opacity: o }}>
      {kicker ? (
        <div style={{ fontFamily: 'Inter', fontWeight: 600, fontSize: Math.round(size * 0.32), letterSpacing: Math.round(size * 0.05), textTransform: 'uppercase', color: PEN, opacity: kp, transform: `translateY(${(1 - kp) * 12}px)`, marginBottom: size * 0.22 }}>
          {kicker}
        </div>
      ) : null}
      <div style={{ fontFamily: 'Instrument Serif', fontSize: size, lineHeight: 1.04, color, letterSpacing: -0.5, wordSpacing: Math.round(size * 0.16), WebkitTextStroke: `${Math.max(2, size * 0.04).toFixed(2)}px currentColor` }}>
        {words.map((t, i) => {
          if (t.space) return <span key={i}> </span>;
          const p = springIn(f, fps, at + lead + wi++ * 2.2, 'settle', 22);
          return (
            <span key={i} style={{ display: 'inline-block', opacity: p, transform: `translateY(${(1 - p) * size * 0.28}px)`, fontStyle: t.em ? 'italic' : 'normal', color: t.em ? "#76301A" : undefined, WebkitTextStroke: t.em ? `${Math.max(3, size * 0.052).toFixed(2)}px currentColor` : undefined, paintOrder: "stroke fill" }}>
              {t.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/** The RecipeFix mark and serif wordmark (plain, no box: DESIGN.md). */
export const Wordmark: React.FC<{ size?: number; color?: string }> = ({ size = 64, color = INK }) => (
  <div style={{ display: 'inline-flex', alignItems: 'center', gap: size * 0.3 }}>
    <Img src={staticFile('brand/recipefix-mark-512.png')} style={{ width: size, height: size, borderRadius: size * 0.22 }} />
    <span style={{ fontFamily: 'Instrument Serif', fontSize: size * 0.92, color, letterSpacing: -0.4 }}>RecipeFix</span>
  </div>
);

/** End card: wordmark, one line, the address, and the required fine print. */
export const EndCard: React.FC<{ at: number; line: string; url?: string; fine?: string; width: number; height: number; scale?: number }> = ({ at, line, url = 'recipefix.app', fine, width, height, scale = 1 }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const a = springIn(f, fps, at, 'settle');
  const b = springIn(f, fps, at + 8, 'settle');
  const c = ease(f, [at + 18, at + 30], [0, 1]);
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', width, height, textAlign: 'center' }}>
      <div style={{ opacity: a, transform: `translateY(${(1 - a) * 16}px)` }}>
        <Wordmark size={84 * scale} />
      </div>
      <div style={{ marginTop: 44 * scale, maxWidth: width * 0.8, fontFamily: 'Instrument Serif', fontSize: 72 * scale, lineHeight: 1.06, color: INK, opacity: b, transform: `translateY(${(1 - b) * 16}px)` }}>{line}</div>
      <div style={{ marginTop: 36 * scale, fontFamily: 'Inter', fontWeight: 600, fontSize: 34 * scale, color: PEN, opacity: c }}>{url}</div>
      {fine ? <div style={{ position: 'absolute', bottom: 72 * scale, left: width * 0.1, width: width * 0.8, fontFamily: 'Inter', fontSize: 28 * scale, lineHeight: 1.35, color: INK_SOFT, opacity: c }}>{fine}</div> : null}
    </div>
  );
};

/**
 * Honest-trim marker: says out loud that a wait was shortened, and by how
 * much, at the moment the cut happens. Inter, small, on a paper chip.
 */
export const TrimMark: React.FC<{ at: number; out: number; text: string; x: number; y: number; size?: number }> = ({ at, out, text, x, y, size = 26 }) => {
  const f = useCurrentFrame();
  const o = Math.min(ease(f, [at, at + 8], [0, 1]), ease(f, [out - 8, out], [1, 0], EASE.exit));
  if (o <= 0) return null;
  return (
    <div style={{ position: 'absolute', left: x, top: y, transform: 'translateX(-50%)', opacity: o, fontFamily: 'Inter', fontWeight: 600, fontSize: size, color: INK_SOFT, background: 'rgba(247,244,237,0.94)', border: '1.5px solid rgba(31,26,23,0.14)', borderRadius: 999, padding: `${size * 0.35}px ${size * 0.8}px`, whiteSpace: 'nowrap', letterSpacing: 0.2 }}>
      {text}
    </div>
  );
};
