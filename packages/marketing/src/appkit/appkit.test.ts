import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { cutOut } from './art.js';
import { planShots } from './film.js';
import { checkKit, contrast, loadKit, type AppKit, says } from './kit.js';
import { coloursIn, learnApp } from './learn.js';
import { slideText } from './slides.js';

let repo: string;
const png = (w: number, h: number, colour: string) => sharp({ create: { width: w, height: h, channels: 3, background: colour } }).png().toBuffer();

const kit = (over: Partial<AppKit> = {}): AppKit => ({
  id: 'x', name: 'X', url: 'x.app', repo, promise: 'One word, one rung.',
  vibe: { feeling: '', world: '', never: [] },
  voice: { sounds: '', says: [], neverSays: ['genius'] },
  look: { ink: '#0B1030', paper: '#F6F0E1', hot: '#FFCB66', mark: '#A67441', more: {}, display: { file: 'f.ttf', weight: 700 }, text: { file: 'f.ttf', weight: 400 }, accent: { file: 'f.ttf', weight: 400 } },
  logo: { onDark: 'logo.png', onLight: 'logo.png', lockup: true },
  images: { hero: { file: 'hero.png', shows: 'a hill' } },
  features: [1, 2, 3].map((n) => ({ id: `f${n}`, says: 'A daily climb of 10 rungs.', evidence: ['store.config.json'] })),
  series: [],
  ...over,
});

beforeAll(async () => {
  repo = mkdtempSync(path.join(os.tmpdir(), 'appkit-'));
  mkdirSync(path.join(repo, 'app'));
  writeFileSync(path.join(repo, 'store.config.json'), JSON.stringify({ apple: { info: { 'en-US': { title: 'X: Words', subtitle: 'Up', description: 'Climb 10 rungs.' } } } }));
  writeFileSync(path.join(repo, 'app/index.tsx'), 'export const gold = "#FFCB66"; const b = { gold: "#ffcb66" };');
  writeFileSync(path.join(repo, 'f.ttf'), 'x');
  writeFileSync(path.join(repo, 'README.md'), '# X');
  writeFileSync(path.join(repo, 'hero.png'), await png(400, 300, '#224466'));
  const square = await png(80, 80, '#ffffff');
  writeFileSync(path.join(repo, 'logo.png'), await sharp({ create: { width: 200, height: 200, channels: 3, background: '#101840' } }).composite([{ input: square, left: 60, top: 60 }]).png().toBuffer());
  const git = (...a: string[]) => execFileSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@t', '-c', 'commit.gpgsign=false', ...a]);
  git('init', '-q');
  git('add', '.');
  git('commit', '-qm', 'x');
});

describe('learning an app', () => {
  it('records what the repository really holds, at a commit', async () => {
    const out = path.join(repo, '..', `${path.basename(repo)}-out`);
    const e = await learnApp(repo, out);
    expect(e.commit).toMatch(/^[0-9a-f]{40}$/);
    expect(e.store[0]).toMatchObject({ title: 'X: Words', subtitle: 'Up' });
    expect(e.screens).toEqual(['app/index.tsx']);
    expect(e.colours[0]).toEqual({ hex: '#FFCB66', uses: 2, names: ['gold'] });
    expect(e.images.map((i) => i.file)).toContain('hero.png');
    expect(JSON.parse(readFileSync(path.join(out, 'evidence.json'), 'utf8'))).toEqual(e);
  });
  it('treats short and long hex as the same colour', () => {
    expect(coloursIn(['a: "#fff"; b: "#FFFFFF"'])[0]).toMatchObject({ hex: '#FFFFFF', uses: 2 });
  });
});

describe('a kit is held to the evidence', () => {
  it('accepts one the app backs up', () => expect(checkKit(kit())).toEqual([]));
  it('refuses a number the app never states', () => {
    const features = kit().features.map((f) => ({ ...f, says: 'Climb 12 rungs.' }));
    expect(checkKit(kit({ features })).join()).toContain('says 12');
  });
  it('refuses a feature with no evidence, or evidence that is not there', () => {
    const [a, b, c] = kit().features;
    const bad = checkKit(kit({ features: [{ ...a!, evidence: [] }, { ...b!, evidence: ['gone.md'] }, c!] }));
    expect(bad.join()).toContain('cites nothing');
    expect(bad.join()).toContain('gone.md, which does not exist');
  });
  it('refuses missing pictures, words the app never says, and faint text', () => {
    expect(checkKit(kit({ images: { a: { file: 'no.png', shows: '' } } })).join()).toContain('no.png');
    expect(checkKit(kit({ promise: 'Be a Genius' })).join()).toContain('never says');
    expect(checkKit(kit({ look: { ...kit().look, paper: '#334455' } })).join()).toContain('too faint');
  });
  it('finds files that sit beside the kit', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'kit-'));
    writeFileSync(path.join(dir, 'own.ttf'), 'x');
    const k = kit();
    writeFileSync(path.join(dir, 'kit.json'), JSON.stringify({ ...k, look: { ...k.look, text: { file: './own.ttf', weight: 400 } } }));
    expect(checkKit(loadKit(path.join(dir, 'kit.json')))).toEqual([]);
  });
  it('measures contrast the way WCAG does', () => expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 5));
});

describe('art and copy', () => {
  it('cuts a logo off its flat ground and keeps the logo', async () => {
    const out = path.join(repo, 'cut.png');
    await cutOut(path.join(repo, 'logo.png'), out, true);
    const { data, info } = await sharp(out).raw().toBuffer({ resolveWithObject: true });
    const alpha = (x: number, y: number) => data[(y * info.width + x) * 4 + 3];
    expect(alpha(5, 5)).toBe(0);
    expect(alpha(100, 100)).toBe(255);
  });
  it('sends every written word on a slide to the copy checks', () => {
    expect(slideText({ layout: 'paper', title: 'a', heading: 'b', lines: [{ text: 'c', fix: 'd' }, { text: 'e', add: 'f' }], note: 'g' }).sort()).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
  });
  describe('planShots', () => {
    const rect = { x: 100, y: 400, width: 200, height: 50 };
    const rec = { fps: 30, frames: 120, viewport: { width: 400, height: 800, scale: 2 }, events: [{ frame: 10, kind: 'mark' as const, name: 'sheet', rect }, { frame: 25, kind: 'tap' as const, rect }, { frame: 110, kind: 'tap' as const, rect }] };
    it('moves the taps inside a phone shot onto the film clock', () => {
      const [, phone] = planShots({ shots: [{ from: 0, to: 2 }, { from: 2, to: 4, phone: 'a.jpg', footage: 'sheet', lean: [{ at: 3, on: 'sheet', zoom: 1.2 }] }] }, rec);
      expect(phone).toMatchObject({ kind: 'phone', from: 60, footageFrom: 10, taps: [{ frame: 75, x: 0.5, y: 425 / 800 }], camera: [{ frame: 90, x: 0.5, y: 425 / 800, zoom: 1.2 }] });
    });
    it('holds the recording still and moves the later taps by the wait', () => {
      const [phone] = planShots({ shots: [{ from: 0, to: 4.5, phone: 'a.jpg', footage: 0, holds: [{ at: 2, for: 1 }] }] }, rec);
      expect(phone).toMatchObject({ holds: [{ frame: 60, for: 30 }], taps: [{ frame: 25 }] });
      const [late] = planShots({ shots: [{ from: 0, to: 5, phone: 'a.jpg', footage: 0, holds: [{ at: 2, for: 1 }] }] }, rec);
      expect(late).toMatchObject({ taps: [{ frame: 25 }, { frame: 140 }] });
    });
    it('lets a 3D shot sit later than it was drawn, and rest on its last frame', () => {
      const [scene] = planShots({ shots: [{ from: 4, to: 6, drawn: 2 }] }, rec, 100);
      expect(scene).toEqual({ kind: 'scene', from: 120, to: 180, drawn: 60, last: 100 });
    });
    it('refuses a shot that runs past the recording', () => {
      expect(() => planShots({ shots: [{ from: 0, to: 5, phone: 'a.jpg', footage: 0 }] }, rec)).toThrow(/needs 150 frames/);
    });
  });
});

describe('says', () => {
  it('finds a word and its endings, not the letters inside another word', () => {
    expect(says('Ask the AI.', 'AI')).toBe(true);
    expect(says('Training on air', 'AI')).toBe(false);
    expect(says('a diagnosis', 'diagnos')).toBe(true);
    expect(says('Guilt-free cake', 'guilt-free')).toBe(true);
  });
});
