import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { checkPost, makePost, xLength, type Drawn, type PostScript, type Slide } from './post.js';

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

describe('makePost', () => {
  it('draws the same slide again in the shape of each place', async () => {
    const dir = mkdtempSync(path.join(tmpdir(), 'post-'));
    writeFileSync(path.join(dir, 'p.js'), "window.COUNT=1;window.slide=(i,g,s)=>{g.fillStyle='#143';g.fillRect(0,0,s.W,s.H);type(g,'Hello *there*',{x:s.box.x0,y:s.box.y0,w:s.box.x1-s.box.x0,color:'#fff',hot:'#fd3'})}");
    writeFileSync(path.join(dir, 'p.json'), JSON.stringify(post({ places: { x: { text: 'hello' }, instagram: { text: 'Hello there.' } } })));
    const { files, findings } = await makePost(path.join(dir, 'p.json'), path.join(dir, 'out'));
    const sizes = await Promise.all(files.map(async (f) => { const { width, height } = await sharp(readFileSync(f)).metadata(); return `${width}x${height}`; }));
    expect(sizes.sort()).toEqual(['1080x1350', '1200x900']);
    expect(findings.filter((f) => f.level === 'FAIL')).toEqual([]);
  }, 60_000);
});
