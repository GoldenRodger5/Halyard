import { checkTwoSlide, type TwoSlideContent } from './twoSlide.js';
import { checkExperiment, experimentPublicationHolds, type SocialExperiment } from '@halyard/core';
/**
 * A still post for every place it goes: a carousel, one picture, or only words.
 *
 * The drawing is a page in `flat/` or beside the script, in any of the film looks
 * or its own, using the app's fonts, colours and pictures. It is drawn again in
 * each place's own shape, never stretched or cropped, and every word on it is
 * measured where it lands. `checkPost` then says what a phone would do to it.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { chromium } from 'playwright';
import sharp from 'sharp';
import { CHROME } from '../chrome.js';
import { humanTextProblems } from '../studio.js';
import { inRepo, loadKit, says, type AppKit } from './kit.js';
import { closestApps, madeBefore, measure, sameColours, sameLayout, type Look } from './look.js';

export type Place = 'tiktok' | 'instagram' | 'threads' | 'x' | 'pinterest' | 'facebook';

interface Shape { W: number; H: number; box: { x0: number; y0: number; x1: number; y1: number }; slides: number; text: number; tags: number }

/**
 * `box` is where words are safe. TikTok's own buttons and caption cover the right
 * and the bottom: our estimate, a little wider than the video one because a photo
 * post hides less. Instagram's profile grid cuts a 4:5 picture to 3:4, 34 px a side.
 */
export const PLACES: Record<Place, Shape> = {
  tiktok: { W: 1080, H: 1920, box: { x0: 80, y0: 220, x1: 940, y1: 1440 }, slides: 35, text: 4000, tags: 5 },
  instagram: { W: 1080, H: 1350, box: { x0: 64, y0: 64, x1: 1016, y1: 1286 }, slides: 20, text: 2200, tags: 5 },
  threads: { W: 1080, H: 1350, box: { x0: 64, y0: 64, x1: 1016, y1: 1286 }, slides: 20, text: 500, tags: 1 },
  facebook: { W: 1080, H: 1350, box: { x0: 64, y0: 64, x1: 1016, y1: 1286 }, slides: 10, text: 2200, tags: 2 },
  x: { W: 1200, H: 900, box: { x0: 56, y0: 56, x1: 1144, y1: 844 }, slides: 4, text: 280, tags: 2 },
  pinterest: { W: 1000, H: 1500, box: { x0: 64, y0: 64, x1: 936, y1: 1436 }, slides: 5, text: 500, tags: 2 },
};

export interface PostScript {
  id: string;
  template?: 'two-slide';
  content?: TwoSlideContent;
  experiment?: SocialExperiment;
  /** The app's kit, or leave it out for a show like Pip that has none. */
  kit?: string;
  /** The drawing: a script beside this file, or in packages/marketing/flat. Leave it out for a post that is only words. */
  page?: string;
  /** doodle, paper or ink, to draw with that look's own tools. */
  look?: string;
  /** Pictures by name: `kit:ID` from the kit, or a path from this file. */
  images?: Record<string, string>;
  /** What each slide shows, for people who cannot see it. One for each slide. */
  alt?: string[];
  places: Partial<Record<Place, { text: string; /** Which slides go here, from 0. All of them if left out. */ slides?: number[]; /** Further posts under the first. A link belongs here. */ replies?: string[] }>>;
  /** Where every fact was read. */
  sources: string[];
  /** What a stranger has to be able to say back. */
  understand: string[];
  /** A page of text on purpose, such as a recipe or a letter. Allows more words a slide. */
  reading?: boolean;
}

export interface Drawn { text: string; /** The first font asked for. */ font?: string; size: number; box: [number, number, number, number]; contrast: number | null; seen: number; /** Share of the word still there when the slide was finished. */ left?: number; prop: boolean }
export interface Slide { place: Place; index: number; words: Drawn[]; /** 24 by 24 grey picture, for telling slides apart */ thumb: number[] }
export interface Finding { level: 'FAIL' | 'WARN' | 'pass'; what: string; says: string }

const count = (words: Drawn[]) => words.filter((w) => !w.prop).flatMap((w) => w.text.split(/\s+/)).filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
/** X counts a link as 23 and most emoji as 2. */
export const xLength = (t: string) => [...t.replace(/https?:\/\/\S+/g, 'x'.repeat(23))].reduce((n, c) => n + (c.codePointAt(0)! > 0x10ff && !/[\u2000-\u200d\u2010-\u201f\u2032-\u2037]/.test(c) ? 2 : 1), 0);

/** Everything about a post that can be measured. The limits on words come from counts of viral slideshows: a median of 13 a slide and 11 on the first. */
export function checkPost(post: PostScript, slides: Slide[], kit?: AppKit): Finding[] {
  const out: Finding[] = [];
  const hold = (ok: boolean, what: string, says: string, level: 'FAIL' | 'WARN' = 'WARN') => out.push({ level: ok ? 'pass' : level, what, says });
  const places = Object.keys(post.places) as Place[];
  if (post.template === 'two-slide') {
    for (const problem of checkTwoSlide(post.content, kit?.url)) hold(false, 'two-slide.content', problem, 'FAIL');
    if (!post.experiment) hold(false, 'two-slide.experiment', 'explicit experiment provenance is required for the new workflow', 'FAIL');
    else if (kit) for (const problem of checkExperiment(post.experiment, new Date().toISOString(), kit.id, kit.url)) hold(false, 'two-slide.experiment', problem, 'FAIL');
    if (post.experiment && post.content?.connection.destination !== post.experiment.productDestination) hold(false, 'two-slide.destination', 'rendered product connection differs from experiment destination', 'FAIL');
  }

  for (const place of places) {
    const shape = PLACES[place], mine = slides.filter((s) => s.place === place), narrow = shape.W / 1080;
    if (!mine.length) continue;
    const at = (s: Slide, w: Drawn) => `slide ${s.index + 1} "${w.text}"`;
    const each = mine.flatMap((s) => s.words.filter((w) => !w.prop).map((w) => ({ s, w })));
    const list = (bad: Array<{ s: Slide; w: Drawn }>, how: (w: Drawn) => string, fine: string) => (bad.length ? bad.slice(0, 4).map(({ s, w }) => `${at(s, w)} ${how(w)}`).join('; ') : fine);
    const small = each.filter(({ w }) => w.size < 34 * narrow);
    hold(!small.length, `${place}.small words`, list(small, (w) => `${Math.round(w.size)} px`, `nothing under ${Math.round(34 * narrow)} px`), 'FAIL');
    const { x0, y0, x1, y1 } = shape.box;
    const outside = each.filter(({ w: { box: b } }) => b[0] < x0 - 2 || b[1] < y0 - 2 || b[2] > x1 + 2 || b[3] > y1 + 2);
    hold(!outside.length, `${place}.covered by the app`, list(outside, (w) => `is at ${w.box.map(Math.round).join(', ')}, safe is ${x0}, ${y0}, ${x1}, ${y1}`, 'every word is where nothing covers it'), 'FAIL');
    const faint = each.filter(({ w }) => w.contrast !== null && w.contrast < (w.size >= 60 * narrow ? 3 : 4.5));
    hold(!faint.length, `${place}.faint words`, list(faint, (w) => `contrast ${w.contrast!.toFixed(1)}`, 'every word stands out from what is behind it'), 'FAIL');
    const gone = each.filter(({ w }) => w.seen < 0.04 || (w.left ?? 1) < 0.8);
    hold(!gone.length, `${place}.painted over`, list(gone, () => 'is hidden by something drawn later', 'nothing covers a word'), 'FAIL');
    const hit = mine.flatMap((s) => s.words.flatMap((a, i) => s.words.slice(i + 1).filter((b) => Math.min(a.box[2], b.box[2]) - Math.max(a.box[0], b.box[0]) > 4 && Math.min(a.box[3], b.box[3]) - Math.max(a.box[1], b.box[1]) > 0.25 * Math.min(a.box[3] - a.box[1], b.box[3] - b.box[1])).map((b) => `slide ${s.index + 1} "${a.text}" and "${b.text}"`)));
    hold(!hit.length, `${place}.words on words`, hit.length ? hit.slice(0, 3).join('; ') : 'no words overlap', 'FAIL');
    const [most, first] = post.reading ? [90, 20] : [24, 14];
    const long = mine.filter((s) => count(s.words) > (mine.length > 1 && s.index === mine[0]!.index ? first : most));
    hold(!long.length, `${place}.too many words`, long.length ? long.map((s) => `slide ${s.index + 1} has ${count(s.words)}`).join(', ') + ` (want ${first} on the first, ${most} after)` : `${mine.map((s) => count(s.words)).join(', ')} words a slide`);
    hold(mine.length <= shape.slides, `${place}.slides`, `${mine.length} slides (${place} takes ${shape.slides})`, 'FAIL');
    if (post.template === 'two-slide') hold(mine.length === 2, `${place}.two-slide length`, 'one original prompt and one useful reveal', 'FAIL');
    else if (mine.length > 1) hold(mine.length >= 4 && mine.length <= 10, `${place}.length`, `${mine.length} slides (viral ones mostly run 6 to 8)`);
    const same = mine.slice(1).filter((s, i) => { const a = mine[i]!.thumb; return s.thumb.reduce((n, v, k) => n + Math.abs(v - a[k]!), 0) / a.length < 5; });
    hold(!same.length, `${place}.reason to swipe`, same.length ? `slide ${same.map((s) => s.index + 1).join(', ')} looks like the one before` : 'every swipe changes the picture');
    if (kit) hold(!mine[0]!.words.some((w) => !w.prop && w.text.toLowerCase().includes(kit.name.toLowerCase())) || mine.length === 1, `${place}.advert`, `the first slide ${mine.length === 1 ? 'is the only one' : `does not lead with ${kit.name}`}`);
  }

  const faces = [...new Set(slides.flatMap((s) => s.words.map((w) => w.font)).filter(Boolean))] as string[];
  if (kit && faces.length) {
    const own = ['KitDisplay', 'KitText', 'KitAccent', ...Object.keys(kit.post?.fonts ?? {})];
    hold(faces.some((f) => own.includes(f)), 'look.fonts', faces.some((f) => own.includes(f)) ? `${kit.name}'s own fonts` : `only ${faces.join(', ')}. None of ${kit.name}'s fonts is on it`);
  }
  if (post.page || post.template) {
    const n = Math.max(0, ...slides.map((s) => s.index + 1));
    hold((post.alt ?? []).filter((a) => a.trim().length > 15).length >= n, 'words.alt', `${post.alt?.length ?? 0} descriptions for ${n} slides, for people who cannot see them`, 'FAIL');
  }
  for (const place of places) {
    const shape = PLACES[place], { text, replies = [] } = post.places[place]!;
    const size = place === 'x' ? xLength : (t: string) => [...t].length;
    const over = [text, ...replies].filter((t) => size(t) > shape.text);
    hold(!over.length, `${place}.length of text`, over.length ? `${size(over[0]!)} of ${shape.text}: "${over[0]!.slice(0, 40)}"` : `${size(text)} of ${shape.text}`, 'FAIL');
    hold((text.match(/#[\p{L}\p{N}_]+/gu) ?? []).length <= shape.tags, `${place}.hashtags`, `at most ${shape.tags}`);
    if (place === 'x' || place === 'threads') hold(!/https?:\/\/|\b\w+\.(com|app|io)\b/.test(text), `${place}.link`, 'no link in the first post. Posts with links reach fewest people, so it goes in a reply');
    if (!post.page) hold(text.split(/\s+/).length <= 45, `${place}.short`, `${text.split(/\s+/).length} words. One thought, then stop`);
  }
  const texts = Object.values(post.places).map((p) => p.text);
  if (texts.length > 1) hold(new Set(texts).size > 1, 'words.same everywhere', 'each place gets its own words');
  const seen = [...new Set(slides.map((s) => `${s.place}`))].slice(0, 1).flatMap((p) => slides.filter((s) => s.place === p).map((s) => s.words.map((w) => w.text).join(' ')));
  const said = [...seen, ...Object.values(post.places).flatMap((p) => [p.text, ...(p.replies ?? [])]), ...(post.alt ?? [])];
  const bad = humanTextProblems(said);
  hold(!bad.length, 'words.like a person', bad.join('; ') || 'nothing that reads like a machine', 'FAIL');
  if (kit) {
    const never = kit.voice.neverSays.filter((w) => says(said.join('\n'), w));
    hold(!never.length, 'words.the app', never.length ? `${kit.name} never says ${never.join(', ')}` : `nothing ${kit.name} would not say`, 'FAIL');
  }
  hold(!said.some((t) => /\d{2,}|%/.test(t)) || post.sources.length > 0, 'facts.sources', post.sources.length ? `${post.sources.length} sources` : 'there is a number here and no source. If it is part of a joke, say so in `sources`', 'FAIL');
  hold(post.understand.length > 0, 'review.answers', 'what a stranger must be able to say back');
  return out;
}

/**
 * Held against the app's own screens, and against every post already made in the same folder.
 *
 * Covers are compared, because covers are what sit side by side on a profile. The limits were set
 * on 17 covers for seven apps (December 2026). Only two pairs had both more than 0.65 of their
 * colours and 0.6 of their layout in common, and both really did look alike: two apps with a cream
 * wall, dark words on top and a brown shelf below (0.76, 0.74), and one fridge used twice (0.93,
 * 0.74). The next closest pair was 0.69 and 0.31.
 */
export function checkLook(mine: Look, close: Array<{ app: string; alike: number }>, before: Look[]): Finding[] {
  const out: Finding[] = [];
  const own = close.find((c) => c.app === mine.app), best = close[0];
  if (own && best && close.length > 1) {
    // Two apps can share a cream paper, so a near miss is not a fault
    const ok = own.alike > best.alike - 0.1;
    out.push({ level: ok ? 'pass' : 'WARN', what: 'look.like the app', says: ok ? `${own.alike.toFixed(2)} of its colours are on ${own.app}'s own screens` : `closer to ${best.app}'s screens (${best.alike.toFixed(2)}) than to ${own.app}'s (${own.alike.toFixed(2)})` });
  }
  const alike = before.map((b) => ({ b, colours: sameColours(mine.cover, b.cover), layout: sameLayout(mine.layout, b.layout) })).filter((o) => o.colours > ALIKE.colours && o.layout > ALIKE.layout).sort((x, y) => y.colours - x.colours);
  const show = (o: (typeof alike)[number]) => `"${o.b.id}"${o.b.app ? ` by ${o.b.app}` : ''}: colours ${o.colours.toFixed(2)}, layout ${o.layout.toFixed(2)}`;
  const twin = alike.find((o) => o.b.app !== mine.app), again = alike.find((o) => o.b.app === mine.app);
  const ours = before.filter((b) => b.app === mine.app).length, theirs = before.length - ours;
  if (theirs) out.push({ level: twin ? 'FAIL' : 'pass', what: 'look.nobody else', says: twin ? `the cover looks like ${show(twin)}` : `a cover unlike all ${theirs} for other apps` });
  if (ours) out.push({ level: again ? 'WARN' : 'pass', what: 'look.not again', says: again ? `the same cover as ${show(again)}` : `a new cover next to ${ours} earlier` });
  return out;
}
export const ALIKE = { colours: 0.65, layout: 0.6 };

export const QUESTIONS = `# Look at this as a stranger

Nobody has told you what this post is for. Open the pictures in order, as somebody
scrolling would: the first one for one second, then the rest. "I could not tell" is
a useful answer.

1. After one second of the first picture: what is it, and would your thumb stop? Why?
2. Say back what each slide tells you, one sentence each.
3. Is there a reason to swipe at every step? Where would you leave?
4. What did you have to guess? Name every word, joke or object nobody explained.
5. Is anything cropped, crowded, tiny, crooked by accident, or left over?
6. Every claim about the real world, word for word. Is it true? Open a source.
7. Does it look like it was made by a person with an idea, or by a template? What gives it away?
8. Would you send it to anyone, or save it? Who, and what would you write?

Finish with the three changes that would help most, the biggest first.
`;

const HERE = path.dirname(fileURLToPath(import.meta.url));
const FLAT = path.resolve(HERE, '../../flat');
declare global {
  interface Window { COUNT: number; show: (i: number, s: unknown) => Array<Omit<Drawn, never>>; POST: unknown }
}

export async function makePost(file: string, outDir: string, only?: Place[]): Promise<{ files: string[]; findings: Finding[] }> {
  const post = JSON.parse(readFileSync(file, 'utf8')) as PostScript;
  const here = path.dirname(path.resolve(file)), url = (f: string) => pathToFileURL(f).href;
  const kit = post.kit ? loadKit(path.resolve(here, post.kit)) : undefined;
  const places = (Object.keys(post.places) as Place[]).filter((p) => !only || only.includes(p));
  for (const p of places) if (!PLACES[p]) throw new Error(`"${p}" is not a place we post. One of ${Object.keys(PLACES).join(', ')}`);
  mkdirSync(outDir, { recursive: true });
  const files: string[] = [], slides: Slide[] = [];
  if (post.page || post.template) {
    const pageName = post.template === 'two-slide' ? 'two_slide.js' : post.page!;
    const page = [path.resolve(here, pageName), path.join(FLAT, pageName)].find((f) => existsSync(f));
    if (!page) throw new Error(`no ${post.page} beside the post or in flat/`);
    const images = Object.fromEntries(Object.entries(post.images ?? {}).map(([name, from]) => {
      const f = from.startsWith('kit:') ? kit?.images[from.slice(4)] && inRepo(kit, kit.images[from.slice(4)]!.file) : from.startsWith('logo:') ? kit && inRepo(kit, kit.logo[from.slice(5) as 'onDark' | 'onLight']) : path.resolve(here, from);
      if (!f || !existsSync(f)) throw new Error(`picture "${name}": no ${from}`);
      return [name, url(f)];
    }));
    const world = kit?.post?.world ? url(inRepo(kit, kit.post.world)) : null;
    const more = Object.fromEntries(Object.entries(kit?.post?.fonts ?? {}).map(([name, f]) => [name, url(inRepo(kit!, f))]));
    const fonts = kit ? { ...more, KitDisplay: url(inRepo(kit, kit.look.display.file)), KitText: url(inRepo(kit, kit.look.text.file)), KitAccent: url(inRepo(kit, kit.look.accent.file)) } : {};
    const browser = await chromium.launch({ executablePath: CHROME, args: ['--allow-file-access-from-files'] });
    try {
      const tab = await browser.newPage();
      const broken: Error[] = [];
      tab.on('pageerror', (e) => broken.push(e));
      await tab.addInitScript((p) => { window.POST = p; }, { fonts, images, world, look: post.look ?? null, page: url(page), kit: kit?.look ?? null, name: kit?.name ?? null, content: post.content ?? null });
      await tab.goto(url(path.join(FLAT, 'post.html')));
      await tab.evaluate(() => window.ready);
      if (broken[0]) throw broken[0];
      const n = await tab.evaluate(() => (typeof window.show === 'function' ? window.COUNT : NaN));
      if (!(n > 0)) throw new Error('the drawing needs window.COUNT and window.slide(i, g, s)');
      for (const place of places) {
        // An earlier version may have had more slides
        const old = path.join(outDir, place);
        if (existsSync(old)) for (const f of readdirSync(old)) if (new RegExp(`^${post.id}-\\d+\\.jpg$`).test(f)) rmSync(path.join(old, f));
        const { slides: limit, text: _t, tags: _g, ...shape } = PLACES[place];
        const which = post.places[place]!.slides ?? Array.from({ length: n }, (_, i) => i);
        if (which.length > limit) throw new Error(`${place} takes ${limit} pictures, not ${which.length}. Choose them with "slides"`);
        for (const [k, i] of which.entries()) {
          const words = await tab.evaluate(([j, s]) => window.show(j as number, s), [i, { ...shape, place, tall: shape.H > shape.W * 1.5 }] as const);
          const data = await tab.evaluate(() => document.querySelector('canvas')!.toDataURL('image/png'));
          const png = Buffer.from(data.slice(data.indexOf(',') + 1), 'base64');
          const to = path.join(outDir, place, `${post.id}-${k + 1}.jpg`);
          mkdirSync(path.dirname(to), { recursive: true });
          await sharp(png).jpeg({ quality: 94, chromaSubsampling: '4:4:4' }).toFile(to); // Instagram takes only JPEG
          files.push(to);
          slides.push({ place, index: k, words, thumb: [...(await sharp(png).greyscale().resize(24, 24, { fit: 'fill' }).raw().toBuffer())] });
        }
      }
    } finally {
      await browser.close();
    }
    for (const place of places) await sheet(files.filter((f) => path.basename(path.dirname(f)) === place), path.join(outDir, `${place}.jpg`));
    // For somebody who has not seen the script. The answers stay outside the folder.
    const packet = path.join(outDir, 'packet'), show = places.includes('instagram') ? 'instagram' : places[0]!;
    mkdirSync(packet, { recursive: true });
    await sheet(files.filter((f) => path.basename(path.dirname(f)) === show), path.join(packet, 'slides.jpg'), 540);
    writeFileSync(path.join(packet, 'QUESTIONS.md'), QUESTIONS);
    writeFileSync(path.join(packet, 'caption.txt'), `${post.places[show]!.text}\n`);
    writeFileSync(path.join(outDir, 'must-understand.txt'), `${post.understand.join('\n')}\n`);
  }
  writeFileSync(path.join(outDir, 'words.md'), `# ${post.id}\n\n${places.map((p) => `## ${p}\n\n${[post.places[p]!.text, ...(post.places[p]!.replies ?? []).map((r) => `Reply: ${r}`)].join('\n\n')}\n`).join('\n')}${post.alt?.length ? `\n## Descriptions of the pictures\n\n${post.alt.map((a, i) => `${i + 1}. ${a}`).join('\n')}\n` : ''}`);
  const findings = checkPost({ ...post, places: Object.fromEntries(places.map((p) => [p, post.places[p]!])) }, slides, kit);
  if (files.length) {
    const show = places.includes('instagram') ? 'instagram' : places[0]!;
    const mine: Look = { id: post.id, app: kit?.id ?? null, ...(await measure(files.filter((f) => path.basename(path.dirname(f)) === show))) };
    writeFileSync(path.join(outDir, 'look.json'), JSON.stringify(mine, (_k, v: unknown) => (typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : v)));
    findings.push(...checkLook(mine, kit ? await closestApps(path.resolve(here, post.kit!), mine.colours) : [], madeBefore(outDir)));
  }
  if (post.experiment) {
    // This local evidence is a review request, never a signer or approval grant.
    const media = files.map(file => { const bytes = readFileSync(file); return { file, bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex') }; });
    const holds = experimentPublicationHolds(post.experiment, media.map(file => file.sha256));
    const artifact = path.join(outDir, 'experiment-review.json');
    writeFileSync(artifact, JSON.stringify({
      schema: 'halyard-experiment-review/1', experimentId: post.experiment.id,
      sourceSha256: createHash('sha256').update(readFileSync(file)).digest('hex'), media,
      status: 'existing_signed_production_review_required', publicationApproved: false,
      experimentHolds: holds, authority: {
        existingContract: 'GeneratedProductionReview + ProductionReview + exact owner publication consent',
        requiredStages: ['concept', 'storyboard', 'rendered_scene', 'final_media'],
        finalScope: 'complete_static_or_text',
        note: 'Import these exact ordered files into the existing draft review workflow. Its server-generated binding, authenticated review signature and separate exact owner consent remain required. This artifact cannot grant publication approval.',
      },
    }, null, 2) + '\n');
    findings.push({ level: 'WARN', what: 'experiment.publication-review', says: `${artifact}: ${holds.length} experiment holds; existing signed four-stage review and exact owner publication consent remain required` });
  }
  const fresh = spawnSync('python3', [path.resolve(HERE, '../../trends.py')], { encoding: 'utf8' });
  findings.unshift({ level: fresh.status === 0 ? 'pass' : 'WARN', what: 'idea.trends', says: fresh.status === 0 ? 'the trend report is fresh' : 'the trend report is missing or old. Use the trend-scout skill first' });
  return { files, findings };
}

/** All the slides in a row, the way they are read. */
async function sheet(files: string[], out: string, width = 360): Promise<void> {
  if (!files.length) return;
  const pics = await Promise.all(files.map((f) => sharp(f).resize(width).toBuffer({ resolveWithObject: true })));
  const across = Math.min(4, pics.length), h = pics[0]!.info.height;
  await sharp({ create: { width: across * (width + 10) - 10, height: Math.ceil(pics.length / across) * (h + 10) - 10, channels: 3, background: '#26262b' } })
    .composite(pics.map((p, i) => ({ input: p.data, left: (i % across) * (width + 10), top: Math.floor(i / across) * (h + 10) }))).jpeg({ quality: 90 }).toFile(out);
}
