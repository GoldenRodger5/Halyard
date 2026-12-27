import { checkExperiment, type SocialExperiment } from '@halyard/core';
/**
 * An app's marketing plan: who it is for, where they are, what to post, and
 * what the results say to do next.
 *
 * A person or a creative director writes the plan, because knowing who loves an
 * app takes judgement. The code holds it to the app's kit and to what each
 * platform accepts, lays out the calendar, and reads the results. It never
 * posts anything.
 */
import { getAdapter, type PlatformId } from '@halyard/core/adapters';
import { PLATFORM_STRATEGIES, type PrimarySignal } from '@halyard/core/platform';
import { says, type AppKit } from './kit.js';

export type Gives = 'education' | 'history' | 'trivia' | 'entertainment' | 'play' | 'proof';
export type Form = 'video' | 'carousel' | 'image' | 'text';

export interface Channel {
  platform: PlatformId;
  /** What this place is for. Two channels with the same job is one channel too many. */
  job: string;
  perWeek: number;
  forms: Form[];
}

export interface Pillar {
  id: string;
  name: string;
  gives: Gives;
  /** Share of all posts, out of 100. */
  share: number;
  why: string;
}

export interface Post {
  /** YouTube needs one. */
  title?: string;
  text: string;
  hashtags: string[];
  /** The first comment, or the reply that carries the link. */
  reply?: string;
}

export interface Piece {
  id: string;
  pillar: string;
  form: Form;
  ready: boolean;
  /** New proposals retain source-linked experiment provenance in existing piece records. */
  experiment?: SocialExperiment;
  /** The first thing a stranger sees or hears. */
  hook: string;
  /** Kit features the piece shows or claims. */
  features: string[];
  /** Asks for something: play it, download it. */
  asks: boolean;
  /** Spoken by a generated voice, so the platform's AI label goes on. */
  aiVoice?: boolean;
  /** What makes this piece different from its siblings. Tests compare these. */
  traits: Record<string, string>;
  posts: Partial<Record<PlatformId, Post>>;
}

export interface AppStrategy {
  kit: string;
  /** One sentence: what this app is to its fans, that no rival could say. */
  position: string;
  audience: { who: string; wants: string; doesNow: string; provesIt: string };
  goal: { count: string; why: string };
  /** What has to be true before the first post goes out. */
  before: string[];
  channels: Channel[];
  pillars: Pillar[];
  pieces: Piece[];
  /** One question at a time. The two pieces may differ in one trait only. */
  tests: Array<{ asks: string; platform: PlatformId; a: string; b: string }>;
  /** Places a person has to show up in themselves. */
  byHand: Array<{ where: string; how: string; rule: string }>;
  /** What the plan rests on. A belief with no source has to say it is a guess. */
  beliefs: Array<{ says: string; source: string | 'guess' }>;
}

/** Posts that ask for something, at most. The rest have to be worth watching for their own sake. */
const MOST_ASKS = 0.34;

export function checkStrategy(s: AppStrategy, kit: AppKit, humanProblems: (texts: string[]) => string[] = () => []): string[] {
  const bad: string[] = [];
  const total = s.pillars.reduce((n, p) => n + p.share, 0);
  if (total !== 100) bad.push(`the pillar shares add up to ${total}, not 100`);
  if (new Set(s.pillars.map((p) => p.gives)).size < 3) bad.push('fewer than three kinds of post: an account that does one thing gets skipped');
  const jobs = s.channels.map((c) => c.job.toLowerCase());
  if (new Set(jobs).size < jobs.length) bad.push('two channels have the same job');
  for (const b of s.beliefs) if (b.source !== 'guess' && !/^https:\/\//.test(b.source)) bad.push(`"${b.says}" names no source and does not say it is a guess`);
  if (new Set(s.pieces.map((p) => p.id)).size < s.pieces.length) bad.push('two pieces share an id');

  const pillars = new Set(s.pillars.map((p) => p.id));
  const features = new Set(kit.features.map((f) => f.id));
  const channels = new Map(s.channels.map((c) => [c.platform, c]));
  for (const p of s.pieces) {
    if (p.experiment) {
      bad.push(...checkExperiment(p.experiment, new Date().toISOString(), kit.id, kit.url).map((v) => `${p.id}: ${v}`));
      if (p.experiment.format !== p.form) bad.push(`${p.id}: experiment format differs from piece`);
    }
    if (!pillars.has(p.pillar)) bad.push(`${p.id} belongs to no pillar`);
    for (const f of p.features) if (!features.has(f)) bad.push(`${p.id} claims ${f}, which the ${kit.name} kit does not hold`);
    if (p.ready && !Object.keys(p.posts).length) bad.push(`${p.id} is ready but has no words to post with`);
    const seen = new Map<string, string>();
    for (const [platform, post] of Object.entries(p.posts) as Array<[PlatformId, Post]>) {
      const at = `${p.id} on ${platform}`;
      const rules = getAdapter(platform).constraints;
      if (!channels.has(platform)) bad.push(`${at}: the plan does not use ${platform}`);
      else if (!channels.get(platform)!.forms.includes(p.form)) bad.push(`${at}: the plan does not post ${p.form} there`);
      const tags = post.hashtags.map((t) => `#${t.replace(/^#/, '')}`).join(' ');
      const length = [...`${post.text}${tags ? `\n\n${tags}` : ''}`].length;
      if (length > rules.maxChars) bad.push(`${at}: ${length} characters, the limit is ${rules.maxChars}`);
      if (post.hashtags.length > rules.maxHashtags) bad.push(`${at}: ${post.hashtags.length} hashtags, the limit is ${rules.maxHashtags}`);
      if (platform === 'youtube' && !post.title) bad.push(`${at}: no title, and the title is what search reads`);
      if (['first_reply', 'bio_only'].includes(rules.linkStrategy) && post.text.includes(kit.url)) bad.push(`${at}: the link does not belong in the text there (${rules.linkStrategy.replace('_', ' ')})`);
      const words = post.text.trim().toLowerCase();
      if (seen.has(words)) bad.push(`${at}: same words as ${seen.get(words)}`);
      seen.set(words, platform);
    }
  }
  const ready = s.pieces.filter((p) => p.ready);
  const asking = ready.filter((p) => p.asks).length;
  if (ready.length && asking / ready.length > MOST_ASKS) bad.push(`${asking} of ${ready.length} ready pieces ask for something, more than a third`);

  for (const t of s.tests) {
    const [a, b] = [t.a, t.b].map((id) => s.pieces.find((p) => p.id === id));
    if (!a || !b) { bad.push(`"${t.asks}" compares a piece that is not in the plan`); continue; }
    if (!a.posts[t.platform] || !b.posts[t.platform]) bad.push(`"${t.asks}" needs both pieces on ${t.platform}`);
    const differ = [...new Set([...Object.keys(a.traits), ...Object.keys(b.traits)])].filter((k) => a.traits[k] !== b.traits[k]);
    if (differ.length !== 1) bad.push(`"${t.asks}" changes ${differ.length ? differ.join(' and ') : 'nothing'}: change exactly one thing or the answer means nothing`);
  }

  const read = [s.position, ...s.pieces.flatMap((p) => [p.hook, ...Object.values(p.posts).flatMap((x) => [x.title ?? '', x.text, x.reply ?? ''])])].filter(Boolean);
  for (const w of kit.voice.neverSays) for (const text of read) if (says(text, w)) bad.push(`"${text.slice(0, 60)}" uses "${w}", which ${kit.name} never says`);
  return [...bad, ...humanProblems(read)];
}

export interface Slot {
  week: number;
  /** 1 is Monday. */
  day: number;
  platform: PlatformId;
  pillar: string;
  /** Null when the plan has run out of finished pieces that fit: something to make. */
  piece: string | null;
}

/** Days for n posts a week, as evenly apart as seven days allow. */
export const daysFor = (n: number, shift = 0): number[] =>
  Array.from({ length: n }, (_, i) => ((Math.floor((i * 7) / n) + shift) % 7) + 1).sort((a, b) => a - b);

/**
 * Lays the pieces out. Each slot takes the pillar furthest behind its share on
 * that channel, never the pillar that channel just posted. A piece runs once
 * per channel, and never on two channels on the same day while another fits.
 */
export function planCalendar(s: AppStrategy, weeks: number): Slot[] {
  if (s.channels.some((c) => c.perWeek < 1 || c.perWeek > 7 || !Number.isInteger(c.perWeek))) throw new Error('a channel posts between 1 and 7 times a week');
  const days = s.channels.map((c, i) => daysFor(c.perWeek, i));
  const slots: Slot[] = [];
  for (let week = 1; week <= weeks; week++) for (let day = 1; day <= 7; day++) for (const [i, c] of s.channels.entries()) {
    if (!days[i]!.includes(day)) continue;
    const here = slots.filter((x) => x.platform === c.platform);
    const today = new Set(slots.filter((x) => x.week === week && x.day === day).map((x) => x.piece));
    const fits = (p: Piece) => p.ready && c.forms.includes(p.form) && Boolean(p.posts[c.platform]) && !here.some((x) => x.piece === p.id) && !today.has(p.id);
    const owed = (p: Pillar) => (p.share / 100) * (here.length + 1) - here.filter((x) => x.pillar === p.id).length;
    const order = s.pillars.filter((p) => p.share > 0 && p.id !== here.at(-1)?.pillar).sort((a, b) => owed(b) - owed(a));
    const pillars = order.length ? order : s.pillars;
    const piece = pillars.map((p) => s.pieces.find((x) => x.pillar === p.id && fits(x))).find(Boolean);
    slots.push({ week, day, platform: c.platform, pillar: piece?.pillar ?? pillars[0]!.id, piece: piece?.id ?? null });
  }
  return slots;
}

/** One post's numbers, as the platform shows them. Null means nobody looked, which is not zero. */
export interface Result {
  piece: string;
  platform: PlatformId;
  hoursUp: number;
  observationState?: 'measured' | 'missing' | 'unavailable' | 'stale';
  views: number | null;
  /** Share who reached the end, 0 to 1. */
  finished?: number | null;
  shares?: number | null;
  saves?: number | null;
  comments?: number | null;
}

/** Fewer than this and a rate is noise. */
const ENOUGH_VIEWS = 100;
const SETTLED_HOURS = 72;
const ENOUGH_POSTS = 3;

const RATE: Record<PrimarySignal, { name: string; of: (r: Result) => number | null }> = {
  completion: { name: 'finished', of: (r) => r.finished ?? null },
  saves: { name: 'saves per view', of: (r) => per(r.saves, r) },
  post_view_engagement: { name: 'comments per view', of: (r) => per(r.comments, r) },
  replies: { name: 'replies per view', of: (r) => per(r.comments, r) },
  search: { name: 'views', of: (r) => r.views },
  chronological_reach: { name: 'views', of: (r) => r.views },
};
const per = (n: number | null | undefined, r: Result) => (n == null || !r.views ? null : n / r.views);

export interface Verdict {
  pillar: string;
  say: 'double' | 'keep' | 'stop' | 'too early';
  /** How the pillar's middle post did against the account's own middle post. 1 is the same. */
  against: number | null;
  posts: number;
  why: string;
}

const middle = (xs: number[]) => {
  const v = [...xs].sort((a, b) => a - b);
  const m = v.length >> 1;
  return v.length % 2 ? v[m]! : (v[m - 1]! + v[m]!) / 2;
};

/**
 * Compares each pillar with this account's own ordinary post on the same
 * platform, never with somebody else's average. One lucky post cannot decide:
 * it uses the middle post, and it wants three of them.
 */
export function readResults(s: AppStrategy, results: Result[]): Verdict[] {
  const scored: Array<{ pillar: string; score: number }> = [];
  const cohorts = [...new Set(results.map((r) => `${r.platform}|${s.pieces.find((p) => p.id === r.piece)?.form ?? 'unknown'}`))];
  for (const cohort of cohorts) {
    const [platform, form] = cohort.split('|') as [PlatformId, Form];
    const rate = RATE[PLATFORM_STRATEGIES[platform].primarySignal];
    const usable = results.flatMap((r) => {
      const pillar = s.pieces.find((p) => p.id === r.piece)?.pillar;
      if (!pillar) throw new Error(`results for ${r.piece}, which is not in the plan`);
      const v = rate.of(r);
      return r.platform === platform && s.pieces.find((p) => p.id === r.piece)?.form === form && (!r.observationState || r.observationState === 'measured') && Math.abs(r.hoursUp - SETTLED_HOURS) <= 1 && (r.views ?? 0) >= ENOUGH_VIEWS && v !== null ? [{ pillar, v }] : [];
    });
    if (usable.length < ENOUGH_POSTS) continue;
    const usual = middle(usable.map((u) => u.v));
    if (usual > 0) scored.push(...usable.map((u) => ({ pillar: u.pillar, score: u.v / usual })));
  }
  return s.pillars.map((p) => {
    const mine = scored.filter((x) => x.pillar === p.id).map((x) => x.score);
    if (mine.length < ENOUGH_POSTS) return { pillar: p.id, say: 'too early', against: mine.length ? middle(mine) : null, posts: mine.length, why: `${mine.length} settled posts with enough views, needs ${ENOUGH_POSTS}` };
    const against = middle(mine);
    const say = against >= 1.5 ? 'double' : against <= 0.5 ? 'stop' : 'keep';
    return { pillar: p.id, say, against, posts: mine.length, why: `its middle post did ${against.toFixed(1)} times the account's own middle post` };
  });
}

/** The plan with its shares moved by the results. Nothing measured, nothing moved. */
export function adjust(s: AppStrategy, verdicts: Verdict[]): AppStrategy {
  const factor = new Map(verdicts.map((v) => [v.pillar, v.say === 'double' ? 2 : v.say === 'stop' ? 0 : 1]));
  const weight = s.pillars.map((p) => p.share * (factor.get(p.id) ?? 1));
  const sum = weight.reduce((a, b) => a + b, 0);
  if (!sum) return s;
  const share = weight.map((w) => Math.round((w / sum) * 100));
  // Rounding leaves a point or two over; the biggest pillar takes it.
  share[share.indexOf(Math.max(...share))]! += 100 - share.reduce((a, b) => a + b, 0);
  return { ...s, pillars: s.pillars.map((p, i) => ({ ...p, share: share[i]! })) };
}

const DAY = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

/** The calendar and every caption, ready to copy, as a page a person can work from. */
export function planPage(s: AppStrategy, kit: AppKit, slots: Slot[]): string {
  const name = (id: string) => s.pillars.find((p) => p.id === id)?.name ?? id;
  const lines = [`# ${kit.name}: posting plan`, '', s.position, '', '## Before the first post', '', ...s.before.map((b) => `- ${b}`), ''];
  for (const week of new Set(slots.map((x) => x.week))) {
    lines.push(`## Week ${week}`, '', '| Day | Where | Post | Kind |', '|---|---|---|---|');
    for (const x of slots.filter((y) => y.week === week)) lines.push(`| ${DAY[x.day - 1]} | ${x.platform} | ${x.piece ?? '**to make**'} | ${name(x.pillar)} |`);
    lines.push('');
  }
  lines.push('## Words for each post', '');
  for (const p of s.pieces.filter((q) => q.ready)) {
    lines.push(`### ${p.id}`, '', `Opens with: ${p.hook}`, '');
    if (p.aiVoice) lines.push('Turn on the AI label when posting: the narrator is a generated voice.', '');
    for (const [platform, post] of Object.entries(p.posts)) {
      lines.push(`**${platform}**${post.title ? `: ${post.title}` : ''}`, '', post.text, '', post.hashtags.map((t) => `#${t.replace(/^#/, '')}`).join(' '), '');
      if (post.reply) lines.push(`First comment: ${post.reply}`, '');
    }
  }
  return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}
