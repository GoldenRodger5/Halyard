/**
 * Durable lifecycle for paid, asynchronous generation jobs.
 *
 *   estimated -> reserved -> dispatching -> dispatched -> polled -> downloaded
 *   -> verified -> provenanced -> accepted | rejected -> settled
 *
 * Side branches: `failed` (provider reported failure; settled if billed,
 * released only if the provider confirmed no charge), `submit_unknown` (a
 * send whose outcome is unknown; never retried automatically, only
 * `reconcileSubmitUnknown` moves it on).
 *
 * One JSON file per job, keyed by the hash of the normalised request, written
 * by atomic rename. The operation id is persisted BEFORE any await on the
 * provider's result, so `resumeGenerations` after a crash polls instead of
 * paying twice. Money goes through the existing spend ledger's reservations.
 * Provider calls go through `GenerationAdapter`, so tests use fakes.
 */
import { createHash } from 'node:crypto';
import { closeSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, writeFileSync, writeSync } from 'node:fs';
import path from 'node:path';
import type { GenerationMode } from '@halyard/core';
import type { Ledger } from './ledger.js';

export type GenerationState =
  | 'estimated' | 'reserved' | 'dispatching' | 'dispatched' | 'polled' | 'downloaded' | 'verified' | 'provenanced'
  | 'accepted' | 'rejected' | 'failed' | 'submit_unknown' | 'settled' | 'released';

export interface GenerationRequest {
  /** Model table entry id (packages/core/src/production/models.ts). */
  modelEntryId: string;
  provider: string;
  modelId: string;
  modelVersion: string;
  mode: GenerationMode;
  prompt: string;
  /** Reference inputs by content hash, in order. */
  references?: Array<{ sha256: string; mime: string }>;
  aspectRatio?: string;
  seconds?: number;
  params?: Record<string, string | number | boolean>;
  purpose: 'production' | 'calibration' | 'draft';
}

export type PollResult =
  | { status: 'pending' }
  | { status: 'succeeded'; billedUsd?: number; seconds?: number }
  | { status: 'failed'; billed: boolean; billedUsd?: number; error: string };

export interface GenerationAdapter {
  provider: string;
  /** Must resolve only once the provider has accepted the job. Throw `NotSubmittedError` only when certain nothing was sent. */
  submit(request: GenerationRequest, idempotencyKey: string): Promise<{ operationId: string }>;
  poll(operationId: string): Promise<PollResult>;
  download(operationId: string): Promise<Buffer>;
}

/** The provider certainly did not receive the job (validation before send, refused auth): safe to release. */
export class NotSubmittedError extends Error {
  constructor(message: string) { super(message); this.name = 'NotSubmittedError'; }
}

export interface VerifiedMedia { file: string; sha256: string; bytes: number; mime: string; width?: number; height?: number; seconds?: number }

export interface GenerationRecord {
  key: string;
  state: GenerationState;
  request: GenerationRequest;
  estimateUsd: number;
  reservationId?: string;
  operationId?: string;
  media?: VerifiedMedia;
  provenance?: { aiGenerated: true; provider: string; modelId: string; modelVersion: string; operationId: string; requestKey: string; promptSha256: string; references: string[]; generatedAt: string; commercialRights: string; disclosure: string };
  review?: { verdict: 'accepted' | 'rejected'; reviewer: string; reason: string; at: string };
  settlement?: { actualUsd: number; source: 'provider' | 'estimate' };
  billedUsd?: number;
  error?: string;
  history: Array<{ state: GenerationState; at: string; note?: string }>;
}

function canonical(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value as Record<string, unknown>).filter(([, v]) => v !== undefined).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => [k, canonical(v)]));
  }
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ') : value;
}

const sha = (data: Buffer | string) => createHash('sha256').update(data).digest('hex');

/** Idempotency key: hash of the normalised request (key order and whitespace do not matter). */
export function generationKey(request: GenerationRequest): string {
  return sha(JSON.stringify(canonical(request)));
}

const IN_FLIGHT: GenerationState[] = ['reserved', 'dispatched', 'polled', 'downloaded', 'verified'];

export class GenerationStore {
  constructor(public readonly dir: string) {}
  private file(key: string) { return path.join(this.dir, 'jobs', `${key}.json`); }
  read(key: string): GenerationRecord | undefined {
    return existsSync(this.file(key)) ? JSON.parse(readFileSync(this.file(key), 'utf8')) as GenerationRecord : undefined;
  }
  all(): GenerationRecord[] {
    const jobs = path.join(this.dir, 'jobs');
    return existsSync(jobs) ? readdirSync(jobs).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(path.join(jobs, f), 'utf8')) as GenerationRecord) : [];
  }
  /** Claim a key exclusively; false if another run already owns it. */
  create(record: GenerationRecord): boolean {
    mkdirSync(path.dirname(this.file(record.key)), { recursive: true });
    try {
      const fd = openSync(this.file(record.key), 'wx');
      writeSync(fd, JSON.stringify(record, null, 2));
      closeSync(fd);
      return true;
    } catch (e) {
      if ((e as NodeJS.ErrnoException).code === 'EEXIST') return false;
      throw e;
    }
  }
  save(record: GenerationRecord): void {
    const tmp = `${this.file(record.key)}.${process.pid}.tmp`;
    writeFileSync(tmp, JSON.stringify(record, null, 2));
    renameSync(tmp, this.file(record.key));
  }
  assetPath(sha256: string, mime: string): string {
    const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'video/mp4': 'mp4', 'audio/wav': 'wav', 'audio/mpeg': 'mp3' } as Record<string, string>)[mime] ?? 'bin';
    return path.join(this.dir, 'assets', `${sha256}.${ext}`);
  }
}

function move(store: GenerationStore, record: GenerationRecord, state: GenerationState, note?: string): GenerationRecord {
  record.state = state;
  record.history.push({ state, at: new Date().toISOString(), ...(note ? { note } : {}) });
  store.save(record);
  return record;
}

/** Magic-byte sniffing plus PNG/JPEG dimensions; anything else needs `probe`. */
export function sniffMedia(bytes: Buffer): { mime: string; width?: number; height?: number } {
  if (bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return { mime: 'image/png', width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
  if (bytes[0] === 0xff && bytes[1] === 0xd8) {
    for (let i = 2; i + 9 < bytes.length;) {
      if (bytes[i] !== 0xff) { i++; continue; }
      const marker = bytes[i + 1]!;
      if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) return { mime: 'image/jpeg', height: bytes.readUInt16BE(i + 5), width: bytes.readUInt16BE(i + 7) };
      i += 2 + bytes.readUInt16BE(i + 2);
    }
    return { mime: 'image/jpeg' };
  }
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return { mime: 'image/webp' };
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WAVE') return { mime: 'audio/wav' };
  if (bytes.toString('ascii', 4, 8) === 'ftyp') return { mime: 'video/mp4' };
  if (bytes.toString('ascii', 0, 3) === 'ID3' || (bytes[0] === 0xff && (bytes[1]! & 0xe0) === 0xe0)) return { mime: 'audio/mpeg' };
  return { mime: 'application/octet-stream' };
}

const EXPECTED_FAMILY: Record<GenerationMode, string> = { t2i: 'image/', i2i: 'image/', reference: 'image/', i2v: 'video/', t2v: 'video/', tts: 'audio/', sfx: 'audio/', video_review: 'application/json' };

export interface GenerationDeps {
  store: GenerationStore;
  ledger: Ledger;
  adapter: GenerationAdapter;
  /** Rights note from the model table entry. */
  commercialRights: string;
  /** Duration/dimension probe for audio and video (ffprobe in production, a fake in tests). */
  probe?: (file: string) => { width?: number; height?: number; seconds?: number };
  pollIntervalMs?: number;
  maxPolls?: number;
  run?: string;
}

export class SubmitUnknownError extends Error {
  constructor(key: string) { super(`Generation ${key} has an unknown submit outcome. It is never retried automatically; reconcile it with the provider dashboard (reconcileSubmitUnknown).`); this.name = 'SubmitUnknownError'; }
}

/** Run (or continue) one generation up to `provenanced`. Review then calls `reviewGeneration`. */
export async function generate(deps: GenerationDeps, request: GenerationRequest, estimateUsd: number): Promise<GenerationRecord> {
  const key = generationKey(request);
  const existing = deps.store.read(key);
  if (existing) {
    if (existing.state === 'submit_unknown' || existing.state === 'dispatching') {
      if (existing.state === 'dispatching') move(deps.store, existing, 'submit_unknown', 'found mid-dispatch: send outcome unknown');
      throw new SubmitUnknownError(key);
    }
    if (existing.state === 'estimated') return reserveAndAdvance(deps, existing);
    if (IN_FLIGHT.includes(existing.state)) return advance(deps, existing);
    // Completed, rejected, failed or released: the same request returns the same record and
    // costs nothing. A deliberate new attempt must change the request (e.g. params.attempt).
    return existing;
  }
  const record: GenerationRecord = { key, state: 'estimated', request, estimateUsd, history: [{ state: 'estimated', at: new Date().toISOString() }] };
  if (!deps.store.create(record)) return generate(deps, request, estimateUsd);
  return reserveAndAdvance(deps, record);
}

async function reserveAndAdvance(deps: GenerationDeps, record: GenerationRecord): Promise<GenerationRecord> {
  const r = record.request;
  const reservation = deps.ledger.reserve(record.estimateUsd, { purpose: `${r.purpose}: ${r.mode}`, provider: r.provider, model: r.modelId, operationKey: record.key, run: deps.run });
  record.reservationId = reservation.id;
  move(deps.store, record, 'reserved');
  return advance(deps, record);
}

async function advance(deps: GenerationDeps, record: GenerationRecord): Promise<GenerationRecord> {
  const { store, adapter } = deps;
  if (record.state === 'reserved') {
    move(store, record, 'dispatching');
    try {
      const { operationId } = await adapter.submit(record.request, record.key);
      if (!operationId) throw new Error('provider returned no operation id');
      record.operationId = operationId;
      move(store, record, 'dispatched');
    } catch (e) {
      record.error = (e as Error).message;
      if (e instanceof NotSubmittedError) {
        deps.ledger.release(record.reservationId!, `not submitted: ${record.error}`);
        move(store, record, 'released', 'provider never received the job');
        return record;
      }
      move(store, record, 'submit_unknown', 'send outcome unknown; operator must reconcile');
      throw new SubmitUnknownError(record.key);
    }
  }
  if (record.state === 'dispatched' || record.state === 'polled') {
    let result: PollResult = { status: 'pending' };
    for (let i = 0; i < (deps.maxPolls ?? 120); i++) {
      result = await adapter.poll(record.operationId!);
      if (result.status !== 'pending') break;
      if (record.state !== 'polled') move(store, record, 'polled');
      await new Promise((r) => setTimeout(r, deps.pollIntervalMs ?? 5000));
    }
    if (result.status === 'pending') { if (record.state !== 'polled') move(store, record, 'polled', 'still pending; resume later'); return record; }
    if (result.status === 'failed') {
      record.error = result.error;
      if (result.billed) {
        settle(deps, record, result.billedUsd, 'failed_billed');
        return move(store, record, 'failed', 'provider failure, billed and settled');
      }
      deps.ledger.release(record.reservationId!, `provider confirmed no charge: ${result.error}`);
      return move(store, record, 'failed', 'provider failure, confirmed unbilled; released');
    }
    record.billedUsd = result.billedUsd;
    move(store, record, 'polled', 'succeeded');
    const bytes = await adapter.download(record.operationId!);
    const sniff = sniffMedia(bytes);
    const digest = sha(bytes);
    const file = store.assetPath(digest, sniff.mime);
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, bytes);
    record.media = { file, sha256: digest, bytes: bytes.length, mime: sniff.mime, ...(sniff.width ? { width: sniff.width, height: sniff.height } : {}) };
    move(store, record, 'downloaded');
  }
  if (record.state === 'downloaded') {
    const media = record.media!;
    const bytes = readFileSync(media.file);
    const problems: string[] = [];
    if (sha(bytes) !== media.sha256) problems.push('downloaded bytes changed on disk');
    if (!media.mime.startsWith(EXPECTED_FAMILY[record.request.mode])) problems.push(`expected ${EXPECTED_FAMILY[record.request.mode]}*, got ${media.mime}`);
    if (!media.mime.startsWith('image/') && deps.probe) Object.assign(media, deps.probe(media.file));
    if (media.mime.startsWith('video/') || media.mime.startsWith('audio/')) {
      if (!(media.seconds && media.seconds > 0)) problems.push('duration could not be measured');
      else if (record.request.seconds && Math.abs(media.seconds - record.request.seconds) > 0.5) problems.push(`duration ${media.seconds}s differs from requested ${record.request.seconds}s`);
    }
    if ((media.mime.startsWith('image/') || media.mime.startsWith('video/')) && record.request.aspectRatio && media.width && media.height) {
      const [w, h] = record.request.aspectRatio.split(':').map(Number);
      if (w && h && Math.abs(media.width / media.height - w / h) > 0.02) problems.push(`aspect ${media.width}x${media.height} is not ${record.request.aspectRatio}`);
    }
    if (problems.length) {
      record.error = problems.join('; ');
      record.review = { verdict: 'rejected', reviewer: 'technical-verification', reason: record.error, at: new Date().toISOString() };
      move(store, record, 'rejected', record.error);
      settle(deps, record, record.billedUsd, 'rejected_verification');
      return move(store, record, 'settled');
    }
    move(store, record, 'verified');
  }
  if (record.state === 'verified') {
    const r = record.request;
    record.provenance = {
      aiGenerated: true, provider: r.provider, modelId: r.modelId, modelVersion: r.modelVersion, operationId: record.operationId!, requestKey: record.key,
      promptSha256: sha(r.prompt), references: (r.references ?? []).map((x) => x.sha256), generatedAt: new Date().toISOString(),
      commercialRights: deps.commercialRights, disclosure: 'AI-generated media; label per platform policy.',
    };
    move(store, record, 'provenanced');
  }
  return record;
}

function settle(deps: GenerationDeps, record: GenerationRecord, billedUsd: number | undefined, outcome: string): void {
  const source = billedUsd === undefined ? 'estimate' : 'provider';
  const actualUsd = billedUsd ?? record.estimateUsd;
  deps.ledger.settle(record.reservationId!, actualUsd, source, { outcome });
  record.settlement = { actualUsd, source };
}

/** Independent review of provenanced media. Accepted or rejected, the job is billed and settles. */
export function reviewGeneration(deps: Pick<GenerationDeps, 'store' | 'ledger'>, key: string, review: { verdict: 'accepted' | 'rejected'; reviewer: string; reason: string }): GenerationRecord {
  const record = deps.store.read(key);
  if (!record || record.state !== 'provenanced') throw new Error(`Generation ${key} is not awaiting review (state ${record?.state ?? 'missing'}).`);
  if (!review.reviewer.trim() || !review.reason.trim()) throw new Error('A generation review needs a reviewer and a reason.');
  record.review = { ...review, at: new Date().toISOString() };
  move(deps.store, record, review.verdict);
  settle(deps as GenerationDeps, record, record.billedUsd, review.verdict);
  return move(deps.store, record, 'settled');
}

/** After a restart: continue every job with a persisted operation id; flag interrupted sends. Never resubmits. */
export async function resumeGenerations(deps: Omit<GenerationDeps, 'adapter' | 'commercialRights'> & { adapters: Record<string, GenerationAdapter>; rightsFor: (r: GenerationRecord) => string }): Promise<GenerationRecord[]> {
  const out: GenerationRecord[] = [];
  for (const record of deps.store.all()) {
    if (record.state === 'dispatching') { out.push(move(deps.store, record, 'submit_unknown', 'interrupted mid-dispatch')); continue; }
    if (!['dispatched', 'polled', 'downloaded', 'verified'].includes(record.state)) continue;
    const adapter = deps.adapters[record.request.provider];
    if (!adapter) throw new Error(`No adapter for ${record.request.provider} to resume ${record.key}.`);
    out.push(await advance({ ...deps, adapter, commercialRights: deps.rightsFor(record) }, record));
  }
  return out;
}

/** Explicit operator resolution of a `submit_unknown` job, with the evidence they used. */
export function reconcileSubmitUnknown(
  deps: Pick<GenerationDeps, 'store' | 'ledger'>,
  key: string,
  resolution: { found: { operationId: string }; evidence: string } | { notSubmitted: true; evidence: string } | { lostButBilled: { usd: number }; evidence: string },
): GenerationRecord {
  const record = deps.store.read(key);
  if (!record || record.state !== 'submit_unknown') throw new Error(`Generation ${key} is not awaiting reconciliation.`);
  if (!resolution.evidence?.trim()) throw new Error('Reconciliation needs operator evidence.');
  if ('found' in resolution) {
    record.operationId = resolution.found.operationId;
    return move(deps.store, record, 'dispatched', `operator reconciled: ${resolution.evidence}`);
  }
  if ('notSubmitted' in resolution) {
    deps.ledger.release(record.reservationId!, `operator confirmed not submitted: ${resolution.evidence}`);
    return move(deps.store, record, 'released', resolution.evidence);
  }
  deps.ledger.settle(record.reservationId!, resolution.lostButBilled.usd, 'provider', { outcome: 'billed_output_lost' });
  record.settlement = { actualUsd: resolution.lostButBilled.usd, source: 'provider' };
  return move(deps.store, record, 'settled', resolution.evidence);
}
