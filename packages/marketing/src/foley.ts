/** Original synthesized foley for Halyard films: every sound is generated from ffmpeg lavfi
 * expressions (sines, noise, envelopes). No samples, no libraries, no network, no licence debt.
 * An episode lists cues {kind, at seconds, gain}; this renders each distinct sound once and
 * mixes narration + cues into one stereo bed (the existing loudnorm pass runs afterwards).
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';

export type FoleyKind = 'tick' | 'tock' | 'ding' | 'sizzle' | 'thump' | 'whoosh' | 'slice' | 'growl' | 'pop' | 'boing' | 'clack' | 'gulp' | 'stamp' | 'riser' | 'swell' | 'plink' | 'whistle' | 'pour' | 'splash' | 'slosh' | 'gasp' | 'squeak' | 'glug' | 'room' | 'hum' | 'creak' | 'chew' | 'click' | 'clink';
export interface FoleyCue { kind: FoleyKind; at: number; gain?: number; seconds?: number }

/** [lavfi source, optional filter chain, default seconds] — generated, never sampled. */
/** `af` may depend on the rendered length, so a held sound's fade-out sits at its end, not at a fixed time. */
const RECIPES: Record<FoleyKind, { src: (d: number) => string; af?: string | ((d: number) => string); seconds: number }> = {
  tick: { src: (d) => `aevalsrc=sin(2*PI*2600*t)*exp(-110*t):s=48000:d=${d}`, seconds: 0.07 },
  tock: { src: (d) => `aevalsrc=sin(2*PI*1750*t)*exp(-90*t):s=48000:d=${d}`, seconds: 0.08 },
  ding: { src: (d) => `aevalsrc=(sin(2*PI*1760*t)+0.5*sin(2*PI*2637*t)+0.25*sin(2*PI*3520*t))*exp(-4.5*t)*(0.55+0.45*sin(2*PI*38*t)):s=48000:d=${d}`, seconds: 1.4 },
  sizzle: { src: (d) => `anoisesrc=d=${d}:c=white:r=48000:a=0.9`, af: 'highpass=f=2800,lowpass=f=11000,tremolo=f=31:d=0.7,afade=t=in:d=0.12,afade=t=out:st=0.3:d=0.5', seconds: 1.0 },
  thump: { src: (d) => `aevalsrc=sin(2*PI*(95-40*t)*t)*exp(-16*t):s=48000:d=${d}`, seconds: 0.35 },
  whoosh: { src: (d) => `anoisesrc=d=${d}:c=pink:r=48000:a=0.9`, af: 'bandpass=f=1100:w=900,afade=t=in:d=0.18,afade=t=out:st=0.18:d=0.3', seconds: 0.5 },
  slice: { src: (d) => `anoisesrc=d=${d}:c=white:r=48000:a=0.9`, af: 'highpass=f=1800,lowpass=f=7500,afade=t=in:d=0.02,afade=t=out:st=0.05:d=0.22', seconds: 0.3 },
  growl: { src: (d) => `aevalsrc=sin(2*PI*(62+22*sin(2*PI*6*t))*t)*(0.6+0.4*sin(2*PI*9*t))*min(1\\,t*8)*exp(-1.5*t):s=48000:d=${d}`, seconds: 0.95 },
  pop: { src: (d) => `aevalsrc=sin(2*PI*(700-1100*t)*t)*exp(-26*t):s=48000:d=${d}`, seconds: 0.2 },
  boing: { src: (d) => `aevalsrc=sin(2*PI*(260+280*sin(2*PI*3.2*t))*t)*exp(-6*t):s=48000:d=${d}`, seconds: 0.5 },
  clack: { src: (d) => `aevalsrc=(sin(2*PI*900*t)+0.7*sin(2*PI*1430*t))*exp(-55*t):s=48000:d=${d}`, seconds: 0.15 },
  gulp: { src: (d) => `aevalsrc=sin(2*PI*(210-90*t/${d})*t)*exp(-9*t)*(1-0.5*sin(2*PI*14*t)):s=48000:d=${d}`, seconds: 0.3 },
  stamp: { src: (d) => `aevalsrc=(sin(2*PI*(130-60*t)*t)*exp(-12*t)+0.3*sin(2*PI*55*t)*exp(-6*t)):s=48000:d=${d}`, seconds: 0.5 },
  riser: { src: (d) => `aevalsrc=sin(2*PI*(300+900*t/${d})*t)*(t/${d})*0.8:s=48000:d=${d}`, af: 'afade=t=out:st=0.0:d=0.01', seconds: 1.0 },
  swell: { src: (d) => `aevalsrc=(sin(2*PI*196*t)+sin(2*PI*247*t)+sin(2*PI*294*t))*0.3*sin(PI*t/${d}):s=48000:d=${d}`, seconds: 1.6 },
  plink: { src: (d) => `aevalsrc=(sin(2*PI*1320*t)+0.4*sin(2*PI*1980*t))*exp(-14*t):s=48000:d=${d}`, seconds: 0.4 },
  whistle: { src: (d) => `aevalsrc=sin(2*PI*(1300+500*sin(2*PI*5*t))*t)*0.5*sin(PI*t/${d}):s=48000:d=${d}`, seconds: 0.7 },
  /** Liquid leaving a cup: pink noise through a band, amplitude-modulated into a burble, fading in and out. */
  pour: { src: (d) => `anoisesrc=d=${d}:c=pink:r=48000:a=0.9`, af: 'bandpass=f=1500:w=1800,tremolo=f=37:d=0.55,afade=t=in:d=0.08,afade=t=out:st=0.55:d=0.35', seconds: 0.9 },
  splash: { src: (d) => `anoisesrc=d=${d}:c=white:r=48000:a=0.9`, af: 'highpass=f=1400,lowpass=f=7000,afade=t=in:d=0.005,afade=t=out:st=0.03:d=0.22', seconds: 0.26 },
  slosh: { src: (d) => `anoisesrc=d=${d}:c=pink:r=48000:a=0.9`, af: 'bandpass=f=420:w=500,tremolo=f=6:d=0.8,afade=t=in:d=0.05,afade=t=out:st=0.25:d=0.35', seconds: 0.6 },
  gasp: { src: (d) => `aevalsrc=(sin(2*PI*(520+520*t/${d})*t)+0.4*sin(2*PI*(1040+1040*t/${d})*t))*sin(PI*t/${d})*0.7:s=48000:d=${d}`, seconds: 0.2 },
  squeak: { src: (d) => `aevalsrc=sin(2*PI*(1500+1400*t/${d})*t)*exp(-9*t)*0.7:s=48000:d=${d}`, seconds: 0.14 },
  /** A quiet room: low brown noise, so silence between gags is a place and not a hole. */
  room: { src: (d) => `anoisesrc=d=${d}:c=brown:r=48000:a=0.9`, af: 'lowpass=f=420,volume=0.5', seconds: 9.6 },
  /** A refrigerator's compressor: 60 Hz with two harmonics, steady and low, held for the whole cue (fade in 0.4 s, out over the last 0.4 s). */
  hum: { src: (d) => `aevalsrc=(sin(2*PI*60*t)+0.5*sin(2*PI*120*t)+0.2*sin(2*PI*180*t))*0.55:s=48000:d=${d}`, af: (d) => `afade=t=in:d=${Math.min(0.4, d / 4)},afade=t=out:st=${Math.max(0, d - Math.min(0.4, d / 4)).toFixed(3)}:d=${Math.min(0.4, d / 4)}`, seconds: 5 },
  /** A hinge: pink noise through a narrow band, shuddering. */
  creak: { src: (d) => `anoisesrc=d=${d}:c=pink:r=48000:a=0.9`, af: 'bandpass=f=720:w=260,tremolo=f=15:d=0.95,afade=t=in:d=0.1,afade=t=out:st=0.4:d=0.4', seconds: 0.8 },
  /** One soft chew: low-passed noise, a short muffled burst. */
  chew: { src: (d) => `anoisesrc=d=${d}:c=brown:r=48000:a=0.9`, af: 'lowpass=f=900,tremolo=f=9:d=1,afade=t=in:d=0.02,afade=t=out:st=0.12:d=0.2', seconds: 0.35 },
  /** A light switch. */
  click: { src: (d) => `aevalsrc=(sin(2*PI*3200*t)+0.5*sin(2*PI*1500*t))*exp(-380*t):s=48000:d=${d}`, seconds: 0.08 },
  /** A fork against a plate. */
  clink: { src: (d) => `aevalsrc=(sin(2*PI*3100*t)+0.6*sin(2*PI*4700*t))*exp(-18*t):s=48000:d=${d}`, seconds: 0.5 },
  glug: { src: (d) => `aevalsrc=sin(2*PI*(170+260*t)*t)*exp(-7*t)*(0.65+0.35*sin(2*PI*22*t)):s=48000:d=${d}`, seconds: 0.35 },
};

const sha = (file: string) => createHash('sha256').update(readFileSync(file)).digest('hex');

/** Renders each distinct (kind, seconds) once under `dir`; returns placed inputs and an asset record per file. */
export function renderFoley(dir: string, cues: readonly FoleyCue[]) {
  mkdirSync(dir, { recursive: true });
  const made = new Map<string, string>();
  const inputs = cues.map((cue) => {
    const recipe = RECIPES[cue.kind];
    if (!recipe || !Number.isFinite(cue.at) || cue.at < 0) throw new Error(`Foley cue is not renderable: ${JSON.stringify(cue)}`);
    const seconds = cue.seconds ?? recipe.seconds;
    const key = `${cue.kind}-${seconds}`;
    if (!made.has(key)) {
      const file = path.join(dir, `foley-${key}.wav`);
      const af = typeof recipe.af === 'function' ? recipe.af(seconds) : recipe.af;
      const filters = ['volume=0.9', af].filter(Boolean).join(',');
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', recipe.src(seconds), '-af', filters, '-ar', '48000', '-ac', '1', file]);
      made.set(key, file);
    }
    return { file: made.get(key)!, at: cue.at, gain: cue.gain ?? 0.3 };
  });
  const assets = [...made.entries()].map(([key, file]) => ({ id: path.basename(file), sha256: sha(file), licence: 'first-party original; synthesized by ffmpeg lavfi expressions', provenance: `Generated foley "${key}" (src/foley.ts recipe); no sample or third-party audio.` }));
  return { inputs, assets };
}

/** Mixes narration lines and foley cues onto one timeline; trims/pads to the film length. */
/** The mix tail: foley may ring for `ring` seconds after the last spoken word, then everything fades to silence over `fade` seconds, so the final hold is quiet. */
export const TAIL_RING_SECONDS = 0.35, TAIL_FADE_SECONDS = 0.5;
export const tailFade = (lastWordEnd: number) => `afade=t=out:st=${(lastWordEnd + TAIL_RING_SECONDS).toFixed(3)}:d=${TAIL_FADE_SECONDS}`;
export function mixTimeline(opts: { inputs: ReadonlyArray<{ file: string; at: number; gain: number }>; seconds: number; out: string; lastWordEnd?: number }) {
  const filters = opts.inputs.map((input, i) => `[${i}:a]aformat=sample_rates=48000:channel_layouts=mono,volume=${input.gain},adelay=${Math.round(input.at * 1000)}|${Math.round(input.at * 1000)}[a${i}]`);
  filters.push(`${opts.inputs.map((_, i) => `[a${i}]`).join('')}amix=inputs=${opts.inputs.length}:normalize=0:dropout_transition=0,apad=whole_dur=${opts.seconds},atrim=0:${opts.seconds},${opts.lastWordEnd === undefined ? '' : tailFade(opts.lastWordEnd) + ','}aformat=channel_layouts=stereo[m]`);
  execFileSync('ffmpeg', ['-v', 'error', '-y', ...opts.inputs.flatMap((input) => ['-i', input.file]), '-filter_complex', filters.join(';'), '-map', '[m]', '-ar', '48000', '-ac', '2', opts.out]);
  return opts.out;
}
