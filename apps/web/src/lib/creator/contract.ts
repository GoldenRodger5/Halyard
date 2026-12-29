/**
 * What the site and the `social-media` skill hand each other. docs/CREATOR.md.
 * Safe in the browser: shapes and words only.
 */
import { z } from 'zod';
import { isFilm, KINDS } from './catalog';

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

const path = z.string().min(1).max(200).regex(/^(?!.*(?:^|\/)\.)[\w][\w .\/-]*$/, 'Not a plain path.');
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
  lookWords: say(800).default(''),
  lookFiles: z.array(path).max(6).default([]),
  words: say(6000).min(3, 'Say what it should be about.'),
  files: z.array(path).max(10).default([]),
  characters: z.array(z.string().uuid()).max(6).default([]),
  scenes: z.array(sceneSchema).max(24).default([]),
  template: say(80).nullable().default(null),
});
export type Draft = z.output<typeof draftSchema>;
export const EMPTY_DRAFT: Draft = {
  app: null, platforms: ['tiktok', 'instagram', 'youtube'], kind: 'video', kindWords: '', seconds: 15, see: 'rough', look: null, lookWords: '', lookFiles: [],
  words: '', files: [], characters: [], scenes: [], template: null,
};

/** request.json, as the skill reads it. `spend_limit` stays 0: nothing here can approve a price. */
export interface MakerRequest {
  id: string; version: number; app: string | null; platforms: string[]; kind: string; kind_words: string | null; words: string; seconds: number | null;
  look: string | null; look_words: string | null; look_card: LookCard | null; new_look: boolean; look_pictures: string[]; files: string[]; characters: Array<{ name: string; words: string; picture: string | null }>; scenes: Scene[] | null;
  template: string | null; spend_limit: 0; stop_after: 'look' | 'plan' | 'rough' | null; parent: string | null; changes: string | null; redo: number[] | null; plan: unknown;
}
export const inFolder = (upload: string) => `files/${upload.split('/').at(-1)}`;
export function toRequest(d: Draft, id: string, version: number, extra: Partial<MakerRequest> = {}): MakerRequest {
  const picked = d.look?.startsWith('saved:') ? null : d.look;
  return {
    id, version, app: d.app, platforms: d.platforms, kind: d.kind === 'other' ? d.kindWords || 'video' : d.kind, kind_words: d.kind === 'other' ? null : d.kindWords || null, words: d.words, seconds: isFilm(d.kind) ? d.seconds : null,
    look: picked ?? (d.look ? null : d.lookWords || null), look_words: d.look ? d.lookWords || null : null, look_card: null, new_look: d.see === 'look', look_pictures: d.lookFiles.map(inFolder), files: d.files.map(inFolder),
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
  question: z.object({ text: say(1000), options: z.array(say(200)).max(6).default([]) }).nullish(),
});
export type MakerStatus = z.output<typeof statusSchema>;

export const planSchema = z.object({
  title: say(120).optional(),
  idea: say(2000).optional(),
  scenes: z.array(sceneSchema).max(40).optional(),
  original: z.object({ asked: say(400), made: say(600), why: say(600).optional() }).nullish(),
  paid: z.array(z.object({ what: say(200), price: z.union([z.number(), say(60)]), why: say(400).optional() })).max(10).optional(),
}).passthrough();
export type MakerPlan = z.output<typeof planSchema>;

export const resultSchema = z.object({
  title: say(120).optional(),
  files: z.array(z.object({
    path, platform: say(30).nullish(), type: z.enum(['video', 'image', 'text', 'cover']).optional(),
    width: z.number().optional(), height: z.number().optional(), seconds: z.number().optional(),
  })).max(80),
  captions: z.record(z.string(), z.union([say(5000), z.object({ title: say(200).optional(), caption: say(5000), comment: say(2000).optional() })])).default({}),
  checks: z.array(z.object({ name: say(200), result: z.enum(['pass', 'warn', 'fail']), says: say(1000).default('') })).max(60).default([]),
  not_checked: z.array(say(600)).max(40).default([]),
  says: say(2000).optional(),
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
export const captionOf = (r: MakerResult, platform: string) => {
  const c = r.captions[platform] ?? r.captions.default ?? Object.values(r.captions)[0];
  return c === undefined ? null : typeof c === 'string' ? { caption: c } : c;
};
export const filesFor = (r: MakerResult, platform: string) => {
  const real = r.files.filter((f) => f.type !== 'cover' && f.type !== 'text');
  const own = real.filter((f) => f.platform === platform);
  return own.length ? own : real.filter((f) => !f.platform).length ? real.filter((f) => !f.platform) : real;
};
