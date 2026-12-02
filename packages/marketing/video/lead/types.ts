/** Serialisable props for the three RecipeFix lead films (intro, trivia, story). */

/** A red-pen mark placed on a capture, in fractions of the capture image, drawn `at` frames into the scene. */
export interface LeadPen {
  kind: 'ring' | 'underline' | 'strike';
  at: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface LeadImage {
  /** File under public/, already cropped (and masked where a photo was in frame). */
  src: string;
  w: number;
  h: number;
}

export type LeadScene =
  | { id: string; from: number; frames: number; kind: 'title'; title: string; sub?: string; underline?: [number, number, number, number]; strike?: { old: string; now: string } }
  | {
      id: string;
      from: number;
      frames: number;
      kind: 'shot';
      image: LeadImage;
      /** Card width in canvas px (default 1000, centred). */
      vw?: number;
      /** Viewport the capture is seen through, canvas px. */
      view: { y: number; h: number };
      zoom: [number, number];
      /** Camera centre on the capture (fractions), start and end. */
      focus: [[number, number], [number, number]];
      pens?: LeadPen[];
      /** Story only: the loop beat this shot belongs to, set large above the capture. */
      beat?: string;
      /** Second illustration strip under the capture (trivia method scene). */
      pan?: { y: number; offAt: number };
    }
  | { id: string; from: number; frames: number; kind: 'illus'; illus: 'prompt' | 'options'; revealAt?: number }
  | { id: string; from: number; frames: number; kind: 'end'; line: string };

export interface LeadCaption {
  text: string;
  /** Absolute frames. */
  from: number;
  to: number;
}

export interface LeadProps {
  scenes: LeadScene[];
  captions: LeadCaption[];
  audio: string | null;
  /** Total frames (narration length plus the end hold). */
  frames: number;
}

/** The caption plate: solid near-black, light type, fully inside the safe box (x 120 to 900, y 270 to 1250). */
export const CAPTION = { x: 120, width: 780, bottom: 1235, size: 54 } as const;
