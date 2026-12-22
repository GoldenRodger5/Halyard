/**
 * Remotion compositions. v1 §5.2.
 *
 * Each composition takes a ProductArtifact-derived props object, so the same
 * component serves infinite data. Rendered at 1080×1920 with burned-in captions,
 * because most short-form is watched muted.
 */
import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { DEFAULT_BRAND, type BrandTokens } from '../brand.js';
import { Fonts } from './fonts.js';
import { MOTION, motionAt, wordTimes } from './motionSystem.js';
import { blend, brandOnGround, fitType, stageGrounds, type StageGround } from './stage.js';
import { layoutScenes, type CaptionCue } from './timing.js';
import { captionStyle, type CaptionBackdrop } from './captionStyle.js';
import { BEFORE_AFTER_TREATMENTS, PlannedBeats, beatScenes, plannedGrounds, type RenderableBeat, type RenderPresentation } from './treatments.js';

export interface VideoBaseProps {
  /**
   * §294. A photograph behind the whole piece, inlined by the render handler.
   *
   * On `VideoBaseProps` rather than on one composition, because the flat-cream
   * problem was in the shared `Stage` and therefore in every video Halyard has
   * made. A fix in one composition would have left the rest unchanged.
   */
  backgroundDataUri?: string;
  /** §301. Measured brightness of the ground where type sits, 0..1. */
  backgroundLuminance?: number;
  brand?: BrandTokens;
  captions?: CaptionCue[];
  audioSrc?: string | null;
  wordmark?: string;
}

export interface TransformationDiffVideoProps extends VideoBaseProps {
  headline: string;
  swaps: Array<{ before: string; after: string; reason: string }>;
  /**
   * The creative plan's beats. §160.
   *
   * When present these decide the scene list — which beat is held, which is
   * quick, and in what order — instead of the flat "headline plus one scene per
   * swap" this composition used to assume. Absent, the old layout stands, so a
   * render enqueued before the plan existed still works.
   */
  beats?: RenderableBeat[];
  /** §211. How loud the frame should be. Absent keeps the editorial register. */
  presentation?: RenderPresentation;
  /** Which caption treatment the plan called for. Resolved through §158. */
  captionBackdrop?: 'surface' | 'media';
}

export interface SubstitutionExplainerProps extends VideoBaseProps {
  ingredient: string;
  substitute: string;
  ratio: string;
  failureMode: string;
}

export interface ScalingMathVideoProps extends VideoBaseProps {
  fromServings: number;
  toServings: number;
  rows: Array<{ label: string; linear: string; actual: string }>;
  note: string;
}

export interface ChefNoteCardProps extends VideoBaseProps {
  quote: string;
  attribution?: string;
}

/** 12% safe area top and bottom on 9:16 (v2 F.3). */
const SAFE = '12%';

function useBrand(brand?: BrandTokens): BrandTokens {
  return brand ?? DEFAULT_BRAND;
}

/**
 * One scene, padded inside the safe area and vertically centred.
 *
 * Remotion renders `Sequence` children into a bare absolute layer, so without
 * this every scene stacks against the top-left corner — which is exactly what
 * the first real render showed.
 */
const Scene: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill
    style={{
      paddingTop: SAFE,
      paddingBottom: SAFE,
      paddingLeft: 72,
      paddingRight: 72,
      justifyContent: 'center',
    }}
  >
    {children}
  </AbsoluteFill>
);

/**
 * §294. The shell every composition sits in — and why it looked like a PDF.
 *
 * This was a flat fill of `brand.background`. Every video Halyard has ever made
 * was therefore small dark type on beige, in the middle of an otherwise empty
 * 1080×1920 frame, and it was not a quiz problem: it was **every** composition,
 * because they all sit in here.
 *
 * A feed is a wall of photographs and video. A flat card loses to all of it
 * before a word is read — not because the typography is bad, but because there
 * is nothing to look at.
 *
 * So when a piece has a photograph, it goes **full bleed** with a scrim over it,
 * and the type sits on the scrim. When it does not, the ground gets a soft
 * vignette in the brand's own colours rather than staying perfectly flat, which
 * is the difference between "designed" and "unstyled".
 *
 * The scrim is not optional and not tunable per composition. The photograph is
 * generated per piece and nobody has checked its contrast, so legibility cannot
 * be left to whatever came back from the model.
 */
const Stage: React.FC<{
  brand: BrandTokens;
  children: React.ReactNode;
  wordmark?: string;
  /** A photograph for the whole piece, already inlined as a data URI. */
  backgroundDataUri?: string;
  /**
   * §301. How bright the photograph is where the type sits, 0..1.
   *
   * A fixed scrim cannot be right for a photograph nobody has looked at: a dark
   * kitchen and a bright flatlay need different amounts of it, and one of them
   * ends up illegible or muddy. Measured over the lower band only, because a
   * whole-image mean says nothing about the part a headline sits on.
   *
   * Absent means unmeasured, and unmeasured keeps the safe fixed scrim rather
   * than assuming a mid-grey — the same distinction every gate here draws.
   */
  backgroundLuminance?: number;
  /** §582. The colour this card stands on. Absent, the brand's background. */
  ground?: StageGround;
}> = ({ brand, children, wordmark, backgroundDataUri, backgroundLuminance, ground }) => (
  <AbsoluteFill
    style={{
      backgroundColor: ground?.bg ?? brand.background,
      color: backgroundDataUri ? '#FFFFFF' : (ground?.fg ?? brand.ink),
      fontFamily: brand.bodyFont,
    }}
  >
    <Fonts />

    {backgroundDataUri ? (
      <>
        <img
          src={backgroundDataUri}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'cover',
          }}
        />
        {/*
          Heavy at the bottom where the type lives, lighter at the top so the
          picture is still a picture. A flat 60% scrim kills the photograph and
          leaves a grey card, which is the failure this is fixing.
        */}
        <AbsoluteFill
          style={{
            /*
             * §301. Scaled to the photograph. A bright ground needs more scrim
             * to hold white type at 4.5:1; a dark one needs less, and piling it
             * on turns the picture into a grey card — which is the failure the
             * full-bleed treatment was introduced to fix.
             *
             * The floor is never zero: even a dark photograph has a bright
             * patch somewhere, and type that is legible on average is still
             * unreadable over the one highlight it happens to cross.
             */
            backgroundImage: (() => {
              const lum = backgroundLuminance ?? 0.5;
              const bottom = Math.min(0.92, Math.max(0.6, 0.55 + lum * 0.5));
              const middle = Math.min(0.7, Math.max(0.3, bottom - 0.28));
              const top = Math.min(0.45, Math.max(0.12, bottom - 0.52));
              return `linear-gradient(to bottom, rgba(0,0,0,${top}) 0%, rgba(0,0,0,${middle}) 45%, rgba(0,0,0,${bottom}) 100%)`;
            })(),
          }}
        />
      </>
    ) : ground ? null : (
      /*
        No photograph: a vignette in the brand's own ink rather than a flat
        fill. Barely visible and it stops the frame reading as a blank page.
      */
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(120% 80% at 50% 0%, ${brand.background} 0%, ${brand.background} 55%, ${brand.muted}22 100%)`,
        }}
      />
    )}

    {children}
    {wordmark ? (
      <div
        style={{
          position: 'absolute',
          bottom: '6%',
          left: 72,
          fontSize: 26,
          letterSpacing: 3,
          textTransform: 'uppercase',
          /* Legible over a photograph as well as over the flat ground. */
          color: backgroundDataUri ? 'rgba(255,255,255,0.75)' : (ground?.soft ?? brand.muted),
        }}
      >
        {wordmark}
      </div>
    ) : null}
  </AbsoluteFill>
);

/**
 * Burned-in captions. Positioned above the bottom safe area rather than inside
 * it, so the platform's own UI does not sit on top of the words.
 */
export const Captions: React.FC<{
  cues: CaptionCue[];
  brand: BrandTokens;
  /**
   * What this composition puts behind the caption. §158.
   *
   * Every composition here draws on a flat brand surface, so that is the
   * default. A composition backed by footage passes `{ kind: 'media' }` and
   * gets a plate instead of an outline, because no single ink is readable
   * across a frame that changes thirty times a second.
   */
  backdrop?: CaptionBackdrop;
  /**
   * §274. How loudly this caption should speak.
   *
   * Every caption was 52px at weight 600, everywhere, for every line — and
   * using the loudest setting on every sentence is itself the tell. Real
   * accounts vary emphasis because not every sentence is the most important
   * one; a wall of identical bold text reads as a template, and it flattens the
   * hook, which is the one line that genuinely needs the weight.
   *
   * `narration` is the default for a body cue: lighter, smaller, and lower in
   * the frame, sitting under the picture rather than competing with it.
   * `hook` keeps what the caption used to be, for the line that has to land.
   */
  emphasis?: 'hook' | 'narration' | 'aside';
  /**
   * §274. How long the opening beat runs, in seconds.
   *
   * Captions inside it are set as the hook; everything after is narration. This
   * is derived rather than passed per cue because the alternative — a caller
   * tagging every cue — is the wiring that never gets done, and an emphasis
   * prop nothing sets is how every caption ended up identical in the first
   * place. Absent means the whole piece is narration, which is the safe read.
   */
  hookEndsAtSeconds?: number;
}> = ({ cues, brand, backdrop, emphasis, hookEndsAtSeconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const active = cues.find((cue) => frame >= cue.startFrame && frame <= cue.endFrame);
  if (!active) return null;

  /*
   * An explicit emphasis always wins; otherwise it follows the beat. A cue that
   * opens inside the hook window is the line that has to land, and every line
   * after it is support.
   */
  const resolvedEmphasis: 'hook' | 'narration' | 'aside' =
    emphasis ??
    (hookEndsAtSeconds !== undefined && active.startSeconds < hookEndsAtSeconds
      ? 'hook'
      : 'narration');

  const style = captionStyle(brand, backdrop ?? { kind: 'surface', color: brand.background });

  return (
    <div
      style={{
        position: 'absolute',
        left: 72,
        right: 72,
        bottom: '16%',
        textAlign: 'center',
        // The words are centred, but the plate is only as wide as the words —
        // a full-width band reads as a letterbox and buries the frame.
        display: 'flex',
        justifyContent: 'center',
      }}
    >
      <span
        style={{
          /*
           * §274. Sized and weighted for what this line is doing. The hook is
           * the only one that gets the full display treatment.
           */
          fontSize: resolvedEmphasis === 'hook' ? 56 : resolvedEmphasis === 'aside' ? 30 : 38,
          lineHeight: 1.3,
          fontWeight:
            resolvedEmphasis === 'hook' ? style.fontWeight : resolvedEmphasis === 'aside' ? 400 : 500,
          opacity: resolvedEmphasis === 'aside' ? 0.82 : 1,
          color: style.color,
          ...(style.scrim
            ? {
                backgroundColor: style.scrim,
                padding: '10px 26px',
                borderRadius: 14,
                boxDecorationBreak: 'clone',
                WebkitBoxDecorationBreak: 'clone',
              }
            : {}),
          ...(style.textShadow ? { textShadow: style.textShadow } : {}),
        }}
      >
        {/*
          §270. The word being spoken carries the emphasis.

          The whole cue stays on screen — a caption that reveals one word at a
          time is unreadable at speed — and only the highlight moves. In a feed
          that autoplays muted this is what gives the eye something to track:
          the viewer follows the highlight instead of reading ahead and losing
          the thread.

          Falls back to the plain cue when a cue has no word timings, which is
          every cue built before they were carried.
        */}
        {active.words && active.words.length > 0
          ? active.words.map((word, i) => {
              const seconds = frame / fps;
              const spoken = seconds >= word.startSeconds && seconds <= word.endSeconds;
              return (
                <span
                  key={`${word.startSeconds}-${i}`}
                  style={{
                    color: spoken ? brand.primary : style.color,
                    /*
                     * Colour alone, not weight. Re-weighting reflows the line
                     * every word and the caption visibly twitches; the brand
                     * accent already carries the emphasis.
                     */
                    transition: 'none',
                  }}
                >
                  {word.text}
                  {i < active.words.length - 1 ? ' ' : ''}
                </span>
              );
            })
          : active.text}
      </span>
    </div>
  );
};

const Rise: React.FC<{ delay?: number; children: React.ReactNode }> = ({ delay = 0, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = motionAt('arrival', frame - delay, fps);
  return (
    <div
      style={{
        /* §294. Something that opens a scene is there from its first frame. */
        opacity: delay === 0 ? 1 : progress,
        transform: `translateY(${((1 - progress) * 44).toFixed(2)}px)`,
      }}
    >
      {children}
    </div>
  );
};

/**
 * Original ingredient strikes, replacement slides in, changeReason caption.
 * v1 §5.2: 20 to 35 seconds.
 */
export const TransformationDiffVideo: React.FC<TransformationDiffVideoProps> = (props) => {
  const brand = useBrand(props.brand);
  const { durationInFrames, fps } = useVideoConfig();

  /*
   * §162. With a plan, the beats are laid out and drawn through the treatment
   * set — the sequencing and timing live in `PlannedBeats`, so a future
   * creative type supplies a different map and never touches this file.
   *
   * Without one, the original flat layout stands, so a render queued before
   * plans existed lays out exactly as it did.
   */
  const planned = props.beats && props.beats.length > 0 ? props.beats : null;
  const hasCaptions = Boolean(props.captions && props.captions.length > 0);

  /**
   * §274. Where the hook stops, so the captions know which line has to land.
   *
   * Derived from the plan the render already has rather than passed in. An
   * emphasis prop that every caller has to remember to set is the wiring that
   * never happens — which is how every caption in every video ended up
   * identical in the first place.
   *
   * Null when there is no plan: without beats there is no hook to be inside, so
   * every line is narration, which is the honest default.
   */
  const hookEndsAtSeconds = planned
    ? (() => {
        const hook = planned.find((b) => b.role === 'hook');
        if (!hook) return undefined;
        /* The plan's own minimum for the beat is the window it was written for. */
        return Math.max(hook.minSeconds, 1.2);
      })()
    : undefined;

  const legacyScenes = planned
    ? []
    : layoutScenes(
        [
          { id: 'headline', weight: 1, minSeconds: 2 },
          ...props.swaps.map((_, i) => ({ id: `swap-${i}`, weight: 2, minSeconds: 3 })),
        ],
        durationInFrames,
        fps,
      );

  /*
   * §585. The colour behind this frame. The wordmark and the captions sit outside
   * the beats and have to be read against whichever one is showing.
   */
  const frame = useCurrentFrame();
  const grounds = planned && !props.backgroundDataUri ? plannedGrounds(planned, brand, props.headline) : undefined;
  const showing = planned
    ? layoutScenes(beatScenes(planned), durationInFrames, fps).findLastIndex((scene) => scene.startFrame <= frame)
    : -1;
  const ground = planned?.[showing]?.image ? undefined : grounds?.[showing];
  const captionBrand = ground ? brandOnGround(brand, ground) : brand;

  return (
    <Stage brand={brand} wordmark={props.wordmark} backgroundDataUri={props.backgroundDataUri}
      backgroundLuminance={props.backgroundLuminance} {...(ground ? { ground } : {})}>
      {props.audioSrc ? <Audio src={props.audioSrc} /> : null}

      {planned ? (
        <PlannedBeats
          beats={planned}
          treatments={BEFORE_AFTER_TREATMENTS}
          brand={brand}
          headline={props.headline}
          hasCaptions={hasCaptions}
          presentation={props.presentation}
          grounds={grounds}
        />
      ) : (
        legacyScenes.map((scene, index) => (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationFrames}>
            <Scene>
              {index === 0 ? (
                <Rise>
                  <div style={{ fontFamily: brand.headingFont, fontSize: 150, lineHeight: 1.02, letterSpacing: '-0.018em' }}>
                    {props.headline}
                  </div>
                </Rise>
              ) : (
                <SwapScene swap={props.swaps[index - 1]!} brand={brand} />
              )}
            </Scene>
          </Sequence>
        ))
      )}

      {props.captions ? (
        <Captions
          cues={props.captions}
          brand={captionBrand}
          hookEndsAtSeconds={hookEndsAtSeconds}
          backdrop={
            props.captionBackdrop === 'media'
              ? { kind: 'media' }
              : { kind: 'surface', color: captionBrand.background }
          }
        />
      ) : null}
    </Stage>
  );
};

/**
 * §585. What a card stands on and how much room its type has.
 *
 * Over a photograph the colours are white on the scrim; on a flat card they are
 * one of the brand's grounds. The room stops above the caption band.
 */
function useCard(props: VideoBaseProps, id: StageGround['id']) {
  const { width, height } = useVideoConfig();
  const brand = useBrand(props.brand);
  const ground = React.useMemo(() => stageGrounds(brand)[id], [brand, id]);
  const colours = props.backgroundDataUri
    ? { fg: '#FFFFFF', soft: 'rgba(255,255,255,0.82)', waiting: '#C4C4C4', mark: '#FFFFFF', bg: '#000000' }
    : ground;
  return { ground, colours, box: { width: width - 144 - 60, height: height * 0.52 } };
}

const SwapScene: React.FC<{
  swap: { before: string; after: string; reason: string };
  brand: BrandTokens;
}> = ({ swap, brand }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const strike = motionAt('stroke', frame, fps, 0.3);
  const line = { width: width - 204, height: 300 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 34 }}>
      <div
        style={{
          fontFamily: brand.headingFont,
          fontSize: fitType(swap.before, line, { max: 96, family: brand.headingFont, lineHeight: 1.1 }),
          lineHeight: 1.1,
          color: brand.muted,
          /* Struck per line, so a before that wraps is crossed out on every line. */
          backgroundImage: `linear-gradient(${brand.primary}, ${brand.primary})`,
          backgroundRepeat: 'no-repeat',
          backgroundSize: `${(strike * 100).toFixed(2)}% 7px`,
          backgroundPosition: '0 56%',
          display: 'inline',
          boxDecorationBreak: 'clone',
          WebkitBoxDecorationBreak: 'clone',
          alignSelf: 'flex-start',
        }}
      >
        {swap.before}
      </div>

      <Rise delay={Math.round(fps * 0.7)}>
        <div
          style={{
            fontFamily: brand.headingFont,
            fontSize: fitType(swap.after, { ...line, height: 460 }, { max: 150, family: brand.headingFont, lineHeight: 1.04 }),
            lineHeight: 1.04,
          }}
        >
          {swap.after}
        </div>
      </Rise>

      {swap.reason ? (
        <Rise delay={Math.round(fps * 1.2)}>
          <div style={{ fontSize: 46, lineHeight: 1.35, marginTop: 8 }}>{swap.reason}</div>
        </Rise>
      ) : null}
    </div>
  );
};

/** Ratio animation, failure mode as the payoff. 25 to 40 seconds. */
export const SubstitutionExplainer: React.FC<SubstitutionExplainerProps> = (props) => {
  const brand = useBrand(props.brand);
  const { durationInFrames, fps } = useVideoConfig();
  const scenes = layoutScenes(
    [
      { id: 'setup', weight: 1, minSeconds: 3 },
      { id: 'ratio', weight: 1.5, minSeconds: 4 },
      { id: 'failure', weight: 2, minSeconds: 5 },
    ],
    durationInFrames,
    fps,
  );
  const cards = [useCard(props, 'tint'), useCard(props, 'primary'), useCard(props, 'ink')] as const;
  const [swap, ratio, failure] = cards;
  const big = (text: string, height: number, max: number): React.CSSProperties => ({
    fontFamily: brand.headingFont,
    fontSize: fitType(text, { width: swap.box.width, height }, { max, family: brand.headingFont, lineHeight: 1.04 }),
    lineHeight: 1.04,
    letterSpacing: '-0.018em',
    textWrap: 'balance',
  });
  const content = [
    <>
      <div style={big(props.ingredient, swap.box.height * 0.45, 210)}>{props.ingredient}</div>
      <Rise delay={Math.round(fps * 0.6)}>
        <div style={{ fontSize: 40, color: swap.colours.soft, margin: '44px 0 14px' }}>swapped for</div>
        <div style={{ ...big(props.substitute, swap.box.height * 0.45, 170), textWrap: 'wrap', color: swap.colours.mark }}>
          {props.substitute}
        </div>
      </Rise>
    </>,
    <div style={big(props.ratio, ratio.box.height, 230)}>{props.ratio}</div>,
    <>
      <div style={{ fontSize: 40, color: failure.colours.soft, marginBottom: 28 }}>What goes wrong</div>
      <Words text={props.failureMode} style={big(props.failureMode, failure.box.height * 0.85, 140)} colours={failure.colours} seconds={scenes[2]!.durationFrames / fps} />
    </>,
  ];

  return (
    <AbsoluteFill style={{ fontFamily: brand.bodyFont }}>
      {props.audioSrc ? <Audio src={props.audioSrc} /> : null}
      {scenes.map((scene, i) => (
        <Sequence key={scene.id} from={scene.startFrame} durationInFrames={scene.durationFrames}>
          <Stage brand={brand} wordmark={props.wordmark} backgroundDataUri={props.backgroundDataUri}
            backgroundLuminance={props.backgroundLuminance} ground={cards[i]!.ground}>
            <Scene>
              <Rise>{content[i]}</Rise>
            </Scene>
            {/* The caption is read against this scene's colour, not the brand's. */}
            {props.captions ? (
              <Captions
                cues={shiftCues(props.captions, scene.startFrame, fps)}
                brand={{ ...brand, background: cards[i]!.ground.bg, ink: cards[i]!.ground.fg, primary: cards[i]!.ground.mark }}
              />
            ) : null}
          </Stage>
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/** Cues in a sequence's own frames. `useCurrentFrame` counts from the sequence. */
function shiftCues(cues: CaptionCue[], frames: number, fps: number): CaptionCue[] {
  const seconds = frames / fps;
  return cues.map((cue) => ({
    ...cue,
    startFrame: cue.startFrame - frames,
    endFrame: cue.endFrame - frames,
    startSeconds: cue.startSeconds - seconds,
    endSeconds: cue.endSeconds - seconds,
    ...(cue.words
      ? {
          words: cue.words.map((w) => ({ ...w, startSeconds: w.startSeconds - seconds, endSeconds: w.endSeconds - seconds })),
        }
      : {}),
  }));
}

/** Words that come up as they are read. All of them are legible from the first frame. */
const Words: React.FC<{
  text: string;
  style: React.CSSProperties;
  colours: { fg: string; waiting: string };
  seconds: number;
}> = ({ text, style, colours, seconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const words = text.trim().split(/\s+/);
  const times = wordTimes(words, seconds);
  return (
    <div style={style}>
      {words.map((word, i) => (
        <React.Fragment key={i}>
          {i > 0 ? ' ' : ''}
          <span style={{ color: blend(colours.waiting, colours.fg, motionAt('change', frame, fps, times[i]!)) }}>{word}</span>
        </React.Fragment>
      ))}
    </div>
  );
};

/** Non-linear scaling, visualised. 20 to 30 seconds. */
export const ScalingMathVideo: React.FC<ScalingMathVideoProps> = (props) => {
  const brand = useBrand(props.brand);
  const { fps } = useVideoConfig();
  const { ground, colours, box } = useCard(props, 'tint');
  const down = props.toServings < props.fromServings;
  /*
   * §585. This read "Doubling is not multiplication" whatever the numbers were,
   * including on eight servings cut to two.
   */
  const headline = 'Not everything scales the same';

  return (
    <Stage brand={brand} wordmark={props.wordmark} backgroundDataUri={props.backgroundDataUri}
      backgroundLuminance={props.backgroundLuminance} ground={ground}>
      {props.audioSrc ? <Audio src={props.audioSrc} /> : null}

      <Scene>
        <Rise>
          <div style={{ fontSize: 40, color: colours.soft }}>
            {props.fromServings} servings {down ? 'down' : 'up'} to {props.toServings}
          </div>
          <div
            style={{
              fontFamily: brand.headingFont,
              fontSize: fitType(headline, { width: box.width, height: 420 }, { max: 170, family: brand.headingFont }),
              lineHeight: 1.02,
              letterSpacing: '-0.018em',
              textWrap: 'balance',
              marginTop: 22,
            }}
          >
            {headline}
          </div>
        </Rise>

        <div style={{ marginTop: 56 }}>
          {props.rows.map((row, i) => (
            <Rise key={row.label} delay={Math.round(fps * (0.8 + i * 0.9))}>
              <ScalingRow row={row} brand={brand} colours={colours} strikeAt={0.8 + i * 0.9 + MOTION.arrival.seconds} />
            </Rise>
          ))}
        </div>

        <Rise delay={Math.round(fps * (1.4 + props.rows.length * 0.9))}>
          <div style={{ fontSize: 42, color: colours.soft, marginTop: 44, lineHeight: 1.35 }}>{props.note}</div>
        </Rise>
      </Scene>

      {props.captions ? <Captions cues={props.captions} brand={{ ...brand, background: ground.bg, ink: ground.fg }} /> : null}
    </Stage>
  );
};

/** The straight-line amount is crossed out, then the real one takes its place. */
const ScalingRow: React.FC<{
  row: { label: string; linear: string; actual: string };
  brand: BrandTokens;
  colours: { fg: string; soft: string; mark: string };
  strikeAt: number;
}> = ({ row, brand, colours, strikeAt }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cut = motionAt('stroke', frame, fps, strikeAt);
  const land = motionAt('emphasis', frame, fps, strikeAt + 0.25);
  return (
    <div style={{ padding: '24px 0', borderTop: `3px solid ${colours.soft}` }}>
      <div style={{ fontSize: 40, color: colours.soft }}>{row.label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 48, fontFamily: brand.headingFont }}>
        <span style={{ position: 'relative', fontSize: 72, color: colours.soft }}>
          {row.linear}
          <span
            style={{
              position: 'absolute',
              left: '-4%',
              top: '54%',
              width: '108%',
              height: 7,
              backgroundColor: colours.mark,
              transform: `scaleX(${cut.toFixed(4)})`,
              transformOrigin: 'left',
            }}
          />
        </span>
        <span
          style={{
            fontSize: 128,
            lineHeight: 1,
            color: colours.fg,
            opacity: Math.min(1, land * 2),
            transform: `scale(${(0.8 + 0.2 * land).toFixed(4)})`,
            transformOrigin: 'left bottom',
          }}
        >
          {row.actual}
        </span>
      </div>
    </div>
  );
};

/** Kinetic typography. 12 to 20 seconds. */
export const ChefNoteCardVideo: React.FC<ChefNoteCardProps> = (props) => {
  const brand = useBrand(props.brand);
  const { fps, durationInFrames } = useVideoConfig();
  const { ground, colours, box } = useCard(props, 'primary');
  /* Read once at speaking pace, then held. Stretching it to the card's length crawls. */
  const read = Math.min(durationInFrames / fps, props.quote.trim().split(/\s+/).length / 2.2 + 1);

  return (
    <Stage brand={brand} wordmark={props.wordmark} backgroundDataUri={props.backgroundDataUri}
      backgroundLuminance={props.backgroundLuminance} ground={ground}>
      {props.audioSrc ? <Audio src={props.audioSrc} /> : null}

      <Scene>
        <Rise>
          <Words
            text={props.quote}
            seconds={read}
            colours={colours}
            style={{
              fontFamily: brand.headingFont,
              fontSize: fitType(props.quote, box, { max: 190, family: brand.headingFont, lineHeight: 1.04 }),
              lineHeight: 1.04,
              letterSpacing: '-0.018em',
              textWrap: 'balance',
            }}
          />
        </Rise>
        {props.attribution ? (
          <Rise delay={Math.round(fps * read * 0.8)}>
            <div style={{ fontSize: 40, color: colours.soft, marginTop: 48 }}>{props.attribution}</div>
          </Rise>
        ) : null}
      </Scene>

      {props.captions ? <Captions cues={props.captions} brand={{ ...brand, background: ground.bg, ink: ground.fg }} /> : null}
    </Stage>
  );
};
