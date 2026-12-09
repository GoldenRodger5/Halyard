/**
 * The art-image path spends real money: these pin that it refuses before calling when a
 * ceiling would break, ledgers the priced usage after a 200, and never ledgers an HTTP error.
 * Fixtures come from factories (no shared objects between tests).
 */
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { artImage, RunCeilingError, usageUsd, type ArtImageRequest } from './artImage.js';
import { Ledger, SpendCapError } from './ledger.js';

const PNG_1PX = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

function tempLedger(spentUsd: number, cap = 15): Ledger {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'artimg-'));
  const l = new Ledger(path.join(dir, 'ledger.jsonl'), cap);
  if (spentUsd) l.record({ run: 'seed', provider: 'x', model: 'x', purpose: 'seed', units: {}, usd: spentUsd, basis: 'seed' });
  return l;
}
function request(over: Partial<ArtImageRequest> = {}): ArtImageRequest {
  const dir = mkdtempSync(path.join(os.tmpdir(), 'artimg-out-'));
  return {
    run: 'test-run', brand: 'recipefix', purpose: 'unit', model: 'gpt-image-2.6-flare', prompt: 'p', size: '1024x1024', quality: 'low',
    outFile: path.join(dir, 'out.png'), estimateUsd: 0.05, stopAtTotalUsd: 13.85, ...over,
  };
}
function okFetch(calls: string[], usage: unknown = { input_tokens: 100, output_tokens: 1000, input_tokens_details: { text_tokens: 40, image_tokens: 60 } }): typeof fetch {
  return (async (url: string | URL | Request) => {
    calls.push(String(url));
    return new Response(JSON.stringify({ data: [{ b64_json: PNG_1PX }], usage }), { status: 200 });
  }) as typeof fetch;
}

let saved: string | undefined;
beforeEach(() => { saved = process.env.MK_OPENAI_API_KEY; process.env.MK_OPENAI_API_KEY = 'test-key-not-real'; });
afterEach(() => { if (saved === undefined) delete process.env.MK_OPENAI_API_KEY; else process.env.MK_OPENAI_API_KEY = saved; });

describe('usageUsd', () => {
  it('prices text in, image in and image out separately', () => {
    // 40*5 + 60*8 + 1000*30 = 30680 per 1M
    expect(usageUsd('gpt-image-2.6-flare', { input_tokens: 100, output_tokens: 1000, input_tokens_details: { text_tokens: 40, image_tokens: 60 } })).toBeCloseTo(0.03068, 6);
  });
  it('cannot price a missing usage block', () => {
    expect(usageUsd('gpt-image-2.6-sunburst', undefined)).toBeNull();
  });
});

describe('artImage spend', () => {
  it('refuses before calling when the run ceiling would break', async () => {
    const calls: string[] = [];
    const l = tempLedger(13.82);
    await expect(artImage(l, request(), okFetch(calls))).rejects.toBeInstanceOf(RunCeilingError);
    expect(calls).toEqual([]);
    expect(l.entries()).toHaveLength(1);
  });
  it('refuses before calling when the ledger cap would break', async () => {
    const calls: string[] = [];
    const l = tempLedger(1, 1.02);
    await expect(artImage(l, request(), okFetch(calls))).rejects.toBeInstanceOf(SpendCapError);
    expect(calls).toEqual([]);
  });
  it('ledgers the usage price after a 200 and writes the image', async () => {
    const calls: string[] = [];
    const l = tempLedger(0);
    const r = await artImage(l, request(), okFetch(calls));
    expect(calls).toEqual(['https://api.openai.com/v1/images/generations']);
    const e = l.entries();
    expect(e).toHaveLength(1);
    expect(e[0]!.usd).toBeCloseTo(0.03068, 6);
    expect(e[0]).toMatchObject({ kind: 'settlement', source: 'provider', estimateUsd: 0.05 });
    expect(r.basis).toMatch(/^usage tokens/);
    expect(readFileSync(r.file).length).toBeGreaterThan(0);
  });
  it('uses the edits endpoint with reference images and ledgers the estimate when usage is missing', async () => {
    const calls: string[] = [];
    const l = tempLedger(0);
    const ref = path.join(mkdtempSync(path.join(os.tmpdir(), 'artimg-ref-')), 'ref.png');
    writeFileSync(ref, Buffer.from(PNG_1PX, 'base64'));
    const r = await artImage(l, request({ refs: [ref], estimateUsd: 0.07 }), okFetch(calls, null));
    expect(calls).toEqual(['https://api.openai.com/v1/images/edits']);
    expect(l.entries()[0]!.usd).toBe(0.07);
    expect(l.entries()[0]).toMatchObject({ kind: 'settlement', source: 'estimate' });
    expect(r.basis).toMatch(/^estimate/);
    expect(r.refs).toHaveLength(1);
  });
  it('does not charge an HTTP error: the reservation is released', async () => {
    const l = tempLedger(0);
    const bad = (async () => new Response('nope', { status: 400 })) as unknown as typeof fetch;
    await expect(artImage(l, request(), bad)).rejects.toThrow(/400/);
    expect(l.entries()).toHaveLength(0);
    expect(l.openReservations()).toHaveLength(0);
  });
  it('reserves before the call, settles usage above the estimate, and reuses an identical request without calling', async () => {
    const calls: string[] = [];
    const l = tempLedger(0);
    const big = { input_tokens: 100, output_tokens: 10_000, input_tokens_details: { text_tokens: 100 } };
    const req = request({ estimateUsd: 0.05 });
    const r = await artImage(l, req, okFetch(calls, big));
    expect(r).toMatchObject({ estimateUsd: 0.05, reused: false });
    expect(r.actualUsd).toBeCloseTo(0.3005, 6);
    const again = await artImage(l, { ...req, outFile: req.outFile.replace(/out\.png$/, 'again.png') }, okFetch(calls, big));
    expect(again).toMatchObject({ reused: true, sha256: r.sha256 });
    expect(calls).toHaveLength(1);
    expect(l.entries()).toHaveLength(1);
    const other = await artImage(l, { ...req, brand: 'kinolog' }, okFetch(calls, big));
    expect(other.generationKey).not.toBe(r.generationKey);
    expect(calls).toHaveLength(2);
  });
});
