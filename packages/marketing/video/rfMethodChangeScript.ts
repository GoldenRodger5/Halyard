/** "The step that had to change": the script for RfMethodChange. Pure data, no Remotion import, so the run script can derive the
 * soundtrack cues and the caption boxes from the same numbers the picture uses.
 *
 * Every word comes from the recorded Cook with AI capture (2026-11-25 evaluation, web app, test images) or the product evidence pack.
 * Coordinates are CAPTURE pixels (720 x 1564) unless noted: pen marks ride the camera.
 */
export const FPS = 30;
export const TOTAL_FRAMES = 1200;
export const CAP = { w: 720, h: 1564 } as const;
/** The macro window on the 1080 x 1920 canvas. */
export const WIN = { x: 110, y: 530, w: 820, h: 1170 } as const;
/** Where the focus point sits inside the window: high, so the notes tag below it never covers the line being read. */
export const ANCHOR = { x: 410, y: 380 } as const;
/** The paper tag the notes are written on, over the foot of the window. Text sits inside x 140 to 900. */
export const NOTE_ZONE = { x0: 110, y0: 1090, x1: 930, y1: 1250 } as const;
export const HEAD_ZONE = { x0: 120, y0: 270, x1: 900, y1: 515 } as const;

export interface Cam { at: number; dur?: number; focus: [number, number]; zoom: number }
export interface Pen { at: number; dur?: number; seed: number; kind: 'circle' | 'line'; c?: [number, number]; rx?: number; ry?: number; a?: [number, number]; b?: [number, number] }
export interface Note { text: string; at: number; out?: number; size?: number }
export interface Beat {
  id: string;
  from: number;
  frames: number;
  kicker: string;
  head: [string, string];
  still: string;
  camera: Cam[];
  pens: Pen[];
  notes: Note[];
  /** A plain statement set in the note zone instead of pen notes. */
  statement?: { text: string; at: number };
}

const STILL = (t: string) => `cap/f_${t}.png`;

export const BEATS: Beat[] = [
  { id: 'hook', from: 0, frames: 108, kicker: 'RECORDED EXAMPLE', head: ['One ingredient added.', 'Two steps rewritten.'], still: STILL('22.5'),
    camera: [{ at: 0, focus: [310, 830], zoom: 1.35 }, { at: 100, dur: 100, focus: [310, 872], zoom: 1.6 }],
    pens: [{ at: -40, seed: 11, kind: 'circle', c: [275, 868], rx: 178, ry: 27 }, { at: -30, seed: 12, kind: 'line', a: [123, 813], b: [531, 813] }],
    notes: [{ text: 'Steps 2 and 3, in the app’s own words.', at: -70 }] },
  { id: 'packages', from: 108, frames: 135, kicker: 'THE PROBLEM', head: ['Dinner for two,', 'from three packages.'], still: STILL('5.5'),
    camera: [{ at: 0, focus: [410, 400], zoom: 1.2 }, { at: 120, dur: 120, focus: [420, 410], zoom: 1.32 }],
    pens: [{ at: 14, dur: 22, seed: 21, kind: 'circle', c: [457, 342], rx: 262, ry: 86 }, { at: 44, seed: 22, kind: 'line', a: [155, 484], b: [605, 484] }, { at: 56, seed: 23, kind: 'line', a: [155, 527], b: [222, 527] }],
    notes: [{ text: 'Three flat test labels, and one question.', at: 18 }] },
  { id: 'goal', from: 243, frames: 96, kicker: 'THE PROBLEM', head: ['At least 35 g protein.', 'Under 650 cal.'], still: STILL('18.5'),
    camera: [{ at: 0, focus: [330, 1360], zoom: 1.7 }, { at: 90, dur: 90, focus: [330, 1355], zoom: 1.88 }],
    pens: [{ at: 14, seed: 31, kind: 'line', a: [145, 1352], b: [513, 1352] }, { at: 30, seed: 32, kind: 'line', a: [145, 1394], b: [250, 1394] }],
    notes: [{ text: 'The goal, typed as one sentence.', at: 16 }] },
  { id: 'added', from: 339, frames: 132, kicker: 'WHAT CHANGED', head: ['It added one line,', 'and says why.'], still: STILL('28'),
    camera: [{ at: 0, focus: [300, 720], zoom: 1.15 }, { at: 110, dur: 110, focus: [300, 762], zoom: 1.25 }],
    pens: [{ at: 12, dur: 24, seed: 41, kind: 'circle', c: [230, 700], rx: 224, ry: 30 }, { at: 52, seed: 42, kind: 'line', a: [275, 774], b: [658, 774] }],
    notes: [{ text: 'Added to the ingredients, with a Why? note.', at: 14 }] },
  { id: 'step2', from: 471, frames: 225, kicker: 'THE METHOD', head: ['Step 2 is rewritten.', 'Cover it. Keep it low.'], still: STILL('30'),
    camera: [{ at: 0, focus: [195, 300], zoom: 1.5 }, { at: 58, dur: 58, focus: [195, 440], zoom: 2.0 }, { at: 120, dur: 62, focus: [387, 545], zoom: 1.2 }, { at: 205, dur: 80, focus: [387, 700], zoom: 1.2 }],
    pens: [
      { at: 60, dur: 18, seed: 51, kind: 'circle', c: [42, 430], rx: 30, ry: 33 },
      { at: 128, seed: 52, kind: 'line', a: [345, 526], b: [680, 526] }, { at: 136, seed: 53, kind: 'line', a: [103, 569], b: [325, 569] },
      { at: 144, seed: 54, kind: 'line', a: [465, 569], b: [679, 569] }, { at: 152, seed: 55, kind: 'line', a: [143, 611], b: [590, 611] },
      { at: 190, seed: 56, kind: 'line', a: [337, 737], b: [668, 737] }, { at: 198, seed: 57, kind: 'line', a: [103, 779], b: [178, 779] },
    ],
    notes: [{ text: 'Step 2, rewritten.', at: 62, out: 118 }, { text: 'Covered, medium-low heat, stirred every 2 to 3 minutes.', at: 122, out: 188 }, { text: 'Sauce too thick? Water, 2 tablespoons at a time.', at: 192 }] },
  { id: 'step3', from: 696, frames: 165, kicker: 'THE METHOD', head: ['Step 3 changed too:', 'cheese off the heat.'], still: STILL('30'),
    camera: [{ at: 0, focus: [195, 900], zoom: 2.0 }, { at: 70, dur: 60, focus: [387, 1050], zoom: 1.2 }, { at: 150, dur: 70, focus: [387, 1200], zoom: 1.2 }],
    pens: [
      { at: 8, dur: 18, seed: 61, kind: 'circle', c: [42, 830], rx: 30, ry: 33 },
      { at: 78, seed: 62, kind: 'line', a: [103, 1056], b: [603, 1056] }, { at: 88, seed: 63, kind: 'line', a: [103, 1098], b: [540, 1098] },
      { at: 140, dur: 24, seed: 64, kind: 'circle', c: [385, 1285], rx: 300, ry: 52 },
    ],
    notes: [{ text: 'Step 3, rewritten too.', at: 8, out: 70 }, { text: 'The cottage cheese is folded in after the heat is off.', at: 74, out: 138 }, { text: 'Its own note: so it warms gently without separating.', at: 142 }] },
  { id: 'ask', from: 861, frames: 108, kicker: 'COOK WITH AI', head: ['Ask mid-cook.', 'It answers from step 3.'], still: STILL('37.5'),
    camera: [{ at: 0, focus: [380, 890], zoom: 1.12 }, { at: 100, dur: 100, focus: [380, 1070], zoom: 1.15 }],
    pens: [{ at: 30, dur: 18, seed: 71, kind: 'circle', c: [150, 955], rx: 78, ry: 25 }, { at: 70, seed: 72, kind: 'line', a: [92, 1258], b: [355, 1258] }],
    notes: [{ text: 'Asked: when should I add the spinach?', at: 8, out: 62 }, { text: 'It quotes step 3, from your recipe.', at: 66 }] },
  { id: 'numbers', from: 969, frames: 114, kicker: 'THE HONEST NUMBERS', head: ['Estimates, per serving.', 'For this one recipe.'], still: STILL('37.5'),
    camera: [{ at: 0, focus: [400, 640], zoom: 1.25 }, { at: 110, dur: 110, focus: [400, 650], zoom: 1.35 }],
    pens: [{ at: 14, dur: 22, seed: 81, kind: 'circle', c: [340, 513], rx: 238, ry: 31 }, { at: 44, seed: 82, kind: 'line', a: [123, 618], b: [485, 618] }],
    notes: [],
    statement: { text: 'Estimate, in this recorded example: 38 g protein, 641 calories per serving. Not a promise for any other recipe.', at: 6 } },
];

export const END = { from: 1083, frames: 117, disclosureAt: 1083 + 62 };
export const END_LINES = {
  head1: 'Cook with AI is part of Plus.',
  head2: 'Adapting a recipe is free to start.',
  product: 'Ingredients and steps, rewritten.',
  url: 'recipefix.app',
  disclosure: 'Recorded Nov 25 evaluation using test images. Recipe and estimates are excerpts, not live AI. Package photos are flat test labels.',
};

/** The last frame at which any caption is still arriving, in seconds (the picture holds after it). */
export const LAST_CAPTION_AT = (END.disclosureAt + 14) / FPS;
export const SOUND_SECONDS = TOTAL_FRAMES / FPS;
