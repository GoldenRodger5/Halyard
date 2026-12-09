/**
 * The generation lifecycle across REAL processes: each scenario spawns node children that share
 * one job store, one ledger file and one file-backed fake provider (which counts every submit and
 * download in a log). Crashes are real: a child is SIGKILLed at an exact checkpoint, or while
 * a provider call hangs. Fixtures are built per test (no shared objects).
 */
import { spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';
import { Ledger } from './ledger.js';
import { GenerationStore } from './generationJobs.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(here, '../../..');
const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });

const CHILD = `
import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { Ledger } from ${JSON.stringify(path.join(here, 'ledger.ts'))};
import { generate, GenerationStore, resumeGenerations, reviewGeneration } from ${JSON.stringify(path.join(here, 'generationJobs.ts'))};
const cfg = JSON.parse(process.argv[2]);
const hang = () => new Promise(() => setInterval(() => {}, 1000));
const png = () => { const b = Buffer.alloc(33); Buffer.from([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a]).copy(b, 0); b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'ascii'); b.writeUInt32BE(1080, 16); b.writeUInt32BE(1920, 20); return b; };
const log = (name, line) => appendFileSync(path.join(cfg.provider, name), line + '\\n');
const adapter = {
  provider: 'fake',
  async submit(request, key) {
    log('submits.log', process.pid + ' ' + key);
    if (cfg.submitHang) await hang();
    if (cfg.submitDelayMs) await new Promise((r) => setTimeout(r, cfg.submitDelayMs));
    return { operationId: 'op-' + key.slice(0, 12) };
  },
  async poll() { log('polls.log', String(process.pid)); return cfg.poll ?? { status: 'succeeded', billedUsd: 0.04 }; },
  async download() { log('downloads.log', String(process.pid)); if (cfg.downloadHang) await hang(); return png(); },
};
const store = new GenerationStore(cfg.store);
const ledger = new Ledger(cfg.ledger, cfg.cap ?? 10);
const deps = { store, ledger, adapter, commercialRights: 'test rights', pollIntervalMs: 5, lockTimeoutMs: 20000,
  checkpoint: (point) => { if (point === cfg.killAt) process.kill(process.pid, 'SIGKILL'); } };
if (cfg.go) while (!existsSync(cfg.go)) await new Promise((r) => setTimeout(r, 5));
try {
  let rec;
  if (cfg.action === 'resume') rec = (await resumeGenerations({ ...deps, adapters: { fake: adapter }, rightsFor: () => 'test rights' }))[0] ?? null;
  else rec = await generate(deps, cfg.request, cfg.estimate ?? 0.5);
  if (cfg.review && rec?.state === 'provenanced') rec = reviewGeneration(deps, rec.key, { verdict: 'accepted', reviewer: 'independent', reason: 'ok' });
  console.log(JSON.stringify({ ok: true, key: rec?.key, state: rec?.state, sha: rec?.media?.sha256, settlement: rec?.settlement }));
} catch (e) { console.log(JSON.stringify({ ok: false, name: e.name, message: e.message })); }
`;

interface Out { ok: boolean; key?: string; state?: string; sha?: string; name?: string; message?: string; settlement?: { actualUsd: number; estimateUsd: number; source: string } }

function setup() {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mk-life-'));
  dirs.push(dir);
  const child = path.join(dir, 'child.mts');
  writeFileSync(child, CHILD);
  const base = { store: path.join(dir, 'store'), ledger: path.join(dir, 'ledger.jsonl'), provider: dir };
  const request = (over: Record<string, unknown> = {}) => ({ brand: 'recipefix', modelEntryId: 'm', provider: 'fake', modelId: 'fake-video', modelVersion: '1', mode: 't2i', prompt: 'Pip lifts the lid', aspectRatio: '9:16', purpose: 'calibration', ...over });
  const start = (cfg: Record<string, unknown>): { proc: ChildProcess; done: Promise<Out | null> } => {
    const proc = spawn(process.execPath, ['--import', 'tsx', child, JSON.stringify({ ...base, ...cfg })], { cwd: repoRoot, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    let err = '';
    proc.stdout!.on('data', (d) => { out += d; });
    proc.stderr!.on('data', (d) => { err += d; });
    const done = new Promise<Out | null>((resolve) => proc.on('close', () => {
      const line = out.trim().split('\n').filter(Boolean).at(-1);
      if (!line && err.trim() && !proc.killed && proc.signalCode !== 'SIGKILL') console.error(err.slice(0, 600));
      resolve(line ? JSON.parse(line) as Out : null);
    }));
    return { proc, done };
  };
  const run = (cfg: Record<string, unknown>) => start(cfg).done;
  const count = (name: string) => (existsSync(path.join(dir, name)) ? readFileSync(path.join(dir, name), 'utf8').trim().split('\n').filter(Boolean).length : 0);
  const waitFor = async (name: string, n: number) => { for (let i = 0; i < 600 && count(name) < n; i++) await new Promise((r) => setTimeout(r, 25)); };
  const ledgerLines = () => (existsSync(base.ledger) ? readFileSync(base.ledger, 'utf8').trim().split('\n').filter(Boolean).map((l) => JSON.parse(l) as Record<string, unknown>) : []);
  return { dir, base, request, start, run, count, waitFor, ledgerLines, store: () => new GenerationStore(base.store) };
}

describe('generation lifecycle across processes', () => {
  it('concurrent reservations: four processes, room for two under the cap, exactly two dispatch', async () => {
    const t = setup();
    const go = path.join(t.dir, 'go');
    const outs = Promise.all([0, 1, 2, 3].map((i) => t.run({ go, cap: 1, estimate: 0.4, request: t.request({ prompt: `shot ${i}` }) })));
    await new Promise((r) => setTimeout(r, 2500));
    writeFileSync(go, '');
    const results = await outs;
    expect(results.filter((r) => r?.ok)).toHaveLength(2);
    expect(results.filter((r) => r?.name === 'SpendCapError')).toHaveLength(2);
    expect(t.count('submits.log')).toBe(2);
    expect(new Ledger(t.base.ledger, 1).openReservations()).toHaveLength(2);
  }, 60_000);

  it('the identical request from three processes dispatches exactly once; the others wait and reuse it', async () => {
    const t = setup();
    const go = path.join(t.dir, 'go');
    const outs = Promise.all([0, 1, 2].map(() => t.run({ go, submitDelayMs: 800, request: t.request() })));
    await new Promise((r) => setTimeout(r, 2500));
    writeFileSync(go, '');
    const results = await outs;
    expect(results.every((r) => r?.ok && r.state === 'provenanced')).toBe(true);
    expect(new Set(results.map((r) => r!.key)).size).toBe(1);
    expect(new Set(results.map((r) => r!.sha)).size).toBe(1);
    expect(t.count('submits.log')).toBe(1);
    expect(t.ledgerLines().filter((l) => l.kind === 'reservation')).toHaveLength(1);
  }, 60_000);

  it('a crash between the reservation and the job file: the next run adopts the reservation, never reserves twice', async () => {
    const t = setup();
    expect(await t.run({ killAt: 'ledger_reserved', request: t.request() })).toBeNull();
    expect(new Ledger(t.base.ledger, 10).openReservations()).toHaveLength(1);
    expect(t.count('submits.log')).toBe(0);
    const out = await t.run({ request: t.request() });
    expect(out).toMatchObject({ ok: true, state: 'provenanced' });
    expect(t.ledgerLines().filter((l) => l.kind === 'reservation')).toHaveLength(1);
    expect(t.count('submits.log')).toBe(1);
  }, 60_000);

  it('the provider accepted before the operation id was persisted: submit_unknown, never retried by generate or resume', async () => {
    const t = setup();
    const first = t.start({ submitHang: true, request: t.request() });
    await t.waitFor('submits.log', 1);
    first.proc.kill('SIGKILL');
    await first.done;
    expect(await t.run({ request: t.request() })).toMatchObject({ ok: false, name: 'SubmitUnknownError' });
    await t.run({ action: 'resume' });
    expect(await t.run({ request: t.request() })).toMatchObject({ ok: false, name: 'SubmitUnknownError' });
    expect(t.count('submits.log')).toBe(1);
    expect(t.store().all().map((r) => r.state)).toEqual(['submit_unknown']);
    expect(new Ledger(t.base.ledger, 10).openReservations()).toHaveLength(1);
  }, 60_000);

  it('an interrupted download resumes without paying again', async () => {
    const t = setup();
    const first = t.start({ downloadHang: true, request: t.request() });
    await t.waitFor('downloads.log', 1);
    first.proc.kill('SIGKILL');
    await first.done;
    expect(t.store().all()[0]!.state).toBe('polled');
    const out = await t.run({ action: 'resume' });
    expect(out).toMatchObject({ ok: true, state: 'provenanced' });
    expect(t.count('submits.log')).toBe(1);
    expect(t.count('downloads.log')).toBe(2);
    expect(t.ledgerLines().filter((l) => l.kind === 'reservation')).toHaveLength(1);
  }, 60_000);

  it('a crash during settlement (ledger written, job file not): resume adopts the one settlement', async () => {
    const t = setup();
    expect(await t.run({ review: true, killAt: 'ledger_settled', request: t.request() })).toBeNull();
    expect(t.store().all()[0]!.state).toBe('accepted');
    const out = await t.run({ action: 'resume' });
    expect(out).toMatchObject({ ok: true, state: 'settled', settlement: { actualUsd: 0.04, source: 'provider' } });
    expect(t.ledgerLines().filter((l) => l.kind === 'settlement')).toHaveLength(1);
    expect(new Ledger(t.base.ledger, 10).openReservations()).toHaveLength(0);
  }, 60_000);

  it('a billed provider failure settles at the billed amount; it is never released', async () => {
    const t = setup();
    const out = await t.run({ estimate: 0.5, poll: { status: 'failed', billed: true, billedUsd: 0.33, error: 'safety block after render' }, request: t.request() });
    expect(out).toMatchObject({ ok: true, state: 'failed', settlement: { actualUsd: 0.33, estimateUsd: 0.5, source: 'provider' } });
    const lines = t.ledgerLines();
    expect(lines.filter((l) => l.kind === 'release')).toHaveLength(0);
    expect(lines.find((l) => l.kind === 'settlement')).toMatchObject({ usd: 0.33, estimateUsd: 0.5, outcome: 'failed_billed' });
  }, 60_000);

  it('an actual charge above the estimate settles in full, recorded beside the estimate', async () => {
    const t = setup();
    const out = await t.run({ estimate: 0.5, review: true, poll: { status: 'succeeded', billedUsd: 0.9 }, request: t.request() });
    expect(out).toMatchObject({ ok: true, state: 'settled', settlement: { actualUsd: 0.9, estimateUsd: 0.5 } });
    expect(new Ledger(t.base.ledger, 10).spent()).toBeCloseTo(0.9);
  }, 60_000);

  it('reuse is brand-isolated: the same prompt for recipefix and kinolog are two jobs; a repeat for recipefix is free', async () => {
    const t = setup();
    const rf = await t.run({ request: t.request({ brand: 'recipefix' }) });
    const kl = await t.run({ request: t.request({ brand: 'kinolog' }) });
    const rf2 = await t.run({ request: t.request({ brand: 'recipefix' }) });
    expect(rf!.key).not.toBe(kl!.key);
    expect(rf2!.key).toBe(rf!.key);
    expect(t.count('submits.log')).toBe(2);
    expect(t.ledgerLines().filter((l) => l.kind === 'reservation')).toHaveLength(2);
  }, 60_000);
});
