/**
 * How a beat's *role* becomes pixels.
 *
 * §162. `TransformationDiffVideo` rendered beats through a chain of
 * `if (beat.role === …)` inside itself, so a second creative type meant either
 * editing that file or copying its sequencing, timing and caption wiring into a
 * new one. Both answers are wrong: the first makes one composition the home of
 * every creative type, the second forks the timing engine.
 *
 * The seam is a **treatment set** — a map from semantic role to a component.
 * The sequencing, the `Scene[]` timing and the captions live here once, and a
 * composition supplies only the mapping. `before_after` maps `change` to a
 * transformation card; a future `tutorial` maps `step` to a numbered
 * instruction, and the transformation file is never touched.
 *
 * What deliberately does **not** live here: which beats exist, in what order,
 * and how long each one lasts. That is `CreativePlan` (§160), which is decided
 * from artifact facts before anything renders. This file only knows how to draw
 * a beat it is handed.
 *
 * Browser bundle, so nothing Node-only (gotcha 10).
 */
import React from 'react';
import {
  AbsoluteFill,
  Img,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { BrandTokens } from '../brand.js';
import { brandOnGround, groundsForScenes, stageGrounds, type StageGround } from './stage.js';
import { geometryFor } from './geometry.js';
import { layoutScenes, type CaptionCue, type Scene } from './timing.js';

/**
 * How loud this frame should be. §211.
 *
 * Restated here rather than imported from `@halyard/core`: this bundle is
 * webpacked for the browser and the core barrel pulls `node:crypto` (gotcha
 * 10). `presentation.test.ts` on the core side asserts the two agree, which is
 * the same arrangement `EVERY_BEAT_ROLE` uses.
 */
export interface RenderPresentation {
  mode: 'editorial' | 'punch';
  typeScale: number;
  fill: number;
  padding: number;
  fontWeight: number;
  useHeadingFont: boolean;
  entranceSeconds: number;
  mediaPush: number;
  maxWordsPerBeat: number;
  /**
   * The typography system this piece is set in. §226.
   *
   * Optional, and absent means the brand's own two faces — which is what every
   * render before typography systems existed used, so nothing moves for them.
   * Present, it overrides family, weight, tracking and case per role, which is
   * the difference between six videos that look different and six videos with
   * different words in the same type.
   */
  typography?: RenderTypography;
}

/** One role's type, resolved. Mirrors `TypographySystem` in `@halyard/core`. */
export interface RenderTypeRole {
  family: string;
  weight: number;
  tracking: number;
  scale: number;
  case: 'none' | 'upper';
}

export interface RenderTypography {
  id: string;
  display: RenderTypeRole;
  heading: RenderTypeRole;
  body: RenderTypeRole;
  label: RenderTypeRole;
}

/** The register a render falls back to when none was supplied. */
export const EDITORIAL_PRESENTATION: RenderPresentation = {
  mode: 'editorial',
  typeScale: 1,
  fill: 0.62,
  padding: 72,
  fontWeight: 400,
  useHeadingFont: true,
  entranceSeconds: 0.3,
  mediaPush: 1,
  maxWordsPerBeat: 24,
};

/**
 * Motion, restated. §220.
 *
 * The grammar lives in `@halyard/core`'s `creative/motion.ts`, which decides
 * *which* primitive a beat gets. This package draws them. Restated rather than
 * imported for the same reason `RenderPresentation` is: the render bundle is
 * webpacked for the browser and the core barrel pulls `node:crypto` (gotcha
 * 10). `motion.test.ts` on the core side compares the two as text.
 */
export interface BeatMotionSpec {
  entrance: 'none' | 'rise' | 'pop' | 'slide' | 'wipe' | 'cascade';
  camera: 'still' | 'push' | 'pull' | 'pan' | 'parallax';
  transitionOut: 'cut' | 'crossfade' | 'push_through' | 'wipe';
  entranceSeconds: number;
  cameraAmount: number;
  direction: { x: number; y: number };
  emphasisWordIndex?: number;
}

export const STILL_MOTION: BeatMotionSpec = {
  entrance: 'rise',
  camera: 'still',
  transitionOut: 'cut',
  entranceSeconds: 0.3,
  cameraAmount: 1,
  direction: { x: 0, y: 0 },
};

/**
 * How long the incoming beat overlaps the outgoing one. §220.
 *
 * Zero for a cut, which is most of them. Short for everything else: a long
 * crossfade in short-form reads as a mistake, and the overlap is paid for out
 * of the outgoing beat's screen time.
 */
export function transitionFrames(motion: BeatMotionSpec | undefined, fps: number): number {
  if (!motion || motion.transitionOut === 'cut') return 0;
  return Math.round(fps * 0.22);
}

/**
 * The entrance, as a transform.
 *
 * One component rather than five, because the primitives differ only in which
 * properties they drive and sharing the easing is what makes a piece feel
 * composed rather than assembled from separate effects.
 *
 * The easing is a cubic ease-out: fast departure, soft arrival. Linear motion
 * is the single clearest tell of generated video.
 */
export const Enter: React.FC<{
  motion: BeatMotionSpec;
  fps: number;
  children: React.ReactNode;
}> = ({ motion, fps, children }) => {
  const frame = useCurrentFrame();
  const frames = Math.max(1, Math.round(motion.entranceSeconds * fps));

  const linear = interpolate(frame, [0, frames], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  /* ease-out cubic */
  const t = 1 - Math.pow(1 - linear, 3);

  /*
   * `none` and `cascade` both pass straight through. §220.
   *
   * A cascade is drawn *inside* the treatment, because it needs the text to
   * split it into words — `Enter` only has the rendered children. The first
   * version of this had no cascade branch, so it fell through to a plain fade
   * and kinetic typography existed only in the grammar. Found by extracting
   * frames and looking at them, which is the only way that class of bug is
   * ever found.
   */
  if (motion.entrance === 'none' || motion.entrance === 'cascade') return <>{children}</>;

  const style: React.CSSProperties = { opacity: t };

  if (motion.entrance === 'rise') {
    style.transform = `translateY(${(1 - t) * 24}px)`;
  } else if (motion.entrance === 'pop') {
    /* Overshoot and settle. The extra 4% is what makes it read as arrival
       rather than as a fade that happens to scale. */
    const overshoot = 1 + Math.sin(t * Math.PI) * 0.04;
    style.transform = `scale(${(0.94 + t * 0.06) * overshoot})`;
  } else if (motion.entrance === 'slide') {
    const distance = 90 * (1 - t);
    style.transform = `translate(${motion.direction.x * distance}px, ${motion.direction.y * distance}px)`;
  } else if (motion.entrance === 'wipe') {
    /* Uncovered behind a moving edge, rather than faded. */
    style.opacity = 1;
    style.clipPath =
      motion.direction.y !== 0
        ? `inset(${(1 - t) * 100}% 0 0 0)`
        : `inset(0 ${(1 - t) * 100}% 0 0)`;
  }

  return <div style={style}>{children}</div>;
};

/**
 * The camera, as a transform over the whole beat.
 *
 * Separate from the entrance because they run on different clocks: an entrance
 * is a fraction of a second and a camera move spans the beat. Composing them in
 * one element would make a push restart every time the entrance re-rendered.
 */
export const Camera: React.FC<{
  motion: BeatMotionSpec;
  durationInFrames: number;
  children: React.ReactNode;
}> = ({ motion, durationInFrames, children }) => {
  const frame = useCurrentFrame();
  if (motion.camera === 'still') return <>{children}</>;

  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  let transform = '';
  if (motion.camera === 'push') {
    transform = `scale(${1 + (motion.cameraAmount - 1) * t})`;
  } else if (motion.camera === 'pull') {
    transform = `scale(${motion.cameraAmount - (motion.cameraAmount - 1) * t})`;
  } else if (motion.camera === 'pan') {
    /* Small. A pan a viewer notices on a static card is a distraction. */
    const drift = 18 * t;
    transform = `translate(${motion.direction.x * drift}px, ${motion.direction.y * drift}px) scale(1.04)`;
  } else if (motion.camera === 'parallax') {
    /*
     * §230. The foreground half of a two-plane move.
     *
     * `FullBleedImage` travels 26px the other way, so the planes separate by
     * about 40px over the beat — enough to read as depth on a phone and small
     * enough not to look like a slide. On its own this is just a drift; the
     * effect only exists because the background is doing the opposite.
     */
    const forward = 14 * t;
    transform = `translate(${motion.direction.x * forward}px, ${
      (motion.direction.y || -1) * forward
    }px) scale(${1 + (motion.cameraAmount - 1) * t})`;
  }

  return <div style={{ transform, transformOrigin: 'center center' }}>{children}</div>;
};

/**
 * Word-level entrance. §220.
 *
 * Each word arrives on its own beat, and one may be emphasised — the closest
 * thing in the system to how a person would actually cut a line of type. Used
 * only where the grammar asks for it, because a cascade on every beat is a
 * tic rather than a technique.
 */
export const Cascade: React.FC<{
  text: string;
  motion: BeatMotionSpec;
  fps: number;
  style?: React.CSSProperties;
  emphasisColor?: string;
}> = ({ text, motion, fps, style, emphasisColor }) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/).filter(Boolean);
  /* Spread across the entrance, with a floor so a long line does not crawl. */
  const perWord = Math.max(2, Math.round((motion.entranceSeconds * fps) / Math.max(1, words.length)));

  return (
    <div style={{ ...style, display: 'flex', flexWrap: 'wrap', gap: '0 0.28em' }}>
      {words.map((word, i) => {
        const local = interpolate(frame - i * perWord, [0, 8], [0, 1], {
          extrapolateLeft: 'clamp',
          extrapolateRight: 'clamp',
        });
        const eased = 1 - Math.pow(1 - local, 3);
        const emphasised = motion.emphasisWordIndex === i;
        return (
          <span
            key={`${word}-${i}`}
            style={{
              display: 'inline-block',
              opacity: eased,
              transform: `translateY(${(1 - eased) * 18}px)`,
              ...(emphasised && emphasisColor ? { color: emphasisColor } : {}),
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
};

/** 12% safe area top and bottom on 9:16 (v2 F.3). */
export const SAFE_PERCENT = 12;

/** Horizontal gutter for every beat. Shared so the card can measure its own band. */
export const PAGE_PADDING = 72;

/**
 * Where the caption band starts, as a percentage of frame height.
 *
 * Captions sit at `bottom: 16%` and are up to two lines, so they occupy roughly
 * the bottom quarter. Content must end above it: §160's frames showed copy
 * centred in the *whole* canvas, which put a dead third across the top while
 * the words crowded the caption.
 */
export const CAPTION_BAND_TOP_PERCENT = 72;

/** A beat as it reaches the renderer: the plan's decision, already timed. */
export interface RenderableBeat {
  id: string;
  role: string;
  weight: number;
  minSeconds: number;
  /**
   * A ceiling on this beat, for footage. §163.
   *
   * Set by the planner for a beat whose length is a fact rather than a choice.
   * Dropping it here is exactly how a capped demo beat still ran 8.7s over 3.8s
   * of footage: the cap reached the render row and then never reached the
   * timing engine.
   */
  maxSeconds?: number;
  emphasis?: 'quick' | 'normal' | 'hold';
  /** Which opening layout the hook beat is drawn as. §229. */
  opening?: string;
  /** How many leading words a `fragment` opening holds. §229. */
  opening_hold_words?: number;
  /** §203. `label` is a step's own title; `index` is a countdown position. */
  content?: {
    /** A real figure from the artifact, for a `numeral` opening. Never invented. */
    numeral?: string;
    before?: string;
    after?: string;
    reason?: string;
    text?: string;
    label?: string;
    index?: number;
  };
  /**
   * Captured product footage for this beat. §163.
   *
   * A filename inside the render package's public directory, already cut to the
   * spans worth watching. Generic: any product whose adapter produces a capture
   * can set it, and a beat without one renders exactly as before.
   */
  /**
   * How this beat moves. §220.
   *
   * Decided by the grammar in core and carried on the beat, so the renderer
   * draws a decision rather than making one — the same arrangement the timing
   * engine already has with weights. Absent means the still default, which is
   * how every render queued before motion existed still draws.
   */
  motion?: BeatMotionSpec;
  media?: { file: string; label?: string };
  /**
   * A still the product supplied, drawn full-bleed behind the beat. §211.
   *
   * Distinct from `media`, which is captured footage of the product being
   * used. An image is the product's own picture of the thing — a finished
   * dish, an exported artboard, a completed session — and it is the difference
   * between a frame someone stops on and a frame of type on a flat ground.
   *
   * Never generated. See `ArtifactImage` in the connectors contract.
   */
  image?: { url: string; alt: string };
  /**
   * Where in the artifact this beat came from. §169.
   *
   * Carried so a stored render is traceable to its evidence, the same way
   * `claims[].source` is. Deliberately **not drawn**: a viewer has no use for
   * `steps[3].updated_note`, and putting an internal path on a social post
   * would be noise pretending to be rigour. It is here for the operator
   * surface and for anything auditing a render after the fact.
   */
  sourcePath?: string;
}

export interface BeatViewProps {
  beat: RenderableBeat;
  brand: BrandTokens;
  /** The piece's headline, for treatments that fall back to it. */
  headline: string;
  /**
   * The room this beat actually has, in pixels.
   *
   * §167/§168. A treatment that sizes itself to its band needs to know the
   * band, and three places were deriving it from the safe area and the caption
   * constants independently. Computed once by `PlannedBeats` and threaded, so
   * the stage, the card and the footage cannot disagree — and so a treatment
   * needs no Remotion context to be testable, which is what lets the refusal in
   * `CapturedFootage` be asserted directly.
   */
  band: { width: number; height: number };
  /** §211. How loud this frame should be. Defaults to the editorial register. */
  presentation: RenderPresentation;
}

export type BeatTreatment = React.FC<BeatViewProps>;

/** Role → how to draw it. A creative type supplies one of these. */
export type TreatmentSet = Record<string, BeatTreatment>;

/**
 * Type scale by emphasis.
 *
 * §162. Emphasis was carried in the plan and spent entirely on duration, so the
 * hero transformation was merely *longer* — on a muted phone screen that is
 * nearly imperceptible. Scale makes it visible, and it is derived from the same
 * value rather than being a second knob someone can set inconsistently.
 */
export function scaleFor(emphasis: RenderableBeat['emphasis']): number {
  return emphasis === 'hold' ? 1.18 : emphasis === 'quick' ? 0.92 : 1;
}

/**
 * The content area: below the top safe line, above the caption band.
 *
 * Anchored to the bottom of that box rather than centred in it, so the copy sits
 * just above the captions and reads as one block. Centring inside the full frame
 * is what produced the dead top third.
 */
/**
 * Where a beat sits inside its band, by role.
 *
 * The opening carries no preceding context and competes with nothing, so it is
 * centred and commands the frame — bottom-anchoring it left more than half the
 * canvas empty above a title that is the only thing a scrolling viewer reads.
 *
 * A footage beat is centred for a different reason. It is a frame rather than a
 * block of copy: it has its own edges, and bottom-anchoring it left a quarter of
 * the canvas empty above the only thing on screen worth looking at. §163, found
 * by looking at a real render.
 *
 * Every other beat is bottom-anchored, so the copy sits directly above the
 * captions and the eye travels down one block instead of across a gap. This is
 * role-driven rather than per-composition: a future creative type gets the same
 * behaviour for its own opening beat without restating it.
 */
/**
 * Base type sizes for a transformation, before any scaling.
 *
 * Exported so the density calculation and the component cannot disagree about
 * what "base" means — the ratios between them *are* the hierarchy, and they are
 * preserved by every scale applied downstream.
 */
export const CARD_TYPE = {
  before: { size: 44, lineHeight: 1.25 },
  after: { size: 66, lineHeight: 1.12 },
  reason: { size: 32, lineHeight: 1.4 },
  /** Gaps between the three blocks, at base scale. */
  afterGap: 18,
  reasonGap: 22,
} as const;

/**
 * How much of the band a transformation should aim to occupy.
 *
 * Not 1.0, and deliberately: a card pressed against both edges of its band
 * reads as cramped, and the caption needs the eye to arrive at it rather than
 * collide with it. Two-thirds is enough for the transformation to dominate the
 * frame while still looking placed.
 */
export const CARD_TARGET_FILL = 0.62;

/**
 * How emphasis becomes frame presence.
 *
 * The planner decides which change is the hero (§160); this decides what that
 * means in pixels — how much of the band the beat commands. Expressing emphasis
 * as a *target* rather than as a multiplier applied afterwards is what keeps
 * the result bounded: every value here is comfortably under the 0.92 hard
 * ceiling, so a held card is bigger than a normal one and still cannot overrun
 * its band or the captions beneath it.
 */
export const EMPHASIS_FILL: Record<string, number> = {
  hold: 0.74,
  normal: 0.62,
  quick: 0.54,
};

/** Hard bounds on the density scale. Text does not grow until it fills the screen. */
export const CARD_SCALE_MIN = 0.8;
export const CARD_SCALE_MAX = 2.0;

/**
 * Roughly how wide a character is, as a fraction of the font size.
 *
 * An approximation, and it only needs to be one: it feeds a *scale* that is
 * clamped at both ends and then capped again against the real band, so being
 * wrong by a few percent moves the type slightly and can never overflow.
 * Measuring real glyph advances would mean shipping font metrics into a
 * component that renders inside Remotion's browser, for no visible gain.
 */
const AVERAGE_ADVANCE = 0.5;

function blockHeight(text: string, size: number, lineHeight: number, width: number): number {
  const perLine = Math.max(1, Math.floor(width / (size * AVERAGE_ADVANCE)));
  const lines = Math.max(1, Math.ceil(text.length / perLine));
  return lines * size * lineHeight;
}

export interface CardContent {
  before?: string;
  after?: string;
  reason?: string;
}

/**
 * The height a transformation needs at base type sizes.
 *
 * A missing reason contributes nothing — no reserved block, no placeholder.
 * §160 refuses to invent a reason the artifact does not carry, and reserving
 * space for one would be the same fabrication expressed as layout.
 */
export function cardHeightAt(content: CardContent, width: number, scale = 1): number {
  let total = 0;
  if (content.before) {
    total +=
      blockHeight(content.before, CARD_TYPE.before.size * scale, CARD_TYPE.before.lineHeight, width) +
      CARD_TYPE.afterGap * scale;
  }
  if (content.after) {
    total += blockHeight(content.after, CARD_TYPE.after.size * scale, CARD_TYPE.after.lineHeight, width);
  }
  if (content.reason) {
    total +=
      CARD_TYPE.reasonGap * scale +
      blockHeight(content.reason, CARD_TYPE.reason.size * scale, CARD_TYPE.reason.lineHeight, width);
  }
  return total;
}

/**
 * How much to scale a transformation's type for the room it actually has.
 *
 * The problem this solves is not position. The type sizes were fixed constants
 * chosen for a dense card, so a short one — "2 large eggs" becoming "1 flax
 * egg" — drew about 330px of type into a 1152px band and left the rest empty.
 * Moving that block up or down cannot change how much of the frame the
 * transformation commands; only its size can. The hook headline was 96px and
 * the *transformation* was 66px, so the orientation line was typographically
 * louder than the thing the piece exists to show.
 *
 * Density scaling is **separate from emphasis and multiplies with it**. The
 * planner decides which change is the hero (§160); this decides how much room
 * the words in front of it need. Neither recomputes the other's judgement, and
 * a held beat stays visibly bigger than a normal one at the same density.
 *
 * Every ratio inside the card is preserved, so the hierarchy — after, then
 * before, then reason — is exactly as authored at any scale.
 */
export function cardDensityScale(
  content: CardContent,
  band: { width: number; height: number },
  emphasis?: string,
  /**
   * The register's multiplier, applied to the fitted scale at render time. §237.
   *
   * Passed in rather than folded into the band, because height is not linear
   * in scale — bigger type wraps sooner, so a band divided by 1.85 is not the
   * same constraint as type multiplied by 1.85. The first correction did
   * exactly that and still overflowed by 7%.
   */
  typeScale = 1,
): number {
  if (band.height <= 0 || band.width <= 0) return 1;
  if (!content.before && !content.after && !content.reason) return 1;

  /*
   * Searched, not solved in closed form, because height is not linear in scale.
   *
   * Bigger type wraps sooner, so a card at 2× can be more than twice as tall —
   * the first version of this divided a target by the height at scale 1 and
   * overshot badly: a real transformation aimed at 62% of the band and landed
   * at 85%, because three lines had become five. Stepping down from the cap and
   * taking the first scale that genuinely fits accounts for rewrapping without
   * pretending the relationship is proportional.
   *
   * The step is coarse on purpose. Type sizes an eye can tell apart are not
   * 1% apart, and a coarse grid makes the output stable: small content edits do
   * not jitter the layout between renders.
   */
  return fitScale(
    (scale) => cardHeightAt(content, band.width, scale * typeScale),
    band.height,
    emphasis,
  );
}

/**
 * Base type for the evidence note. Subordinate to a transformation by design.
 *
 * §169. The ratio to `CARD_TYPE.after` is the hierarchy *within the piece*: the
 * change is the claim and this explains it, so the explanation is never set
 * larger than the thing it explains at the same density.
 */
export const NOTE_TYPE = {
  label: { size: 28, lineHeight: 1.2 },
  body: { size: 54, lineHeight: 1.22 },
  gap: 18,
} as const;

/**
 * The largest scale at which a block still fits the room it is given.
 *
 * The search is shared; the **measurement is not**. Each treatment measures
 * itself at its own base sizes, because measuring with one base and rendering
 * at another silently misses the target — the evidence note did exactly that
 * on its first render, aiming at 62% of the band and landing at 35%, since it
 * was sized against a transformation's 66px heading and drawn at its own 54px.
 *
 * Stepping down rather than solving in closed form is deliberate: bigger type
 * wraps sooner, so height is not linear in scale. The step is coarse because
 * type sizes an eye can tell apart are not 1% apart, and a coarse grid keeps
 * the output stable across small content edits.
 */
export function fitScale(
  heightAt: (scale: number) => number,
  bandHeight: number,
  emphasis?: string,
): number {
  const target = (EMPHASIS_FILL[emphasis ?? 'normal'] ?? CARD_TARGET_FILL) * bandHeight;
  for (let scale = CARD_SCALE_MAX; scale > CARD_SCALE_MIN; scale -= 0.05) {
    if (heightAt(scale) <= target) return Number(scale.toFixed(2));
  }

  /*
   * Nothing in range fits the target, so the content is genuinely dense. Shrink
   * only as far as the band demands — clipped text is a worse outcome than a
   * full block — and never below the floor unless the band itself forces it.
   */
  const hard = bandHeight * 0.92;
  for (let scale = CARD_SCALE_MIN; scale > 0.4; scale -= 0.05) {
    if (heightAt(scale) <= hard) return Number(scale.toFixed(2));
  }
  return 0.4;
}

/** The height an evidence note needs at a given scale, at its own base sizes. */
export function noteHeightAt(text: string, width: number, scale = 1): number {
  const size = NOTE_TYPE.body.size * scale;
  const perLine = Math.max(1, Math.floor(width / (size * 0.5)));
  const lines = Math.max(1, Math.ceil(text.length / perLine));
  return NOTE_TYPE.label.size * NOTE_TYPE.label.lineHeight + NOTE_TYPE.gap * scale + lines * size * NOTE_TYPE.body.lineHeight;
}

export function anchorFor(
  role: string,
  /** True when a full-bleed image or footage sits behind this beat. §247. */
  overMedia = false,
): 'center' | 'flex-end' {
  /*
   * §247. Over media, the words sit low so the picture keeps the frame.
   * Without media, they centre — because there is no picture to keep.
   *
   * The old rule bottom-anchored everything except a hook or a demo, and the
   * reason given was clearing the caption band. But the *band* already
   * excludes the caption zone: `bandFor` ends content at 72% of the frame
   * height precisely so captions have their own space. Anchoring to the
   * bottom of that band as well pushed a text card into the lowest third and
   * left the top half of the frame empty.
   *
   * A production frame showed it plainly: a label and two lines of type in
   * the bottom 40%, and 55% of a 1080x1920 card holding nothing at all. On a
   * phone that reads as an unfinished slide.
   */
  if (overMedia) return 'flex-end';
  return role === 'cta' ? 'flex-end' : 'center';
}

/**
 * The content band for a frame: inside the safe area, above the captions.
 *
 * One arithmetic, stated once. `BeatStage` lays out against it and the
 * treatments size against it.
 */
export function bandFor(
  frame: { width: number; height: number },
  hasCaptions: boolean,
  /** §211. The register decides the gutter; absent keeps the editorial one. */
  presentation: RenderPresentation = EDITORIAL_PRESENTATION,
): { width: number; height: number } {
  /*
   * §222. The safe areas and the caption band come from the frame, because a
   * YouTube player and a TikTok feed do not obscure the same parts of it. On
   * a 9:16 frame these resolve to the constants above and nothing moves.
   */
  const g = geometryFor(frame);
  const top = Math.round((g.safeTopPercent / 100) * frame.height);
  const bottom = Math.round(
    ((hasCaptions ? 100 - g.captionBandTopPercent : g.safeBottomPercent) / 100) * frame.height,
  );
  /*
   * The column is capped independently of the gutter. Padding alone cannot
   * fix a landscape measure: 1920px less two 72px gutters is still nearly
   * thirty words across.
   */
  const gutters = frame.width - presentation.padding * 2;
  const column = Math.round((g.contentMaxWidthPercent / 100) * frame.width);
  return {
    width: Math.min(gutters, column),
    height: frame.height - top - bottom,
  };
}

export const BeatStage: React.FC<{
  children: React.ReactNode;
  hasCaptions: boolean;
  anchor?: 'center' | 'flex-end';
  presentation?: RenderPresentation;
  /** True when a full-bleed image is drawn behind this stage. §211. */
  transparent?: boolean;
}> = ({
  children,
  hasCaptions,
  anchor = 'flex-end',
  presentation = EDITORIAL_PRESENTATION,
  transparent = false,
}) => {
  /*
   * Pixels computed from the frame height, not percentages.
   *
   * A percentage padding resolves against the containing block's **width**, so
   * `paddingBottom: '28%'` on a 1080×1920 frame reserves 302px rather than the
   * 538px it reads as. The first render through this seam put the caption
   * straight through the reason text because of it. `useVideoConfig` knows the
   * real height, so the band is computed rather than assumed.
   */
  const { height, width } = useVideoConfig();
  /* §222. Same arithmetic as `bandFor`, from the same source, so the stage the
     content is drawn into and the band it was measured against cannot drift. */
  const g = geometryFor({ width, height });
  const top = Math.round((g.safeTopPercent / 100) * height);
  const bottom = Math.round(
    ((hasCaptions ? 100 - g.captionBandTopPercent : g.safeBottomPercent) / 100) * height,
  );
  /*
   * On a wide frame the gutter is whatever is left over once the column is
   * capped, so the content sits in a centred measure rather than running the
   * full width. On 9:16 the column is the full frame and this is the gutter
   * it always was.
   */
  const column = Math.round((g.contentMaxWidthPercent / 100) * width);
  const sidePadding = Math.max(presentation.padding, Math.round((width - column) / 2));

  return (
    <AbsoluteFill
      style={{
        paddingTop: top,
        paddingBottom: bottom,
        paddingLeft: sidePadding,
        paddingRight: sidePadding,
        /* Over a full-bleed image the stage paints nothing; the scrim under the
           text is the legibility mechanism, not a panel behind everything. */
        backgroundColor: transparent ? 'transparent' : undefined,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: anchor,
        // Content that would still overflow its band is clipped rather than
        // allowed to run under the captions.
        overflow: 'hidden',
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

/** The shared entrance. Kept here so every treatment moves the same way. */
export const Rise: React.FC<{ delay?: number; children: React.ReactNode }> = ({
  delay = 0,
  children,
}) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame - delay, [0, 14], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div
      style={{
        opacity: progress,
        transform: `translateY(${interpolate(progress, [0, 1], [24, 0])}px)`,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Lay the plan's beats out in time and draw each through its treatment.
 *
 * `layoutScenes` stays authoritative — this adds no timing of its own. A role
 * with no treatment renders nothing rather than guessing, because a beat drawn
 * by a component that was not written for it is worse than a beat omitted.
 */
/**
 * The beats, as the timing engine's scenes.
 *
 * Its own function because the field-by-field version of this silently dropped
 * `maxSeconds`, and the symptom was a rendered file that came back
 * byte-identical — nothing threw, nothing logged, and the beat simply kept its
 * old length. §163.
 */
export function beatScenes(beats: RenderableBeat[]): Scene[] {
  return beats.map((b) => ({
    id: b.id,
    weight: b.weight,
    minSeconds: b.minSeconds,
    ...(b.maxSeconds === undefined ? {} : { maxSeconds: b.maxSeconds }),
  }));
}

/** §585. One ground per beat of a creative plan. */
export function plannedGrounds(beats: RenderableBeat[], brand: BrandTokens, headline: string): StageGround[] {
  const grounds = stageGrounds(brand);
  return groundsForScenes(beats.map((b) => b.role), headline).map((id) => grounds[id]);
}

export const PlannedBeats: React.FC<{
  beats: RenderableBeat[];
  treatments: TreatmentSet;
  brand: BrandTokens;
  headline: string;
  hasCaptions: boolean;
  /** §211. Absent means the editorial register, which is what every render
   *  queued before presentation modes existed was drawn in. */
  presentation?: RenderPresentation;
  /** §585. A colour per beat. Absent when a photograph runs behind the piece. */
  grounds?: StageGround[] | undefined;
}> = ({ beats, treatments, brand, headline, hasCaptions, presentation, grounds }) => {
  const { durationInFrames, fps, width, height } = useVideoConfig();
  /*
   * §222. The register decides how loud the type is; the frame decides how
   * big that has to be to read. Composed once here rather than at each of the
   * ten places a treatment reaches for `typeScale`, so a new treatment gets
   * the correction without knowing the correction exists.
   */
  const geometry = geometryFor({ width, height });
  const base = presentation ?? EDITORIAL_PRESENTATION;
  const spec: RenderPresentation =
    geometry.typeScale === 1
      ? base
      : { ...base, typeScale: base.typeScale * geometry.typeScale };
  const scenes = layoutScenes(beatScenes(beats), durationInFrames, fps);

  return (
    <>
      {scenes.map((scene, index) => {
        const beat = beats[index]!;
        const Treatment = treatments[beat.role];
        if (!Treatment) return null;
        /* A beat with its own picture has its ground already. */
        const ground = beat.image ? undefined : grounds?.[index];
        return (
          /*
           * §220. A transition is an overlap, not an effect layer.
           *
           * A beat whose grammar asks for a crossfade or a push-through starts
           * slightly early and is drawn over its predecessor. `Sequence` has no
           * concept of a transition, so the overlap *is* the transition — which
           * keeps the timing engine authoritative and means a transition can
           * never desynchronise from the beat it belongs to.
           */
          <Sequence
            key={scene.id}
            from={Math.max(0, scene.startFrame - transitionFrames(beats[index - 1]?.motion, fps))}
            durationInFrames={
              scene.durationFrames + transitionFrames(beats[index - 1]?.motion, fps)
            }
          >
            {ground ? (
              <BeatGround ground={ground} fadeFrames={transitionFrames(beats[index - 1]?.motion, fps)} />
            ) : null}
            {/* §211. The product's own picture, full-bleed and moving, behind
                whatever the role draws on top of it. */}
            {beat.image ? (
              <FullBleedImage
                url={beat.image.url}
                push={spec.mediaPush}
                durationInFrames={scene.durationFrames}
                /* §230. So a parallax beat can move the plane behind the words
                   against the words themselves. */
                motion={beat.motion ?? STILL_MOTION}
              />
            ) : null}
            <BeatStage
              hasCaptions={hasCaptions}
              /* §222. Landscape centres; every other frame keeps the role's
                 own anchor. */
              anchor={geometry.anchorOverride ?? anchorFor(beat.role, Boolean(beat.image || beat.media))}
              presentation={spec}
              /* A full-bleed image is drawn behind the stage, so the stage
                 itself must not paint a ground over it. */
              transparent={Boolean(beat.image)}
            >
              {/*
                §220. Camera outside, entrance inside.
                Two clocks: the camera spans the beat, the entrance is a
                fraction of a second. Nested the other way, a push would
                restart whenever the entrance re-rendered.
              */}
              <Camera
                motion={beat.motion ?? STILL_MOTION}
                durationInFrames={scene.durationFrames}
              >
                <Enter motion={beat.motion ?? STILL_MOTION} fps={fps}>
                  <Treatment
                    beat={beat}
                    brand={ground ? brandOnGround(brand, ground) : brand}
                    headline={headline}
                    band={bandFor({ width, height }, hasCaptions, spec)}
                    presentation={spec}
                  />
                </Enter>
              </Camera>
            </BeatStage>
          </Sequence>
        );
      })}
    </>
  );
};

/** The beat's colour, coming up across the overlap a transition already has. §220. */
const BeatGround: React.FC<{ ground: StageGround; fadeFrames: number }> = ({ ground, fadeFrames }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill
      style={{ backgroundColor: ground.bg, opacity: fadeFrames > 0 ? Math.min(1, (frame + 1) / fadeFrames) : 1 }}
    />
  );
};

// ── before_after treatments ────────────────────────────────────────────────

/**
 * The opening. One line of value, at the top of the type scale.
 *
 * Large because it is the only thing a scrolling viewer reads before deciding,
 * and short because the plan gives it the least time of any beat.
 */
/**
 * The opening. §229.
 *
 * ## Why this branches instead of being one layout
 *
 * Rendered side by side, all six typography systems still opened identically:
 * a small uppercase kicker, then the headline, both flush left at the same
 * height. Type and motion vary *inside* a layout; the layout is what makes an
 * account look like one show, and nothing was choosing it.
 *
 * The composition is decided in `@halyard/core` — `chooseOpening` knows what
 * the artifact actually contains, and a layout that needs a real figure is
 * simply unavailable without one rather than inventing a number to unlock
 * itself. This draws the decision.
 */
/**
 * A line whose opening fragment is held, then completed in place. §229.
 *
 * One block with two spans rather than two blocks: the words have to wrap as
 * a single paragraph, or the hold point forces a line break wherever it
 * happens to fall and the reveal reads as a mistake.
 */
const FragmentLine: React.FC<{
  text: string;
  hold: number;
  style: React.CSSProperties;
  revealFrame: number;
}> = ({ text, hold, style, revealFrame }) => {
  const frame = useCurrentFrame();
  const words = text.split(/\s+/);
  const held = words.slice(0, hold).join(' ');
  const rest = words.slice(hold).join(' ');
  const opacity = interpolate(frame, [revealFrame, revealFrame + 10], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  return (
    <div style={style}>
      <span>{held}</span>
      {rest ? <span style={{ opacity }}> {rest}</span> : null}
    </div>
  );
};

const HookTitle: BeatTreatment = ({ beat, brand, headline, presentation }) => {
  const overImage = Boolean(beat.image);
  const t = presentation.typeScale;
  const { fps } = useVideoConfig();
  const text = beat.content?.text ?? headline;
  /* Absent means the layout every render used before openings were a choice. */
  const composition = beat.opening ?? (presentation.mode === 'editorial' ? 'kicker_headline' : 'statement');

  const display: React.CSSProperties = {
    fontSize: 96 * t,
    lineHeight: presentation.mode === 'punch' ? 1.0 : 1.03,
    letterSpacing: presentation.mode === 'punch' ? '-0.02em' : undefined,
    ...inkFor(brand, presentation, overImage, 'ink', 'display'),
  };

  const line = (style: React.CSSProperties = {}, override?: string): React.ReactNode => {
    const shown = override ?? text;
    /* §220. The one line the whole piece depends on, word by word. */
    if (beat.motion?.entrance === 'cascade') {
      return (
        <Cascade
          text={shown}
          motion={beat.motion}
          fps={fps}
          style={{ ...display, ...style }}
          emphasisColor={overImage ? undefined : brand.primary}
        />
      );
    }
    return <div style={{ ...display, ...style }}>{shown}</div>;
  };

  const kicker = (label: string): React.ReactNode => (
    <div
      style={{
        fontSize: 30 * t,
        letterSpacing: 3,
        textTransform: 'uppercase',
        ...inkFor(brand, presentation, overImage, 'primary', 'label'),
      }}
    >
      {label}
    </div>
  );

  switch (composition) {
    case 'kicker_headline':
      /*
       * The original. Right for an editorial register and wrong in a feed,
       * where it spends the top of the most valuable frame on a label nobody
       * scrolled for — which is why it is now one option rather than the only
       * one. §211 measured this as the brightest element in the opening.
       */
      return (
        <Rise>
          {kicker(beat.content?.label ?? 'One adaptation')}
          {line({ marginTop: 22 })}
        </Rise>
      );

    case 'question':
      /*
       * A question opens a loop, and the loop is the reason to keep watching.
       * The mark is set apart and oversized so the shape of the sentence reads
       * before the words do.
       *
       * The line is stripped of its own '?' first. The first render printed
       * both — the sentence's and the display one — which reads as a bug
       * because it is one.
       */
      return (
        <Rise>
          {line({ fontSize: 104 * t }, text.replace(/\s*\?+\s*$/, ''))}
          <div
            style={{
              fontSize: 132 * t,
              lineHeight: 0.8,
              marginTop: 8,
              ...inkFor(brand, presentation, overImage, 'primary', 'display'),
            }}
          >
            ?
          </div>
        </Rise>
      );

    case 'numeral':
      /*
       * A figure the artifact actually contains. `chooseOpening` refuses this
       * composition when there is none rather than inventing one, because a
       * number on a frame is a claim.
       */
      return (
        <Rise>
          <div
            style={{
              fontSize: 260 * t,
              lineHeight: 0.82,
              ...inkFor(brand, presentation, overImage, 'primary', 'display'),
            }}
          >
            {beat.content?.numeral}
          </div>
          {line({ fontSize: 72 * t, marginTop: 18 })}
        </Rise>
      );

    case 'fragment':
      /*
       * Hold the first words, then complete the line.
       *
       * Inline spans in one block, not two stacked blocks. The first version
       * rendered the held part and the remainder as separate divs, which
       * forced a line break at the hold point wherever it fell — so the reveal
       * read as an arbitrary break rather than as a sentence completing. As
       * one paragraph the words wrap naturally and only the opacity changes.
       *
       * The hold point itself is chosen upstream, where a break after "the"
       * is refused: a fragment has to mean something on its own.
       */
      return (
        <Rise>
          <FragmentLine
            text={text}
            hold={beat.opening_hold_words ?? 3}
            style={display}
            revealFrame={Math.round(fps * 0.55)}
          />
        </Rise>
      );

    case 'cold_open':
      /*
       * Open on the problem rather than on a headline about the problem. The
       * before-state stated flatly, so the change lands on the cut into the
       * next beat instead of being announced.
       */
      return (
        <Rise>
          {kicker('Before')}
          <div style={{ ...display, marginTop: 18 }}>{beat.content?.before ?? text}</div>
        </Rise>
      );

    case 'over_media':
      /*
       * The picture is the hook; the words label it. No kicker, and the line
       * sits at the bottom of the band so the image keeps the frame.
       */
      return (
        <Rise>
          {line({ fontSize: 84 * t })}
        </Rise>
      );

    case 'statement':
    default:
      /* The line, alone. Distinguished from `kicker_headline` precisely by the
         absence of the label above it. */
      return <Rise>{line()}</Rise>;
  }
};

/**
 * One transformation: what it was, what it became, and why.
 *
 * The before is struck through as the after arrives, so the change is something
 * the viewer *watches* rather than infers from two stacked lines. Scale follows
 * the beat's emphasis, so the hero change is visibly the hero.
 */
const TransformationCard: BeatTreatment = ({ beat, brand, band, presentation }) => {
  const overImage = Boolean(beat.image);
  const t = presentation.typeScale;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  /*
   * One scale, from two inputs that stay separate: the planner's emphasis says
   * how much of the frame this beat should command, and the content's density
   * says what type size reaches that. Multiplying an emphasis factor on top of
   * a fitted scale would have pushed a held card past the band it was just
   * fitted to.
   */
  /*
   * §237. Measured against the band the type will actually occupy.
   *
   * The fitted scale is multiplied by `presentation.typeScale` at render time,
   * so a band measured at base size is 1.85x too generous in the punch
   * register. Shrinking the band by `t` before fitting is equivalent to
   * measuring at the real size, and keeps `cardDensityScale` unaware of the
   * register — which is right, because it is arithmetic about text and boxes.
   */
  const scale = cardDensityScale(
    { before: beat.content?.before, after: beat.content?.after, reason: beat.content?.reason },
    band,
    beat.emphasis,
    /* §237. The register's multiplier, so the fit is against the size that is
       actually drawn rather than the base size. */
    t,
  );
  const strike = interpolate(frame, [10, 10 + fps * 0.45], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const before = beat.content?.before;
  const after = beat.content?.after;
  const reason = beat.content?.reason;

  return (
    <Rise>
      {before ? (
        /*
         * The strike is drawn by revealing a struck copy of the text over the
         * plain one, left to right.
         *
         * It used to be a single absolutely-positioned rule at `top: 50%` of the
         * block, which is only a strikethrough when the before is one line. At
         * two lines it sits *between* them and reads as an underline of the
         * first — a defect that was easy to miss at 44px and obvious once
         * density scaling took the type past 80px. Stacking a `line-through`
         * copy and clipping it horizontally strikes every line correctly and
         * keeps the left-to-right draw, which is what makes the change
         * something the viewer watches rather than infers (§162).
         */
        <div style={{ position: 'relative', alignSelf: 'flex-start', marginBottom: 18 * scale }}>
          <div style={{ fontSize: 44 * scale * t, lineHeight: 1.25, ...inkFor(brand, presentation, overImage, 'muted', 'body') }}>{before}</div>
          <div
            aria-hidden
            style={{
              position: 'absolute',
              inset: 0,
              fontSize: 44 * scale * t,
              lineHeight: 1.25,
              ...inkFor(brand, presentation, overImage, 'muted', 'body'),
              textDecoration: 'line-through',
              textDecorationThickness: Math.max(2, Math.round(3 * scale)),
              // `inset()` trims from each edge; trimming the right by the
              // remaining fraction reveals the struck copy as the after lands.
              clipPath: `inset(0 ${(1 - strike) * 100}% 0 0)`,
            }}
          >
            {before}
          </div>
        </div>
      ) : null}

      {after ? (
        <div
          style={{
            fontSize: 66 * scale * t,
            lineHeight: 1.12,
            ...inkFor(brand, presentation, overImage, 'ink', 'heading'),
          }}
        >
          {after}
        </div>
      ) : null}

      {/* Omitted rather than invented when the artifact carries no reason. */}
      {reason ? (
        <div
          style={{
            marginTop: 22 * scale,
            paddingLeft: 20 * scale,
            borderLeft: `${Math.max(2, Math.round(3 * scale))}px solid ${brand.primary}`,
            fontSize: 32 * scale * t,
            lineHeight: 1.4,
            ...inkFor(brand, presentation, overImage, 'muted', 'body'),
          }}
        >
          {reason}
        </div>
      ) : null}
    </Rise>
  );
};

/**
 * Evidence, drawn as evidence.
 *
 * Quieter than a transformation on purpose: it is the reason the change holds,
 * not the change itself, and giving it equal weight flattens the hierarchy.
 */
/**
 * The evidence behind the change: what the artifact actually said, and nothing
 * else.
 *
 * §169. This had the defect §167 fixed for transformations, in a different
 * treatment: fixed type sizes, so a three-line explanation used 21% of its band
 * while the cards beside it used 56–60%. It reads as the thinnest moment in the
 * piece for no reason other than that nobody had scaled it.
 *
 * It reuses `cardDensityScale` rather than growing a second rule — the note is
 * a single dominant text block, so it measures as one and the search finds the
 * scale that reaches the emphasis's target fill. Its own base sizes stay
 * subordinate to a transformation's.
 *
 * **Provenance is carried, not drawn.** The beat knows its `sourcePath`; a
 * viewer has no use for `steps[3].updated_note`, and printing an internal path
 * on a social post would be noise imitating rigour. It travels in the render
 * row for the operator surface and for anything auditing the render later.
 *
 * **Quoted evidence is deliberately not special-cased here.** The proof gate
 * verifies testimonials against stored rows with recorded consent, but the
 * planner never builds a proof beat from one — the only producer is a change's
 * own `reason`. Styling a quotation that nothing can currently emit would be
 * architecture for a content shape that does not exist.
 */
const EvidenceNote: BeatTreatment = ({ beat, brand, band, presentation }) => {
  const overImage = Boolean(beat.image);
  const t = presentation.typeScale;
  const text = beat.content?.text;
  /*
   * No evidence is no beat. The planner only emits this beat when the change
   * explains itself (§160), so reaching here empty means something upstream
   * changed — and a lone "WHY" over blank ground is worse than nothing.
   */
  if (!text || !text.trim()) return null;

  /*
   * §237. Fitted against the size actually rendered, not the base size.
   *
   * `fitScale` searched for a scale whose height fits the band, and then the
   * font size was computed as `size * scale * t` — so in the punch register
   * every fitted block was multiplied by 1.85 *after* being fitted, and
   * overflowed by exactly that factor. The first real production frame showed
   * it: ten words on a step card, clipped at the top and running off the right
   * edge.
   *
   * `noteHeightAt` wraps at the real width for the size it is given, so only
   * the *scale* carries the multiplier — dividing the width as well would
   * count `t` twice and fit for a frame half the size of the real one.
   */
  const scale = fitScale(
    (k) => noteHeightAt(text, band.width, k * t),
    band.height,
    beat.emphasis,
  );

  return (
    <Rise>
      <div
        style={{
          fontSize: NOTE_TYPE.label.size * t,
          letterSpacing: 3,
          textTransform: 'uppercase',
          ...inkFor(brand, presentation, overImage, 'primary', 'label'),
        }}
      >
        Why
      </div>
      <div
        style={{
          fontSize: NOTE_TYPE.body.size * scale * t,
          lineHeight: NOTE_TYPE.body.lineHeight,
          marginTop: NOTE_TYPE.gap * scale,
          ...inkFor(brand, presentation, overImage, 'ink', 'body'),
        }}
      >
        {text}
      </div>
    </Rise>
  );
};

/** A deliberate ending, when the plan supplies one. Never invented. */
const ClosingLine: BeatTreatment = ({ beat, brand, presentation }) =>
  beat.content?.text ? (
    <Rise>
      <div
        style={{
          fontSize: 72 * presentation.typeScale,
          lineHeight: 1.1,
          ...inkFor(brand, presentation, Boolean(beat.image), 'ink', 'display'),
        }}
      >
        {beat.content.text}
      </div>
    </Rise>
  ) : null;

/**
 * Real product footage, framed for 9:16.
 *
 * §163. The band sits above the captions and below the beat's own label, so the
 * product occupies the space that text was leaving empty. Nothing is drawn over
 * the footage and nothing is generated: every frame is a frame that was
 * recorded, cut to the spans where the product was actually doing something.
 *
 * The footage is silent by construction — the narration is the voiceover, and a
 * browser recording has nothing worth hearing.
 */
const CapturedFootage: BeatTreatment = ({ beat, brand, band, presentation }) => {
  const media = beat.media;
  // No footage is no beat. Substituting a still or a graphic here would be
  // inventing product state, which is the one thing this must never do.
  if (!media) return null;

  /*
   * §168. The footage is fitted inside the band, not stretched across it.
   *
   * A recording has a fixed aspect ratio and the band has another, so one of
   * the two dimensions always has slack — there is no arrangement that removes
   * it, which is why this is not the same problem the transformation cards had.
   * What *can* be removed is the silent clipping: `BeatStage` sets
   * `overflow: hidden`, so a video taller than its band lost its bottom edge
   * with nothing to say so. A portrait capture of a phone layout is exactly
   * that shape.
   *
   * `maxWidth` and `maxHeight` with automatic sizing fits within both bounds at
   * the video's own aspect ratio — no distortion, no letterbox bars inside the
   * border, and the container shrink-wraps whatever results. The browser reads
   * the intrinsic aspect from the file, so nothing here has to be told the
   * footage's dimensions or kept in sync with them.
   */
  const LABEL_BLOCK = media.label ? 44 : 0;
  const mediaHeight = Math.max(120, band.height - LABEL_BLOCK);
  const mediaWidth = band.width;

  return (
    <Rise>
      {media.label ? (
        <div
          style={{
            fontSize: 28 * presentation.typeScale,
            letterSpacing: 3,
            textTransform: 'uppercase',
            ...inkFor(brand, presentation, false, 'primary', 'label'),
            marginBottom: 16,
          }}
        >
          {media.label}
        </div>
      ) : null}
      <div
        style={{
          borderRadius: 20,
          overflow: 'hidden',
          // A hairline, so the product's own white chrome does not bleed into
          // the brand ground behind it.
          border: `1px solid ${brand.muted}33`,
          /*
           * Shrink-wrapped, so the border traces the footage rather than a box
           * it sits inside. `alignSelf` was the first attempt and did nothing:
           * `Rise` renders a plain block, not a flex parent, so the container
           * filled the width and drew a hairline around 55% of empty ground.
           *
           * Left-aligned rather than centred, so the footage shares an edge with
           * the label above it and the transformation cards that follow — the
           * demo reads as part of the piece rather than an inset.
           */
          width: 'fit-content',
          lineHeight: 0,
        }}
      >
        <OffthreadVideo
          src={staticFile(media.file)}
          muted
          style={{
            display: 'block',
            width: 'auto',
            height: 'auto',
            maxWidth: mediaWidth,
            maxHeight: mediaHeight,
          }}
        />
      </div>
    </Rise>
  );
};

/**
 * How type is drawn, given the register and what is behind it. §211.
 *
 * One place, because the alternative is every component deciding
 * independently whether it is over a photograph — and getting it wrong once
 * means white text on a cream ground, which is invisible rather than merely
 * ugly.
 *
 * Over an image the palette inverts: white, with a shadow rather than a panel.
 * A panel behind the text would undo the reason for going full-bleed.
 */
export function inkFor(
  brand: BrandTokens,
  presentation: RenderPresentation,
  overImage: boolean,
  tone: 'ink' | 'muted' | 'primary' = 'ink',
  /**
   * Which role this text plays. §226.
   *
   * Defaults to `display`, which is what every existing call meant — they were
   * all setting the one big line. Naming the role is what lets a system give a
   * label uppercase tracking and a body copy a different family, rather than
   * every piece of text on the frame being the same face at different sizes.
   */
  role: 'display' | 'heading' | 'body' | 'label' = 'display',
): React.CSSProperties {
  const type = presentation.typography?.[role];
  const base: React.CSSProperties = type
    ? {
        fontFamily: `'${type.family}'`,
        fontWeight: type.weight,
        letterSpacing: `${type.tracking}em`,
        ...(type.case === 'upper' ? { textTransform: 'uppercase' as const } : {}),
      }
    : {
        fontWeight: presentation.fontWeight,
        fontFamily: presentation.useHeadingFont ? brand.headingFont : brand.bodyFont,
      };
  if (!overImage) {
    return {
      ...base,
      color: tone === 'muted' ? brand.muted : tone === 'primary' ? brand.primary : brand.ink,
    };
  }
  return {
    ...base,
    color: tone === 'muted' ? 'rgba(255,255,255,0.82)' : '#fff',
    /* Two shadows: a tight one for edge definition on busy texture, a wide
     * soft one so the block reads as separate from the picture. */
    textShadow: '0 2px 6px rgba(0,0,0,0.55), 0 10px 40px rgba(0,0,0,0.45)',
  };
}

/**
 * The product's own picture, full-bleed and always moving. §211.
 *
 * Two things are happening, and both are corrections to something measured in
 * the rendered files.
 *
 * **Full-bleed.** The one appetising asset in a whole 24-second render was a
 * photograph inside a screenshot inside a card, occupying about 15% of one
 * frame. A picture worth having is worth the whole frame; the type goes on top
 * of it.
 *
 * **A push.** A still image is a static frame however good the photograph, and
 * a static frame is exactly what the retention rules penalise — the measured
 * opening moved 0.0157 in tonal range across two seconds. A slow scale over the
 * beat's own duration keeps the picture alive without becoming a zoom effect
 * anybody notices.
 *
 * The scrim is a gradient rather than a flat panel: it is dark where the text
 * sits and absent where the picture is, so legibility costs the image nothing
 * it does not have to.
 */
const FullBleedImage: React.FC<{
  url: string;
  push: number;
  durationInFrames: number;
  /**
   * The beat's motion, so the background can move against the foreground. §230.
   *
   * `parallax` was in the vocabulary since §220 and was implemented as a
   * translate-plus-scale on the *whole* subtree — which is a push with a
   * drift, not parallax. Parallax is two planes moving at different rates,
   * and it needs the background to know what the foreground is doing.
   */
  motion?: BeatMotionSpec;
}> = ({ url, push, durationInFrames, motion }) => {
  const frame = useCurrentFrame();
  const t = interpolate(frame, [0, Math.max(1, durationInFrames)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  const parallax = motion?.camera === 'parallax';
  /*
   * The background travels further than the foreground and in the opposite
   * direction. Opposite rather than merely slower because a 1080-wide frame
   * gives very little room: at the amplitudes that stay tasteful, same-
   * direction motion at different rates is indistinguishable from a single
   * drift, and the depth cue is lost. Counter-motion reads at 20px.
   *
   * The extra scale is what keeps the edges covered — an image translated
   * 24px inside its own frame would otherwise show a strip of ground.
   */
  const drift = parallax ? -26 * t : 0;
  const scale = parallax
    ? 1.1 + (push - 1) * t
    : interpolate(frame, [0, Math.max(1, durationInFrames)], [1, push], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp',
      });

  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ overflow: 'hidden' }}>
        <Img
          src={url}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `translate(${(motion?.direction.x ?? 0) * drift}px, ${
              (motion?.direction.y ?? 1) * drift
            }px) scale(${scale})`,
            /* Scaling about the centre, so the push does not drift the subject
               out of frame on a tight crop. */
            transformOrigin: 'center center',
          }}
        />
      </AbsoluteFill>
      <AbsoluteFill
        style={{
          background:
            'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0) 32%, ' +
            'rgba(0,0,0,0.15) 55%, rgba(0,0,0,0.78) 100%)',
        }}
      />
    </AbsoluteFill>
  );
};

/**
 * One step of a sequence. §203.
 *
 * Where a transformation card contrasts two states, this one is ordinal: it
 * carries its own title above the instruction, so a viewer following a how-to
 * knows where they are without counting. The label is the step's real title
 * from the artifact, never a generated "Step 1" — a number the planner did not
 * find is a number nobody can check.
 */
const StepCard: BeatTreatment = ({ beat, brand, band, presentation }) => {
  const overImage = Boolean(beat.image);
  const t = presentation.typeScale;
  const text = beat.content?.text;
  if (!text || !text.trim()) return null;
  const label = beat.content?.label;
  /*
   * §237. Fitted against the size actually rendered, not the base size.
   *
   * `fitScale` searched for a scale whose height fits the band, and then the
   * font size was computed as `size * scale * t` — so in the punch register
   * every fitted block was multiplied by 1.85 *after* being fitted, and
   * overflowed by exactly that factor. The first real production frame showed
   * it: ten words on a step card, clipped at the top and running off the right
   * edge.
   *
   * `noteHeightAt` wraps at the real width for the size it is given, so only
   * the *scale* carries the multiplier — dividing the width as well would
   * count `t` twice and fit for a frame half the size of the real one.
   */
  const scale = fitScale(
    (k) => noteHeightAt(text, band.width, k * t),
    band.height,
    beat.emphasis,
  );

  return (
    <Rise>
      {label ? (
        <div
          style={{
            fontSize: NOTE_TYPE.label.size * t,
            letterSpacing: 3,
            textTransform: 'uppercase',
            ...inkFor(brand, presentation, overImage, 'primary', 'label'),
          }}
        >
          {label}
        </div>
      ) : null}
      <div
        style={{
          fontSize: NOTE_TYPE.body.size * scale * t,
          lineHeight: NOTE_TYPE.body.lineHeight,
          marginTop: label ? NOTE_TYPE.gap * scale : 0,
          ...inkFor(brand, presentation, overImage, 'ink', 'body'),
        }}
      >
        {text}
      </div>
    </Rise>
  );
};

/**
 * A numbered item in a countdown. §203.
 *
 * The number is drawn large and in the brand's primary, because in a listicle
 * the position *is* the structure — it is how a viewer knows the piece is going
 * somewhere. It comes from `content.index`, which the planner assigns when it
 * orders the list; nothing here counts.
 */
const CountItem: BeatTreatment = ({ beat, brand, band, presentation }) => {
  const overImage = Boolean(beat.image);
  const t = presentation.typeScale;
  const text = beat.content?.text;
  if (!text || !text.trim()) return null;
  const index = beat.content?.index;
  /*
   * §237. Fitted against the size actually rendered, not the base size.
   *
   * `fitScale` searched for a scale whose height fits the band, and then the
   * font size was computed as `size * scale * t` — so in the punch register
   * every fitted block was multiplied by 1.85 *after* being fitted, and
   * overflowed by exactly that factor. The first real production frame showed
   * it: ten words on a step card, clipped at the top and running off the right
   * edge.
   *
   * `noteHeightAt` wraps at the real width for the size it is given, so only
   * the *scale* carries the multiplier — dividing the width as well would
   * count `t` twice and fit for a frame half the size of the real one.
   */
  const scale = fitScale(
    (k) => noteHeightAt(text, band.width, k * t),
    band.height,
    beat.emphasis,
  );

  return (
    <Rise>
      {index !== undefined ? (
        <div
          style={{
            fontSize: 96 * scaleFor(beat.emphasis) * t,
            lineHeight: 1,
            ...inkFor(brand, presentation, overImage, 'primary', 'heading'),
          }}
        >
          {index}
        </div>
      ) : null}
      <div
        style={{
          fontSize: NOTE_TYPE.body.size * scale * t,
          lineHeight: NOTE_TYPE.body.lineHeight,
          marginTop: NOTE_TYPE.gap * scale,
          ...inkFor(brand, presentation, overImage, 'ink', 'body'),
        }}
      >
        {text}
      </div>
    </Rise>
  );
};

/**
 * The belief, in a myth/fact reversal. §203.
 *
 * Set in the muted ink rather than the primary, so the correction that follows
 * reads as the brighter of the two. The contrast is the treatment: two beats
 * drawn identically would be two statements rather than a reversal.
 */
const MythCard: BeatTreatment = ({ beat, brand, band, presentation }) => {
  const overImage = Boolean(beat.image);
  const t = presentation.typeScale;
  const text = beat.content?.text;
  if (!text || !text.trim()) return null;
  /*
   * §237. Fitted against the size actually rendered, not the base size.
   *
   * `fitScale` searched for a scale whose height fits the band, and then the
   * font size was computed as `size * scale * t` — so in the punch register
   * every fitted block was multiplied by 1.85 *after* being fitted, and
   * overflowed by exactly that factor. The first real production frame showed
   * it: ten words on a step card, clipped at the top and running off the right
   * edge.
   *
   * `noteHeightAt` wraps at the real width for the size it is given, so only
   * the *scale* carries the multiplier — dividing the width as well would
   * count `t` twice and fit for a frame half the size of the real one.
   */
  const scale = fitScale(
    (k) => noteHeightAt(text, band.width, k * t),
    band.height,
    beat.emphasis,
  );

  return (
    <Rise>
      <div
        style={{
          fontSize: NOTE_TYPE.label.size * t,
          letterSpacing: 3,
          textTransform: 'uppercase',
          ...inkFor(brand, presentation, overImage, 'muted', 'label'),
        }}
      >
        Commonly believed
      </div>
      <div
        style={{
          fontSize: NOTE_TYPE.body.size * scale * t,
          lineHeight: NOTE_TYPE.body.lineHeight,
          marginTop: NOTE_TYPE.gap * scale,
          ...inkFor(brand, presentation, overImage, 'muted', 'body'),
        }}
      >
        {text}
      </div>
    </Rise>
  );
};

/**
 * The result a piece lands on. §203.
 *
 * Deliberately the largest type in any treatment: a montage and a feature demo
 * both exist for this frame, and everything before it is momentum toward it.
 */
const ResultCard: BeatTreatment = ({ beat, brand, presentation }) =>
  beat.content?.text ? (
    <Rise>
      <div
        style={{
          fontSize: 84 * scaleFor(beat.emphasis) * presentation.typeScale,
          lineHeight: 1.08,
          letterSpacing: presentation.mode === 'punch' ? '-0.02em' : undefined,
          ...inkFor(brand, presentation, Boolean(beat.image), 'ink', 'display'),
        }}
      >
        {beat.content.text}
      </div>
    </Rise>
  ) : null;

/**
 * `before` and `after` map to the same card as `change`.
 *
 * A creative type that splits a transformation across two beats is describing
 * the same thing in two halves, and the card already renders whichever halves
 * it is given.
 */
export const BEFORE_AFTER_TREATMENTS: TreatmentSet = {
  hook: HookTitle,
  /*
   * A beat carrying footage is drawn as footage whatever its role, because the
   * product doing the thing is a better telling than a description of it.
   */
  demo: CapturedFootage,
  before: TransformationCard,
  change: TransformationCard,
  after: TransformationCard,
  proof: EvidenceNote,
  cta: ClosingLine,
  /*
   * §203. One set covering every role, rather than a set per creative type.
   *
   * A role means the same thing whichever treatment emitted it — a `step` is a
   * step in a how-to and in anything else that sequences — so a second map
   * would be a second place for the same answer to drift. `PlannedBeats` skips
   * a role it cannot draw *while the scene keeps its slice of the timeline*,
   * so an unmapped role is not a missing beat, it is blank frames that still
   * cost seconds. `EVERY_BEAT_ROLE` and its test make that unmissable.
   */
  step: StepCard,
  item: CountItem,
  myth: MythCard,
  fact: TransformationCard,
  result: ResultCard,
};

/**
 * Every role a planner can emit. §203.
 *
 * Kept beside the set it must agree with, and asserted against `BeatRole` in
 * the render tests. The failure this guards against is silent by construction:
 * an unmapped role renders nothing, the timeline still allots it time, and the
 * output is a video with a hole in it that no gate currently reads as a defect.
 */
export const EVERY_BEAT_ROLE = [
  'hook',
  'demo',
  'before',
  'change',
  'after',
  'proof',
  'cta',
  'step',
  'item',
  'myth',
  'fact',
  'result',
] as const;

export type { CaptionCue };
