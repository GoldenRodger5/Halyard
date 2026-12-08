import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { isLedgerCommand, runCritiqueCli } from './cli.js';
import { MEDIA_ROOT } from './ops.js';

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
});
