/**
 * An app's brand kit: everything Halyard has to know to make something that
 * looks and sounds like that app and not like Halyard.
 *
 * `learn.ts` gathers the evidence. A person or a creative director writes the
 * kit from it. `checkKit` then refuses anything the app itself does not back up.
 */
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';

export interface KitFont {
  file: string;
  weight: number;
  italic?: boolean;
  /** Average letter width as a share of the size. 0.56 for most sans faces, about 0.42 for a condensed serif. */
  letter?: number;
}

export interface KitFeature {
  id: string;
  /** What it does for the person, in their words. */
  says: string;
  /** Where in the app's own files this can be read: a path, or path:line. */
  evidence: string[];
}

export interface AppKit {
  id: string;
  name: string;
  url: string;
  /** Where the app's repository is on this machine. Asset paths are relative to it. */
  repo: string;
  promise: string;
  /** The feeling a post must leave, and the place or object the app lives in. */
  vibe: { feeling: string; world: string; never: string[] };
  voice: { sounds: string; says: string[]; neverSays: string[] };
  /** `hot` is the accent on dark grounds, `mark` the accent on light ones. */
  look: { ink: string; paper: string; hot: string; mark: string; more: Record<string, string>; display: KitFont; text: KitFont; accent: KitFont };
  /** `lockup` false means the picture is only a mark, and the name is set beside it. */
  logo: { onDark: string; onLight: string; lockup: boolean };
  images: Record<string, { file: string; shows: string }>;
  features: KitFeature[];
  /** Repeatable ideas that only this app could post. */
  series: Array<{ id: string; name: string; idea: string; form: 'carousel' | 'static' | 'demo' | 'story' }>;
  post?: PostStyle;
}

/** How this app's still posts look, so that two apps never come out as one template in two colours. */
export interface PostStyle {
  /** The thing every post is made of, found in the app itself: a cinema sign, a receipt, a ladder. */
  made: string;
  /** Where the light comes from and what time it is. */
  light: string;
  /** How words appear: on what, how big, in whose hand. */
  words: string;
  /** How a slide is laid out, and what changes on a swipe. */
  layout: string;
  /** What makes it funny, useful or moving, and what it never jokes about. */
  humour: string;
  never: string[];
  /** Real screens of the app as it is today. A post is held against these. */
  screens: string[];
  /** The app's own drawing tools: a script loaded before every post, such as ./world.js. */
  world?: string;
  /** Fonts beyond display, text and accent, by the name the drawing uses. */
  fonts?: Record<string, string>;
}

/** Paths that start with ./ sit beside the kit; everything else is in the app's repository. */
export function loadKit(file: string): AppKit {
  const kit = JSON.parse(readFileSync(file, 'utf8')) as AppKit;
  folders.set(kit, path.dirname(path.resolve(file)));
  return kit;
}

const folders = new WeakMap<AppKit, string>();
export const inRepo = (kit: AppKit, file: string) => path.join(file.startsWith('./') ? (folders.get(kit) ?? '.') : kit.repo, file);

/** Every string the audience could read. */
export function kitCopy(kit: AppKit): string[] {
  return [kit.promise, ...kit.voice.says, ...kit.features.map((f) => f.says)];
}

function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r! + 0.7152 * g! + 0.0722 * b!;
}

export function contrast(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((m, n) => n - m);
  return (x! + 0.05) / (y! + 0.05);
}

/** Is the word in there? "diagnos" finds "diagnosis"; "AI" does not find "training" or "air". */
export function says(text: string, word: string): boolean {
  const w = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?<![\\p{L}\\p{N}])${w}${word.length < 4 ? '(?![\\p{L}\\p{N}])' : ''}`, 'iu').test(text);
}

/** Problems that make a kit unsafe to post from. Empty means usable. */
export function checkKit(kit: AppKit, humanProblems: (texts: string[]) => string[] = () => []): string[] {
  const bad: string[] = [];
  const need = (file: string, what: string) => {
    if (!existsSync(inRepo(kit, file))) bad.push(`${what}: ${file} is not in the app's repository`);
  };
  for (const [k, f] of Object.entries({ display: kit.look.display, text: kit.look.text, accent: kit.look.accent })) need(f.file, `${k} font`);
  need(kit.logo.onDark, 'logo');
  need(kit.logo.onLight, 'logo');
  for (const [id, i] of Object.entries(kit.images)) need(i.file, `image ${id}`);

  for (const [name, hex] of Object.entries({ ink: kit.look.ink, paper: kit.look.paper, hot: kit.look.hot, mark: kit.look.mark, ...kit.look.more })) {
    if (!/^#[0-9a-f]{6}$/i.test(hex)) bad.push(`colour ${name}: ${hex} is not a six digit hex colour`);
  }
  if (bad.every((b) => !b.startsWith('colour')) && contrast(kit.look.ink, kit.look.paper) < 7) bad.push('ink on paper is too faint to read on a phone');

  if (kit.features.length < 3) bad.push('fewer than three features: the app has not been learned yet');
  for (const f of kit.features) {
    if (!f.evidence.length) bad.push(`feature ${f.id} cites nothing`);
    const cited: string[] = [];
    for (const e of f.evidence) {
      const file = inRepo(kit, e.replace(/:\d+$/, ''));
      if (existsSync(file)) cited.push(readFileSync(file, 'utf8'));
      else bad.push(`feature ${f.id} cites ${e}, which does not exist`);
    }
    // A number in a claim has to be a number the app states somewhere.
    for (const n of f.says.match(/\d[\d,.]*\d|\d/g) ?? []) {
      if (!cited.some((c) => c.includes(n))) bad.push(`feature ${f.id} says ${n}, which none of its evidence says`);
    }
  }
  if (kit.post) {
    for (const f of kit.post.screens) need(f, 'screen');
    if (kit.post.screens.length < 2) bad.push('post.screens: at least two real screens, so posts can be held against the app');
    if (kit.post.world) need(kit.post.world, 'post.world');
    for (const [k, f] of Object.entries(kit.post.fonts ?? {})) need(f, `font ${k}`);
  }
  for (const text of kitCopy(kit)) for (const w of kit.voice.neverSays) if (says(text, w)) bad.push(`"${text}" uses "${w}", which this app never says`);
  return [...bad, ...humanProblems(kitCopy(kit))];
}
