/**
 * §289. The quiz, as a video — question, countdown, reveal.
 *
 * A quiz rendered as a carousel is a list of questions with the answers on the
 * next card. That works, and it is not what makes the format land. The thing
 * that makes it land is **the pause**: a question, a beat where the viewer
 * commits to an answer, and then the reveal. A carousel cannot enforce a pause,
 * because the reader controls the swipe. A video can, because it controls time.
 *
 * That is the whole argument for this composition existing rather than reusing
 * the carousel: the format's mechanism is temporal, so the render has to be.
 *
 * ## The shape of one question
 *
 *   question appears  →  countdown 3, 2, 1  →  answer, with its source
 *   ├─ 0.4s in         ├─ 3s exactly         ├─ held long enough to read
 *
 * The countdown is the format. Three seconds is short enough to keep pace and
 * long enough to think, and it is a visible commitment device: a viewer who has
 * silently answered is invested in seeing whether they were right, which is the
 * open loop that carries them to the next question.
 *
 * ## Why the answer holds
 *
 * The reveal is the payoff and the most-screenshotted frame in the format, so it
 * is held rather than cut. The source line sits under it, small — quiet enough
 * not to compete, present enough to be checkable, because §282 fetched it and
 * a citation nobody can see is a citation that did no work.
 */
import React from 'react';
import { AbsoluteFill, Audio, Sequence, useCurrentFrame, useVideoConfig } from 'remotion';
import type { BrandTokens } from '../brand.js';
import { brandTypography, type RenderTypography } from '../typography.js';
import { Fonts } from './fonts.js';
import { motionAt, staggerDelay } from './motionSystem.js';
import { SAFE, Scene, sceneLayout } from './narrativeScene.js';
import {
  QUIZ_TEMPLATE_COMPONENTS,
  chooseQuizTemplate,
  quizPalette,
  quizPaletteOn,
  type QuizPalette,
  type QuizTemplateId,
} from './quizTemplates.js';
import { blend, fitType, groundsForScenes, stageGrounds, type GroundId, type StageGround } from './stage.js';

export interface QuizQuestion {
  question: string;
  answer: string;
  /** Fetched and verified upstream (§282). Shown small under the answer. */
  source?: string | null;
  /**
   * §294. Multiple choice, when the question has clean options.
   *
   * A free-form question asks a viewer to *recall*; multiple choice asks them
   * to *choose*, which is a far lower bar and the reason the format works in a
   * feed — a viewer who has picked B is committed, and commitment is what makes
   * them stay for the reveal. Absent means free-form, which suits a question
   * whose answer is a number or a name.
   */
  options?: string[];
  /** Index into `options` of the right one. */
  correctIndex?: number;
  /**
   * §306. One more line, after the answer has landed.
   *
   * "1728" is the answer; "Beccari separated wheat into starch and a stretchy
   * residue" is the reason anyone remembers it. A quiz that only reveals the
   * answer gives a viewer nothing to repeat, and repeating it is the whole
   * reason a quiz gets shared.
   *
   * Arrives *after* the answer rather than with it, so the reveal is still a
   * single beat and the fact is a second one.
   */
  aside?: string | null;
}

export interface QuizVideoProps {
  brand: BrandTokens;
  /**
   * §294. A photograph behind the whole piece, as a data URI.
   *
   * The first version was type on cream and read as a PDF rather than a Reel:
   * the type filled about a sixth of the frame and the rest was empty. A feed
   * is a wall of photographs and video, and a flat card loses to all of it
   * before a word is read.
   *
   * Full-bleed with a heavy scrim, so the type stays legible over an image
   * nobody has checked the contrast of.
   */
  backgroundDataUri?: string;
  /**
   * §301/§315. How bright that photograph is where the type sits, 0..1.
   *
   * Scales the scrim, and decides the accent colour: a bright photograph shows
   * through a mid-frame scrim, so an accent measured against the scrim's dark
   * bottom is measured against a ground it is never on.
   */
  backgroundLuminance?: number;
  /**
   * §358. One treatment for every question, when an operator chose one.
   *
   * Absent, `chooseQuizTemplate` runs and varies the look across the piece so
   * two questions never look alike — which is why auto is the default rather
   * than a placeholder. Present, the operator asked for a house style.
   */
  forceTemplate?: QuizTemplateId;
  /**
   * §394. The treatments, chosen upstream against real history.
   *
   * The composition used to choose these itself, seeding its recency list empty
   * on every render — so a quiz varied within itself and two quizzes briefed
   * the same way were identical. A component cannot know what the last piece
   * drew; it runs in a browser bundle with no database. The worker reads
   * `renders.treatment`, decides, and passes the answer here.
   *
   * Absent, the component falls back to choosing locally, which is right for
   * the Remotion studio — there is no history to have there.
   */
  treatments?: QuizTemplateId[];
  typography?: RenderTypography;
  title: string;
  questions: QuizQuestion[];
  /** How long a viewer gets to commit. Three seconds is the format. */
  countdownSeconds?: number;
  /**
   * §312. Removed as a prop: each reveal is now as long as its own content
   * needs. A single value for the whole piece could not hold both a one-word
   * answer and an answer plus the fact that follows it, and the piece was sized
   * by whichever the caller guessed.
   */
  audioSrc?: string;
  wordmark?: string;
}

export const QUIZ_TITLE_SECONDS = 1.8;
export const QUIZ_QUESTION_SECONDS = 1.6;
export const QUIZ_COUNTDOWN_SECONDS = 3;
export const QUIZ_REVEAL_SECONDS = 2.6;

/** One question's total screen time, so the caller can size the composition. */
export function secondsPerQuestion(
  countdown = QUIZ_COUNTDOWN_SECONDS,
  reveal = QUIZ_REVEAL_SECONDS,
): number {
  return QUIZ_QUESTION_SECONDS + countdown + reveal;
}

/**
 * §312. How long *this* question's reveal needs to hold.
 *
 * A flat 2.6s was right when the reveal was one word. §306 added the aside —
 * the fact that makes an answer worth repeating — and a fact takes about four
 * seconds to say. The narration is placed on this clock, so the aside for
 * question one was still being spoken 1.9s into question two: two voices'
 * worth of words over a card that had already changed.
 *
 * Derived from what the reveal actually contains, the same way §308 derives a
 * narrative beat. Speech runs about 2.6 words a second at this pace, plus a
 * moment to land before the next question starts.
 *
 * The floor is the old constant, so a bare answer is paced exactly as before
 * and nothing that already worked changes length.
 */
/**
 * §312. How long a line takes to say aloud.
 *
 * One model, shared by everything that sizes a beat, so the picture and the
 * read cannot disagree about how long a sentence is.
 *
 * **The floor is the part that matters.** Words-per-second alone said "1728"
 * would take 0.4s; ElevenLabs says "seventeen twenty-eight" in 1.49s, and the
 * aside placed 0.9s later began while the answer was still being spoken. Any
 * short line — a year, a name, "True" — is slower per word than a sentence,
 * because the pace is set by syllables and by the pause a reader leaves after
 * a fragment. Measured against real synthesis rather than assumed.
 */
export function spokenSeconds(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (words === 0) return 0;
  /*
   * The floor carries headroom because synthesis is not deterministic: the same
   * four digits measured 1.49s on one run and 1.85s on the next. A model tuned
   * to the shorter measurement overruns on the longer one, and an overrun is
   * two voices at once — far worse than a beat that holds a moment too long.
   */
  return Math.max(2.0, Number((words / 2.6 + 0.55).toFixed(2)));
}

export function titleSecondsFor(title: string): number {
  /*
   * §312. The opening card holds for as long as its own line takes to say.
   * `QUIZ_TITLE_SECONDS` was 1.8s and "How well do you know gluten?" takes
   * about 2.5s, so the title was still being spoken over the first question.
   * The constant is the floor, so a two-word title is paced as before.
   */
  return Math.max(QUIZ_TITLE_SECONDS, Number((spokenSeconds(title) + 0.35).toFixed(2)));
}

export function revealSecondsFor(item: { answer: string; aside?: string | null }): number {
  /*
   * The answer, then the gap before the aside, then the aside, then a moment
   * to land. Summed as separate lines rather than as one long one, because two
   * short lines are slower than one line of the same total length — which is
   * exactly the floor `spokenSeconds` exists to model.
   */
  const answer = spokenSeconds(item.answer);
  const aside = item.aside ? asideGapFor(item.answer) + spokenSeconds(item.aside) : 0;
  return Math.max(QUIZ_REVEAL_SECONDS, Number((answer + aside + 0.6).toFixed(2)));
}

/**
 * §312. When the fact that follows an answer may start.
 *
 * Derived from the answer rather than a constant: a one-word answer and a
 * twelve-word one do not finish at the same time, and a fixed gap has to be
 * wrong for one of them. Plus a short beat, so the two read as one thought
 * arriving in two parts rather than as two separate statements.
 */
export function asideGapFor(answer: string): number {
  return Number((spokenSeconds(answer) + 0.3).toFixed(2));
}

/**
 * Total runtime for a quiz.
 *
 * Exported because the render row's `durationInFrames` is decided before the
 * component runs, and a composition whose length does not match its content
 * either clips the last answer or ends on dead air — both of which look like a
 * bug rather than an edit.
 */
export function quizDurationSeconds(
  questionCount: number,
  countdown = QUIZ_COUNTDOWN_SECONDS,
  reveal = QUIZ_REVEAL_SECONDS,
): number {
  return QUIZ_TITLE_SECONDS + questionCount * secondsPerQuestion(countdown, reveal);
}

/**
 * §312. The runtime of a specific quiz, where each reveal is as long as it needs.
 *
 * `quizDurationSeconds` multiplies one length by a count, which is only right
 * when every question holds for the same time. Once a reveal carries a fact
 * they do not, and a composition sized by the average ends mid-sentence on the
 * long ones.
 */
export function quizDurationFor(
  questions: Array<{ answer: string; aside?: string | null }>,
  countdown = QUIZ_COUNTDOWN_SECONDS,
  title = '',
): number {
  return questions.reduce(
    (total, q) => total + QUIZ_QUESTION_SECONDS + countdown + revealSecondsFor(q),
    titleSecondsFor(title),
  );
}

const face = (t: RenderTypography, role: 'display' | 'body' | 'label') => ({
  fontFamily: t[role].family,
  fontWeight: t[role].weight,
});

/** Room under the question for the count, and then for the source. */
const FOOT_HEIGHT = 236;

/**
 * The ground a reveal lands on.
 *
 * Always across the light and dark divide from its question, so the answer
 * changes the whole frame and not only one bar in it.
 */
export function revealGroundFor(question: GroundId, index: number): GroundId {
  if (question === 'paper' || question === 'tint') return index % 2 === 0 ? 'primary' : 'accent';
  return index % 2 === 0 ? 'tint' : 'paper';
}

/** What the viewer sees until the answer: the question, and time running out. */
const Asking: React.FC<{
  children: React.ReactNode;
  palette: QuizPalette;
  /** Null over a photograph, which shows through. */
  ground: StageGround | null;
  type: RenderTypography;
  countdownSeconds: number;
}> = ({ children, palette, ground, type, countdownSeconds }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  /*
   * Counted from the end of the question. `useCurrentFrame` counts from the
   * sequence, and the first version burned 3-2-1 while the question was still
   * being read.
   */
  const elapsed = Math.max(0, frame / fps - QUIZ_QUESTION_SECONDS);
  const running = frame / fps >= QUIZ_QUESTION_SECONDS;
  const left = Math.max(0, 1 - elapsed / countdownSeconds);
  const shown = Math.max(1, Math.ceil(countdownSeconds - elapsed));
  const tick = motionAt('emphasis', Math.round((elapsed % 1) * fps), fps);
  return (
    <AbsoluteFill style={{ backgroundColor: ground?.bg ?? 'transparent' }}>
      {/*
        §584. The countdown is the frame itself, draining. A small ring at the
        foot had to be looked at, and a viewer is reading the question.
      */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: '100%',
          backgroundColor: ground ? blend(ground.bg, ground.fg, 0.08) : 'rgba(255,255,255,0.14)',
          transform: `scaleY(${left.toFixed(5)})`,
          transformOrigin: 'bottom',
        }}
      />
      {children}
      {running ? (
        <span
          style={{
            position: 'absolute',
            left: SAFE.left,
            bottom: SAFE.bottom + 56,
            fontSize: 220,
            lineHeight: 0.9,
            color: palette.fg,
            transform: `scale(${(0.8 + 0.2 * tick).toFixed(4)})`,
            transformOrigin: 'left bottom',
            ...face(type, 'display'),
          }}
        >
          {shown}
        </span>
      ) : null}
    </AbsoluteFill>
  );
};

/** The answer on its own, when there were no options to fill. */
const AnswerAlone: React.FC<{
  item: QuizQuestion;
  palette: QuizPalette;
  type: RenderTypography;
  box: { width: number; height: number };
  at: number;
}> = ({ item, palette, type, box, at }) => {
  const asked = fitType(item.question, { width: box.width, height: 170 }, { max: 64, min: 44, family: type.display.family, lineHeight: 1.1 });
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 40 }}>
      <span style={{ fontSize: asked, lineHeight: 1.08, color: palette.dimmed, ...face(type, 'display') }}>{item.question}</span>
      <span
        style={{
          fontSize: fitType(item.answer, { width: box.width, height: box.height - 260 }, { max: 380, min: 64, family: type.display.family, lineHeight: 1.02 }),
          lineHeight: 1,
          letterSpacing: '-0.025em',
          textWrap: 'balance',
          color: palette.fg,
          transform: `scale(${(0.86 + 0.14 * at).toFixed(4)})`,
          transformOrigin: 'left top',
          ...face(type, 'display'),
        }}
      >
        {item.answer}
      </span>
    </div>
  );
};

/** Question, then countdown, then answer. One unit. */
const QuestionBeat: React.FC<{
  item: QuizQuestion;
  index: number;
  total: number;
  type: RenderTypography;
  countdownSeconds: number;
  /** §302. Which of the five treatments draws this one. */
  template: QuizTemplateId;
  /** Null when a photograph is behind the question. */
  asking: StageGround | null;
  answering: StageGround;
  photoPalette: QuizPalette;
  wordmark?: string | undefined;
}> = ({ item, index, total, type, countdownSeconds, template, asking, answering, photoPalette, wordmark }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const revealFrame = Math.round((QUIZ_QUESTION_SECONDS + countdownSeconds) * fps);
  const Template = QUIZ_TEMPLATE_COMPONENTS[template];
  const since = frame - revealFrame;
  const revealed = since >= 0;
  /* One frame ahead, so the first frame of the answer already shows it moving. */
  const sweep = revealed ? motionAt('handover', since + 1, fps) : 0;
  const land = revealed ? motionAt('emphasis', since, fps) : 0;
  const options = item.options ?? [];

  const box = {
    width: width - SAFE.left - SAFE.right,
    height: height - SAFE.top - SAFE.bottom - FOOT_HEIGHT - 72,
  };
  const askPalette = asking ? quizPaletteOn(asking) : photoPalette;
  const answerPalette = quizPaletteOn(answering);

  const body = (palette: QuizPalette, reveal: number) => (
    <div
      style={{
        position: 'absolute',
        left: SAFE.left,
        top: SAFE.top,
        width: box.width,
        height: box.height,
        display: 'flex',
        flexDirection: 'column',
        justifyContent: options.length > 0 ? 'center' : 'flex-start',
      }}
    >
      {reveal > 0 && options.length === 0 ? (
        <AnswerAlone item={item} palette={palette} type={type} box={box} at={land} />
      ) : (
        <Template
          question={item.question}
          options={options}
          correctIndex={item.correctIndex}
          type={type}
          arrive={(i) => (reveal > 0 ? 1 : motionAt('arrival', frame, fps, staggerDelay(i)))}
          reveal={reveal}
          index={index}
          total={total}
          palette={palette}
          box={box}
        />
      )}
    </div>
  );

  const name = (colour: string) =>
    wordmark ? (
      <span
        style={{ position: 'absolute', left: SAFE.left, bottom: SAFE.bottom - 8, fontSize: 30, fontWeight: 600, color: colour }}
      >
        {wordmark}
      </span>
    ) : null;

  /* §306. A second beat after the answer, so the reveal is one thought and the fact is another. */
  const asideAt = motionAt('arrival', since, fps, 0.5);

  return (
    <AbsoluteFill>
      <Asking palette={askPalette} ground={asking} type={type} countdownSeconds={countdownSeconds}>
        {body(askPalette, 0)}
        {name(askPalette.fg)}
      </Asking>
      {revealed ? (
        /*
         * §584. The answer arrives as a new ground sweeping up the frame with
         * the same layout on it, so nothing jumps and everything changes.
         */
        <AbsoluteFill
          style={{ backgroundColor: answering.bg, clipPath: `inset(${((1 - sweep) * 100).toFixed(3)}% 0 0 0)` }}
        >
          {body(answerPalette, Math.max(0.001, land))}
          <div
            style={{
              position: 'absolute',
              left: SAFE.left,
              width: box.width,
              bottom: SAFE.bottom + 48,
              height: FOOT_HEIGHT,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              gap: 16,
            }}
          >
            {item.aside ? (
              <span
                style={{
                  fontSize: fitType(item.aside, { width: box.width, height: 170 }, { max: 48, min: 34, family: type.body.family, lineHeight: 1.2 }),
                  lineHeight: 1.2,
                  color: answerPalette.fg,
                  opacity: asideAt,
                  transform: `translateY(${((1 - asideAt) * 24).toFixed(2)}px)`,
                  ...face(type, 'body'),
                }}
              >
                {item.aside}
              </span>
            ) : null}
            {item.source ? (
              <span style={{ fontSize: 28, lineHeight: 1.2, color: answerPalette.dimmed, ...face(type, 'body') }}>
                {item.source}
              </span>
            ) : null}
          </div>
          {name(answerPalette.dimmed)}
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  );
};

export const QuizVideo: React.FC<QuizVideoProps> = ({
  brand,
  typography,
  title,
  questions,
  countdownSeconds = QUIZ_COUNTDOWN_SECONDS,
  audioSrc,
  wordmark,
  backgroundDataUri,
  backgroundLuminance,
  forceTemplate,
  treatments,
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

  /*
   * §302. A treatment per question, chosen once for the whole piece so it is
   * stable across a re-render, and chosen with the running history so five
   * questions cycle through the treatments that fit rather than repeating one.
   */
  const photoPalette = React.useMemo(() => quizPalette(brand, true), [brand]);
  const grounds = React.useMemo(() => stageGrounds(brand), [brand]);
  const groundIds = React.useMemo(
    () => groundsForScenes(['hook', ...questions.map(() => 'detail')], title),
    [questions, title],
  );

  const templates = React.useMemo(() => {
    /*
     * §394. Chosen upstream where history is knowable. The local walk below is
     * the fallback for the Remotion studio, where there is none.
     */
    if (treatments && treatments.length >= questions.length) {
      return questions.map((_, i) => treatments[i]!);
    }

    const used: QuizTemplateId[] = [];
    return questions.map((q) => {
      const options = q.options ?? [];
      const isTrueFalse =
        options.length === 2 &&
        options.every((o) => ['true', 'false'].includes(o.trim().toLowerCase()));
      const { template } = forceTemplate
        ? { template: forceTemplate }
        : chooseQuizTemplate({ optionCount: options.length, isTrueFalse, recent: used });
      used.unshift(template);
      return template;
    });
  }, [questions, forceTemplate, treatments]);

  /* §294. A photograph behind the title and every question. The answers cover it. */
  const photo = backgroundDataUri ? (
        <>
          <img
            src={backgroundDataUri}
            alt=""
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <AbsoluteFill
            style={{
              backgroundImage:
                /*
                 * §301/§315. Scaled to this photograph. The quiz kept its own
                 * hardcoded three stops — §301 changed `Stage`, which the quiz
                 * does not use — so a bright picture and a dark one got the
                 * same scrim here long after that was fixed everywhere else.
                 */
                (() => {
                  const lum = backgroundLuminance ?? 0.5;
                  const bottom = Math.min(0.92, Math.max(0.6, 0.55 + lum * 0.5));
                  const middle = Math.min(0.7, Math.max(0.3, bottom - 0.28));
                  const top = Math.min(0.45, Math.max(0.12, bottom - 0.52));
                  return `linear-gradient(to bottom, rgba(0,0,0,${top}) 0%, rgba(0,0,0,${middle}) 45%, rgba(0,0,0,${bottom}) 100%)`;
                })(),
            }}
          />
        </>
      ) : null;

  const titleFrames = Math.round(titleSecondsFor(title) * fps);

  return (
    <AbsoluteFill
      style={{
        backgroundColor: brand.background,
        color: backgroundDataUri ? '#FFFFFF' : brand.ink,
        fontFamily: brand.bodyFont,
      }}
    >
      <Fonts />
      {audioSrc ? <Audio src={audioSrc} /> : null}

      {photo}

      {/*
        The title card is the hook and holds from frame 0, §274's rule. Drawn by
        the same scene the narrative formats open with.
      */}
      <Sequence durationInFrames={titleFrames}>
        <Scene
          text={title}
          kicker={`${questions.length} ${questions.length === 1 ? 'question' : 'questions'}`}
          seconds={titleFrames / fps}
          role="hook"
          hold={false}
          motion={{
            entrance: 'cascade',
            camera: 'still',
            transitionOut: 'cut',
            entranceSeconds: 0.3,
            cameraAmount: 1,
            direction: { x: 0, y: 0 },
          }}
          layout={sceneLayout({
            treatment: 'statement',
            picture: Boolean(backgroundDataUri),
            kicker: true,
            device: false,
            frame: { width, height },
          })}
          ground={grounds[groundIds[0]!]}
          onPicture={{
            fg: photoPalette.fg,
            waiting: photoPalette.fg,
            mark: photoPalette.accent,
            strike: brand.primary,
            soft: photoPalette.fg,
            plate: photoPalette.plate,
          }}
          type={type}
          device={null}
          picture={photo}
          first
          arrivedMoving={false}
          dissolving={Infinity}
          continues={false}
        />
        {wordmark ? (
          <span
            style={{
              position: 'absolute',
              left: SAFE.left,
              bottom: SAFE.bottom - 8,
              fontSize: 30,
              fontWeight: 600,
              color: backgroundDataUri ? photoPalette.fg : grounds[groundIds[0]!].soft,
            }}
          >
            {wordmark}
          </span>
        ) : null}
      </Sequence>

      {questions.map((item, i) => {
        /*
         * §312. Each question is as long as its own reveal needs, so a beat
         * begins where the previous one ended rather than on a fixed grid.
         */
        const reveal = revealSecondsFor(item);
        const from =
          titleFrames +
          Math.round(
            fps *
              questions
                .slice(0, i)
                .reduce(
                  (t, q) => t + QUIZ_QUESTION_SECONDS + countdownSeconds + revealSecondsFor(q),
                  0,
                ),
          );
        const durationInFrames = Math.round(
          fps * (QUIZ_QUESTION_SECONDS + countdownSeconds + reveal),
        );
        return (
        <Sequence
          key={`${item.question}-${i}`}
          from={from}
          durationInFrames={durationInFrames}
        >
          <QuestionBeat
            item={item}
            index={i}
            total={questions.length}
            type={type}
            countdownSeconds={countdownSeconds}
            template={templates[i]!}
            asking={backgroundDataUri ? null : grounds[groundIds[i + 1]!]}
            answering={grounds[revealGroundFor(groundIds[i + 1]!, i)]}
            photoPalette={photoPalette}
            wordmark={wordmark}
          />
        </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
