/**
 * RecipeFix product film: real footage on paper, an eased camera, red-pen
 * annotation, serif captions and an end card. One component draws every cut
 * (App Store 886×1920, 16:9, 9:16 social); the cut only changes the layout
 * numbers, which src/formats/film.ts computes.
 */
import React from 'react';
import { AbsoluteFill } from 'remotion';
import { TransitionSeries } from '@remotion/transitions';
import { FilmCaption, FontFaces, EndCard, TrimMark } from './Cards.js';
import { transitionPreset } from './motion.js';
import { MarginNote, PenArrow, PenCircle, PenStrike, PenTick, PenUnderline } from './RedPen.js';
import { Paper, ScreenStage } from './Stage.js';
import type { FilmProps, FilmShot, PenSpec } from './types.js';

const Pen: React.FC<{ spec: PenSpec }> = ({ spec }) => {
  switch (spec.kind) {
    case 'strike':
      return <PenStrike {...spec} />;
    case 'underline':
      return <PenUnderline {...spec} />;
    case 'circle':
      return <PenCircle {...spec} />;
    case 'tick':
      return <PenTick {...spec} />;
  }
};

const Shot: React.FC<{ shot: FilmShot; p: FilmProps }> = ({ shot, p }) => (
  <AbsoluteFill>
    <Paper />
    <ScreenStage
      src={p.footage.src}
      size={p.footage.size}
      trimBefore={shot.trimBefore}
      layout={p.layout}
      camera={shot.camera}
      frame={p.frame}
      clip={p.clip}
      margin={
        <>
          {shot.notes.map((n, i) => (
            <React.Fragment key={i}>
              <MarginNote text={n.text} x={n.x} y={n.y} at={n.at} out={n.out} size={n.size} width={n.width} rotate={n.rotate} align={n.align} tag={n.tag} />
              {n.arrow ? <PenArrow from={n.arrow.from} toFootage={n.arrow.to} bend={n.arrow.bend} at={n.at + 6} out={n.out} /> : null}
            </React.Fragment>
          ))}
        </>
      }
    >
      {shot.pens.map((s, i) => (
        <Pen key={i} spec={s} />
      ))}
    </ScreenStage>
    {shot.captions.map((c, i) => (
      <FilmCaption key={i} text={c.text} kicker={c.kicker} at={c.at ?? 4} out={c.out ?? shot.frames - 2} x={p.captionBox.x} y={p.captionBox.y} width={p.captionBox.width} size={p.captionBox.size} align={p.captionBox.align} />
    ))}
    {shot.trim ? <TrimMark at={2} out={Math.min(shot.frames - 4, 46)} text={shot.trim} x={p.layout.x + (p.footage.size[0] * p.layout.scale) / 2} y={p.layout.y + p.footage.size[1] * p.layout.scale * 0.62} size={p.cut === 'wide' ? 22 : 26} /> : null}
  </AbsoluteFill>
);

export const RecipeFixFilm: React.FC<FilmProps> = (p) => (
  <AbsoluteFill style={{ background: '#F7F4ED' }}>
    <FontFaces />
    <TransitionSeries>
      {p.shots.map((shot, i) => (
        <React.Fragment key={shot.id}>
          {i > 0 ? <TransitionSeries.Transition {...transitionPreset(shot.transitionIn ?? 'dissolve')} /> : null}
          <TransitionSeries.Sequence durationInFrames={shot.frames} name={shot.id}>
            <Shot shot={shot} p={p} />
          </TransitionSeries.Sequence>
        </React.Fragment>
      ))}
      <TransitionSeries.Transition {...transitionPreset(p.outro.transitionIn ?? 'dissolve')} />
      <TransitionSeries.Sequence durationInFrames={p.outro.frames} name="end-card">
        <AbsoluteFill>
          <Paper />
          <EndCard at={6} line={p.outro.line} fine={p.outro.fine} width={p.width} height={p.height} scale={p.cut === 'wide' ? 0.9 : 1} />
        </AbsoluteFill>
      </TransitionSeries.Sequence>
    </TransitionSeries>
  </AbsoluteFill>
);
