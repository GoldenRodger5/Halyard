import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isLedgerCommand, runCritiqueCli } from './cli.js';
import { MEDIA_ROOT, addReview, applyWaivers, assetVersionOf, resolveFinding } from './ops.js';
import { folderVersion } from './folder.js';
import { loadView } from './store.js';

const tmpLedgerFile = () => path.join(mkdtempSync(path.join(tmpdir(), 'critique-ledger-')), 'ledger.jsonl');

describe('critique CLI', () => {
  it('routes only the ledger subcommands, leaving `critique <run-dir>` to the older viewer review', () => {
    for (const c of ['add', 'list', 'resolve', 'brief', 'patterns', 'status', 'check']) expect(isLedgerCommand(c)).toBe(true);
    expect(isLedgerCommand('runs/2026-12-01/abc')).toBe(false);
    expect(isLedgerCommand(undefined)).toBe(false);
    expect(MEDIA_ROOT.length).toBeGreaterThan(0);
  });

  it('add, list, brief, resolve, status and check work end to end on a temp ledger and folder', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'critique-cli-'));
    const ledger = path.join(root, 'sub', 'ledger.jsonl');
    const folder = path.join(root, 'final-a');
    mkdirSync(folder);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'color=c=0xf2efe6:s=216x384:r=30:d=2', '-f', 'lavfi', '-i', 'sine=f=440:d=2', '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-t', '2', path.join(folder, 'film.mp4')]);
    writeFileSync(path.join(folder, 'post.txt'), 'A post.');
    const file = path.join(root, 'review.json');
    writeFileSync(file, JSON.stringify({ assetId: folder, reviewId: 'rev-1', reviewerKind: 'independent', scores: { hook: 1, story: 2, craft: 1.5, truth: 2, brand: 2 }, findings: [{ dimension: 'hook', category: 'weak_hook', severity: 'major', timestampSec: 0, detail: 'no reason to stay', requestedFix: 'open on the payoff' }] }));
    const lines: string[] = [];
    const out = (s: string) => lines.push(s);
    const L = ['--ledger', ledger];

    expect(runCritiqueCli(['add', file, ...L], out)).toBe(0);
    expect(lines.join('\n')).toContain('1 findings added');
    expect(runCritiqueCli(['add', file, ...L], out)).toBe(0);
    expect(lines.at(-1)).toContain('0 findings added, 1 already present');

    lines.length = 0;
    runCritiqueCli(['list', '--asset', 'final-a', '--open', ...L], out);
    expect(lines.join('\n')).toContain('weak_hook');
    const id = lines[0]!.split(' ')[0]!;

    lines.length = 0;
    expect(runCritiqueCli(['check', folder, ...L], out)).toBe(2); // blank cover + silent tail only half: at least coverFrame and frameUse fail
    expect(lines.join('\n')).toMatch(/FAIL coverFrame/);
    const first = readFileSync(ledger, 'utf8').split('\n').filter(Boolean).length;
    runCritiqueCli(['check', folder, ...L], out); // idempotent: same version, same findings
    expect(readFileSync(ledger, 'utf8').split('\n').filter(Boolean).length).toBe(first);

    lines.length = 0;
    runCritiqueCli(['brief', '--asset', 'final-a', ...L], out);
    expect(lines.join('\n')).toContain('Open findings: ');
    expect(lines.join('\n')).toContain('coverFrame]');

    expect(() => runCritiqueCli(['resolve', '--id', id, '--state', 'waived', ...L], out)).toThrow(/reason/);
    lines.length = 0;
    runCritiqueCli(['resolve', '--id', id, '--state', 'waived', '--reason', 'owner ok', ...L], out);
    expect(lines[0]).toContain('waived');
    lines.length = 0;
    runCritiqueCli(['status', ...L], out);
    expect(lines.join('\n')).toContain('final-a');
    expect(lines.join('\n')).toContain('FAIL'); // 8.0 total with hook at 1.0
  }, 30_000);

  it('check picks the current final from record.json, honours --file, refuses to guess, and supersedes the older version', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'critique-ver-'));
    const ledger = path.join(root, 'ledger.jsonl');
    const folder = path.join(root, 'final-v');
    mkdirSync(folder);
    const mp4 = (name: string, src: string[]) => execFileSync('ffmpeg', ['-v', 'error', '-y', ...src, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-r', '30', '-an', '-t', '2', path.join(folder, name)]);
    mp4('film-v1.mp4', ['-f', 'lavfi', '-i', 'color=c=0xf2efe6:s=216x384:d=2']); // blank cover: coverFrame fails
    mp4('film-v2.mp4', ['-f', 'lavfi', '-i', 'testsrc2=s=216x384:r=30:d=2']); // detailed cover: coverFrame passes
    const setFinal = (file: string) => writeFileSync(path.join(folder, 'record.json'), JSON.stringify({ final: { file: `/elsewhere/${file}` } }));
    const lines: string[] = [];
    const out = (s: string) => lines.push(s);
    const L = ['--ledger', ledger];
    const run = (...a: string[]) => { lines.length = 0; const code = runCritiqueCli(a, out); return { code, text: lines.join('\n') }; };

    // two mp4s and no record: never guess, and list them
    expect(() => runCritiqueCli(['check', folder, '--dry', ...L], out)).toThrow(/film-v1\.mp4, film-v2\.mp4.*--file/);
    // --file works without a record
    expect(run('check', folder, '--file', 'film-v1.mp4', '--dry', ...L).text).toContain('checking film-v1.mp4 (--file)');

    setFinal('film-v1.mp4');
    // a finding for the same version and check already on file, worded differently: not filed a second time
    const v1 = assetVersionOf(folder, 'film-v1.mp4');
    addReview(ledger, { assetId: 'final-v', reviewId: 'older-wording', reviewerKind: 'automated', findings: [{ dimension: 'hook', category: 'cover_frame_incomplete', severity: 'major', timestampSec: 0, detail: '[coverFrame] frame 0 is blank (older wording)', requestedFix: 'fix it' }] }, { version: v1 });
    run('check', folder, ...L);
    expect(loadView(ledger).findings.filter((f) => f.category === 'cover_frame_incomplete')).toHaveLength(1);
    expect(lines.join('\n')).toContain('checking film-v1.mp4 (record.json final.file)');
    expect(run('list', '--open', ...L).text).toMatch(/cover_frame_incomplete[^\n]*final-v/);

    setFinal('film-v2.mp4');
    // --file naming a file other than the record's final must not write to the ledger
    expect(() => runCritiqueCli(['check', folder, '--file', 'film-v1.mp4', ...L], out)).toThrow(/not record\.json final\.file/);
    const r = run('check', folder, ...L);
    expect(r.text).toContain('checking film-v2.mp4 (record.json final.file)');
    expect(r.text).toMatch(/PASS coverFrame/);
    expect(r.text).toMatch(/superseded F[0-9a-f]{8}: check coverFrame passes on film-v2\.mp4/);

    expect(run('list', '--asset', 'final-v', '--open', ...L).text).not.toContain('cover_frame_incomplete');
    expect(run('list', '--asset', 'final-v', ...L).text).not.toContain('cover_frame_incomplete'); // superseded: hidden by default
    expect(run('list', '--asset', 'final-v', '--all', ...L).text).toMatch(/superseded\s+major\s+cover_frame_incomplete/);
    expect(run('brief', '--asset', 'final-v', ...L).text).not.toContain('[coverFrame]');
    expect(run('status', ...L).text).toMatch(/final-v\s+no scores/);
  }, 60_000);

  it('a waived automated finding suppresses the same check on the same version only, and says so', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'critique-waive-'));
    const ledger = path.join(root, 'ledger.jsonl');
    const folder = path.join(root, 'waive-v');
    mkdirSync(folder);
    const mp4 = (name: string, seconds: number) => execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', `color=c=0xf2efe6:s=216x384:d=${seconds}`, '-pix_fmt', 'yuv420p', '-c:v', 'libx264', '-preset', 'ultrafast', '-r', '30', '-an', '-t', String(seconds), path.join(folder, name)]);
    mp4('film-v1.mp4', 2); // blank cover: coverFrame fails
    mp4('film-v2.mp4', 3); // a different file (different bytes, so a different version), still blank
    const setFinal = (file: string) => writeFileSync(path.join(folder, 'record.json'), JSON.stringify({ final: { file: `/elsewhere/${file}` } }));
    const lines: string[] = [];
    const out = (s: string) => lines.push(s);
    const L = ['--ledger', ledger];
    const run = (...a: string[]) => { lines.length = 0; const code = runCritiqueCli(a, out); return { code, text: lines.join('\n') }; };

    setFinal('film-v1.mp4');
    expect(run('check', folder, ...L).code).toBe(2); // fails and files an automated finding
    const filed = loadView(ledger).findings.filter((f) => f.state === 'open' && f.detail.startsWith('[coverFrame]'));
    expect(filed).toHaveLength(1);
    expect(run('resolve', '--id', filed[0]!.id, '--state', 'waived', '--reason', 'reviewer looked at the frame: false positive', ...L).code).toBe(0);

    // same version, same check, waived: the check line passes and names the waiver, and nothing new is filed (the blank test film fails other checks, so the exit code stays 2)
    const again = run('check', folder, ...L);
    expect(again.text).toContain(`PASS coverFrame: waived by ${filed[0]!.id} for this version`);
    expect(loadView(ledger).findings.filter((f) => f.detail.startsWith('[coverFrame]'))).toHaveLength(1);

    // a new version is checked afresh: the waiver does not carry
    setFinal('film-v2.mp4');
    const next = run('check', folder, ...L);
    expect(next.code).toBe(2);
    expect(next.text).toMatch(/FAIL coverFrame/);
    expect(next.text).not.toContain('waived by');
  }, 60_000);
  it('applyWaivers matches asset, version, check and the waived state, nothing looser', () => {
    const ledger = tmpLedgerFile();
    const v1 = { file: 'a.mp4', sha256: 'a'.padEnd(64, '0') }, v2 = { file: 'b.mp4', sha256: 'b'.padEnd(64, '0') };
    addReview(ledger, { assetId: 'asset', reviewId: 'auto', reviewerKind: 'automated', findings: [{ dimension: 'craft', category: 'other', severity: 'major', detail: '[visibleText] one match', requestedFix: 'x' }] }, { version: v1 });
    const base = [{ check: 'visibleText', passed: false, detail: 'one match' }, { check: 'dashes', passed: false, detail: 'a dash' }];
    const id = loadView(ledger).findings[0]!.id;
    // still open: nothing is suppressed
    expect(applyWaivers(loadView(ledger), 'asset', v1, base).map((r) => r.passed)).toEqual([false, false]);
    resolveFinding(ledger, id, 'waived', 'false positive');
    expect(applyWaivers(loadView(ledger), 'asset', v1, base).map((r) => r.passed)).toEqual([true, false]); // only the named check
    expect(applyWaivers(loadView(ledger), 'asset', v2, base).map((r) => r.passed)).toEqual([false, false]); // not another version
    expect(applyWaivers(loadView(ledger), 'other', v1, base).map((r) => r.passed)).toEqual([false, false]); // not another asset
    expect(applyWaivers(loadView(ledger), 'asset', v1, [{ check: 'visibleText', passed: true, detail: 'ok' }])[0]!.detail).toBe('ok'); // a pass is left alone
  });
  it('add resolves the version of a slide, image or post folder (no .mp4) the way check does', () => {
    const root = mkdtempSync(path.join(tmpdir(), 'critique-add-'));
    const ledger = path.join(root, 'ledger.jsonl');
    const posts = path.join(root, 'posts-a');
    mkdirSync(posts);
    writeFileSync(path.join(posts, 'post.txt'), '[x01]\nA post.\n');
    const review = (assetId: string) => path.join(root, `${path.basename(assetId)}.json`);
    writeFileSync(review(posts), JSON.stringify({ assetId: posts, reviewId: 'rev-p', reviewerKind: 'independent', scores: { hook: 2, story: 2, craft: 2, truth: 2, brand: 2 }, findings: [{ dimension: 'truth', category: 'weak_hook', severity: 'minor', detail: 'x', requestedFix: 'y' }] }));
    const lines: string[] = [];
    expect(runCritiqueCli(['add', review(posts), '--ledger', ledger], (s) => lines.push(s))).toBe(0);
    expect(lines.join('\n')).toContain('1 findings added');
    const v = loadView(ledger).findings[0]!.assetVersion;
    expect(v.file).toBe('post.txt');
    expect(v.sha256).toMatch(/^[0-9a-f]{64}$/);
    expect(v).toEqual(folderVersion(posts, 'posts'));
  });
});
