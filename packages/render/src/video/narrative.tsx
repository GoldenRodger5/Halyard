/**
 * §308. The composition every other short-video format runs through.
 *
 * `quiz` got a composition in §289 and the other four `short_video` formats —
 * `history`, `tips`, `myth_fact`, `origin` — had none, so they rendered as
 * cards and looked like slideshows. Writing a bespoke composition for each is
 * the obvious answer and the wrong one: four compositions is four places for
 * the same timing bug, and it does nothing for the fifth format somebody adds.
 *
 * A narrative format is a **sequence of beats**, and the formats differ in what
 * their beats *mean* rather than in how a beat is drawn. A history is
 * hook → setup → turn → why; an origin is hook → before → change → now. Both
 * are "say a thing, hold it, say the next thing", and the turn is the one that
 * has to land hardest in each. So the composition takes beats with roles, and
 * the format decides which slot becomes which role.
 *
 * ## Variety is structural, not decorative
 *
 * Each beat picks a treatment the way §302 picks a quiz template: what fits,
 * then what has not been used. A five-beat piece therefore cycles through five
 * different compositions rather than showing the same card five times with
 * different words in it — which is exactly what "it looks like a slideshow"
 * means and why every format before this did.
 */
import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Loop,
  OffthreadVideo,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import type { BrandTokens } from '../brand.js';
import { brandTypography, type RenderTypography } from '../typography.js';
import { deviceFor } from './device.js';
import { Fonts } from './fonts.js';
import { framesFor, motionAt } from './motionSystem.js';
import {
  SAFE,
  Scene,
  sceneLayout,
  type BeatMotion,
  type NarrativeOpening,
  type SceneLayout,
} from './narrativeScene.js';
import { quizPalette } from './quizTemplates.js';
import { groundsForScenes, stageGrounds } from './stage.js';

/** What a beat is doing, which is what decides how hard it lands. */
export const BEAT_ROLES = ['hook', 'setup', 'turn', 'detail', 'payoff', 'close'] as const;
export type BeatRole = (typeof BEAT_ROLES)[number];

export interface NarrativeBeat {
  role: BeatRole;
  text: string;
  /**
   * A short label above the line — "Myth", "1728", "Tip 3".
   *
   * Optional, and it changes the whole reading of a beat: "Myth / Oats contain
   * gluten" is a different sentence from "Oats contain gluten" and the label is
   * doing the work.
   */
  kicker?: string | null;
  /** A citation, small, under the line. Only where the format is `sourced`. */
  source?: string | null;
  /** Seconds this beat holds. Derived by the caller from the read. */
  seconds: number;
  /**
   * How much weight this beat carries. §416.
   *
   * `hold` is the beat the piece exists for; `quick` is a hook that must not
   * linger. Read by `creative.no_payoff`, which is an error and failed every
   * format video because nothing here ever set it.
   */
  emphasis?: 'quick' | 'normal' | 'hold';
  /**
   * Which spoken line this beat is a part of. §417.
   *
   * A long line arrives in two visual moments over one continuous piece of
   * audio, and both show the same photograph — the picture holds while the
   * sentence completes, which is what makes the second part read as the thought
   * continuing rather than a new one starting. The worker photographs one image
   * per group rather than one per beat.
   */
  photographGroup?: number;
  /**
   * §407. This beat's own photograph.
   *
   * A single image held for the whole video is the thing short-form punishes
   * hardest: every platform's guidance is a visual reset every 1.5-4 seconds,
   * and "dead time — any moment where nothing new appears on screen" is the
   * fastest way to lose a feed viewer. Nineteen seconds on one still is four
   * text changes over one unchanging picture.
   *
   * Optional: absent, the beat falls back to the piece-level background, which
   * is what every render did before this and is still right for a composition
   * given only one image.
   */
  backgroundDataUri?: string;
  /**
   * §478. A clip under this beat instead of a picture.
   *
   * A filename in the bundle's public directory, served with `staticFile` —
   * the same way the walkthrough carries a capture. Not a data URI: a
   * six-second clip is megabytes, and Remotion decodes a video file far more
   * cheaply than it decodes a base64 string the size of one.
   *
   * When both are set the clip wins, because the still was a fallback that
   * the worker computed before it knew whether footage would land.
   */
  backgroundVideoFile?: string;
  /** Measured brightness where the type sits on *this* beat's picture, 0..1. */
  backgroundLuminance?: number;
  /**
   * A drawn mark on one phrase of this line. §415.
   *
   * Decided by the worker, which knows the product's motif pack, and drawn
   * here — the arrangement §394 settled: a component runs in a browser bundle
   * and cannot read a brand, so it is handed the decision rather than making
   * one.
   *
   * Absent means no mark, which is a real answer: a line whose emphasis word is
   * a stopword, or a piece whose brand has no pen, gets clean type.
   */
  mark?: BeatMark;
  /**
   * §441. What the frame does across this beat, from the screenplay.
   *
   * The Ground moved one way on every beat of every piece ever rendered: a
   * 1.00 to 1.06 push, forever, because nothing told it otherwise. The
   * screenwriter has been writing `move` since §335 — `hold` on a moment that
   * needs reading, `push_in` on a reveal, `cut` when the subject changes — and
   * the field never left the database.
   *
   * Absent means the previous behaviour exactly, which is right for a piece
   * with no screenplay and for the Remotion studio, where there is none.
   */
  move?: SceneMove;
  /**
   * §441. The screenplay asked for a flat ground on this beat.
   *
   * Read by the *worker*, which decides which beats get a photograph, not by
   * this component — by the time props are built the decision has been made.
   * It travels on the beat because that is where the direction landed and
   * because a field carried nowhere is a direction that cannot be honoured.
   *
   * A screenplay that calls for `colour` is usually calling for a breath: a
   * flat card between two photographed beats is a pattern interrupt that costs
   * nothing, and a piece that is photographs end to end has no punctuation.
   */
  wantsFlatGround?: boolean;
  /**
   * §478. The screenplay asked this beat for real motion, and of what. The
   * worker resolves it to `footageAssetId`; the render handler stages that
   * into `backgroundVideoFile`. Three fields because three different processes
   * own the three steps, and each can be read back to see where it stopped.
   */
  wantsFootage?: boolean;
  footageSubject?: string;
  footageAssetId?: string;
  /** The clip's length, so a beat longer than it loops rather than freezing. */
  backgroundVideoSeconds?: number;
  /**
   * §446. What the screenplay asked to be marked on this beat.
   *
   * Read by the *worker*, which resolves a target phrase to a `mark` using the
   * product's motif pack. Empty means the screenplay looked at this beat and
   * decided it earns nothing.
   */
  markTargets?: string[];
  /**
   * Whether a screenplay staged this beat at all.
   *
   * The distinction `markTargets: []` cannot carry on its own: "no marks here"
   * and "nobody decided" produce the same empty array and must produce
   * different renders — the first is a clean line, the second is the
   * mechanical mark that every beat used to get.
   */
  markDirected?: boolean;
  /**
   * §426. The motion director's entrance, camera and transition for this beat.
   *
   * The worker has written this onto every beat since §426 and nothing here
   * read it, so six entrances and four transitions were chosen, recorded and
   * never drawn. §581. `move`, from the screenplay, wins over `camera`: it is a
   * decision about this beat rather than about its format.
   */
  motion?: BeatMotion;
  /** §220. How the first beat is composed. Only ever set on beat 0. */
  opening?: NarrativeOpening;
  /** For a `fragment` opening, how many words come first. */
  holdWords?: number;
}

/**
 * §441. What the frame does across a scene. Mirrors `Move` in `@halyard/core`.
 *
 * Restated rather than imported: gotcha 10, this bundle is webpacked for the
 * browser and the core barrel pulls `node:crypto`. `screenplayMove.test.ts`
 * holds the two lists to each other.
 */
export const SCENE_MOVES = ['hold', 'push_in', 'drift', 'cut', 'settle'] as const;
export type SceneMove = (typeof SCENE_MOVES)[number];

/**
 * How each direction reads as camera movement.
 *
 * `from`/`to` are scale; `drift` also pans, because a drift that only scales is
 * a slow push by another name. `hold` is genuinely still — the point of asking
 * for it is that a viewer reading a long line should not be moving.
 */
export const MOVE_GRAMMAR: Record<SceneMove, { from: number; to: number; panX: number }> = {
  /* Still. A reader needs a stationary frame. */
  hold: { from: 1.02, to: 1.02, panX: 0 },
  /* The reveal. Harder than the old default, because it now means something. */
  push_in: { from: 1, to: 1.09, panX: 0 },
  /* Lateral, barely scaling. Reads as time passing rather than as emphasis. */
  drift: { from: 1.05, to: 1.05, panX: 2.2 },
  /* A new subject. Starts wide and settles fast, so the cut lands. */
  cut: { from: 1.08, to: 1.03, panX: 0 },
  /* Coming to rest. The close. */
  settle: { from: 1.04, to: 1, panX: 0 },
};

/** A mark on a phrase of a line: what to draw, where, and in whose hand. */
export interface BeatMark {
  /** The exact phrase from the line to mark. Matched literally. */
  phrase: string;
  kind: 'underline' | 'circle';
  /** How much the hand shakes, 0..1, from the product's motif pack. */
  wobble: number;
  /** Stroke weight in pixels at 1080 wide. */
  stroke: number;
}

export interface NarrativeProps {
  brand: BrandTokens;
  typography?: RenderTypography;
  beats: NarrativeBeat[];
  /**
   * §394. What recent pieces drew, most recent first.
   *
   * Supplied by the worker from `renders.treatment`. Absent, the beats are
   * chosen against an empty history, which is right in the Remotion studio —
   * there is none there to have.
   */
  before?: NarrativeTreatment[];
  backgroundDataUri?: string;
  /** §301. Measured brightness of the ground where type sits, 0..1. */
  backgroundLuminance?: number;
  audioSrc?: string | null;
  wordmark?: string;
}

export const NARRATIVE_TREATMENTS = ['statement', 'anchored', 'split_rule', 'label_lead', 'quiet'] as const;
export type NarrativeTreatment = (typeof NARRATIVE_TREATMENTS)[number];

/**
 * Which treatments suit which roles.
 *
 * A hook has to be the loudest thing in the piece and a close has to be the
 * quietest — a close set at hook weight reads as the piece starting again. So
 * this is a fit rule, not a preference: variety picks *within* it.
 */
const FITS: Record<BeatRole, NarrativeTreatment[]> = {
  hook: ['statement', 'label_lead'],
  setup: ['anchored', 'split_rule', 'label_lead'],
  turn: ['statement', 'split_rule'],
  detail: ['anchored', 'label_lead', 'split_rule'],
  payoff: ['statement', 'split_rule'],
  close: ['quiet', 'anchored'],
};

/**
 * A treatment per beat, chosen once for the piece.
 *
 * Fit, then recency — §302 and §293's order, and for the same reason. Exported
 * so a test can assert the run varies rather than trusting that it does.
 *
 * ## §394. The history has to come from outside
 *
 * This started its recency list empty on every call, so it varied *within* a
 * piece and repeated *across* pieces: two histories briefed the same way opened
 * on the same treatment, every time. Nine of eleven formats render through this
 * composition, so that was most of the account looking alike.
 *
 * `before` is what recent pieces drew, most recent first. The worker reads it
 * from `renders.treatment` and passes it in; a component cannot, because it
 * runs in a browser bundle with no database (§-gotcha-10).
 */
export function treatmentsForBeats(
  roles: BeatRole[],
  before: NarrativeTreatment[] = [],
): NarrativeTreatment[] {
  const recent: NarrativeTreatment[] = [...before];
  return roles.map((role) => {
    const fits = FITS[role];
    const chosen =
      fits
        .map((t) => ({ t, staleness: recent.indexOf(t) === -1 ? Infinity : recent.indexOf(t) }))
        .sort((a, b) => b.staleness - a.staleness)[0]!.t;
    recent.unshift(chosen);
    return chosen;
  });
}

/**
 * §407. One beat's photograph, pushed slowly for the length of the beat.
 *
 * Two things move here and both are deliberate. The **picture changes between
 * beats**, which is the visual reset every short-form platform's guidance asks
 * for and which a single held still cannot give. And it **drifts within the
 * beat**, so a long beat is never a frozen frame — the slow scale is the
 * difference between a photograph and a slide.
 *
 * The scrim is computed per picture rather than once for the video, because the
 * whole point of §402 is that consecutive photographs are lit differently: a
 * hard-sun macro and a soft-window wide need different amounts of help before
 * type is legible on them.
 */
/** The scrim, as stops, dense where the type sits and light everywhere else. */
export function scrimStops(
  anchor: 'top' | 'center' | 'bottom',
  luminance: number,
): Array<[number, number]> {
  /*
   * How much help white type needs is a property of the picture. A dark
   * photograph already provides the contrast and a heavy scrim only destroys
   * it — the previous floor of 0.6 put a 60% black wash over an underexposed
   * crumb shot and turned a good photograph into a grey rectangle.
   */
  const peak = Math.min(0.82, Math.max(0.28, 0.2 + luminance * 0.75));
  /* A little weight at the foot on every picture: the wordmark lives there. */
  const foot = Math.min(peak, 0.34);
  if (anchor === 'top') {
    return [[0, peak], [38, peak * 0.4], [72, peak * 0.16], [100, foot]];
  }
  if (anchor === 'center') {
    return [[0, peak * 0.42], [30, peak * 0.86], [70, peak * 0.86], [100, foot]];
  }
  return [[0, peak * 0.18], [38, peak * 0.5], [58, peak * 0.95], [100, peak]];
}

/** The camera for a picture: the screenplay's move, else the motion director's, else a push. */
export function cameraFor(
  move?: SceneMove,
  motion?: Pick<BeatMotion, 'camera' | 'cameraAmount' | 'direction'>,
): { from: number; to: number; panX: number } {
  if (move) return MOVE_GRAMMAR[move];
  switch (motion?.camera) {
    case 'push':
      return { from: 1, to: motion.cameraAmount, panX: 0 };
    case 'pull':
      return { from: motion.cameraAmount, to: 1, panX: 0 };
    case 'pan':
    case 'parallax':
      return { ...MOVE_GRAMMAR.drift, panX: (motion.direction.x < 0 ? -1 : 1) * MOVE_GRAMMAR.drift.panX };
    case 'still':
      return MOVE_GRAMMAR.hold;
    default:
      return MOVE_GRAMMAR.push_in;
  }
}

const Ground: React.FC<{
  src: string;
  /** §478. A clip, served from the bundle's public dir. Wins over `src`. */
  videoFile?: string;
  videoSeconds?: number;
  luminance?: number;
  durationInFrames: number;
  /** Where type sits on the picture, or null when none does and it needs no scrim. */
  anchor: 'top' | 'center' | 'bottom' | null;
  /** §441. What the screenplay asked this beat's frame to do. */
  move?: SceneMove;
  /** §426. The motion director's camera, used when the screenplay said nothing. */
  motion?: BeatMotion;
  /** Frames of this picture already shown, when a sentence spans two beats. */
  startedFrames: number;
}> = ({ src, videoFile, videoSeconds, luminance, durationInFrames, anchor, move, motion, startedFrames }) => {
  const { fps } = useVideoConfig();
  const frame = useCurrentFrame() + startedFrames;
  /*
   * §441. The screenplay's `move`, or the push every beat used to get.
   *
   * `push_in` is deliberately the *old* default made slightly stronger rather
   * than kept identical: when every beat pushed, the push carried no meaning
   * and had to be gentle enough not to tire. Now that it marks a reveal, it can
   * be a reveal.
   */
  const grammar = cameraFor(move, motion);
  const span: [number, number] = [0, Math.max(1, durationInFrames)];
  const scale = interpolate(frame, span, [grammar.from, grammar.to], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const panX = interpolate(frame, span, [-grammar.panX, grammar.panX], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const stops = anchor
    ? scrimStops(anchor, luminance ?? 0.5)
        .map(([at, alpha]) => `rgba(0,0,0,${alpha.toFixed(3)}) ${at}%`)
        .join(', ')
    : null;
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      {videoFile ? (
        /*
         * §478. Real motion. The camera grammar still applies on top of it —
         * a `push_in` on footage that is itself moving reads as intent, and a
         * `hold` lets the clip do the moving — so the same transform wraps
         * both. Muted: the bed and the voice own the audio, and a clip's own
         * sound under a narrator is the clearest tell of a stitched video.
         */
        <Loop
          /*
           * A beat longer than its clip would freeze on the last frame. Looping
           * is the lesser tell, and the worker ranks clips long enough not to
           * need it. Unknown length: loop the beat itself, which is a no-op.
           */
          durationInFrames={Math.max(1, Math.round((videoSeconds ?? durationInFrames / fps) * fps))}
          layout="none"
        >
          <OffthreadVideo
            src={staticFile(videoFile)}
            muted
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transform: `scale(${scale}) translateX(${panX.toFixed(3)}%)`,
              transformOrigin: 'center center',
            }}
          />
        </Loop>
      ) : (
        <img
          src={src}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            transform: `scale(${scale}) translateX(${panX.toFixed(3)}%)`,
            transformOrigin: 'center center',
          }}
        />
      )}
      {stops ? <AbsoluteFill style={{ backgroundImage: `linear-gradient(to bottom, ${stops})` }} /> : null}
    </AbsoluteFill>
  );
};

export const Narrative: React.FC<NarrativeProps> = ({
  brand,
  typography,
  beats,
  before,
  backgroundDataUri,
  backgroundLuminance,
  audioSrc,
  wordmark,
}) => {
  const { fps, width, height } = useVideoConfig();
  /*
   * §522. Two things every video in this format was missing.
   *
   * `<Fonts />` registers the bundled faces; `fonts.tsx` opens by saying that
   * without it every composition renders in the browser's default serif, and
   * only `compositions.tsx` had ever mounted it — so this format never loaded a
   * face. And `typography` is threaded through every text element here but was
   * supplied by nothing in the repo, so `face()` returned `{}` and no
   * `font-family` was set either. Defaulting it to the brand's own faces means
   * a product's type is used unless a piece deliberately overrides it.
   */
  const type = typography ?? brandTypography(brand);

  const grounds = React.useMemo(() => stageGrounds(brand), [brand]);
  /* Type standing on a photograph is white, whatever the brand's ink is. §407. */
  const onPicture = React.useMemo(() => {
    const over = quizPalette(brand, true);
    return { fg: over.fg, waiting: '#C4C4C4', mark: over.accent, strike: brand.primary, soft: over.fg, plate: over.plate };
  }, [brand]);

  const scenes = React.useMemo(
    () => planScenes({ beats, before: before ?? [], fallbackPicture: Boolean(backgroundDataUri), fps, width, height }),
    [beats, before, backgroundDataUri, fps, width, height],
  );

  return (
    <AbsoluteFill style={{ backgroundColor: brand.background, fontFamily: brand.bodyFont }}>
      <Fonts />
      {audioSrc ? <Audio src={audioSrc} /> : null}
      {scenes.map((scene, i) => {
        const beat = beats[i]!;
        const ground = grounds[scene.ground];
        return (
          <Sequence key={`${beat.role}-${i}`} from={scene.from} durationInFrames={scene.frames + scene.overlap}>
            <Handover
              arrives={scene.arrives}
              leaves={scenes[i + 1]?.arrives ?? 'cut'}
              frames={scene.frames}
              direction={scene.direction}
              leaveDirection={scenes[i + 1]?.direction ?? NO_DIRECTION}
            >
              <Scene
                text={beat.text}
                kicker={beat.kicker}
                source={beat.source}
                seconds={beat.seconds}
                role={beat.role}
                hold={beat.emphasis === 'hold'}
                mark={beat.mark}
                motion={beat.motion}
                opening={beat.opening}
                holdWords={beat.holdWords}
                layout={scene.layout}
                ground={ground}
                onPicture={onPicture}
                type={type}
                device={deviceFor(beat)}
                first={i === 0}
                dissolving={scenes[i + 1]?.arrives === 'crossfade' ? scene.frames : Infinity}
                arrivedMoving={scene.arrives === 'push_through' || scene.arrives === 'wipe'}
                continues={scene.continues}
                picture={
                  scene.layout.picture ? (
                    <Ground
                      src={beat.backgroundDataUri ?? backgroundDataUri ?? ''}
                      {...(beat.backgroundVideoFile ? { videoFile: beat.backgroundVideoFile } : {})}
                      {...(beat.backgroundVideoSeconds ? { videoSeconds: beat.backgroundVideoSeconds } : {})}
                      luminance={beat.backgroundLuminance ?? backgroundLuminance}
                      durationInFrames={scene.pictureFrames}
                      startedFrames={scene.startedFrames}
                      anchor={scene.layout.overPicture ? scene.layout.align : null}
                      {...(beat.move ? { move: beat.move } : {})}
                      {...(beat.motion ? { motion: beat.motion } : {})}
                    />
                  ) : null
                }
              />
              {wordmark ? (
                <Wordmark
                  text={wordmark}
                  /* Over a picture it gets the same plate as every other small label. §315. */
                  {...(wordmarkOnPicture(scene.layout, height)
                    ? { colour: onPicture.fg, plate: onPicture.plate }
                    : { colour: ground.soft, plate: null })}
                />
              ) : null}
            </Handover>
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};

type Transition = BeatMotion['transitionOut'];
const NO_DIRECTION = { x: 0, y: 0 };

export interface PlannedScene {
  from: number;
  frames: number;
  /** Extra frames this scene stays under the next one while it hands over. */
  overlap: number;
  arrives: Transition;
  direction: { x: number; y: number };
  /** This beat finishes the sentence the last one started. §417. */
  continues: boolean;
  ground: ReturnType<typeof groundsForScenes>[number];
  layout: SceneLayout;
  /** How long this picture is on screen, and how much of that has gone. */
  pictureFrames: number;
  startedFrames: number;
}

/**
 * Where every scene sits in time and what it stands on.
 *
 * Pure, so a test can hold the rule that matters most here: a transition never
 * moves a beat. Scenes start on the frame they always did, because the
 * narration was placed against those frames. The outgoing scene stays a little
 * longer underneath instead.
 */
export function planScenes(input: {
  beats: NarrativeBeat[];
  before: NarrativeTreatment[];
  fallbackPicture: boolean;
  fps: number;
  width: number;
  height: number;
}): PlannedScene[] {
  const { beats, fps } = input;
  const continues = beats.map(
    (b, i) => i > 0 && b.photographGroup !== undefined && b.photographGroup === beats[i - 1]!.photographGroup,
  );
  const lead = beats.map((_, i) => {
    let at = i;
    while (continues[at]) at -= 1;
    return at;
  });
  const treatments = treatmentsForBeats(beats.map((b) => b.role), input.before);
  const leads = [...new Set(lead)];
  const colours = groundsForScenes(leads.map((i) => beats[i]!.role), beats[0]?.text ?? '');
  const frames = beats.map((b) => Math.max(1, Math.round(b.seconds * fps)));
  const handover = framesFor('handover', fps);

  const arrives = beats.map((b, i): Transition => {
    const wanted = i === 0 || continues[i] ? 'cut' : (beats[i - 1]!.motion?.transitionOut ?? 'cut');
    /* A very short beat has no time to be handed over. */
    return Math.min(frames[i]!, frames[i - 1] ?? Infinity) > handover * 2 ? wanted : 'cut';
  });

  const own = beats.map((beat, i) =>
    sceneLayout({
      treatment: treatments[lead[i]!]!,
      picture: Boolean(beat.backgroundVideoFile || beat.backgroundDataUri || input.fallbackPicture),
      kicker: Boolean(beat.kicker),
      device: ['percent', 'year', 'count'].includes(deviceFor(beat)?.kind ?? ''),
      ...(beat.opening ? { opening: beat.opening } : {}),
      frame: { width: input.width, height: input.height },
    }),
  );
  /*
   * Only the first part of a sentence carries the label, and a label changes how
   * much room the picture gets. The second part keeps the first one's framing,
   * or the photograph jumps in the middle of a sentence.
   */
  const layouts = own.map((layout, i) => {
    const first = own[lead[i]!]!;
    return continues[i] && layout.picture && first.picture ? { ...first, bigKicker: layout.bigKicker } : layout;
  });

  let from = 0;
  return beats.map((_, i) => {
    const first = lead[i]!;
    const group = beats.map((_, j) => j).filter((j) => lead[j] === first);
    const at = from;
    from += frames[i]!;
    const outgoing = beats[i - 1]?.motion?.direction ?? NO_DIRECTION;
    return {
      from: at,
      frames: frames[i]!,
      overlap: arrives[i + 1] && arrives[i + 1] !== 'cut' ? handover : 0,
      arrives: arrives[i]!,
      direction: outgoing.x === 0 && outgoing.y === 0 ? { x: 1, y: 0 } : outgoing,
      continues: continues[i]!,
      ground: colours[leads.indexOf(first)]!,
      layout: layouts[i]!,
      pictureFrames: group.reduce((sum, j) => sum + frames[j]!, 0),
      startedFrames: group.filter((j) => j < i).reduce((sum, j) => sum + frames[j]!, 0),
    };
  });
}

/** Whether the picture runs behind the last line of the safe area. */
export function wordmarkOnPicture(layout: SceneLayout, height: number): boolean {
  const y = height - SAFE.bottom;
  return layout.picture !== null && layout.picture.y < y && layout.picture.y + layout.picture.height > y;
}

/** One scene giving way to the next. The incoming scene moves over the outgoing one. */
const Handover: React.FC<{
  arrives: Transition;
  leaves: Transition;
  frames: number;
  direction: { x: number; y: number };
  leaveDirection: { x: number; y: number };
  children: React.ReactNode;
}> = ({ arrives, leaves, frames, direction, leaveDirection, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const come = arrives === 'cut' ? 1 : motionAt('handover', frame + 1, fps);
  const go = leaves === 'push_through' && frame >= frames ? motionAt('handover', frame - frames + 1, fps) : 0;
  const style: React.CSSProperties = {};
  if (come < 1) {
    const away = 1 - come;
    if (arrives === 'crossfade') style.opacity = come;
    if (arrives === 'push_through') {
      style.transform = `translate(${(away * direction.x * 100).toFixed(3)}%, ${(away * direction.y * 100).toFixed(3)}%)`;
    }
    if (arrives === 'wipe') style.clipPath = `inset(0 0 0 ${(away * 100).toFixed(3)}%)`;
  }
  if (go > 0) {
    style.transform = `translate(${(-go * leaveDirection.x * 100).toFixed(3)}%, ${(-go * leaveDirection.y * 100).toFixed(3)}%)`;
  }
  return <AbsoluteFill style={style}>{children}</AbsoluteFill>;
};

/**
 * The product's name, on the last line of the safe area.
 *
 * Drawn per scene because the colour behind it changes per scene. One wordmark
 * for the whole piece was white on every flat card in a photographed piece, and
 * could not be seen.
 */
const Wordmark: React.FC<{ text: string; colour: string; plate: string | null }> = ({ text, colour, plate }) => (
  <span
    style={{
      position: 'absolute',
      left: SAFE.left,
      bottom: SAFE.bottom - 8,
      fontSize: 30,
      fontWeight: 600,
      letterSpacing: '0.01em',
      color: colour,
      ...(plate ? { backgroundColor: plate, padding: '6px 16px', borderRadius: 999 } : {}),
    }}
  >
    {text}
  </span>
);

/** Total runtime, so the composition can describe its own length. */
export function narrativeDurationSeconds(beats: Array<{ seconds: number }>): number {
  return beats.reduce((total, b) => total + b.seconds, 0);
}
