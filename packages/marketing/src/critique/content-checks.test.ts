import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import type { OcrLine, OcrRead } from './ocr.js';
import { linesOf } from './ocr.js';
import {
  type OcrFrame, brokenFractions, checkXPosts, disclosureSizeVideo, evaluateDisclosureSize, evaluateSlideFrameUse, evaluateVisibleText, evaluateXPosts,
  findTextHits, hasNumberedPosts, lineHeightPx, loadForbiddenPhrases, parseNumberedPosts, phraseMatches, slideFrameUse, slidesOf, visibleTextSlides, visibleTextVideo, xPosts,
} from './content-checks.js';

// Tesseract only, so a machine with Apple Vision working and one without read the same pixels the same way.
vi.hoisted(() => { process.env.MK_VISION_OCR = '0'; });

// ---------- OCR fixtures built by a factory, never shared ----------

type W = { text: string; x?: number; y?: number; w?: number; h?: number; conf?: number };
const word = (t: W, i: number) => ({ text: t.text, x: t.x ?? 10 + i * 60, y: t.y ?? 100, w: t.w ?? 50, h: t.h ?? 20, conf: t.conf ?? 90 });
const line = (...ws: W[]): OcrLine => linesOf(ws.map(word))[0]!;
const frame = (lines: OcrLine[], over: Partial<OcrFrame> = {}): OcrFrame => ({ label: 'slide-01.png', width: 1080, reads: [{ pass: 'tesseract', lines } as OcrRead], ...over });

describe('brokenFractions: a whole number run straight into a slash fraction', () => {
  it('flags the three the review saw and their kin', () => {
    expect(brokenFractions('11/2 cups panko breadcrumbs')).toEqual(['11/2']);
    expect(brokenFractions('21/4 cups')).toEqual(['21/4']);
    expect(brokenFractions('13/4 tsp')).toEqual(['13/4']);
    expect(brokenFractions('(11/2)')).toEqual(['11/2']);
  });
  it('leaves real fractions, spaced mixed numbers, unicode fractions and ratios alone', () => {
    for (const ok of ['1/2 cup', '3/4 cup', '1 1/2 cups', '2 1/4 cups', '1½ cups', '2¼ cups', '¾ cup', '9/16 inch', '10/12', '2/7', '12/31/2026', '34/3', '29/4']) expect(brokenFractions(ok), ok).toEqual([]);
  });
});

describe('phraseMatches', () => {
  it('matches whole words only, ignoring case, and lets a space match a hyphen', () => {
    expect(phraseMatches('Top RATED recipes', 'rated')).toBe('RATED');
    expect(phraseMatches('freshly generated, operated', 'rated')).toBeUndefined();
    expect(phraseMatches('allergy-safe cooking', 'allergy safe')).toBe('allergy-safe');
    expect(phraseMatches('Ask your doctor', 'doctor')).toBe('doctor');
    expect(phraseMatches('doctors say', 'doctor')).toBeUndefined();
  });
  it('the seeded list holds exactly the six phrases the brief named', () => {
    expect(loadForbiddenPhrases()).toEqual(['calories remaining', 'guaranteed', '5 stars', 'rated', 'doctor', 'allergy safe']);
  });
});

describe('findTextHits (pure, on OCR words)', () => {
  const dashLine = (over: Partial<W> = {}, extra: W[] = []) => line({ text: 'Nov' }, { text: '23' }, { text: '-', w: 15, h: 3, ...over }, { text: '29' }, ...extra);
  it('flags an en dash read as a hyphen: a flat lone glyph between two words or numbers', () => {
    const h = findTextHits(frame([dashLine()]), []);
    expect(h).toHaveLength(1);
    expect(h[0]).toMatchObject({ kind: 'dash', match: '23 - 29' });
  });
  it('flags a real en or em dash inside a word, or alone', () => {
    expect(findTextHits(frame([line({ text: '23–29' })]), [])[0]).toMatchObject({ kind: 'dash', match: '23–29' });
    expect(findTextHits(frame([dashLine({ text: '—' })]), [])).toHaveLength(1);
  });
  it('does not flag an arrow or icon OCR reads as a dash stuck to one word ("4\u2014" for "4 \u2192 6")', () => {
    expect(findTextHits(frame([line({ text: 'serves' }, { text: '4\u2014' }, { text: '6' })]), [])).toEqual([]);
    expect(findTextHits(frame([line({ text: '\u2014S' })]), [])).toEqual([]);
  });
  it('does not flag a middle dot read as a hyphen (square box), an icon (tall box), a stepper (a + on the line) or a hyphenated word', () => {
    expect(findTextHits(frame([dashLine({ w: 4, h: 4 })]), [])).toEqual([]);
    expect(findTextHits(frame([dashLine({ w: 143, h: 110 })]), [])).toEqual([]);
    expect(findTextHits(frame([dashLine({}, [{ text: '+' }])]), [])).toEqual([]);
    expect(findTextHits(frame([line({ text: 'Gluten-Free' }, { text: 'Chicken' })]), [])).toEqual([]);
  });
  it('does not flag a dash between symbols or noise tokens (OCR of art and photo grain)', () => {
    expect(findTextHits(frame([line({ text: '==' }, { text: '-', w: 15, h: 3 }, { text: '\u00a9' })]), [])).toEqual([]);
  });
  it('does not flag a lone dash with no word on one side (a bullet), or one the OCR is not sure of', () => {
    expect(findTextHits(frame([line({ text: '-', w: 15, h: 3 }, { text: 'item' })]), [])).toEqual([]);
    expect(findTextHits(frame([dashLine({ conf: 40 })]), [])).toEqual([]);
    expect(findTextHits(frame([line({ text: 'Nov', conf: 40 }, { text: '-', w: 15, h: 3 }, { text: '29' })]), [])).toEqual([]);
  });
  it('flags a broken fraction at confidence and ignores it below', () => {
    expect(findTextHits(frame([line({ text: '11/2' }, { text: 'cups' })]), [])[0]).toMatchObject({ kind: 'broken fraction', match: '11/2' });
    expect(findTextHits(frame([line({ text: '11/2', conf: 20 }, { text: 'cups' })]), [])).toEqual([]);
    expect(findTextHits(frame([line({ text: '1' }, { text: '1/2' }, { text: 'cups' })]), [])).toEqual([]);
  });
  it('flags a forbidden phrase over a line, not inside another word', () => {
    expect(findTextHits(frame([line({ text: 'Top' }, { text: 'rated' }, { text: 'pasta' })]), ['rated'])).toHaveLength(1);
    expect(findTextHits(frame([line({ text: 'generated' }, { text: 'steps' })]), ['rated'])).toEqual([]);
  });
});

describe('evaluateVisibleText', () => {
  it('passes clean text and says what a pass means', () => {
    const r = evaluateVisibleText([frame([line({ text: 'Plan' }, { text: 'your' }, { text: 'week' })])], ['rated']);
    expect(r.passed).toBe(true);
    expect(r.detail).toContain('nothing was read');
  });
  it('a broken fraction is a blocker in truth, names the slide, prints the raw line and says OCR, verify by eye', () => {
    const r = evaluateVisibleText([frame([line({ text: '11/2' }, { text: 'cups' }, { text: 'panko' })], { label: 'slide-02.png' })], []);
    expect(r).toMatchObject({ check: 'visibleText', passed: false, severity: 'blocker', dimension: 'truth', category: 'other' });
    expect(r.detail).toContain('OCR, verify by eye');
    expect(r.detail).toContain('slide-02.png');
    expect(r.detail).toContain('raw OCR line: "11/2 cups panko"');
  });
  it('a dash alone is brand and major; a phrase alone is an overstated claim; times collapse to one match', () => {
    const dash = evaluateVisibleText([0, 1, 2].map((t) => frame([line({ text: 'Nov' }, { text: '23' }, { text: '-', w: 15, h: 3 }, { text: '29' })], { label: `t=${t}s`, timestampSec: t })), []);
    expect(dash).toMatchObject({ passed: false, severity: 'major', dimension: 'brand' });
    expect(dash.detail).toContain('1 match');
    expect(dash.detail).toContain('0 s, 1 s, 2 s');
    expect(dash.timestampSec).toBe(0);
    const phrase = evaluateVisibleText([frame([line({ text: 'Guaranteed' }, { text: 'results' })])], ['guaranteed']);
    expect(phrase).toMatchObject({ passed: false, category: 'overstated_claim' });
  });
});

describe('disclosureSize', () => {
  const disclosure = (h: number, text = 'Synthetic voice. Recorded result.') => line(...text.split(' ').map((t) => ({ text: t, h })));
  it('passes at 40 px and fails at 26 px on a 1080-wide frame, and at 34 exactly passes', () => {
    expect(evaluateDisclosureSize([frame([disclosure(40)])]).passed).toBe(true);
    expect(evaluateDisclosureSize([frame([disclosure(34)])]).passed).toBe(true);
    const r = evaluateDisclosureSize([frame([disclosure(26)])]);
    expect(r).toMatchObject({ check: 'disclosureSize', passed: false, category: 'text_too_small' });
    expect(r.detail).toContain('about 26 px');
    expect(r.detail).toContain('OCR, verify by eye');
  });
  it('scales the box height to a 1080-wide frame', () => {
    expect(lineHeightPx(disclosure(60), 2160)).toBeCloseTo(30, 5);
    expect(evaluateDisclosureSize([frame([disclosure(60)], { width: 2160 })]).passed).toBe(false);
    expect(evaluateDisclosureSize([frame([disclosure(60)], { width: 1080 })]).passed).toBe(true);
  });
  it('fails when no disclosure text is read, and ignores other lines on the card', () => {
    const none = evaluateDisclosureSize([frame([line({ text: 'Try', h: 80 }, { text: 'RecipeFix', h: 80 })])]);
    expect(none.passed).toBe(false);
    expect(none.detail).toContain('no disclosure line');
    expect(evaluateDisclosureSize([frame([line({ text: 'Try', h: 80 }), disclosure(26)])]).passed).toBe(false);
  });
  it('takes the median over every recognised line, so one mis-read frame or pass does not decide', () => {
    expect(evaluateDisclosureSize([frame([disclosure(40)]), frame([disclosure(40)]), frame([disclosure(10)])]).passed).toBe(true);
  });
});

describe('still-image frameUse', () => {
  const flat = (w: number, h: number, v = 235) => new Uint8Array(w * h).fill(v);
  const busy = (w: number, h: number) => Uint8Array.from({ length: w * h }, (_, i) => ((i * 37) % 251));
  it('flags only the slides that leave the lower half empty, by name', () => {
    const r = evaluateSlideFrameUse([{ name: 'slide-01.png', frame: flat(108, 135), w: 108, h: 135 }, { name: 'slide-02.png', frame: busy(108, 135), w: 108, h: 135 }]);
    expect(r).toMatchObject({ check: 'frameUse', passed: false, category: 'empty_frame_area' });
    expect(r.detail).toContain('1 of 2 slides');
    expect(r.detail).toContain('slide-01.png 100 percent');
    expect(r.detail).not.toContain('slide-02.png 1');
  });
  it('passes when every slide fills the lower half', () => {
    expect(evaluateSlideFrameUse([{ name: 'a.png', frame: busy(108, 135), w: 108, h: 135 }]).passed).toBe(true);
  });
});

describe('xPosts', () => {
  const rec = (posts: string[]) => ({ claimMap: posts.map((p) => ({ post: p, claims: ['C1'] })) });
  const good = '[x01] Your recipe, rewritten. {link}\n\n[x02] Second post, no link.';
  it('parses numbered posts, including a post that runs over several lines', () => {
    const p = parseNumberedPosts('[x01] one\ncontinued\n\n[x02] two');
    expect(p).toEqual([{ id: 'x01', text: 'one\ncontinued' }, { id: 'x02', text: 'two' }]);
    expect(hasNumberedPosts(mkFolder({ 'post.txt': 'A single post.' }))).toBe(false);
  });
  it('passes a clean set and reports each post', () => {
    const r = evaluateXPosts(good, rec(['x01', 'x02']));
    expect(r.passed).toBe(true);
    expect(r.detail).toContain('x01 ok');
    expect(r.detail).toContain('x02 ok');
  });
  it('length: 279 characters pass, 280 fail, and {link} counts as 23', () => {
    const pad = (n: number) => 'a'.repeat(n);
    expect(checkXPosts(`[x01] ${pad(279)}`, rec(['x01']))[0]!.problems).toEqual([]);
    expect(checkXPosts(`[x01] ${pad(280)}`, rec(['x01']))[0]!.problems[0]).toContain('280 characters');
    expect(checkXPosts(`[x01] ${pad(255)} {link}`, rec(['x01']))[0]!.problems).toEqual([]); // 255 + space + 23 = 279
    expect(checkXPosts(`[x01] ${pad(256)} {link}`, rec(['x01']))[0]!.problems[0]).toContain('280 characters'); // 256 + space + 23 = 280
  });
  it('fails two links, a dash, and two hashtags, each named', () => {
    const r = checkXPosts('[x01] a {link} b {link}\n\n[x02] a – b\n\n[x03] #one #two text\n\n[x04] one #tag only', rec(['x01', 'x02', 'x03', 'x04']));
    expect(r[0]!.problems.join()).toContain('2 {link}');
    expect(r[1]!.problems).toEqual(['em or en dash']);
    expect(r[2]!.problems.join()).toContain('2 hashtags');
    expect(r[3]!.problems).toEqual([]);
  });
  it('every post needs a claimMap entry with a claim id; a missing claimMap fails them all, as thin sourcing', () => {
    const noEntry = evaluateXPosts(good, { claimMap: [{ post: 'x01', claims: ['C1'] }, { post: 'x02', claims: [] }] });
    expect(noEntry.passed).toBe(false);
    expect(noEntry.detail).toContain('x02 FAIL (claimMap entry holds no claim id');
    expect(noEntry).toMatchObject({ category: 'thin_sourcing', dimension: 'truth' });
    const none = evaluateXPosts(good, undefined);
    expect(none.passed).toBe(false);
    expect(none.detail).toContain('no claimMap array');
    expect(evaluateXPosts(good, { claimMap: [{ post: 'x01', claims: ['C1'] }] }).detail).toContain('x02 FAIL (no claimMap entry)');
  });
  it('a length or dash failure is craft or brand, not sourcing', () => {
    expect(evaluateXPosts('[x01] a — b', rec(['x01']))).toMatchObject({ passed: false, category: 'other', dimension: 'brand' });
  });
  it('xPosts reads post.txt and record.json from a folder', () => {
    const dir = mkFolder({ 'post.txt': good, 'record.json': JSON.stringify(rec(['x01', 'x02'])) });
    expect(xPosts(dir).passed).toBe(true);
    writeFileSync(path.join(dir, 'record.json'), JSON.stringify(rec(['x01'])));
    expect(xPosts(dir).passed).toBe(false);
  });
  it('a post.txt with no [xNN] markers fails rather than passing on zero posts', () => {
    expect(evaluateXPosts('just text', {}).passed).toBe(false);
  });
});

// ---------- OCR on real pixels (Tesseract through the repo helpers) ----------

const root = mkdtempSync(path.join(tmpdir(), 'critique-content-'));
function mkFolder(files: Record<string, string>): string {
  const d = mkdtempSync(path.join(root, 'f-'));
  for (const [n, c] of Object.entries(files)) writeFileSync(path.join(d, n), c);
  return d;
}
const svg = (inner: string, w = 1080, h = 1350) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="100%" height="100%" fill="#f6f1e7"/>${inner}</svg>`);
const text = (t: string, y: number, size = 64) => `<text x="60" y="${y}" font-family="Helvetica, Arial, sans-serif" font-size="${size}" fill="#2a2420">${t}</text>`;
const png = (inner: string, w?: number, h?: number) => sharp(svg(inner, w, h)).png().toBuffer();

describe('real OCR on rendered slides', () => {
  let dir: string;
  beforeAll(async () => {
    dir = mkFolder({});
    // slide-01: a correct mixed number with a plain line. slide-02: "11/2" under a strike-through (the reel's defect).
    // slide-03: a spaced dash between two numbers.
    writeFileSync(path.join(dir, 'slide-01.png'), await png(text('1 1/2 cups panko breadcrumbs', 200) + text('Plan your week', 400)));
    // a 46 px grey line with a 5 px terracotta strike across the x-height, as in the reel: Tesseract reads nothing through it until the rule is painted out
    writeFileSync(path.join(dir, 'slide-02.png'), await png('<text x="60" y="200" font-family="Helvetica, Arial, sans-serif" font-size="46" fill="#7a6a5a">11/2 cups panko breadcrumbs</text><rect x="55" y="185" width="620" height="5" fill="#b5482a"/>' + text('Plan your week', 400)));
    writeFileSync(path.join(dir, 'slide-03.png'), await png(text('Week of Nov 23 – 29', 200) + text('Plan your week', 400)));
  }, 30_000);

  it('reads the broken fraction under a strike-through and the spaced dash, and names the slides; the correct slide is clean', () => {
    const r = visibleTextSlides(dir, []);
    expect(r.passed).toBe(false);
    expect(r.detail).toMatch(/broken mixed fraction[^;]*"11\/2" at slide-02\.png/);
    expect(r.detail).toMatch(/dash[^;]*at slide-03\.png/);
    expect(r.detail).not.toContain('slide-01.png');
    expect(r.severity).toBe('blocker');
  }, 120_000);

  it('slideFrameUse runs on real PNGs of any size and names the empty slides', () => {
    const r = slideFrameUse(dir);
    expect(r.check).toBe('frameUse');
    expect(r.passed).toBe(false); // the lower 40 percent of every slide is flat paper
    expect(r.detail).toContain('slide-01.png');
  });
});

describe('real OCR on a video end card', () => {
  const mkVideo = async (px: number): Promise<string> => {
    const d = mkFolder({});
    const img = path.join(d, 'end.png');
    writeFileSync(img, await png(text('RecipeFix', 400, 120) + text('Synthetic voice. Recorded result.', 1100, px)));
    const mp4 = path.join(d, 'end.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-loop', '1', '-i', img, '-t', '2', '-r', '30', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', mp4]);
    return mp4;
  };
  it('disclosureSize passes a large disclosure and fails a small one, measured on the last second', async () => {
    const big = disclosureSizeVideo(await mkVideo(56));
    const small = disclosureSizeVideo(await mkVideo(26));
    expect(big.detail).toMatch(/about \d+ px/);
    expect(big.passed).toBe(true);
    expect(small.passed).toBe(false);
  }, 120_000);
  it('disclosureSize fails when the end card holds no disclosure at all', async () => {
    const d = mkFolder({});
    const img = path.join(d, 'x.png');
    writeFileSync(img, await png(text('RecipeFix', 400, 120)));
    const mp4 = path.join(d, 'x.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-loop', '1', '-i', img, '-t', '2', '-r', '30', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', mp4]);
    expect(disclosureSizeVideo(mp4).detail).toContain('no disclosure line');
  }, 60_000);
  it('visibleText samples the film and reports the second a defect is on', async () => {
    const d = mkFolder({});
    const img = path.join(d, 'f.png');
    writeFileSync(img, await png(text('11/2 cups panko', 300, 72)));
    const mp4 = path.join(d, 'f.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-loop', '1', '-i', img, '-t', '2', '-r', '30', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', mp4]);
    const r = visibleTextVideo(mp4, []);
    expect(r.passed).toBe(false);
    expect(r.detail).toMatch(/"11\/2" at 0 s/);
  }, 120_000);
});

// keep mkdirSync referenced for fixtures that need nested folders
void mkdirSync;

describe('slidesOf: record.json final.slides names the current set', () => {
  const folderWith = (files: string[], record?: unknown) => {
    const d = mkdtempSync(path.join(tmpdir(), 'slides-'));
    for (const f of files) writeFileSync(path.join(d, f), 'x');
    if (record !== undefined) writeFileSync(path.join(d, 'record.json'), JSON.stringify(record));
    return d;
  };
  const both = ['slide-01.png', 'slide-02.png', 'slide-v2-01.png', 'slide-v2-02.png', 'slide-v2-01.jpg'];

  it('lists every top-level png when the record declares nothing', () => {
    expect(slidesOf(folderWith(both))).toEqual(['slide-01.png', 'slide-02.png', 'slide-v2-01.png', 'slide-v2-02.png']);
    expect(slidesOf(folderWith(both, { final: {} }))).toHaveLength(4);
  });
  it('lists only the declared set, with or without the extension', () => {
    expect(slidesOf(folderWith(both, { final: { slides: ['slide-v2-01', 'slide-v2-02.png'] } }))).toEqual(['slide-v2-01.png', 'slide-v2-02.png']);
  });
  it('drops a declared slide that is not on disk and falls back on a malformed declaration', () => {
    expect(slidesOf(folderWith(both, { final: { slides: ['slide-v2-01', 'slide-v2-09'] } }))).toEqual(['slide-v2-01.png']);
    expect(slidesOf(folderWith(both, { final: { slides: [1, 2] } }))).toHaveLength(4);
    expect(slidesOf(folderWith(both, { final: { slides: [] } }))).toHaveLength(4);
  });
});
