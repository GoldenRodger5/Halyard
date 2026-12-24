/**
 * Slides for any app, drawn from its kit. Frame n is slide n.
 *
 * Each layout is a mechanic, not a template: something that changes from one
 * slide to the next, so swiping does the thing the app does.
 *
 *   climb   a ladder: each slide adds a rung and the traveller goes up
 *   shelf   a scene of things: each slide takes one away
 *   paper   a written page: lines are struck out and rewritten by hand
 *   poster  one picture and one line, for a single post
 *   close   the last slide: the app, once, quietly
 */
import React from 'react';
import { AbsoluteFill, Img, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';

export interface SlideLook {
  display: { file: string; weight: number; letter?: number };
  text: { file: string; weight: number };
  accent: { file: string; weight: number; italic?: boolean };
  ink: string;
  paper: string;
  hot: string;
  mark: string;
}

type Side = 'light' | 'dark';

export type AppSlide =
  | { layout: 'climb'; image: string; focus?: string; title: string; hot?: string[]; rungs: string[]; traveller: string; count: string; unit: string; note?: string }
  | { layout: 'shelf'; image: string; scene: { x: number; y: number; width: number }; things: Array<{ image: string; x: number; y: number; width: number }>; out?: string; title: string; hot?: string[]; big?: string; note?: string }
  | { layout: 'paper'; title: string; hot?: string[]; photo?: string; heading?: string; /** `fix` strikes the line and rewrites it; `add` leaves it and writes beside it. */ lines: Array<{ text: string; fix?: string; add?: string; quiet?: boolean }>; note?: string }
  | { layout: 'poster'; image: string; focus?: string; on: Side; at: 'top' | 'bottom'; title: string; hot?: string[]; note?: string; logo?: string }
  | { layout: 'close'; image?: string; focus?: string; on: Side; title: string; hot?: string[]; note?: string; logo: string; logoWidth: number; name?: string };

export interface AppSlidesProps {
  look: SlideLook;
  slides: AppSlide[];
}

const M = 84;

const Words: React.FC<{ text: string; hot?: string[]; colour: string }> = ({ text, hot = [], colour }) => {
  const want = new Set(hot.map((h) => h.toLowerCase()));
  return (
    <>
      {text.split(' ').map((w, i) => (
        <span key={i} style={want.has(w.replace(/[.,!?]/g, '').toLowerCase()) ? { color: colour } : undefined}>
          {w}{' '}
        </span>
      ))}
    </>
  );
};

/** Largest size that keeps the title inside its column. A narrow face is set bigger to look the same size. */
const titleSize = (t: string, width: number, big: number, letter: number) => {
  const longest = Math.max(...t.split(' ').map((w) => w.length));
  const step = width < 560 ? (t.length <= 46 ? 1 : 0.8) : t.length <= 16 ? 1 : t.length <= 34 ? 0.84 : t.length <= 60 ? 0.66 : 0.54;
  return Math.min((big * step * 0.56) / letter, width / (longest * letter * 1.04));
};

const Title: React.FC<{ look: SlideLook; text: string; hot?: string[]; colour: string; accent: string; width: number; big: number; align?: 'left' | 'center' }> = ({ look, text, hot, colour, accent, width, big, align = 'left' }) => (
  <div style={{ width, fontFamily: 'KitDisplay', fontWeight: look.display.weight, fontSize: titleSize(text, width, big, look.display.letter ?? 0.56), lineHeight: 1.0, letterSpacing: '-0.02em', color: colour, textAlign: align, textWrap: 'balance' }}>
    <Words text={text} hot={hot} colour={accent} />
  </div>
);

const Note: React.FC<{ look: SlideLook; children: React.ReactNode; colour: string; width?: number; size?: number }> = ({ look, children, colour, width, size = 36 }) => (
  <div style={{ width, fontFamily: 'KitText', fontWeight: look.text.weight, fontSize: size, lineHeight: 1.32, color: colour, textWrap: 'pretty' }}>{children}</div>
);

const Backdrop: React.FC<{ image: string; focus?: string }> = ({ image, focus = '50% 50%' }) => (
  // A little oversize: painted scenes often end in a pale edge.
  <Img src={staticFile(image)} style={{ position: 'absolute', width: '100%', height: '100%', objectFit: 'cover', objectPosition: focus, transform: 'scale(1.06)' }} />
);

const Climb: React.FC<{ look: SlideLook; s: Extract<AppSlide, { layout: 'climb' }>; w: number; h: number }> = ({ look, s, w, h }) => {
  const [railX, ladder, gap] = [w - 452, 372, 176];
  const here = h * 0.6;
  const now = s.rungs.length - 1;
  const rail = (x: number) => <div key={x} style={{ position: 'absolute', left: x, top: -20, width: 26, height: h + 40, background: 'linear-gradient(90deg,#33415f,#8fa3c4 45%,#4b5c80)', boxShadow: '0 0 0 2px rgba(10,16,40,.45), 12px 14px 26px rgba(6,10,30,.35)' }} />;
  return (
    <>
      <Backdrop image={s.image} focus={s.focus} />
      <AbsoluteFill style={{ background: `linear-gradient(100deg, ${look.ink}e0 0%, ${look.ink}a8 38%, ${look.ink}10 72%)` }} />
      {rail(railX + 34)}
      {rail(railX + ladder - 60)}
      {Array.from({ length: 12 }, (_, k) => now + 5 - k).map((i) => {
        const y = here + (now - i) * gap;
        if (y < -60 || y > h + 60) return null;
        const label = i >= 0 && i <= now ? s.rungs[i] : null;
        const live = i === now;
        return (
          <div key={i} style={{ position: 'absolute', left: railX, top: y, width: ladder, height: 66, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: live ? 'linear-gradient(180deg,#ffe7ab,#f0bd5c 55%,#a8712a)' : label ? 'linear-gradient(180deg,#dfe8f6,#a9bbd6 55%,#5d7095)' : 'linear-gradient(180deg,#8493b2,#5f7197 55%,#374667)', boxShadow: '0 12px 22px rgba(6,10,30,.42)', color: look.ink, fontFamily: 'KitDisplay', fontWeight: look.display.weight, fontSize: label && label.length > 14 ? 30 : 35, whiteSpace: 'nowrap' }}>
            {label}
          </div>
        );
      })}
      <div style={{ position: 'absolute', left: railX + ladder / 2 - 320, top: here - 420, width: 640, height: 640, background: `radial-gradient(circle, ${look.hot}80, ${look.hot}00 68%)` }} />
      <Img src={staticFile(s.traveller)} style={{ position: 'absolute', left: railX + ladder / 2 - 104, top: here - 196, width: 208 }} />
      <div style={{ position: 'absolute', left: M, top: 112 }}>
        <Title look={look} text={s.title} hot={s.hot} colour={look.paper} accent={look.hot} width={railX - M - 44} big={120} />
      </div>
      <div style={{ position: 'absolute', left: M, bottom: 104, width: railX - M - 10 }}>
        <div style={{ fontFamily: 'KitDisplay', fontWeight: look.display.weight, fontSize: Math.min(236, (railX - M - 30) / (s.count.length * 0.56)), lineHeight: 0.92, letterSpacing: '-0.035em', paddingBottom: /[gjpqy]/.test(s.count) ? '0.2em' : 0, color: look.hot }}>{s.count}</div>
        <Note look={look} colour={look.paper} size={46}>{s.unit}</Note>
        {s.note && <div style={{ marginTop: 22 }}><Note look={look} colour={`${look.paper}cc`} size={32}>{s.note}</Note></div>}
      </div>
    </>
  );
};

const Shelf: React.FC<{ look: SlideLook; s: Extract<AppSlide, { layout: 'shelf' }> }> = ({ look, s }) => (
  <>
    <AbsoluteFill style={{ background: look.paper }} />
    <Img src={staticFile(s.image)} style={{ position: 'absolute', left: s.scene.x, top: s.scene.y, width: s.scene.width }} />
    {s.things.map((t, i) => (
      <Img key={i} src={staticFile(t.image)} style={{ position: 'absolute', left: t.x, top: t.y, width: t.width, transform: 'translateY(-100%)', mixBlendMode: 'multiply' }} />
    ))}
    <div style={{ position: 'absolute', left: M, top: 104 }}>
      <Title look={look} text={s.title} hot={s.hot} colour={look.ink} accent={look.mark} width={s.scene.x - M - 34} big={112} />
    </div>
    {s.out && <Img src={staticFile(s.out)} style={{ position: 'absolute', left: M - 10, top: 540, width: s.scene.x - M - 70, maxHeight: 340, objectFit: 'contain', objectPosition: '0 100%', mixBlendMode: 'multiply' }} />}
    <div style={{ position: 'absolute', left: M, bottom: 104, width: s.scene.x - M - 40 }}>
      {s.big && <div style={{ fontFamily: 'KitDisplay', fontWeight: look.display.weight, fontSize: Math.min(s.big.length > 10 ? 84 : 104, (s.scene.x - M - 60) / (Math.max(...s.big.split(' ').map((b) => b.length)) * (look.display.letter ?? 0.56))), lineHeight: 0.95, letterSpacing: '-0.02em', color: look.mark, marginBottom: 18 }}>{s.big}</div>}
      {s.note && <Note look={look} colour={look.ink} size={34}>{s.note}</Note>}
    </div>
  </>
);

/** A line through words drawn by a person: slightly bowed, never the same twice. */
const Strike: React.FC<{ colour: string; seed: number }> = ({ colour, seed }) => {
  const d = (seed * 37) % 11;
  return (
    <svg viewBox="0 0 100 20" preserveAspectRatio="none" style={{ position: 'absolute', left: -10, top: '18%', width: 'calc(100% + 20px)', height: '64%', overflow: 'visible' }}>
      <path d={`M0 ${11 + (d % 4)} C 22 ${7 + (d % 5)}, 58 ${14 - (d % 4)}, 100 ${7 + (d % 6)}`} stroke={colour} strokeWidth={6} vectorEffect="non-scaling-stroke" fill="none" strokeLinecap="round" />
    </svg>
  );
};

const Paper: React.FC<{ look: SlideLook; s: Extract<AppSlide, { layout: 'paper' }>; w: number; h: number }> = ({ look, s, w, h }) => {
  const long = s.lines.length > 9;
  const size = long ? 33 : s.lines.length > 5 ? 42 : s.lines.length > 3 ? 48 : 58;
  return (
    <>
      <AbsoluteFill style={{ background: look.mark }} />
      {s.photo && <Img src={staticFile(s.photo)} style={{ position: 'absolute', left: 0, top: 0, width: w, height: h * 0.5, objectFit: 'cover' }} />}
      <div style={{ position: 'absolute', left: M, top: 92 }}>
        <Title look={look} text={s.title} hot={s.hot} colour={look.paper} accent={look.hot} width={w - 2 * M} big={124} />
      </div>
      <div style={{ position: 'absolute', left: M - 24, right: M - 24, bottom: -30, top: long ? 300 : 430, background: look.paper, boxShadow: '0 -10px 60px rgba(40,10,0,.35)', padding: long ? '44px 60px' : '64px 64px', transform: 'rotate(-0.6deg)' }}>
        {s.heading && <div style={{ fontFamily: 'KitDisplay', fontWeight: look.display.weight, fontSize: long ? 46 : 56, color: look.ink, marginBottom: long ? 20 : 34 }}>{s.heading}</div>}
        {s.lines.map((l, i) => (
          <div key={i} style={{ marginBottom: long ? 13 : 34, fontFamily: 'KitText', fontWeight: look.text.weight, fontSize: size, lineHeight: 1.28, color: l.quiet ? `${look.ink}80` : look.ink }}>
            <span style={{ position: 'relative', display: 'inline-block' }}>
              {l.text}
              {l.fix && <Strike colour={look.mark} seed={i + 1} />}
            </span>
            {(l.fix ?? l.add) && <div style={{ fontFamily: 'KitAccent', fontStyle: look.accent.italic ? 'italic' : 'normal', fontWeight: look.accent.weight, fontSize: size * 1.36, lineHeight: 1.08, color: look.mark, marginTop: 4 }}>{l.fix ?? l.add}</div>}
          </div>
        ))}
        {s.note && <div style={{ marginTop: long ? 18 : 40 }}><Note look={look} colour={`${look.ink}b8`} size={34}>{s.note}</Note></div>}
      </div>
    </>
  );
};

const Poster: React.FC<{ look: SlideLook; s: Extract<AppSlide, { layout: 'poster' }>; w: number }> = ({ look, s, w }) => {
  const [fg, bg] = s.on === 'dark' ? [look.paper, look.ink] : [look.ink, look.paper];
  return (
    <>
      <Backdrop image={s.image} focus={s.focus} />
      <AbsoluteFill style={{ background: `linear-gradient(${s.at === 'top' ? 180 : 0}deg, ${bg}f0 0%, ${bg}c8 24%, ${bg}00 58%)` }} />
      <div style={{ position: 'absolute', left: M, [s.at]: 100 }}>
        <Title look={look} text={s.title} hot={s.hot} colour={fg} accent={s.on === 'dark' ? look.hot : look.mark} width={w - 2 * M} big={150} />
        {s.note && <div style={{ marginTop: 30 }}><Note look={look} colour={fg} width={w - 2 * M - 80} size={42}>{s.note}</Note></div>}
      </div>
      {s.logo && <Img src={staticFile(s.logo)} style={{ position: 'absolute', right: M - 10, bottom: 60, height: 92 }} />}
    </>
  );
};

const Close: React.FC<{ look: SlideLook; s: Extract<AppSlide, { layout: 'close' }>; w: number }> = ({ look, s, w }) => {
  const [fg, bg] = s.on === 'dark' ? [look.paper, look.ink] : [look.ink, look.paper];
  return (
    <>
      <AbsoluteFill style={{ background: bg }} />
      {s.image && <Backdrop image={s.image} focus={s.focus} />}
      {s.image && <AbsoluteFill style={{ background: `linear-gradient(180deg, ${bg}d8 0%, ${bg}90 34%, ${bg}20 60%, ${bg}d8 100%)` }} />}
      <div style={{ position: 'absolute', left: M, top: 120 }}>
        <Title look={look} text={s.title} hot={s.hot} colour={fg} accent={s.on === 'dark' ? look.hot : look.mark} width={w - 2 * M} big={150} />
        {s.note && <div style={{ marginTop: 34 }}><Note look={look} colour={fg} width={w - 2 * M - 60} size={42}>{s.note}</Note></div>}
      </div>
      <div style={{ position: 'absolute', left: M, bottom: 96, display: 'flex', alignItems: 'center', gap: 28 }}>
        <Img src={staticFile(s.logo)} style={{ width: s.logoWidth }} />
        {s.name && <span style={{ fontFamily: 'KitDisplay', fontWeight: look.display.weight, fontSize: 68, color: fg }}>{s.name}</span>}
      </div>
    </>
  );
};

export const AppSlides: React.FC<AppSlidesProps> = ({ look, slides }) => {
  const { width: w, height: h } = useVideoConfig();
  const s = slides[Math.min(useCurrentFrame(), slides.length - 1)];
  if (!s) return null;
  return (
    <AbsoluteFill style={{ background: look.ink, overflow: 'hidden' }}>
      <style>{(['display', 'text', 'accent'] as const).map((k) => `@font-face{font-family:Kit${k[0]!.toUpperCase()}${k.slice(1)};src:url(${staticFile(look[k].file)});font-weight:100 900;font-style:${k === 'accent' && look.accent.italic ? 'italic' : 'normal'}}`).join('\n')}</style>
      {s.layout === 'climb' && <Climb look={look} s={s} w={w} h={h} />}
      {s.layout === 'shelf' && <Shelf look={look} s={s} />}
      {s.layout === 'paper' && <Paper look={look} s={s} w={w} h={h} />}
      {s.layout === 'poster' && <Poster look={look} s={s} w={w} />}
      {s.layout === 'close' && <Close look={look} s={s} w={w} />}
    </AbsoluteFill>
  );
};
