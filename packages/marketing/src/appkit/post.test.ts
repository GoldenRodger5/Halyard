import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { measure, type Look } from './look.js';
import { checkLook, checkPost, makePost, xLength, type Drawn, type PostScript, type Slide } from './post.js';

const word = (text: string, more: Partial<Drawn> = {}): Drawn => ({ text, size: 90, box: [100, 300, 400, 390], contrast: 9, seen: 0.3, prop: false, ...more });
const slide = (index: number, words: Drawn[], grey = index * 40): Slide => ({ place: 'tiktok', index, words, thumb: Array(576).fill(grey) });
const post = (more: Partial<PostScript> = {}): PostScript => ({ id: 'p', page: 'p.js', alt: ['A toast with a face, looking worried', 'The same toast, now much happier', 'Two slices of toast holding hands', 'An empty plate and some crumbs'], places: { tiktok: { text: 'poor toast' } }, sources: [], understand: ['toast is worried'], ...more });
const deck = (first: Drawn[]) => [slide(0, first), slide(1, [word('two')]), slide(2, [word('three')]), slide(3, [word('four')])];
const wrong = (p: PostScript, s: Slide[]) => checkPost(p, s).filter((f) => f.level !== 'pass').map((f) => f.what);

describe('checkPost', () => {
  it('passes a clean carousel', () => expect(wrong(post(), deck([word('one')]))).toEqual([]));

  it.each([
    ['small words', { size: 20 }],
    ['covered by the app', { box: [100, 1500, 400, 1590] as Drawn['box'] }],
    ['faint words', { contrast: 1.4 }],
    ['painted over', { seen: 0 }],
    ['painted over', { left: 0.6 }],
  ])('catches %s', (what, more) => expect(wrong(post(), deck([word('one', more)]))).toContain(`tiktok.${what}`));

  it('leaves a label inside the picture alone', () => expect(wrong(post(), deck([word('OFF', { size: 12, prop: true })]))).toEqual([]));

  it('catches words on top of words', () => expect(wrong(post(), deck([word('one'), word('other', { box: [120, 310, 380, 380] })]))).toContain('tiktok.words on words'));

  it('catches a swipe that changes nothing', () => {
    const same = deck([word('one')]).map((s) => ({ ...s, thumb: Array(576).fill(90) }));
    expect(wrong(post(), same)).toContain('tiktok.reason to swipe');
  });

  it('wants a source for a number, a description for every slide, and links out of the first X post', () => {
    const bad = wrong(post({ alt: [], places: { tiktok: { text: '40 slices' }, x: { text: 'read it at toast.com' } } }), deck([word('one')]));
    expect(bad).toEqual(expect.arrayContaining(['facts.sources', 'words.alt', 'x.link']));
  });

  it('holds X to its length', () => {
    expect(xLength('see https://example.com/a/very/long/address/that/goes/on')).toBe(27);
    expect(wrong({ ...post({ places: { x: { text: 'a '.repeat(150) } } }), page: undefined }, [])).toContain('x.length of text');
  });
});

describe('checkLook', () => {
  /** A cover: a ground, a dark block of words in one corner, a shelf across the bottom. */
  const cover = async (id: string, app: string, ground: string, words: 'top' | 'bottom', shelf: string): Promise<Look> => {
    const file = path.join(mkdtempSync(path.join(tmpdir(), 'look-')), 'a.png');
    const box = (w: number, h: number, background: string) => sharp({ create: { width: w, height: h, channels: 3, background } }).png().toBuffer();
    await sharp({ create: { width: 480, height: 600, channels: 3, background: ground } }).composite([{ input: await box(300, 120, '#222222'), left: 20, top: words === 'top' ? 30 : 330 }, { input: await box(480, 110, shelf), left: 0, top: 490 }]).png().toFile(file);
    return { id, app, ...(await measure([file])) };
  };
  const level = (all: ReturnType<typeof checkLook>, what: string) => all.find((f) => f.what === what)?.level;

  it('fails two apps with one cover, and only warns about one app repeating itself', async () => {
    const mine = await cover('new', 'plants', '#f5ecd8', 'top', '#8a5a34'), twin = { ...(await cover('old', 'kitchen', '#fbf4de', 'top', '#925f38')) };
    expect(level(checkLook(mine, [], [twin]), 'look.nobody else')).toBe('FAIL');
    expect(level(checkLook(mine, [], [{ ...twin, app: 'plants' }]), 'look.not again')).toBe('WARN');
  });

  it('lets the same layout pass in another colour, and the same colours in another layout', async () => {
    const mine = await cover('new', 'plants', '#f5ecd8', 'top', '#8a5a34');
    expect(level(checkLook(mine, [], [await cover('a', 'kitchen', '#2350c8', 'top', '#101a4a')]), 'look.nobody else')).toBe('pass');
    expect(level(checkLook(mine, [], [await cover('b', 'kitchen', '#fbf4de', 'bottom', '#fbf4de')]), 'look.nobody else')).toBe('pass');
  });

  it("says so when a post wears another app's colours", async () => {
    const mine = await cover('new', 'plants', '#f5ecd8', 'top', '#8a5a34');
    expect(level(checkLook(mine, [{ app: 'kitchen', alike: 0.8 }, { app: 'plants', alike: 0.5 }], []), 'look.like the app')).toBe('WARN');
    expect(level(checkLook(mine, [{ app: 'kitchen', alike: 0.55 }, { app: 'plants', alike: 0.5 }], []), 'look.like the app')).toBe('pass');
  });
});

describe('makePost', () => {
  it('draws the same slide again in the shape of each place', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'post-'));
    writeFileSync(path.join(dir, 'p.js'), "window.COUNT=1;window.slide=(i,g,s)=>{g.fillStyle='#143';g.fillRect(0,0,s.W,s.H);type(g,'Hello *there*',{x:s.box.x0,y:s.box.y0,w:s.box.x1-s.box.x0,color:'#fff',hot:'#fd3'})}");
    writeFileSync(path.join(dir, 'p.json'), JSON.stringify(post({ experiment: { id: 'test-experiment', brand: 'alpha', hypothesis: 'A useful answer supports a first trial.', audience: 'Readers', series: 'One question', topic: 'Greeting', format: 'carousel', variant: 'baseline', productDestination: 'https://example.test/tool', intendedFirstUsefulAction: { description: 'Try one task', event: null, instrumentation: 'unavailable' }, research: [], researchMaxAgeDays: 30, controls: {}, observationWindowsHours: [24,72,168], review: { finalMediaSha256: [], reviewedMediaSha256: [], humanVisual: false, fullPlayback: null, listening: null, ownerApproved: false } }, places: { x: { text: 'hello' }, instagram: { text: 'Hello there.' } } })));
    const { files, findings } = await makePost(path.join(dir, 'p.json'), path.join(dir, 'out'));
    const sizes = await Promise.all(files.map(async (f) => { const { width, height } = await sharp(readFileSync(f)).metadata(); return `${width}x${height}`; }));
    expect(sizes.sort()).toEqual(['1080x1350', '1200x900']);
    expect(findings.filter((f) => f.level === 'FAIL')).toEqual([]);
    const review = JSON.parse(readFileSync(path.join(dir, 'out', 'experiment-review.json'), 'utf8'));
    expect(review.media.map((m: {sha256: string}) => m.sha256)).toEqual(files.map(f => createHash('sha256').update(readFileSync(f)).digest('hex')));
    expect(review.sourceSha256).toBe(createHash('sha256').update(readFileSync(path.join(dir, 'p.json'))).digest('hex'));
    expect(review.publicationApproved).toBe(false);
    expect(review.status).toBe('existing_signed_production_review_required');
    expect(review.experimentHolds).toContain('human review is missing or stale for current bytes');
    expect(findings.some(f => f.what === 'experiment.publication-review')).toBe(true);

  }, 60_000);
});
