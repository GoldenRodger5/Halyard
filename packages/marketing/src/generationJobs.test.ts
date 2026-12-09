import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { Ledger } from './ledger.js';
import {
  generate, generationKey, GenerationStore, NotSubmittedError, reconcileSubmitUnknown, resumeGenerations, reviewGeneration,
  SubmitUnknownError, type GenerationAdapter, type GenerationRequest, type PollResult,
} from './generationJobs.js';

const dirs: string[] = [];
afterEach(() => { for (const d of dirs.splice(0)) rmSync(d, { recursive: true, force: true }); });

/** A tiny valid PNG header with the given dimensions (enough for sniffing). */
function png(width: number, height: number): Buffer {
  const b = Buffer.alloc(33);
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0);
  b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'ascii'); b.writeUInt32BE(width, 16); b.writeUInt32BE(height, 20);
  return b;
}

const request = (over: Partial<GenerationRequest> = {}): GenerationRequest => ({
  brand: 'recipefix', modelEntryId: 'openai-image-flare', provider: 'fake', modelId: 'fake-image', modelVersion: '1', mode: 't2i',
  prompt: 'Pip in a night kitchen', aspectRatio: '9:16', purpose: 'calibration', ...over,
});

function fakeAdapter(opts: { polls?: PollResult[]; bytes?: Buffer; submit?: () => Promise<{ operationId: string }> } = {}) {
  const calls = { submit: 0, poll: 0, download: 0 };
  const polls = [...(opts.polls ?? [{ status: 'succeeded', billedUsd: 0.04 }])];
  const adapter: GenerationAdapter = {
    provider: 'fake',
    submit: async () => { calls.submit++; return opts.submit ? opts.submit() : { operationId: `op-${calls.submit}` }; },
    poll: async () => { calls.poll++; return polls.length > 1 ? polls.shift()! : polls[0]!; },
    download: async () => { calls.download++; return opts.bytes ?? png(1080, 1920); },
  };
  return { adapter, calls };
}

function setup(cap = 1) {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'mk-gen-')); dirs.push(dir);
  return { store: new GenerationStore(path.join(dir, 'gen')), ledger: new Ledger(path.join(dir, 'ledger.jsonl'), cap) };
}

describe('durable generation lifecycle', () => {
  it('walks reserve, dispatch, poll, download, verify, provenance, review and settle; identical requests are free', async () => {
    const { store, ledger } = setup();
    const { adapter, calls } = fakeAdapter({ polls: [{ status: 'pending' }, { status: 'succeeded', billedUsd: 0.04 }] });
    const deps = { store, ledger, adapter, commercialRights: 'test rights', pollIntervalMs: 1 };
    const rec = await generate(deps, request(), 0.1);
    expect(rec.state).toBe('provenanced');
    expect(rec.history.map((h) => h.state)).toEqual(['estimated', 'reserved', 'dispatching', 'dispatched', 'polled', 'polled', 'downloaded', 'verified', 'provenanced']);
    expect(rec.media).toMatchObject({ mime: 'image/png', width: 1080, height: 1920, bytes: 33 });
    expect(rec.media!.sha256).toMatch(/^[a-f0-9]{64}$/);
    expect(rec.provenance).toMatchObject({ aiGenerated: true, operationId: 'op-1', requestKey: rec.key, commercialRights: 'test rights' });
    expect(ledger.reserved()).toBeCloseTo(0.1);
    const done = reviewGeneration(deps, rec.key, { verdict: 'accepted', reviewer: 'independent', reason: 'Identity holds.' });
    expect(done.state).toBe('settled');
    expect(done.settlement).toEqual({ actualUsd: 0.04, estimateUsd: 0.1, source: 'provider' });
    expect(ledger.spent()).toBeCloseTo(0.04);
    expect(ledger.reserved()).toBe(0);
    // Same request, different key order and whitespace: cached, no new reservation, no provider call.
    const again = await generate(deps, { purpose: 'calibration', aspectRatio: '9:16', prompt: '  Pip in a   night kitchen ', mode: 't2i', modelVersion: '1', modelId: 'fake-image', provider: 'fake', modelEntryId: 'openai-image-flare', brand: ' recipefix ' }, 0.1);
    expect(again.key).toBe(rec.key);
    expect(again.media!.sha256).toBe(rec.media!.sha256);
    expect(calls.submit).toBe(1);
    expect(ledger.openReservations()).toHaveLength(0);
    expect(generationKey(request({ prompt: 'Another shot' }))).not.toBe(rec.key);
  });

  it('rejected output still settles (billed); a confirmed-unbilled failure releases', async () => {
    const { store, ledger } = setup();
    const deps = { store, ledger, adapter: fakeAdapter().adapter, commercialRights: 'r' };
    const rec = await generate(deps, request(), 0.1);
    expect(reviewGeneration(deps, rec.key, { verdict: 'rejected', reviewer: 'independent', reason: 'Wrong character.' }).settlement).toEqual({ actualUsd: 0.04, estimateUsd: 0.1, source: 'provider' });
    const billedFail = await generate({ ...deps, adapter: fakeAdapter({ polls: [{ status: 'failed', billed: true, error: 'moderation after render' }] }).adapter }, request({ prompt: 'b' }), 0.1);
    expect(billedFail).toMatchObject({ state: 'failed', settlement: { actualUsd: 0.1, source: 'estimate' } });
    const unbilled = await generate({ ...deps, adapter: fakeAdapter({ polls: [{ status: 'failed', billed: false, error: 'queue dropped' }] }).adapter }, request({ prompt: 'c' }), 0.1);
    expect(unbilled.state).toBe('failed');
    expect(unbilled.settlement).toBeUndefined();
    expect(ledger.spent()).toBeCloseTo(0.14);
    expect(ledger.openReservations()).toHaveLength(0);
  });

  it('technical verification rejects the wrong medium or aspect, and settles the charge', async () => {
    const { store, ledger } = setup();
    const rec = await generate({ store, ledger, adapter: fakeAdapter({ bytes: png(1000, 1000) }).adapter, commercialRights: 'r' }, request(), 0.1);
    expect(rec.state).toBe('settled');
    expect(rec.review).toMatchObject({ verdict: 'rejected', reviewer: 'technical-verification' });
    expect(rec.error).toMatch(/aspect/);
    const video = await generate({ store, ledger, adapter: fakeAdapter().adapter, commercialRights: 'r' }, request({ mode: 'i2v', seconds: 5, prompt: 'v' }), 0.1);
    expect(video.error).toMatch(/expected video/);
    expect(ledger.openReservations()).toHaveLength(0);
  });

  it('an unknown submit is never retried; only operator reconciliation moves it, and resume polls persisted ids', async () => {
    const { store, ledger } = setup();
    const timeout = fakeAdapter({ submit: async () => { throw new Error('socket hang up'); } });
    await expect(generate({ store, ledger, adapter: timeout.adapter, commercialRights: 'r' }, request(), 0.1)).rejects.toThrow(SubmitUnknownError);
    await expect(generate({ store, ledger, adapter: timeout.adapter, commercialRights: 'r' }, request(), 0.1)).rejects.toThrow(SubmitUnknownError);
    expect(timeout.calls.submit).toBe(1);
    expect(ledger.reserved()).toBeCloseTo(0.1);
    const key = generationKey(request());
    const healthy = fakeAdapter();
    expect((await resumeGenerations({ store, ledger, adapters: { fake: healthy.adapter }, rightsFor: () => 'r' }))).toHaveLength(0);
    expect(healthy.calls.submit + healthy.calls.poll).toBe(0);
    expect(() => reconcileSubmitUnknown({ store, ledger }, key, { notSubmitted: true, evidence: ' ' })).toThrow(/evidence/);
    reconcileSubmitUnknown({ store, ledger }, key, { found: { operationId: 'op-dashboard' }, evidence: 'found in provider dashboard' });
    const [resumed] = await resumeGenerations({ store, ledger, adapters: { fake: healthy.adapter }, rightsFor: () => 'r' });
    expect(resumed).toMatchObject({ state: 'provenanced', operationId: 'op-dashboard' });
    expect(healthy.calls.submit).toBe(0);
  });

  it('a crash mid-dispatch becomes submit_unknown on resume; a certain non-submit releases', async () => {
    const { store, ledger } = setup();
    const crash = fakeAdapter({ submit: () => new Promise(() => { /* process dies while awaiting */ }) });
    void generate({ store, ledger, adapter: crash.adapter, commercialRights: 'r' }, request(), 0.1);
    await new Promise((r) => setTimeout(r, 20));
    expect(store.read(generationKey(request()))!.state).toBe('dispatching');
    // A live holder is advancing it, so resume leaves it alone; once the holder is dead
    // (pid 2^22-1 exists on no macOS/Linux host) its lock is broken and the send is flagged.
    expect(await resumeGenerations({ store, ledger, adapters: { fake: fakeAdapter().adapter }, rightsFor: () => 'r' })).toHaveLength(0);
    writeFileSync(store.lockPath(generationKey(request())), '4194303:dead-holder');
    const [flagged] = await resumeGenerations({ store, ledger, adapters: { fake: fakeAdapter().adapter }, rightsFor: () => 'r' });
    expect(flagged!.state).toBe('submit_unknown');
    reconcileSubmitUnknown({ store, ledger }, flagged!.key, { notSubmitted: true, evidence: 'no job in dashboard' });
    expect(ledger.openReservations()).toHaveLength(0);
    const refused = fakeAdapter({ submit: async () => { throw new NotSubmittedError('invalid aspect'); } });
    const released = await generate({ store, ledger, adapter: refused.adapter, commercialRights: 'r' }, request({ prompt: 'x' }), 0.1);
    expect(released.state).toBe('released');
    expect(ledger.spent()).toBe(0);
  });

  it('refuses a reservation past the cap before anything is sent', async () => {
    const { store, ledger } = setup(0.05);
    const { adapter, calls } = fakeAdapter();
    await expect(generate({ store, ledger, adapter, commercialRights: 'r' }, request(), 0.1)).rejects.toThrow(/Spend cap/);
    expect(calls.submit).toBe(0);
  });
});
