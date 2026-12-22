/**
 * §582. How one beat of a narrative is laid out and moves.
 *
 * `narrative.tsx` owns what a beat *is* and which treatment it gets. This owns
 * what that looks like: where the picture goes, where the words go, how large
 * they are set and what moves.
 *
 * The version this replaced put every line in one small block over a darkened
 * photograph or on the brand's background. Rendered and measured, the type
 * filled about a fifth of the frame, and the motion direction the worker wrote
 * onto every beat was read by nothing.
 */
import React from 'react';
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { RenderTypography } from '../typography.js';
import type { Device } from './device.js';
import type { BeatMark, NarrativeTreatment } from './narrative.js';
import { VOICE_LEAD_SECONDS, motionAt, staggerDelay, wordTimes } from './motionSystem.js';
import { advanceFor, blend, fitType, until, type StageGround } from './stage.js';

/** Restated from `BeatMotion` in `@halyard/core`, which this bundle cannot import (gotcha 10). */
export interface BeatMotion {
  entrance: 'none' | 'rise' | 'pop' | 'slide' | 'wipe' | 'cascade';
  camera: 'still' | 'push' | 'pull' | 'pan' | 'parallax';
  transitionOut: 'cut' | 'crossfade' | 'push_through' | 'wipe';
  entranceSeconds: number;
  cameraAmount: number;
  direction: { x: number; y: number };
  emphasisWordIndex?: number;
}

/** Restated from `OpeningComposition` in `@halyard/core`. */
export type NarrativeOpening =
  | 'statement'
  | 'kicker_headline'
  | 'question'
  | 'numeral'
  | 'fragment'
  | 'over_media'
  | 'cold_open';

export interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SceneLayout {
  /** Where the picture sits, or null for a flat scene. */
  picture: Box | null;
  /** The type sits on the picture itself, so it is white and needs a scrim. */
  overPicture: boolean;
  /** Corner radius of the picture. Only an inset picture has one. */
  radius: number;
  /** Where the drawn device sits, when there is one. */
  device: Box | null;
  text: Box;
  align: 'top' | 'center' | 'bottom';
  /** Ceiling on the size of the line. `fitType` works down from it. */
  max: number;
  /** The label is the point of the beat, so it is set as large as the line. */
  bigKicker: boolean;
  /** A rule draws itself above the line. */
  rule: boolean;
}

/**
 * The part of a 1080x1920 frame no platform draws over.
 *
 * TikTok and Reels put tabs along the top, a button rail down the right and the
 * caption across the bottom. Type inside this box is never under any of them.
 * Pictures and colour still run to the edge.
 */
export const SAFE = { left: 72, right: 132, top: 230, bottom: 372 } as const;

/** Pure, so the rule that type stays inside the safe area can be tested. */
export function sceneLayout(input: {
  treatment: NarrativeTreatment;
  picture: boolean;
  kicker: boolean;
  device: boolean;
  opening?: NarrativeOpening | undefined;
  frame: { width: number; height: number };
}): SceneLayout {
  const { width: W, height: H } = input.frame;
  const k = H / 1920;
  const left = SAFE.left * k;
  const textWidth = W - left - SAFE.right * k;
  const top = SAFE.top * k;
  /* The wordmark has the last line of the safe area. */
  const bottom = H - SAFE.bottom * k - 64 * k;
  const text = (from: number, to: number): Box => ({ x: left, y: from, width: textWidth, height: to - from });
  const base = { radius: 0, device: null, bigKicker: false, rule: false, overPicture: false, max: 200 * k };
  const pictured = input.opening === 'over_media' || input.opening === 'cold_open';
  const bigKicker = input.treatment === 'label_lead' && input.kicker && !input.device;

  if (input.picture) {
    if (input.treatment === 'statement' || pictured) {
      return {
        ...base,
        picture: { x: 0, y: 0, width: W, height: H },
        overPicture: true,
        text: text(H * 0.4, bottom),
        align: 'bottom',
      };
    }
    if (input.treatment === 'anchored') {
      return {
        ...base,
        picture: { x: 0, y: H * 0.5, width: W, height: H * 0.5 },
        text: text(top, H * 0.5 - 56 * k),
        align: 'bottom',
        max: 170 * k,
      };
    }
    if (input.treatment === 'quiet') {
      return {
        ...base,
        picture: { x: left, y: top, width: W - left * 2, height: H * 0.36 },
        radius: 40 * k,
        text: text(top + H * 0.36 + 64 * k, bottom),
        align: 'top',
        max: 132 * k,
      };
    }
    const edge = H * (bigKicker ? 0.38 : 0.43);
    return {
      ...base,
      picture: { x: 0, y: 0, width: W, height: edge },
      text: text(edge + 64 * k, bottom),
      align: 'top',
      max: 160 * k,
      bigKicker,
      rule: input.treatment === 'split_rule',
    };
  }

  if (input.device) {
    const split = top + 600 * k;
    return {
      ...base,
      picture: null,
      device: { x: left, y: top, width: textWidth, height: 520 * k },
      text: text(split, bottom),
      align: 'top',
      max: 150 * k,
    };
  }
  return {
    ...base,
    picture: null,
    text: text(top, bottom),
    align: input.treatment === 'anchored' ? 'top' : input.treatment === 'quiet' ? 'bottom' : 'center',
    max: (input.treatment === 'quiet' ? 140 : 216) * k,
    bigKicker,
    rule: input.treatment === 'split_rule',
  };
}

const face = (t: RenderTypography, role: 'display' | 'body' | 'label'): React.CSSProperties => ({
  fontFamily: t[role].family,
  fontWeight: t[role].weight,
});

/**
 * §415. A drawn mark on the word that lands.
 *
 * The mark lives with the type rather than at a computed box: wrapping the
 * phrase in its own inline box and drawing under that is exact at any wrap. The
 * wobble is seeded from the phrase, because a random one gives a different line
 * on every frame, which reads as static rather than as a hand.
 */
const Marked: React.FC<{ children: React.ReactNode; mark: BeatMark; colour: string; drawn: number }> = ({
  children,
  mark,
  colour,
  drawn,
}) => {
  const jitter = (n: number) => {
    let h = 2166136261;
    for (let i = 0; i < mark.phrase.length; i += 1) h = Math.imul(h ^ mark.phrase.charCodeAt(i), 16777619);
    h = Math.imul(h ^ n, 16777619);
    return (((h >>> 0) % 2000) / 1000 - 1) * mark.wobble;
  };
  const circle = mark.kind === 'circle';
  const path = circle
    ? `M 2,${50 + jitter(1) * 8} C 2,${14 + jitter(2) * 10} 26,4 50,4 ` +
      `C ${76 + jitter(3) * 4},4 98,${16 + jitter(4) * 8} 98,50 ` +
      `C 98,${84 + jitter(5) * 8} ${74 + jitter(6) * 4},96 50,96 ` +
      `C 24,96 2,${82 + jitter(7) * 8} 2,50`
    : /* One quadratic. Chained curves leave the box once the aspect is squashed. */
      `M 3,${58 + jitter(1) * 6} Q 50,${74 + jitter(2) * 8} 97,${62 + jitter(3) * 6}`;
  return (
    /* A ring needs air on both sides or it cuts through the letters next to it. */
    <span style={{ position: 'relative', display: 'inline-block', ...(circle ? { margin: '0 0.07em' } : {}) }}>
      {children}
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        style={{
          position: 'absolute',
          left: circle ? '-0.12em' : 0,
          top: circle ? '-4%' : '80%',
          width: circle ? 'calc(100% + 0.24em)' : '100%',
          height: circle ? '112%' : '30%',
          overflow: 'visible',
          pointerEvents: 'none',
          /*
           * §415. Revealed by a clip, not a dash offset: a non-uniform scale
           * makes the browser's path length disagree with the dash pattern and
           * the stroke renders in fragments.
           */
          clipPath: `inset(-40% ${((1 - drawn) * 100).toFixed(2)}% -40% -10%)`,
        }}
      >
        <path
          d={path}
          fill="none"
          stroke={colour}
          strokeWidth={mark.stroke * 4}
          strokeLinecap="round"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </span>
  );
};

/** The colours a line is set in, whatever it stands on. */
export interface LineColours {
  fg: string;
  waiting: string;
  mark: string;
  /** The line through a claim being corrected. */
  strike: string;
}

/**
 * The line, one word at a time.
 *
 * Words wait in a quieter colour and come up as the voice reaches them. Every
 * word is on screen and legible from the first frame (§294), so nothing is
 * withheld, and a long beat keeps changing for as long as it is being read.
 */
const Line: React.FC<{
  text: string;
  size: number;
  colours: LineColours;
  type: RenderTypography;
  seconds: number;
  /** Words to show lit from the start. Infinity for a whole line. */
  lit: number;
  cascade: boolean;
  mark?: BeatMark | undefined;
  strike: boolean;
}> = ({ text, size, colours, type, seconds, lit, cascade, mark, strike }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.trim().split(/\s+/);
  const times = wordTimes(words, seconds);

  /* Which words the marked phrase covers. No exact run of words, no mark. */
  const phrase = mark ? mark.phrase.trim().split(/\s+/) : [];
  const bare = (w: string) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
  const start = phrase.length
    ? words.findIndex((_, i) => phrase.every((p, j) => bare(words[i + j] ?? '') === bare(p)))
    : -1;
  const end = start === -1 ? -1 : start + phrase.length;
  const lastLit = end > 0 && end - 1 >= lit ? times[end - 1]! : 0;
  const drawn = motionAt('stroke', frame, fps, Math.max(0.45, lastLit + 0.1));

  /* The strike starts once the claim has been read, and finishes before the cut. */
  const strikeAt = Math.max(0.6, seconds * 0.58);

  const word = (w: string, i: number) => {
    const on = i < lit ? 1 : motionAt('change', frame, fps, times[i]!);
    const come = cascade ? motionAt('arrival', frame, fps, staggerDelay(i)) : 1;
    const cut = strike ? motionAt('stroke', frame, fps, strikeAt + i * 0.05) : 0;
    return (
      <span
        key={i}
        style={{
          position: 'relative',
          display: 'inline-block',
          color: on >= 1 ? colours.fg : blend(colours.waiting, colours.fg, on),
          transform: come < 1 ? `translateY(${((1 - come) * 0.4).toFixed(4)}em)` : undefined,
        }}
      >
        {w}
        {cut > 0 ? (
          <span
            style={{
              position: 'absolute',
              left: '-0.14em',
              right: '-0.14em',
              top: '55%',
              height: Math.max(8, size * 0.075),
              backgroundColor: colours.strike,
              transform: `scaleX(${cut.toFixed(4)})`,
              transformOrigin: 'left center',
            }}
          />
        ) : null}
      </span>
    );
  };

  const run = (from: number, to: number) =>
    words.slice(from, to).flatMap((w, j) => (j === 0 ? [word(w, from + j)] : [' ', word(w, from + j)]));

  return (
    <div
      style={{
        fontSize: size,
        lineHeight: 1.02,
        letterSpacing: '-0.018em',
        /* Even lines. Without it the last word of most hooks sat alone. */
        textWrap: 'balance',
        ...face(type, 'display'),
      }}
    >
      {mark && start !== -1 ? (
        <>
          {run(0, start)}
          {start > 0 ? ' ' : null}
          <Marked mark={mark} colour={colours.mark} drawn={drawn}>
            {run(start, end)}
          </Marked>
          {end < words.length ? ' ' : null}
          {run(end, words.length)}
        </>
      ) : (
        run(0, words.length)
      )}
    </div>
  );
};

/** The figure in the line, drawn. See `device.ts` for what qualifies. */
const DeviceArt: React.FC<{
  device: Exclude<Device, { kind: 'strike' }>;
  box: Box;
  ground: StageGround;
  type: RenderTypography;
}> = ({ device, box, ground, type }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  if (device.kind === 'count') {
    /* As many as the line says, in as few rows as keeps each one large. */
    const columns = device.count <= 3 ? device.count : device.count <= 8 ? Math.ceil(device.count / 2) : 4;
    const rows = Math.ceil(device.count / columns);
    const gap = 28;
    const d = Math.min((box.width - gap * (columns - 1)) / columns, (box.height - gap * (rows - 1)) / rows);
    return (
      <div
        style={{
          position: 'absolute',
          left: box.x,
          top: box.y + box.height - rows * d - (rows - 1) * gap,
          display: 'grid',
          gridTemplateColumns: `repeat(${columns}, ${d}px)`,
          gap,
        }}
      >
        {Array.from({ length: device.count }, (_, i) => (
          <div
            key={i}
            style={{
              width: d,
              height: d,
              borderRadius: '50%',
              backgroundColor: ground.mark,
              transform: `scale(${motionAt('emphasis', frame, fps, staggerDelay(i, 0.08)).toFixed(4)})`,
            }}
          />
        ))}
      </div>
    );
  }

  const size = Math.min(box.height / 0.92, box.width / (device.label.length * Math.max(0.5, advanceFor(type.display.family))));
  const run = motionAt('arrival', frame, fps * 0.6);
  let label = device.label;
  if (device.kind === 'percent') {
    const value = Number.parseFloat(device.label);
    const places = device.label.includes('.') ? 1 : 0;
    label = `${(value * run).toFixed(places)}%`;
  }
  return (
    <div
      style={{
        position: 'absolute',
        left: box.x - size * 0.04,
        top: box.y,
        height: box.height,
        display: 'flex',
        alignItems: 'flex-end',
        fontSize: size,
        lineHeight: 0.86,
        letterSpacing: '-0.04em',
        fontVariantNumeric: 'tabular-nums',
        color: ground.mark,
        ...face(type, 'display'),
      }}
    >
      {device.kind === 'year'
        ? /* Each digit rolls up into place, like a date stamp being set. */
          [...label].map((c, i) => {
            const p = motionAt('arrival', frame, fps, staggerDelay(i * 1.6));
            return (
              <span key={i} style={{ display: 'inline-block', overflow: 'hidden', paddingTop: '0.08em' }}>
                <span style={{ display: 'inline-block', transform: `translateY(${((1 - p) * 100).toFixed(2)}%)` }}>{c}</span>
              </span>
            );
          })
        : label}
    </div>
  );
};

export interface SceneProps {
  text: string;
  kicker?: string | null | undefined;
  source?: string | null | undefined;
  seconds: number;
  role: string;
  hold: boolean;
  mark?: BeatMark | undefined;
  motion?: BeatMotion | undefined;
  opening?: NarrativeOpening | undefined;
  holdWords?: number | undefined;
  layout: SceneLayout;
  ground: StageGround;
  /** Colours for type standing on the picture. */
  onPicture: LineColours & { soft: string; plate: string | null };
  type: RenderTypography;
  device: Device | null;
  picture: React.ReactNode;
  first: boolean;
  /** The scene arrived on a push or a wipe, so its type should not move again. */
  arrivedMoving: boolean;
  /** The next scene is dissolving in, so this one keeps its picture and drops its type. */
  dissolving: number;
  /** This beat finishes the previous one's sentence, so its frame is already here. */
  continues: boolean;
}

export const Scene: React.FC<SceneProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { layout, ground, type, motion } = p;
  const colours = layout.overPicture ? p.onPicture : { fg: ground.fg, waiting: ground.waiting, mark: ground.mark, strike: ground.mark };
  const soft = layout.overPicture ? p.onPicture.soft : ground.soft;
  const plate = layout.overPicture ? p.onPicture.plate : null;

  /* §220. A label above the opening line is only drawn where the opening asks for one. */
  const kicker = p.opening === 'statement' && p.device?.kind !== 'strike' ? null : p.kicker;
  const numbered = Boolean(kicker && /^\d{1,2}$/.test(kicker.trim()));

  const kickerSize = layout.bigKicker
    ? fitType(kicker ?? '', { width: layout.text.width, height: 300 }, { max: 300, min: 96, family: type.display.family })
    : 0;
  const above =
    (kicker ? (layout.bigKicker ? kickerSize + 24 : numbered ? 124 : 76) : 0) + (layout.rule ? 48 : 0);
  const below = p.source ? 84 : 0;
  const size = fitType(
    p.text,
    { width: layout.text.width, height: layout.text.height - above - below },
    { max: layout.bigKicker ? Math.min(layout.max, 128) : layout.max, family: type.display.family, lineHeight: 1.04 },
  );

  /* One movement at a time. A scene that slid in does not also slide its type in. */
  const entrance = p.arrivedMoving || p.continues ? 'none' : (motion?.entrance ?? 'rise');
  const arrive = motionAt(p.hold && entrance === 'pop' ? 'emphasis' : 'arrival', frame, fps);
  const direction = motion?.direction ?? { x: 0, y: 0 };
  const transform =
    entrance === 'rise' || (entrance === 'wipe' && p.first)
      ? `translateY(${((1 - arrive) * 44).toFixed(2)}px)`
      : entrance === 'slide'
        ? `translate(${((1 - arrive) * direction.x * 150).toFixed(2)}px, ${((1 - arrive) * direction.y * 110).toFixed(2)}px)`
        : entrance === 'pop'
          ? `scale(${(0.88 + 0.12 * motionAt('emphasis', frame, fps)).toFixed(4)})`
          : undefined;
  const clipPath =
    entrance === 'wipe' && !p.first ? `inset(-10% ${((1 - arrive) * 100).toFixed(2)}% -10% -10%)` : undefined;

  /* A held flat scene leans in slowly, so it never becomes a still. */
  const lean =
    !layout.picture && p.hold && motion?.camera === 'push'
      ? interpolate(frame, [0, p.seconds * fps], [1, 1.035], { extrapolateRight: 'clamp' })
      : 1;

  /*
   * The opening and the close are whole from the first frame: one is a thumbnail,
   * the other is read at a glance. A `fragment` opening lights its first words
   * and lets the rest follow.
   */
  const lit =
    p.first && p.opening === 'fragment' && p.holdWords
      ? p.holdWords
      : p.first || p.role === 'close'
        ? Infinity
        : 0;

  const drawnDevice = layout.device && p.device && p.device.kind !== 'strike' ? p.device : null;
  const share = drawnDevice?.kind === 'percent' ? drawnDevice.fill : null;
  const settle = p.continues || p.first ? 1 : motionAt('arrival', frame, fps);
  const pic = layout.picture;

  return (
    <AbsoluteFill style={{ backgroundColor: ground.bg, overflow: 'hidden' }}>
      {share !== null && share !== undefined ? (
        /* The share of the frame that the line says is a share of the whole. */
        <div
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: `${share * 100}%`,
            backgroundColor: until(blend(ground.bg, ground.mark, 0.5), ground.bg, ground.fg, 4.5),
            transform: `scaleY(${motionAt('arrival', frame, fps * 0.5, VOICE_LEAD_SECONDS).toFixed(4)})`,
            transformOrigin: 'bottom',
          }}
        />
      ) : null}
      {pic && p.picture ? (
        <div
          style={{
            position: 'absolute',
            left: pic.x,
            top: pic.y,
            width: pic.width,
            height: pic.height,
            overflow: 'hidden',
            borderRadius: layout.radius,
            /* A partial picture slides the last little way in from its own edge. */
            transform: layout.overPicture
              ? undefined
              : `translateY(${((1 - settle) * (pic.y > 0 && !layout.radius ? 90 : -90)).toFixed(2)}px)`,
          }}
        >
          {p.picture}
        </div>
      ) : null}
      {/* Two lines of type dissolving through each other cannot be read, so the old one goes first. */}
      <AbsoluteFill
        style={{
          opacity: frame >= p.dissolving ? 0 : 1,
          transform: lean === 1 ? undefined : `scale(${lean.toFixed(4)})`,
          transformOrigin: '20% 50%',
        }}
      >
        {drawnDevice ? (
          <DeviceArt device={drawnDevice} box={layout.device!} ground={ground} type={type} />
        ) : null}
        <div
          style={{
            position: 'absolute',
            left: layout.text.x,
            top: layout.text.y,
            width: layout.text.width,
            height: layout.text.height,
            display: 'flex',
            flexDirection: 'column',
            justifyContent:
              layout.align === 'top' ? 'flex-start' : layout.align === 'bottom' ? 'flex-end' : 'center',
            transform,
            transformOrigin: 'left center',
            clipPath,
            /* A photograph has bright spots the scrim cannot know about. */
            textShadow: layout.overPicture ? '0 2px 28px rgba(0,0,0,0.5)' : undefined,
          }}
        >
          {kicker ? (
            layout.bigKicker ? (
              <span
                style={{
                  fontSize: kickerSize,
                  lineHeight: 0.9,
                  letterSpacing: '-0.03em',
                  color: colours.mark,
                  marginBottom: 24,
                  ...face(type, 'display'),
                }}
              >
                {kicker}
              </span>
            ) : numbered ? (
              <span
                style={{
                  width: 96,
                  height: 96,
                  borderRadius: '50%',
                  marginBottom: 28,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 52,
                  backgroundColor: colours.fg,
                  color: layout.overPicture ? '#000000' : ground.bg,
                  ...face(type, 'label'),
                }}
              >
                {kicker}
              </span>
            ) : (
              <span
                style={{
                  alignSelf: 'flex-start',
                  fontSize: 38,
                  lineHeight: 1.1,
                  marginBottom: 30,
                  color: soft,
                  ...(plate ? { backgroundColor: plate, padding: '8px 18px', borderRadius: 999 } : {}),
                  ...face(type, 'label'),
                }}
              >
                {kicker}
              </span>
            )
          ) : null}
          {layout.rule ? (
            <div
              style={{
                height: 8,
                width: `${Math.round(motionAt('stroke', frame, fps, 0.05) * 32)}%`,
                backgroundColor: colours.mark,
                marginBottom: 40,
              }}
            />
          ) : null}
          <Line
            text={p.text}
            size={size}
            colours={colours}
            type={type}
            seconds={p.seconds}
            lit={lit}
            cascade={entrance === 'cascade'}
            /* A crossed-out claim is marked already. */
            mark={p.device?.kind === 'strike' ? undefined : p.mark}
            strike={p.device?.kind === 'strike'}
          />
          {p.source ? (
            <span
              style={{
                alignSelf: 'flex-start',
                fontSize: 28,
                lineHeight: 1.25,
                marginTop: 34,
                color: soft,
                ...(plate ? { backgroundColor: plate, padding: '8px 14px', borderRadius: 8 } : {}),
                ...face(type, 'body'),
              }}
            >
              {p.source}
            </span>
          ) : null}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
