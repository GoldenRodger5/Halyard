/**
 * Films the viewer plays along with, set in an app's own painted world.
 *
 *   wall   things on a cliff; each rule knocks some off until one is left
 *   climb  a ladder; each step adds a rung, and the big word or number above it changes
 *
 * Like the slides, these are mechanics rather than templates. What falls and
 * what is counted is worked out by `play.ts`, never drawn by hand here.
 */
import React from 'react';
import { AbsoluteFill, Audio, Easing, Img, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import { EndCard, Fonts, type AppDemoProps, type AppLook } from './AppDemo.js';

export interface Scene { from: number; image: string; focus?: string }

export interface WallFilm {
  kind: 'wall';
  things: string[];
  /** What the top line says between rules. The first is on screen from the first frame. */
  lines: Array<{ from: number; text: string; hot?: string[] }>;
  rounds: Array<{ from: number; rule: string; hot?: string[]; out: number[] }>;
  /** When the last one standing is lit. */
  reveal: number;
  last: number;
  crown: string;
}

export interface ClimbFilm {
  kind: 'climb';
  traveller: string;
  steps: Array<{
    from: number;
    big: string;
    /** Roll the number down from the one before. */
    count?: { from: number; to: number };
    small: string;
    hot?: string[];
    /** A new rung: a strong word and, after it, a quieter one. */
    rung?: { strong: string; quiet?: string };
    /** The rung with this strong word breaks off and falls. */
    breaks?: string;
  }>;
}

export interface AppPlayProps {
  look: AppLook;
  scenes: Scene[];
  mist: string;
  film: WallFilm | ClimbFilm;
  end: AppDemoProps['end'];
  audio: string | null;
  frames: number;
}

const clamp = { extrapolateLeft: 'clamp' as const, extrapolateRight: 'clamp' as const };
const glide = Easing.bezier(0.3, 0, 0.1, 1);
const plain = (w: string) => w.replace(/[.,!?:]/g, '').toLowerCase();

const Words: React.FC<{ text: string; hot?: string[]; colour: string; since: number }> = ({ text, hot = [], colour, since }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const want = new Set(hot.map(plain));
  return (
    <>
      {text.split(' ').map((w, i) => {
        const s = since < 0 ? 1 : spring({ frame: f - since - i * 1.5, fps, config: { damping: 16, stiffness: 220, mass: 0.7 } });
        return <span key={i} style={{ display: 'inline-block', marginRight: '0.23em', opacity: Math.min(1, s * 1.5), transform: `translateY(${(1 - s) * 34}px)`, color: want.has(plain(w)) ? colour : undefined }}>{w}</span>;
      })}
    </>
  );
};

/** The painted world. It sinks as the film climbs, and each change of scene happens inside a cloud. */
const World: React.FC<{ scenes: Scene[]; mist: string; look: AppLook; until: number }> = ({ scenes, mist, look, until }) => {
  const f = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const sway = Math.sin(f / 70) * 10;
  return (
    <>
      {scenes.map((s, i) => {
        const next = scenes[i + 1]?.from ?? until;
        if (f < s.from - 8 || f > next + 8) return null;
        const u = interpolate(f, [s.from - 8, next + 8], [0, 1], clamp);
        return <Img key={i} src={staticFile(s.image)} style={{ position: 'absolute', width, height: height * 1.16, top: 0, objectFit: 'cover', objectPosition: s.focus ?? '50% 50%', transform: `translate(${sway}px, ${-0.13 * height + u * 0.12 * height}px) scale(1.06)`, opacity: i === 0 ? 1 : interpolate(f, [s.from - 8, s.from + 8], [0, 1], clamp) }} />;
      })}
      {[0, 1].map((k) => {
        const x = ((f * (k ? 2.1 : 1.2) + k * 700) % 2160) - 1080;
        return [0, -2160].map((o) => <Img key={`${k}${o}`} src={staticFile(mist)} style={{ position: 'absolute', left: x + o + 1080 - 1080, top: k ? 1240 : 700, width: 2160, height: 760, opacity: k ? 0.36 : 0.2 }} />);
      })}
      {scenes.slice(1).map((s) => {
        const u = interpolate(f, [s.from - 20, s.from + 20], [0, 1], clamp);
        if (u <= 0 || u >= 1) return null;
        return [0, 1].map((k) => <Img key={`${s.from}${k}`} src={staticFile(mist)} style={{ position: 'absolute', left: -300 - k * 500, top: -1500 + u * 3500 - k * 340, width: 2200, height: 1500, opacity: Math.sin(Math.PI * u) }} />);
      })}
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${look.ink}e6 0%, ${look.ink}a6 20%, ${look.ink}2e 42%, ${look.ink}30 74%, ${look.ink}b8 100%)` }} />
    </>
  );
};

const Embers: React.FC<{ x: number; y: number; colour: string }> = ({ x, y, colour }) => {
  const f = useCurrentFrame();
  return (
    <>
      {Array.from({ length: 18 }, (_, i) => {
        const life = 50 + random(`l${i}`) * 50;
        const u = ((f + random(`o${i}`) * life) % life) / life;
        const size = 4 + random(`s${i}`) * 7;
        return <div key={i} style={{ position: 'absolute', left: x + (random(`x${i}`) - 0.5) * 150 + Math.sin(u * 6 + i) * 26, top: y - u * (260 + random(`h${i}`) * 260), width: size, height: size, borderRadius: '50%', background: colour, opacity: Math.sin(Math.PI * u) * 0.85, boxShadow: `0 0 ${size * 2}px ${colour}` }} />;
      })}
    </>
  );
};

const Lantern: React.FC<{ image: string; x: number; y: number; size: number; swing: number; colour: string }> = ({ image, x, y, size, swing, colour }) => {
  const f = useCurrentFrame();
  const flicker = 0.86 + 0.08 * Math.sin(f / 3.1) + 0.06 * Math.sin(f / 1.7);
  const halo = size * 4.2;
  return (
    <>
      <div style={{ position: 'absolute', left: x - halo / 2, top: y - size / 2 - halo / 2, width: halo, height: halo, background: `radial-gradient(circle, ${colour}90, ${colour}30 34%, ${colour}00 68%)`, opacity: flicker }} />
      <Embers x={x} y={y - size * 0.7} colour={colour} />
      <Img src={staticFile(image)} style={{ position: 'absolute', left: x - size / 2, top: y - size, width: size, transform: `rotate(${swing}deg)`, transformOrigin: '50% 10%' }} />
    </>
  );
};

const steel = 'linear-gradient(180deg,#e6edf9,#aebfd9 52%,#61749a)';
const brass = 'linear-gradient(180deg,#ffe9b2,#f2c164 52%,#a8712a)';

/** Rows of plaques with the same gap on every side, larger as fewer are left. */
const wallPlaces = (n: number, width: number): Array<{ x: number; y: number; scale: number }> => {
  const cols = n > 20 ? 4 : n > 8 ? 3 : n > 1 ? 2 : 1;
  const rows = Math.ceil(n / cols);
  const scale = Math.min((width - 104 + PLAQUE.gap) / (cols * (PLAQUE.w + PLAQUE.gap)), 2);
  const [stepX, stepY] = [(PLAQUE.w + PLAQUE.gap) * scale, (PLAQUE.h + PLAQUE.gap) * scale];
  return Array.from({ length: n }, (_, k) => {
    const row = Math.floor(k / cols);
    const inRow = row === rows - 1 ? n - row * cols : cols;
    return { x: width / 2 + ((k % cols) - (inRow - 1) / 2) * stepX, y: 930 + (row - (rows - 1) / 2) * stepY, scale };
  });
};
const PLAQUE = { w: 228, h: 88, gap: 18 };

const Wall: React.FC<{ film: WallFilm; look: AppLook }> = ({ film, look }) => {
  const f = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const { w, h } = PLAQUE;
  const round = film.rounds.filter((r) => f >= r.from).length - 1;
  const fell = new Map<number, number>();
  film.rounds.forEach((r) => r.out.forEach((i) => fell.set(i, r.from + 14 + Math.floor(random(`d${i}`) * 13))));
  const standing = film.things.length - [...fell.values()].filter((at) => f >= at).length;
  // After every rule the ones still up close ranks, so there is never a ragged gap to read around.
  const stages = [film.things.map((_, i) => i)];
  film.rounds.forEach((r) => stages.push(stages[stages.length - 1]!.filter((i) => !r.out.includes(i))));
  const places = stages.map((up) => new Map(wallPlaces(up.length, width).map((p, k) => [up[k]!, p])));
  const closing = film.rounds.map((r) => spring({ frame: f - r.from - 40, fps, config: { damping: 24, stiffness: 95 } }));
  const win = spring({ frame: f - film.reveal, fps, config: { damping: 13, stiffness: 120 } });
  const now = film.rounds[round];
  const heads = [...film.lines, ...film.rounds.map((r) => ({ from: r.from, text: r.rule, hot: r.hot }))].sort((a, b) => a.from - b.from);
  const head = heads.filter((h) => f >= h.from).pop() ?? heads[0]!;
  return (
    <>
      {film.things.map((t, i) => {
        const at = fell.get(i) ?? Infinity;
        const u = f - at;
        if (u > 40) return null;
        const spot = { ...places[0]!.get(i)! };
        closing.forEach((c, r) => {
          const to = places[r + 1]!.get(i);
          if (to) for (const k of ['x', 'y', 'scale'] as const) spot[k] += (to[k] - spot[k]) * c;
        });
        const { x } = spot;
        const y = spot.y + (i === film.last ? win * 100 : 0);
        const scale = spot.scale + (i === film.last ? win * 0.6 : 0);
        const drop = u > 0 ? 1.5 * u * u : 0;
        const doomed = u > -8 && u <= 40;
        const shake = doomed && u <= 0 ? Math.sin(f * 2.4 + i) * 5 : 0;
        const enter = f < 24 ? spring({ frame: f + 16 - (i % 4) - Math.floor(i / 4) * 1.4, fps, config: { damping: 15, stiffness: 190 } }) : 1;
        const lit = i === film.last && f >= film.reveal;
        return (
          <div key={t} style={{ position: 'absolute', zIndex: doomed ? 3 : 1, left: x - w / 2, top: y - h / 2, width: w, height: h, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: lit ? brass : doomed ? 'linear-gradient(180deg,#8a94aa,#5a6684 52%,#333d5a)' : steel, boxShadow: lit ? `0 0 90px ${look.hot}aa, 0 14px 30px rgba(6,10,30,.5)` : '0 9px 18px rgba(6,10,30,.45)', color: doomed ? '#0b1030b0' : look.ink, fontFamily: 'AppDisplay', fontWeight: look.display.weight, fontSize: t.length > 7 ? 34 : t.length > 6 ? 38 : 42, letterSpacing: '0.01em', transform: `translate(${shake + (random(`v${i}`) - 0.5) * Math.max(0, u) * 9}px, ${drop}px) rotate(${Math.max(0, u) * (random(`r${i}`) - 0.5) * 5}deg) scale(${scale * enter})` }}>
            {t}
          </div>
        );
      })}
      {f >= film.reveal && <Lantern image={film.crown} x={width / 2} y={1050 - 118} size={250 * Math.min(1, win)} swing={Math.sin((f - film.reveal) / 9) * 7 * Math.exp(-(f - film.reveal) / 40)} colour={look.hot} />}
      <div style={{ position: 'absolute', left: 60, right: 60, top: 150, textAlign: 'center', color: look.paper, fontFamily: 'AppDisplay', fontWeight: look.display.weight, letterSpacing: '-0.025em', textShadow: '0 3px 26px rgba(4,8,28,.8)' }}>
        {f < film.reveal && (
          <div key={head.from} style={{ fontSize: head.text.length > 16 ? 104 : 124, lineHeight: 1 }}>
            <Words text={head.text} hot={head.hot} colour={look.hot} since={head.from || -1} />
          </div>
        )}
        {now && f < film.reveal && <div style={{ marginTop: 24, fontSize: 54, letterSpacing: 0, color: `${look.paper}` }}><span style={{ color: look.hot, fontVariantNumeric: 'tabular-nums' }}>{standing}</span> still up</div>}
        {f >= film.reveal && <div style={{ fontSize: 124, lineHeight: 1 }}><Words text="Last one up" hot={['one']} colour={look.hot} since={film.reveal + 4} /></div>}
      </div>
    </>
  );
};

const Climb: React.FC<{ film: ClimbFilm; look: AppLook }> = ({ film, look }) => {
  const f = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const [rungW, rungH, gap, here] = [800, 112, 176, 1130];
  const n = film.steps.filter((s) => f >= s.from).length - 1;
  const step = film.steps[Math.max(0, n)]!;
  const rungs = film.steps.flatMap((s) => (s.rung ? [{ ...s.rung, from: s.from }] : []));
  // One spring for each rung gained, so the climb is a sum of small pulls.
  const climbed = rungs.reduce((a, r) => a + spring({ frame: f - r.from - 3, fps, config: { damping: 17, stiffness: 110 } }), 0);
  const last = [...rungs].reverse().find((r) => f >= r.from);
  const since = last ? f - last.from - 3 : 99;
  const hop = since >= 0 && since < 18 ? Math.sin((Math.PI * since) / 18) * 74 : 0;
  const rail = (x: number) => <div style={{ position: 'absolute', left: x, top: 640, width: 34, height: height - 600, background: 'linear-gradient(90deg,#33415f,#8fa3c4 45%,#4b5c80)', boxShadow: '0 0 0 2px rgba(10,16,40,.45), 14px 14px 26px rgba(6,10,30,.35)', WebkitMaskImage: 'linear-gradient(180deg, transparent, #000 220px)' }} />;
  const rolled = step.count ? Math.round(interpolate(f, [step.from + 4, step.from + 34], [step.count.from, step.count.to], { ...clamp, easing: glide })).toLocaleString('en-US') : step.big;
  const size = Math.min(430, 960 / (Math.max(rolled.length, 1) * 0.6));
  const arrive = n > 0 && step.big !== film.steps[n - 1]!.big && !step.count ? spring({ frame: f - step.from, fps, config: { damping: 14, stiffness: 170 } }) : 1;
  return (
    <>
      {rail(width / 2 - rungW / 2 + 60)}
      {rail(width / 2 + rungW / 2 - 94)}
      {Array.from({ length: rungs.length + 9 }, (_, k) => k - 5).map((i) => {
        const y = here + (climbed - i - 1) * gap;
        if (y < 660 || y > height + 60) return null;
        const r = i >= 0 ? rungs[i] : undefined;
        const on = r && f >= r.from;
        const land = r ? spring({ frame: f - r.from, fps, config: { damping: 12, stiffness: 200 } }) : 1;
        const live = on && r === last;
        const broke = r && film.steps.find((s) => s.breaks === r.strong);
        const b = broke ? f - broke.from - 12 : 0;
        if (b > 45) return null;
        const falls = b > 0 ? `translate(${b * 3}px, ${1.7 * b * b}px) rotate(${b * 1.6}deg) ` : broke && b > -12 ? `translateX(${Math.sin(f * 2.5) * 7}px) ` : '';
        return (
          <div key={i} style={{ position: 'absolute', left: width / 2 - rungW / 2, top: y, width: rungW, height: rungH, borderRadius: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22, background: live ? brass : on ? steel : 'linear-gradient(180deg,#8493b2,#5f7197 55%,#374667)', opacity: interpolate(y, [660, 860], [0, 1], clamp), boxShadow: `inset 0 5px 0 rgba(255,255,255,.38), inset 0 -8px 0 rgba(12,20,50,.22), ${live ? `0 0 70px ${look.hot}70, ` : ''}0 16px 28px rgba(6,10,30,.45)`, color: look.ink, zIndex: b > 0 ? 4 : undefined, transform: `${falls}scale(${on ? 0.94 + 0.06 * land : 1})`, whiteSpace: 'nowrap' }}>
            {[22, rungW - 42].map((left) => <div key={left} style={{ position: 'absolute', left, top: rungH / 2 - 10, width: 20, height: 20, borderRadius: '50%', background: 'radial-gradient(circle at 40% 35%, #7c8cb0, #1d2848 70%)' }} />)}
            {on && <span style={{ fontFamily: 'AppDisplay', fontWeight: look.display.weight, fontSize: 58, letterSpacing: '-0.01em', opacity: land }}>{r.strong}</span>}
            {on && r.quiet && <span style={{ fontFamily: 'AppAccent', fontWeight: look.accent.weight, fontSize: r.quiet.length > 16 ? 38 : 50, opacity: land }}>{r.quiet}</span>}
          </div>
        );
      })}
      <Lantern image={film.traveller} x={width / 2} y={here + 14 - hop} size={232} swing={since >= 0 && since < 60 ? Math.sin(since / 5) * 9 * Math.exp(-since / 22) : Math.sin(f / 30) * 1.5} colour={look.hot} />
      <div style={{ position: 'absolute', left: 60, right: 60, top: 150, textAlign: 'center', color: look.paper, textShadow: '0 4px 34px rgba(4,8,28,.85)' }}>
        <div style={{ height: 316, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: 'AppDisplay', fontWeight: look.display.weight, fontSize: size, lineHeight: 1, letterSpacing: '-0.03em', color: look.hot, fontVariantNumeric: 'tabular-nums', transform: `scale(${0.8 + 0.2 * arrive})`, opacity: arrive }}>{rolled}</div>
        <div key={n} style={{ marginTop: /[gjpqy]/.test(step.big) ? 78 : 34, fontFamily: 'AppDisplay', fontWeight: look.display.weight, fontSize: step.small.length > 30 ? 62 : 76, lineHeight: 1.08, letterSpacing: '-0.02em', textWrap: 'balance' }}>
          <Words text={step.small} hot={step.hot} colour={look.hot} since={n > 0 ? step.from : -1} />
        </div>
      </div>
    </>
  );
};

export const AppPlay: React.FC<AppPlayProps> = ({ look, scenes, mist, film, end, audio }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: look.ink, overflow: 'hidden' }}>
      <Fonts look={look} />
      {f < end.from + 12 && (
        <>
          <World scenes={scenes} mist={mist} look={look} until={end.from} />
          {film.kind === 'wall' ? <Wall film={film} look={look} /> : <Climb film={film} look={look} />}
        </>
      )}
      <EndCard end={end} look={look} />
      {audio && <Audio src={staticFile(audio)} />}
    </AbsoluteFill>
  );
};
