import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, symlinkSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Ledger, SpendCapError } from './ledger.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const dirs: string[] = [];
const tmp = () => { const d = mkdtempSync(path.join(os.tmpdir(), 'mk-reserve-')); dirs.push(d); return d; };
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });
const meta = (key: string) => ({ purpose: 'test shot', provider: 'fake', model: 'fake-1', operationKey: key });

describe('atomic budget reservation', () => {
  it('counts open reservations against the cap, settles actuals separately from estimates, and releases only open ones', () => {
    const ledger = new Ledger(path.join(tmp(), 'ledger.jsonl'), 1);
    const a = ledger.reserve(0.6, meta('a'));
    expect(ledger.reserved()).toBeCloseTo(0.6);
    expect(ledger.spent()).toBe(0);
    expect(() => ledger.reserve(0.5, meta('b'))).toThrow(SpendCapError);
    expect(() => ledger.assertCanSpend(0.5)).toThrow(SpendCapError);
    const s = ledger.settle(a.id, 0.42, 'provider', { outcome: 'rejected' });
    expect(s).toMatchObject({ usd: 0.42, estimateUsd: 0.6, source: 'provider', outcome: 'rejected' });
    expect(ledger.spent()).toBeCloseTo(0.42);
    expect(ledger.reserved()).toBe(0);
    expect(() => ledger.settle(a.id, 0.1, 'estimate', { outcome: 'again' })).toThrow(/not open/);
    expect(() => ledger.release(a.id, 'late')).toThrow(/not open/);
    const b = ledger.reserve(0.5, meta('b'));
    ledger.release(b.id, 'never submitted');
    expect(ledger.remaining()).toBeCloseTo(0.58);
  });

  it('keeps old ledgers working: legacy lines are spend, and old readers still see numbers on new lines', () => {
    const file = path.join(tmp(), 'ledger.jsonl');
    writeFileSync(file, `${JSON.stringify({ at: '2026-11-01T00:00:00Z', run: 'old', provider: 'openai', model: 'm', purpose: 'p', units: {}, usd: 0.3, basis: 'test' })}\n`);
    const ledger = new Ledger(file, 1);
    const r = ledger.reserve(0.2, meta('k'));
    ledger.settle(r.id, 0.25, 'estimate', { outcome: 'accepted' });
    expect(ledger.spent()).toBeCloseTo(0.55);
    expect(ledger.entries().map((e) => e.run)).toEqual(['old', 'studio']);
    const oldReaderSum = readFileSync(file, 'utf8').trim().split('\n').map((l) => JSON.parse(l) as { usd: number }).reduce((s, e) => s + e.usd, 0);
    expect(oldReaderSum).toBeCloseTo(0.55);
  });

  it('breaks a lock left by a dead process', () => {
    const file = path.join(tmp(), 'ledger.jsonl');
    writeFileSync(`${file}.lock`, '999999999:dead');
    const ledger = new Ledger(file, 1, { lockTimeoutMs: 2000 });
    expect(ledger.reserve(0.1, meta('x')).estimateUsd).toBe(0.1);
  });

  it('lets exactly one of several concurrent processes reserve past the cap', async () => {
    const dir = tmp();
    const file = path.join(dir, 'ledger.jsonl');
    const go = path.join(dir, 'go');
    const child = path.join(dir, 'child.mts');
    writeFileSync(child, `
import { existsSync } from 'node:fs';
import { Ledger } from ${JSON.stringify(path.join(here, 'ledger.ts'))};
while (!existsSync(${JSON.stringify(go)})) await new Promise((r) => setTimeout(r, 2));
try {
  new Ledger(${JSON.stringify(file)}, 1, { criticalSectionDelayMs: 150 }).reserve(0.6, { purpose: 'race', provider: 'fake', model: 'm', operationKey: process.argv[2] });
  console.log('WON');
} catch (e) { console.log(e.name === 'SpendCapError' ? 'LOST' : 'ERROR ' + e.message); }
`);
    const runs = Array.from({ length: 4 }, (_, i) => new Promise<string>((resolve, reject) => {
      const p = spawn(process.execPath, ['--import', 'tsx', child, `op-${i}`], { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'] });
      let out = '';
      p.stdout.on('data', (d) => { out += d; });
      p.on('error', reject);
      p.on('close', () => resolve(out.trim()));
    }));
    await new Promise((r) => setTimeout(r, 1500));
    writeFileSync(go, '');
    const results = await Promise.all(runs);
    expect(results.filter((r) => r === 'WON')).toHaveLength(1);
    expect(results.filter((r) => r === 'LOST')).toHaveLength(3);
    expect(new Ledger(file, 1).openReservations()).toHaveLength(1);
  }, 30_000);
});

describe('stale lock recovery', () => {
  const oldLock = (file: string, holder: string) => {
    const lock = `${file}.lock`;
    writeFileSync(lock, holder);
    const past = new Date(Date.now() - 120_000);
    utimesSync(lock, past, past);
    return lock;
  };

  it('never breaks a lock whose holder process is alive, however old the lock is', () => {
    const file = path.join(tmp(), 'ledger.jsonl');
    // This test process is alive by definition.
    const lock = oldLock(file, `${process.pid}:live-holder`);
    const ledger = new Ledger(file, 1, { staleLockMs: 10, lockTimeoutMs: 200 });
    expect(() => ledger.reserve(0.1, meta('x'))).toThrow(/lock .* is held/);
    expect(readFileSync(lock, 'utf8')).toBe(`${process.pid}:live-holder`);
    expect(ledger.reserved()).toBe(0);
  });

  it('locks the real file: a ledger reached through a symlink (another worktree) waits for the same lock', () => {
    const dir = tmp();
    const real = path.join(dir, 'canonical.jsonl');
    writeFileSync(real, '');
    const link = path.join(dir, 'worktree-ledger.jsonl');
    symlinkSync(real, link);
    writeFileSync(`${real}.lock`, `${process.pid}:other-worktree-holder`);
    const viaLink = new Ledger(link, 1, { lockTimeoutMs: 200 });
    expect(() => viaLink.reserve(0.1, meta('s'))).toThrow(/lock .* is held/);
    expect(viaLink.reserved()).toBe(0);
  });

  it('breaks a lock left by a process that no longer exists', () => {
    const file = path.join(tmp(), 'ledger.jsonl');
    // Pid 2^22 - 1 is above the default macOS and Linux pid ceilings, so nothing holds it.
    oldLock(file, `4194303:dead-holder`);
    const ledger = new Ledger(file, 1, { staleLockMs: 10, lockTimeoutMs: 200 });
    const r = ledger.reserve(0.1, meta('y'));
    expect(ledger.openReservations().map((o) => o.id)).toEqual([r.id]);
    expect(existsSync(`${file}.lock`)).toBe(false);
  });
});
