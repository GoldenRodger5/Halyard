/**
 * What the site and the `social-media` skill hand each other. docs/CREATOR.md.
 * Safe in the browser: shapes and words only.
 */
import { z } from 'zod';
import { isFilm, kindOf, KINDS, lookOf, TELLERS, VOICES } from './catalog';
import { hear } from './hear';

export const PLATFORMS = ['tiktok', 'instagram', 'youtube', 'x'] as const;
export type Platform = (typeof PLATFORMS)[number];
export const PLATFORM_NAMES: Record<Platform, string> = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', x: 'X' };

export const APPS: Record<string, { name: string; line: string; ground: string; ink: string; icon?: boolean }> = {
  recipefix: { name: 'RecipeFix', line: 'Rewrites the cooking steps', ground: '#a65336', ink: '#fffaf2', icon: true },
  plantrant: { name: 'PlantRant', line: 'A private place to talk things out', ground: '#173a2d', ink: '#fcf5ea', icon: true },
  wordcrag: { name: 'WordCrag', line: 'Every word takes you higher', ground: '#1a2039', ink: '#f6f0e1', icon: true },
  pantrylark: { name: 'Pantrylark', line: 'Know what you have', ground: '#a9bb91', ink: '#20261b', icon: true },
  kinolog: { name: 'KinoLog', line: 'A private movie diary', ground: '#5a1614', ink: '#f6e4c1' },
  nutrivize: { name: 'Nutrivize', line: 'Your food. Understood.', ground: '#ddf58a', ink: '#14201a' },
  bodiivo: { name: 'Bodiivo', line: 'Training that shows its work', ground: '#eadfcf', ink: '#1d1b18' },
};
export const NO_APP = { name: 'No app', line: 'Just a great video', ground: '#131211', ink: '#ffffff' };

export const SEE = {
  look: { name: 'the style first', line: 'Two test pictures before anything else', stop: 'look' },
  rough: { name: 'a rough first', line: 'Quick and small, so changes are cheap', stop: 'rough' },
  plan: { name: 'the idea first', line: 'Read the plan before anything is made', stop: 'plan' },
  final: { name: 'only the finished one', line: 'No stops on the way', stop: null },
} as const;
export type SeeId = keyof typeof SEE;

const path = z.string().min(1).max(200).regex(/^(?!.*(?:^|\/)\.)[\w][\w ./-]*$/, 'Not a plain path.');
const say = (max: number) => z.string().trim().max(max);

const sceneSchema = z.object({ time: say(40).optional(), picture: path.optional(), says: say(600).optional(), shows: say(600).optional() });
export type Scene = z.output<typeof sceneSchema>;

/**
 * What the form and the chat fill in. A style or a kind of post is never only a pick from a list: `lookWords` and
 * `kindWords` say anything, alone or on top of a pick. The maker's request is built from this by `toRequest`.
 */
export const draftSchema = z.object({
  app: z.string().refine((a) => Object.hasOwn(APPS, a), 'Unknown app.').nullable(),
  platforms: z.array(z.enum(PLATFORMS)).min(1, 'Pick where it will go.').transform((p) => PLATFORMS.filter((x) => p.includes(x))),
  kind: z.string().refine((k) => KINDS.some((x) => x.id === k), 'Unknown kind of post.'),
  kindWords: say(400).default(''),
  seconds: z.number().int().min(4).max(180).nullable().default(null),
  see: z.enum(Object.keys(SEE) as [SeeId, ...SeeId[]]),
  /** A catalog look, or `saved:<id>` for one of the owner's own. */
  look: z.string().regex(/^(saved:[0-9a-f-]{36}|[a-z0-9-]{1,40})$/).nullable(),
  lookWords: say(2000).default(''),
  lookFiles: z.array(path).max(6).default([]),
  words: say(6000).min(3, 'Say what it should be about.'),
  files: z.array(path).max(10).default([]),
  characters: z.array(z.string().uuid()).max(6).default([]),
  /** Who tells it: one of TELLERS, one of VOICES, or `mine` with the owner's own recording in `voiceFile`. */
  voice: z.string().refine((v) => v === 'mine' || [...TELLERS, ...VOICES].some((x) => x.id === v), 'Unknown voice.').default('auto'),
  voiceWords: say(2000).default(''),
  voiceFile: path.nullable().default(null),
  scenes: z.array(sceneSchema).max(24).default([]),
  template: say(80).nullable().default(null),
  title: say(80).default(''),
  /** Go by `words` alone. */
  only: z.boolean().default(false),
});
export type Draft = z.output<typeof draftSchema>;
export const EMPTY_DRAFT: Draft = {
  app: null, platforms: ['tiktok', 'instagram', 'youtube'], kind: 'video', kindWords: '', seconds: 15, see: 'rough', look: null, lookWords: '', lookFiles: [],
  words: '', files: [], characters: [], voice: 'auto', voiceWords: '', voiceFile: null, scenes: [], template: null, title: '', only: false,
};
/** "Only my words": every choice the words do not make themselves is left to the maker. */
export function onlyWords(d: Draft): Draft {
  const h = hear(d.words);
  return { ...d, only: true, kind: h.kind ?? 'video', kindWords: '', app: h.app ?? null, seconds: h.seconds ?? null, platforms: h.platforms ?? d.platforms, look: h.look ?? null, lookWords: '', lookFiles: [], voice: h.voice ?? 'auto', voiceWords: '', voiceFile: null, template: null };
}
/** Said to the maker, so that words and choices are never mixed in silence. */
function whoWins(d: Draft): string | null {
  if (d.only) return 'These words are the whole request. Nothing else was chosen, so decide the length, the style and the voice from them.';
  const h = hear(d.words), said = [h.app !== undefined && !h.guess && h.app !== d.app && `the app (${d.app ? APPS[d.app]!.name : 'no app'})`, isFilm(d.kind) && d.seconds && h.seconds && h.seconds !== d.seconds && `the length (${d.seconds} seconds)`].filter(Boolean);
  return said.length ? `Where these words differ, the owner picked by hand: ${said.join(' and ')}.` : null;
}
export type Narration = Pick<Draft, 'voice' | 'voiceWords' | 'voiceFile'>;
/** The choice of voice, said in words, so the skill needs no field of its own for it. Null when there is nothing to say. */
export function narration(d: Narration): string | null {
  const v = VOICES.find((x) => x.id === d.voice), more = d.voiceWords && `The owner says about it: ${d.voiceWords}`;
  const who = v ? `${v.name}, the free Kokoro voice ${v.id}.` : d.voice === 'none' ? 'none. No voice at all. Music, sounds and words on screen carry it.' : d.voice === 'cast' ? 'no narrator. The characters talk to each other.'
    : d.voice === 'mine' && d.voiceFile ? `the owner's own recording, ${inFolder(d.voiceFile)}. Use it as it is and time the pictures to it.` : '';
  return who || more ? `Narration: ${[who, more].filter(Boolean).join(' ')}` : null;
}

/** request.json, as the skill reads it. `spend_limit` stays 0: nothing here can approve a price. */
export interface MakerRequest {
  id: string; version: number; app: string | null; platforms: string[]; kind: string | null; kind_words: string | null; words: string; seconds: number | null;
  look: string | null; look_words: string | null; look_card: LookCard | null; new_look: boolean; look_pictures: string[]; files: string[]; characters: Array<{ name: string; words: string; picture: string | null }>; scenes: Scene[] | null;
  template: string | null; spend_limit: 0; stop_after: 'look' | 'plan' | 'rough' | null; parent: string | null; changes: string | null; redo: number[] | null; plan: unknown;
}
type Choice = { id?: string; words: string } | null;
/** An id the skill knows, with any words as the change to it. Otherwise the words are the whole of it. */
const inWords = <K extends 'look' | 'kind'>(key: K, pick: Choice, words: string) => ({
  [key]: pick?.id ?? ([pick?.words, words].filter(Boolean).join('. ') || null), [`${key}_words`]: pick?.id ? words || null : null,
}) as Record<K | `${K}_words`, string | null>;
export const inFolder = (upload: string) => `files/${upload.split('/').at(-1)}`;
export const filesOf = (d: Draft) => [...d.files, ...(d.voice === 'mine' && d.voiceFile && isFilm(d.kind) ? [d.voiceFile] : [])];
export function toRequest(d: Draft, id: string, version: number, extra: Partial<MakerRequest> = {}): MakerRequest {
  const own = d.look?.startsWith('saved:'), l = own ? null : lookOf(d.look), k = d.kind === 'other' || d.kind === 'video' ? null : kindOf(d.kind);
  // The skill has its own list. Anything else on ours is a description, so it travels as one.
  const picked = l && { id: l.skill, words: `${l.name}: ${l.line}` }, kind = k && { id: k.skill, words: `${k.name}: ${k.line}` };
  return {
    id, version, app: d.app, platforms: d.platforms.map((p) => (p === 'instagram' && !isFilm(d.kind) ? 'instagram-carousel' : p)), ...inWords('kind', kind, d.kindWords), words: [d.words, whoWins(d), isFilm(d.kind) ? narration(d) : null].filter(Boolean).join('\n\n'), seconds: isFilm(d.kind) ? d.seconds : null,
    ...inWords('look', picked, d.lookWords), look_card: null, new_look: d.see === 'look', look_pictures: d.lookFiles.map(inFolder), files: filesOf(d).map(inFolder),
    characters: [], scenes: d.scenes.length ? d.scenes : null, template: d.template, spend_limit: 0, stop_after: SEE[d.see].stop,
    parent: null, changes: null, redo: null, plan: null, ...extra,
  };
}

export const STEPS = [
  ['idea', 'The idea'], ['script', 'The script'], ['voice', 'The voice'], ['pictures', 'The pictures'],
  ['film', 'Putting it together'], ['checks', 'Checking it'], ['review', 'A fresh pair of eyes'], ['done', 'Done'],
] as const;

/** A style the skill wrote down so that it can be used again. Only the fields the page shows are named; the rest travels along untouched. */
const few = z.array(say(120)).max(20).catch([]);
export const lookCardSchema = z.object({
  id: say(60).optional(), name: say(80), line: say(300).optional(), feels_like: few.default([]), made_of: few.default([]), good_for: few.default([]),
  method: say(40).optional(), quality: say(40).optional(), limits: z.union([say(600), few]).optional(), minutes: z.number().nullish(),
}).passthrough().refine((c) => JSON.stringify(c).length < 20_000, 'That look card is too long.');
export type LookCard = z.output<typeof lookCardSchema>;

export const statusSchema = z.object({
  state: z.enum(['working', 'question', 'done', 'failed']),
  step: z.string().max(40).optional(),
  percent: z.number().min(0).max(100).optional(),
  says: say(1000).optional(),
  /** The skill's own guess, when it gives one. */
  minutes_left: z.number().min(0).max(1440).optional().catch(undefined),
  question: z.object({ text: say(1000), options: z.array(say(200)).max(6).default([]), suggested: z.number().int().nullish() }).nullish(),
});
export type MakerStatus = z.output<typeof statusSchema>;

/** The skill counts scenes in seconds, with what we `see` and `hear`. The page shows them like every other scene. */
const plannedScenes = z.array(sceneSchema.extend({ seconds: z.number().optional().catch(undefined), see: say(600).optional(), hear: say(600).optional() })).max(40).transform((all) => {
  let at = 0;
  return all.map(({ seconds, see, hear, ...s }) => { const from = at; at += seconds ?? 0; const n = (x: number) => Math.round(x * 10) / 10; return { ...s, time: s.time ?? (seconds ? `${n(from)} to ${n(at)} s` : undefined), shows: s.shows ?? see, says: s.says ?? hear }; });
});
export const planSchema = z.object({
  title: say(120).optional(),
  idea: say(2000).optional(),
  scenes: plannedScenes.optional(),
  original: z.object({ asked: say(400), made: say(600), why: say(600).optional() }).nullish(),
  paid: z.array(z.object({ what: say(200), price: z.union([z.number(), say(60)]), why: say(400).optional() })).max(10).optional(),
}).passthrough();
export type MakerPlan = z.output<typeof planSchema>;

/** review.json: what fresh eyes and the owner said, and what was done about each. `beside` is the old and the new film next to each other. */
export const reviewSchema = z.object({
  looked_at: say(40).nullish(), beside: path.nullish(),
  notes: z.array(z.object({ who: say(40), at: z.number().min(0).nullish(), says: say(1000), fixed: say(1000).nullish() })).max(80).default([]),
});
export const WHO: Record<string, string> = { owner: 'You', animator: 'Animator', light: 'Light and camera', viewer: 'First-time viewer' };

export const resultSchema = z.object({
  title: say(120).optional(),
  /** One row per place: a film, slides, or only words. */
  files: z.array(z.object({
    platform: say(30), path: path.nullish(), cover: path.nullish(), slides: z.array(path).max(35).nullish().transform((s) => s ?? []), text: say(30_000).nullish(),
    title: say(200).nullish(), caption: say(5000).nullish(), comment: say(2000).nullish(), width: z.number().nullish(), height: z.number().nullish(), seconds: z.number().nullish(),
  })).min(1).max(20),
  checks: z.array(z.object({ name: say(200), result: z.enum(['pass', 'warn', 'fail']), says: say(1000).default(''), on: z.array(say(40)).optional() })).max(80).default([]),
  not_checked: z.array(say(600)).max(40).default([]),
  says: say(2000).optional(),
  review: reviewSchema.nullish(),
});
export type MakerResult = z.output<typeof resultSchema>;
export { path as pathSchema };

export type VersionState = 'waiting' | 'sending' | 'working' | 'question' | 'done' | 'failed' | 'quiet' | 'stopped';
export const RUNNING: VersionState[] = ['waiting', 'sending', 'working'];
export interface Version {
  id: string; pieceId: string; n: number; state: VersionState; request: MakerRequest & { draft: Draft; uploads?: string[] }; status: MakerStatus | null; plan: MakerPlan | null; lookCard: LookCard | null;
  pictures: string[]; answer: { text: string } | null; result: MakerResult | null; problem: string | null; sessionUrl: string | null;
  queuedAt: string; sentAt: string | null; heardAt: string | null; finishedAt: string | null; postedAt: string | null;
}
export interface Piece { id: string; title: string; chatId: string | null; versions: Version[] }
export const SAVED_KINDS = ['template', 'prompt', 'style', 'character', 'idea'] as const;
export type SavedKind = (typeof SAVED_KINDS)[number];
export const savedBody = z.object({
  words: say(6000).default(''), draft: draftSchema.partial().optional(),
  /** A style's card, and the stored picture of a style or character. */
  card: lookCardSchema.optional(), picture: say(300).optional(),
});
export type SavedBody = z.output<typeof savedBody>;
export interface Saved { id: string; kind: SavedKind; name: string; body: SavedBody; createdAt: string }

/** The address of a stored file for the page. The route checks who is asking, then hands out a short-lived link. */
export const fileUrl = (versionId: string, p: string, download = false) =>
  `/api/creator/file/versions/${versionId}/${p.split('/').map(encodeURIComponent).join('/')}${download ? '?download=1' : ''}`;
/** The same file name can be drawn again within one version, so the address changes with the last report. Every two minutes at most while it is being made. */
export const freshUrl = (v: Pick<Version, 'id' | 'state' | 'heardAt'>, p: string) => {
  const heard = v.heardAt ? Date.parse(v.heardAt) : 0;
  return `${fileUrl(v.id, p)}?t=${v.state === 'working' ? Math.floor(heard / 120_000) : heard}`;
};
/** The skill counts an Instagram carousel as its own place; the page does not. */
const placeOf = (p: string) => p.replace(/-carousel$/, '');
export const rowFor = (r: MakerResult, platform: string) => r.files.find((f) => placeOf(f.platform) === platform) ?? r.files[0]!;
export const mediaOf = (f: MakerResult['files'][number]) => (f.slides.length ? f.slides : f.path ? [f.path] : []);
