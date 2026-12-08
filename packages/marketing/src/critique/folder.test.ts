import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it, vi } from 'vitest';
import { runCritiqueCli } from './cli.js';
import { folderKind, folderVersion } from './folder.js';
import { loadView } from './store.js';

vi.hoisted(() => { process.env.MK_VISION_OCR = '0'; });

const root = mkdtempSync(path.join(tmpdir(), 'critique-folder-'));
const mk = (name: string): string => { const d = mkdtempSync(path.join(root, `${name}-`)); return d; };
const slide = (t: string, y = 200) => sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350"><rect width="100%" height="100%" fill="#f6f1e7"/><text x="60" y="${y}" font-family="Helvetica, Arial, sans-serif" font-size="64" fill="#2a2420">${t}</text><text x="60" y="700" font-family="Helvetica, Arial, sans-serif" font-size="64" fill="#2a2420">Plan your week</text><text x="60" y="1000" font-family="Helvetica, Arial, sans-serif" font-size="64" fill="#2a2420">Free to start</text><text x="60" y="1250" font-family="Helvetica, Arial, sans-serif" font-size="64" fill="#2a2420">RecipeFix</text></svg>`)).png().toBuffer();
const run = (ledger: string, ...a: string[]) => { const lines: string[] = []; const code = runCritiqueCli([...a, '--ledger', ledger], (s) => lines.push(s)); return { code, text: lines.join('\n') }; };

describe('check on a slide folder (no mp4)', () => {
  it('runs dashes, visibleText and frameUse, versions by the slide hashes, files findings once, and supersedes them when a fixed slide changes the version', async () => {
    const folder = mk('carousel');
    const ledger = path.join(root, 'ledger-img.jsonl');
    writeFileSync(path.join(folder, 'slide-01.png'), await slide('1 1/2 cups panko breadcrumbs'));
    writeFileSync(path.join(folder, 'slide-02.png'), await slide('11/2 cups panko breadcrumbs'));
    expect(folderKind(folder)).toBe('images');
    const expected = createHash('sha256').update(['slide-01.png', 'slide-02.png'].map((n) => createHash('sha256').update(readFileSync(path.join(folder, n))).digest('hex')).join('')).digest('hex');
    expect(folderVersion(folder, 'images').sha256).toBe(expected);

    const a = run(ledger, 'check', folder);
    expect(a.code).toBe(2);
    expect(a.text).toMatch(/checking slide-01\.png\.\.slide-02\.png \(2 slides\)/);
    expect(a.text).toMatch(/PASS dashes/);
    expect(a.text).toMatch(/FAIL visibleText[^\n]*"11\/2" at slide-02\.png/);
    expect(a.text).toMatch(/FAIL frameUse: [^\n]*slides/);
    expect(a.text).not.toMatch(/finalHold|coverFrame|disclosureSize/);
    const open = loadView(ledger).findings.filter((f) => f.state === 'open');
    expect(open.map((f) => f.detail.match(/^\[(\w+)\]/)![1]).sort()).toEqual(['frameUse', 'visibleText']);
    expect(open.every((f) => f.assetVersion.sha256 === expected)).toBe(true);
    const n = readFileSync(ledger, 'utf8').split('\n').filter(Boolean).length;
    run(ledger, 'check', folder);
    expect(readFileSync(ledger, 'utf8').split('\n').filter(Boolean).length).toBe(n); // same version, same outcome: nothing added

    writeFileSync(path.join(folder, 'slide-02.png'), await slide('1 1/2 cups panko breadcrumbs')); // the fix
    const b = run(ledger, 'check', folder);
    expect(b.text).toMatch(/PASS visibleText/);
    expect(b.text).toMatch(/superseded F[0-9a-f]{8}: check visibleText passes/);
    expect(loadView(ledger).findings.filter((f) => f.state === 'open' && /\[visibleText\]/.test(f.detail))).toHaveLength(0);
  }, 180_000);

  it('a folder with an mp4 is a video folder even with png stills beside it, and an empty folder is refused', () => {
    const v = mk('video');
    writeFileSync(path.join(v, 'film.mp4'), 'x');
    writeFileSync(path.join(v, 'still.png'), 'x');
    expect(folderKind(v)).toBe('video');
    expect(() => folderKind(mk('empty'))).toThrow(/nothing to check/);
  });
});

describe('check on a folder of numbered posts', () => {
  it('runs xPosts only, versions by post.txt and record.json, and a fixed claimMap passes', () => {
    const folder = mk('xposts');
    const ledger = path.join(root, 'ledger-x.jsonl');
    writeFileSync(path.join(folder, 'post.txt'), '[x01] Your recipe, rewritten. {link}\n\n[x02] Two links {link} {link}.\n');
    writeFileSync(path.join(folder, 'record.json'), JSON.stringify({ claimMap: [{ post: 'x01', claims: ['C1'] }] }));
    expect(folderKind(folder)).toBe('posts');
    const a = run(ledger, 'check', folder);
    expect(a.code).toBe(2);
    expect(a.text).toMatch(/FAIL xPosts: 1 of 2 posts fail: x01 ok[^\n]*x02 FAIL \(2 \{link\}[^\n]*no claimMap entry/);
    expect(a.text).not.toMatch(/finalHold|visibleText/);
    expect(loadView(ledger).findings.filter((f) => f.state === 'open')).toHaveLength(1);

    writeFileSync(path.join(folder, 'post.txt'), '[x01] Your recipe, rewritten. {link}\n\n[x02] One link {link}.\n');
    writeFileSync(path.join(folder, 'record.json'), JSON.stringify({ claimMap: [{ post: 'x01', claims: ['C1'] }, { post: 'x02', claims: ['C2'] }] }));
    const b = run(ledger, 'check', folder);
    expect(b.code).toBe(0);
    expect(b.text).toMatch(/PASS xPosts/);
    expect(b.text).toMatch(/superseded F[0-9a-f]{8}: check xPosts passes/);
  });
});
