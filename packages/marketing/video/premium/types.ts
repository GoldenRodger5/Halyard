/**
 * The film's data contract, shared by the Node side (src/formats/film.ts,
 * which builds and QA-checks it) and the browser side (RecipeFixFilm.tsx,
 * which only draws it). Plain data: everything here survives JSON.
 */
import type { CameraKey, StageLayout } from './Stage.js';
import type { TransitionName } from './motion.js';

export type Cut = 'appstore' | 'wide';

/** A red-pen mark in FOOTAGE pixels; frames relative to the shot start. */
export type PenSpec =
  | { kind: 'strike' | 'underline'; from: [number, number]; to: [number, number]; at: number; dur?: number; out?: number; seed?: number; width?: number }
  | { kind: 'circle'; center: [number, number]; rx: number; ry: number; at: number; dur?: number; out?: number; seed?: number; width?: number }
  | { kind: 'tick'; origin: [number, number]; size: number; at: number; dur?: number; out?: number; seed?: number; width?: number };

/** A canvas-space note in the pen's hand, optionally with an arrow to a footage point. */
export interface NoteSpec {
  text: string;
  x: number;
  y: number;
  at: number;
  out?: number;
  size?: number;
  width?: number;
  rotate?: number;
  align?: 'left' | 'right' | 'center';
  /** Paper tag behind the note (for a label that sits over footage). */
  tag?: boolean;
  arrow?: { from: [number, number]; to: [number, number]; bend?: number };
}

export interface CaptionSpec {
  kicker?: string;
  text: string;
  /** Frame (in shot) the caption starts; default 4. */
  at?: number;
  /** Frame (in shot) it is gone by; default the shot's end. */
  out?: number;
}

export interface FilmShot {
  id: string;
  /** Seconds into the footage this shot starts (played at 1×). */
  trimBefore: number;
  /** Frames on screen, including the outgoing transition overlap. */
  frames: number;
  camera: CameraKey[];
  pens: PenSpec[];
  notes: NoteSpec[];
  captions: CaptionSpec[];
  /** Transition INTO this shot from the previous one. */
  transitionIn?: TransitionName;
  /** Honest-trim marker shown at the start of this shot. */
  trim?: string;
}

export interface FilmProps {
  cut: Cut;
  width: number;
  height: number;
  footage: { src: string; size: [number, number] };
  layout: StageLayout;
  frame: 'device' | 'screen';
  /** Camera moves inside the resting screen rectangle (App Store cut). */
  clip: boolean;
  /** Where captions sit (canvas px). */
  captionBox: { x: number; y: number; width: number; size: number; align: 'left' | 'center' };
  shots: FilmShot[];
  outro: { frames: number; line: string; fine?: string; transitionIn?: TransitionName };
}

/** Total length of a film: shots plus outro, minus every transition overlap. */
export function filmFrames(p: Pick<FilmProps, 'shots' | 'outro'>, transitionFrames: (t: TransitionName | undefined) => number): number {
  const items = [...p.shots.map((s) => ({ frames: s.frames, t: s.transitionIn })), { frames: p.outro.frames, t: p.outro.transitionIn }];
  return items.reduce((a, it, i) => a + it.frames - (i === 0 ? 0 : transitionFrames(it.t)), 0);
}

/** Where each shot starts on the film's timeline (frames), for QA sampling. */
export function shotStarts(p: Pick<FilmProps, 'shots' | 'outro'>, transitionFrames: (t: TransitionName | undefined) => number): number[] {
  const out: number[] = [];
  let t = 0;
  const all = [...p.shots.map((s) => ({ frames: s.frames, t: s.transitionIn })), { frames: p.outro.frames, t: p.outro.transitionIn }];
  all.forEach((it, i) => {
    if (i > 0) t -= transitionFrames(it.t);
    out.push(t);
    t += it.frames;
  });
  return out;
}

/** Frames each named transition overlaps (must match motion.ts transitionPreset). */
export const TRANSITION_FRAMES: Record<TransitionName, number> = { dissolve: 15, slide: 21, wipe: 18, cut: 1 };
export const transitionFramesOf = (t: TransitionName | undefined) => (t ? TRANSITION_FRAMES[t] : TRANSITION_FRAMES.dissolve);
