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
 *
 * Concurrency: every transition of one job happens under that job's exclusive
 * lock file (`jobs/<key>.lock`, the same primitive as the ledger lock), held
 * across the provider call. A second process with the identical request waits
 * for the first and then reuses its record; it never dispatches. A lock left by a
 * dead process is broken, and a job it left in `dispatching` becomes
 * `submit_unknown`.
 *
 * Crash points and what recovers them:
 *  - after the ledger reservation, before the job file records it: the next run
 *    adopts the open reservation with this operation key instead of reserving again;
 *  - after the provider accepted, before the operation id was written: the job is
 *    `dispatching` -> `submit_unknown`, never retried;
 *  - during download: the job is `polled`; resume polls (free) and downloads again;
 *  - between the ledger settlement and the job file: the settlement is found by
 *    reservation id and adopted, never written twice.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { closeSync, copyFileSync, existsSync, mkdirSync, openSync, readFileSync, readdirSync, renameSync, writeFileSync, writeSync } from 'node:fs';
import path from 'node:path';
import type { GenerationMode } from '@halyard/core';
import { acquireLock, breakStaleLock, tryLock, unlock } from './fileLock.js';
import type { Ledger } from './ledger.js';

export type GenerationState =
  | 'estimated' | 'reserved' | 'dispatching' | 'dispatched' | 'polled' | 'downloaded' | 'verified' | 'provenanced'
  | 'accepted' | 'rejected' | 'failed' | 'submit_unknown' | 'settled' | 'released';

export interface GenerationRequest {
  /** Brand the output is made for. Part of the key, so one brand never reuses another's output. */
  brand: string;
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
  /** `billedSource`: `provider` = the provider's figure or its usage at list price (default); `estimate` = our plan rate. */
  | { status: 'succeeded'; billedUsd?: number; billedSource?: 'provider' | 'estimate'; seconds?: number }
  | { status: 'failed'; billed: boolean; billedUsd?: number; error: string };

export interface GenerationAdapter {
  provider: string;
  /** Must resolve only once the provider has accepted the job. Throw `NotSubmittedError` only when certain nothing was sent. */
  submit(request: GenerationRequest, idempotencyKey: string): Promise<{ operationId: string }>;
  poll(operationId: string): Promise<PollResult>;
  download(operationId: string): Promise<Buffer>;
}

/**
 * The provider certainly did not bill this job: nothing was sent (validation, refused auth), or
 * it answered with an HTTP error and no output. Safe to release.
 */
export class NotSubmittedError extends Error {
  constructor(message: string) { super(message); this.name = 'NotSubmittedError'; }
}

export interface MediaProbe { width?: number; height?: number; seconds?: number; videoCodec?: string; audioCodec?: string; audioStreams?: number }
export interface VerifiedMedia extends MediaProbe { file: string; sha256: string; bytes: number; mime: string }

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
  settlement?: { actualUsd: number; estimateUsd: number; source: 'provider' | 'estimate' };
  billedUsd?: number;
  billedSource?: 'provider' | 'estimate';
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

/** ffprobe: codec, duration, dimensions and audio streams of a media file. */
export function ffprobeMedia(file: string): MediaProbe {
  const out = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', file], { encoding: 'utf8' })) as {
    streams?: Array<{ codec_type?: string; codec_name?: string; width?: number; height?: number; duration?: string }>; format?: { duration?: string };
  };
  const streams = out.streams ?? [];
  const video = streams.find((x) => x.codec_type === 'video');
  const audio = streams.filter((x) => x.codec_type === 'audio');
  const seconds = Number(out.format?.duration ?? video?.duration ?? audio[0]?.duration);
  return {
    ...(video ? { width: video.width, height: video.height, videoCodec: video.codec_name } : {}),
    ...(Number.isFinite(seconds) ? { seconds } : {}),
    audioStreams: audio.length,
    ...(audio[0] ? { audioCodec: audio[0].codec_name } : {}),
  };
}

export class GenerationStore {
  constructor(public readonly dir: string) {}
  private file(key: string) { return path.join(this.dir, 'jobs', `${key}.json`); }
  lockPath(key: string) { return path.join(this.dir, 'jobs', `${key}.lock`); }
  /** Where a synchronous adapter keeps the raw provider answer for a job (survives a crash before download). */
  responsePath(key: string) { return path.join(this.dir, 'responses', `${key}.json`); }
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
  /** Write bytes atomically (temp + rename), creating the folder. */
  writeAtomic(file: string, data: Buffer | string): void {
    mkdirSync(path.dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    writeFileSync(tmp, data);
    renameSync(tmp, file);
  }
  assetPath(sha256: string, mime: string): string {
    const ext = ({ 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'video/mp4': 'mp4', 'audio/wav': 'wav', 'audio/mpeg': 'mp3', 'application/json': 'json' } as Record<string, string>)[mime] ?? 'bin';
    return path.join(this.dir, 'assets', `${sha256}.${ext}`);
  }
  /** Copy a reference input into the content-addressed asset folder, so adapters resolve it by hash. */
  putReference(file: string): { sha256: string; mime: string; file: string } {
    const bytes = readFileSync(file);
    const digest = sha(bytes);
    const mime = sniffMedia(bytes).mime;
    const target = this.assetPath(digest, mime);
    if (!existsSync(target)) { mkdirSync(path.dirname(target), { recursive: true }); copyFileSync(file, target); }
    return { sha256: digest, mime, file: target };
  }
  /** The stored file of a reference by hash (after putReference). */
  referenceFile(ref: { sha256: string; mime: string }): string {
    const file = this.assetPath(ref.sha256, ref.mime);
    if (!existsSync(file) || sha(readFileSync(file)) !== ref.sha256) throw new NotSubmittedError(`reference ${ref.sha256} is missing or changed; call putReference first`);
    return file;
  }
}

function move(deps: Pick<GenerationDeps, 'store' | 'checkpoint'>, record: GenerationRecord, state: GenerationState, note?: string): GenerationRecord {
  record.state = state;
  record.history.push({ state, at: new Date().toISOString(), ...(note ? { note } : {}) });
  deps.store.save(record);
  deps.checkpoint?.(state, record);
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
  if (bytes[0] === 0x7b) { try { JSON.parse(bytes.toString('utf8')); return { mime: 'application/json' }; } catch { /* not JSON */ } }
  return { mime: 'application/octet-stream' };
}

const EXPECTED_FAMILY: Record<GenerationMode, string> = { t2i: 'image/', i2i: 'image/', reference: 'image/', i2v: 'video/', t2v: 'video/', tts: 'audio/', sfx: 'audio/', video_review: 'application/json' };

export type GenerationCheckpoint = GenerationState | 'ledger_reserved' | 'ledger_settled';

export interface GenerationDeps {
  store: GenerationStore;
  ledger: Ledger;
  adapter: GenerationAdapter;
  /** Rights note from the model table entry. */
  commercialRights: string;
  /** Media probe for audio and video. Defaults to ffprobe. */
  probe?: (file: string) => MediaProbe;
  pollIntervalMs?: number;
  maxPolls?: number;
  run?: string;
  /** How long to wait for another process that holds this job's lock. */
  lockTimeoutMs?: number;
  /** Observer called after each durable step (used by crash tests to stop at an exact point). */
  checkpoint?: (point: GenerationCheckpoint, record: GenerationRecord) => void;
}

export class SubmitUnknownError extends Error {
  constructor(key: string) { super(`Generation ${key} has an unknown submit outcome. It is never retried automatically; reconcile it with the provider dashboard (reconcileSubmitUnknown).`); this.name = 'SubmitUnknownError'; }
}

const IN_FLIGHT: GenerationState[] = ['reserved', 'dispatched', 'polled', 'downloaded', 'verified'];

async function withJobLock<T>(deps: Pick<GenerationDeps, 'store' | 'lockTimeoutMs'>, key: string, fn: () => Promise<T>): Promise<T> {
  const lock = deps.store.lockPath(key);
  const token = await acquireLock(lock, { timeoutMs: deps.lockTimeoutMs ?? 30 * 60_000, pollMs: 200 });
  try { return await fn(); } finally { unlock(lock, token); }
}

/** Take a job lock without waiting; a lock left by a dead process is broken first. */
function tryJobLock(store: GenerationStore, key: string): string | null {
  const lock = store.lockPath(key);
  const token = tryLock(lock);
  if (token) return token;
  breakStaleLock(lock, 30_000);
  return tryLock(lock);
}

function withJobLockSync<T>(store: GenerationStore, key: string, fn: () => T): T {
  const lock = store.lockPath(key);
  const token = tryJobLock(store, key);
  if (!token) throw new Error(`Generation ${key} is being advanced by another process; try again when it finishes.`);
  try { return fn(); } finally { unlock(lock, token); }
}

/** Run (or continue) one generation up to `provenanced`. Review then calls `reviewGeneration`. */
export async function generate(deps: GenerationDeps, request: GenerationRequest, estimateUsd: number): Promise<GenerationRecord> {
  if (!request.brand?.trim()) throw new Error('A generation request needs a brand.');
  const key = generationKey(request);
  return withJobLock(deps, key, async () => {
    const existing = deps.store.read(key);
    if (existing) {
      if (existing.state === 'submit_unknown' || existing.state === 'dispatching') {
        // Under the lock, `dispatching` can only be left by a process that died mid-send.
        if (existing.state === 'dispatching') move(deps, existing, 'submit_unknown', 'found mid-dispatch: send outcome unknown');
        throw new SubmitUnknownError(key);
      }
      if (existing.state === 'estimated') return reserveAndAdvance(deps, existing);
      if (existing.state === 'released') {
        // Never billed: the same request may run again, with a fresh reservation.
        existing.estimateUsd = estimateUsd;
        delete existing.reservationId; delete existing.operationId; delete existing.error;
        return reserveAndAdvance(deps, move(deps, existing, 'estimated', 're-run after an unbilled release'));
      }
      if (IN_FLIGHT.includes(existing.state)) return advance(deps, existing);
      // Provenanced, reviewed, settled or failed: the same request returns the same record and
      // costs nothing. A deliberate new attempt must change the request (e.g. params.attempt).
      return existing;
    }
    const record: GenerationRecord = { key, state: 'estimated', request, estimateUsd, history: [{ state: 'estimated', at: new Date().toISOString() }] };
    if (!deps.store.create(record)) throw new Error(`Generation ${key} appeared while its lock was held.`);
    return reserveAndAdvance(deps, record);
  });
}

async function reserveAndAdvance(deps: GenerationDeps, record: GenerationRecord): Promise<GenerationRecord> {
  const r = record.request;
  // A crash between the reservation and the job file leaves an open reservation for this key: adopt it.
  const orphan = deps.ledger.openReservationFor(record.key);
  const reservation = orphan ?? deps.ledger.reserve(record.estimateUsd, { purpose: `${r.purpose}: ${r.mode} (${r.brand})`, provider: r.provider, model: r.modelId, operationKey: record.key, run: deps.run });
  if (orphan) record.estimateUsd = orphan.estimateUsd;
  deps.checkpoint?.('ledger_reserved', record);
  record.reservationId = reservation.id;
  move(deps, record, 'reserved', orphan ? 'adopted an open reservation left by an interrupted run' : undefined);
  return advance(deps, record);
}

async function advance(deps: GenerationDeps, record: GenerationRecord): Promise<GenerationRecord> {
  const { store, adapter } = deps;
  if (record.state === 'reserved') {
    move(deps, record, 'dispatching');
    try {
      const { operationId } = await adapter.submit(record.request, record.key);
      if (!operationId) throw new Error('provider returned no operation id');
      record.operationId = operationId;
      move(deps, record, 'dispatched');
    } catch (e) {
      record.error = (e as Error).message;
      if (e instanceof NotSubmittedError) {
        deps.ledger.release(record.reservationId!, `not submitted: ${record.error.slice(0, 200)}`);
        move(deps, record, 'released', 'provider never received or billed the job');
        return record;
      }
      move(deps, record, 'submit_unknown', 'send outcome unknown; operator must reconcile');
      throw new SubmitUnknownError(record.key);
    }
  }
  if (record.state === 'dispatched' || record.state === 'polled') {
    let result: PollResult = { status: 'pending' };
    for (let i = 0; i < (deps.maxPolls ?? 120); i++) {
      result = await adapter.poll(record.operationId!);
      if (result.status !== 'pending') break;
      if (record.state !== 'polled') move(deps, record, 'polled');
      await new Promise((r) => setTimeout(r, deps.pollIntervalMs ?? 5000));
    }
    if (result.status === 'pending') { if (record.state !== 'polled') move(deps, record, 'polled', 'still pending; resume later'); return record; }
    if (result.status === 'failed') {
      record.error = result.error;
      if (result.billed) {
        settleOnce(deps, record, result.billedUsd, 'failed_billed');
        return move(deps, record, 'failed', 'provider failure, billed and settled');
      }
      deps.ledger.release(record.reservationId!, `provider confirmed no charge: ${result.error}`);
      return move(deps, record, 'failed', 'provider failure, confirmed unbilled; released');
    }
    record.billedUsd = result.billedUsd;
    if (result.billedSource) record.billedSource = result.billedSource;
    move(deps, record, 'polled', 'succeeded');
    const bytes = await adapter.download(record.operationId!);
    const sniff = sniffMedia(bytes);
    const digest = sha(bytes);
    const file = store.assetPath(digest, sniff.mime);
    store.writeAtomic(file, bytes);
    record.media = { file, sha256: digest, bytes: bytes.length, mime: sniff.mime, ...(sniff.width ? { width: sniff.width, height: sniff.height } : {}) };
    move(deps, record, 'downloaded');
  }
  if (record.state === 'downloaded') {
    const problems = verify(deps, record);
    if (problems.length) {
      record.error = problems.join('; ');
      record.review = { verdict: 'rejected', reviewer: 'technical-verification', reason: record.error, at: new Date().toISOString() };
      move(deps, record, 'rejected', record.error);
      settleOnce(deps, record, record.billedUsd, 'rejected_verification');
      return move(deps, record, 'settled');
    }
    move(deps, record, 'verified');
  }
  if (record.state === 'verified') {
    const r = record.request;
    record.provenance = {
      aiGenerated: true, provider: r.provider, modelId: r.modelId, modelVersion: r.modelVersion, operationId: record.operationId!, requestKey: record.key,
      promptSha256: sha(r.prompt), references: (r.references ?? []).map((x) => x.sha256), generatedAt: new Date().toISOString(),
      commercialRights: deps.commercialRights, disclosure: 'AI-generated media; label per platform policy.',
    };
    move(deps, record, 'provenanced');
  }
  return record;
}

/** sha256, sniffed family, dimensions against the aspect, and (ffprobe) codec, duration and audio streams. */
function verify(deps: GenerationDeps, record: GenerationRecord): string[] {
  const media = record.media!;
  const problems: string[] = [];
  if (sha(readFileSync(media.file)) !== media.sha256) problems.push('downloaded bytes changed on disk');
  if (!media.mime.startsWith(EXPECTED_FAMILY[record.request.mode])) problems.push(`expected ${EXPECTED_FAMILY[record.request.mode]}*, got ${media.mime}`);
  const timed = media.mime.startsWith('video/') || media.mime.startsWith('audio/');
  if (timed) {
    try { Object.assign(media, (deps.probe ?? ffprobeMedia)(media.file)); } catch (e) { problems.push(`probe failed: ${(e as Error).message.slice(0, 160)}`); }
    if (!(media.seconds && media.seconds > 0)) problems.push('duration could not be measured');
    else if (record.request.seconds && Math.abs(media.seconds - record.request.seconds) > 0.5) problems.push(`duration ${media.seconds}s differs from requested ${record.request.seconds}s`);
    if (record.request.params?.audio === true && !(media.audioStreams && media.audioStreams > 0)) problems.push('requested audio, but the file has no audio stream');
  }
  if ((media.mime.startsWith('image/') || media.mime.startsWith('video/')) && record.request.aspectRatio && media.width && media.height) {
    const [w, h] = record.request.aspectRatio.split(':').map(Number);
    if (w && h && Math.abs(media.width / media.height - w / h) > 0.02) problems.push(`aspect ${media.width}x${media.height} is not ${record.request.aspectRatio}`);
  }
  return problems;
}

/** Settle the job's reservation exactly once: a settlement already in the ledger (crash before the job file) is adopted. */
function settleOnce(deps: Pick<GenerationDeps, 'store' | 'ledger' | 'checkpoint'>, record: GenerationRecord, billedUsd: number | undefined, outcome: string): void {
  if (record.settlement) return;
  const prior = deps.ledger.settlementFor(record.reservationId!);
  if (prior) {
    record.settlement = { actualUsd: prior.usd, estimateUsd: prior.estimateUsd, source: prior.source };
    return;
  }
  const source = billedUsd === undefined ? 'estimate' : (record.billedSource ?? 'provider');
  const actualUsd = billedUsd ?? record.estimateUsd;
  const s = deps.ledger.settle(record.reservationId!, actualUsd, source, { outcome });
  deps.checkpoint?.('ledger_settled', record);
  record.settlement = { actualUsd, estimateUsd: s.estimateUsd, source };
}

/**
 * Settle the money of a provenanced job now (synchronous media whose bill is known), before the
 * independent review. The review still records its verdict; it will not settle again.
 */
export function settleGeneration(deps: Pick<GenerationDeps, 'store' | 'ledger' | 'checkpoint'>, key: string): GenerationRecord {
  return withJobLockSync(deps.store, key, () => {
    const record = deps.store.read(key);
    if (!record || record.state !== 'provenanced') throw new Error(`Generation ${key} is not provenanced (state ${record?.state ?? 'missing'}).`);
    if (record.settlement) return record;
    settleOnce(deps, record, record.billedUsd, 'delivered_pending_review');
    deps.store.save(record);
    return record;
  });
}

/** Independent review of provenanced media. Accepted or rejected, the job is billed and settles. */
export function reviewGeneration(deps: Pick<GenerationDeps, 'store' | 'ledger' | 'checkpoint'>, key: string, review: { verdict: 'accepted' | 'rejected'; reviewer: string; reason: string }): GenerationRecord {
  if (!review.reviewer.trim() || !review.reason.trim()) throw new Error('A generation review needs a reviewer and a reason.');
  return withJobLockSync(deps.store, key, () => {
    const record = deps.store.read(key);
    if (!record || record.state !== 'provenanced') throw new Error(`Generation ${key} is not awaiting review (state ${record?.state ?? 'missing'}).`);
    record.review = { ...review, at: new Date().toISOString() };
    move(deps, record, review.verdict);
    settleOnce(deps, record, record.billedUsd, review.verdict);
    return move(deps, record, 'settled');
  });
}

export interface ResumeDeps extends Omit<GenerationDeps, 'adapter' | 'commercialRights'> {
  adapters: Record<string, GenerationAdapter>;
  rightsFor: (r: GenerationRecord) => string;
}

/** After a restart: continue every job with a persisted operation id; flag interrupted sends; finish interrupted settlements. Never resubmits. */
export async function resumeGenerations(deps: ResumeDeps): Promise<GenerationRecord[]> {
  const out: GenerationRecord[] = [];
  for (const listed of deps.store.all()) {
    const lock = deps.store.lockPath(listed.key);
    const token = tryJobLock(deps.store, listed.key);
    if (!token) continue; // a live process is advancing it
    try {
      const record = deps.store.read(listed.key)!;
      if (record.state === 'dispatching') { out.push(move(deps, record, 'submit_unknown', 'interrupted mid-dispatch')); continue; }
      if (record.state === 'accepted' || record.state === 'rejected') {
        settleOnce(deps, record, record.billedUsd, record.state);
        out.push(move(deps, record, 'settled', 'settlement finished after an interruption'));
        continue;
      }
      if (!['dispatched', 'polled', 'downloaded', 'verified'].includes(record.state)) continue;
      const adapter = deps.adapters[record.request.provider];
      if (!adapter) throw new Error(`No adapter for ${record.request.provider} to resume ${record.key}.`);
      out.push(await advance({ ...deps, adapter, commercialRights: deps.rightsFor(record) }, record));
    } finally { unlock(lock, token); }
  }
  return out;
}

/** Give back the reservation of a job that was never sent (`estimated` or `reserved`). */
export function abandonUndispatched(deps: Pick<GenerationDeps, 'store' | 'ledger' | 'checkpoint'>, key: string, reason: string): GenerationRecord {
  if (!reason?.trim()) throw new Error('Abandoning a job needs a reason.');
  return withJobLockSync(deps.store, key, () => {
    const record = deps.store.read(key);
    if (!record || !['estimated', 'reserved'].includes(record.state)) throw new Error(`Generation ${key} is not undispatched (state ${record?.state ?? 'missing'}).`);
    const open = record.reservationId ? deps.ledger.openReservations().find((r) => r.id === record.reservationId) : deps.ledger.openReservationFor(key);
    if (open) deps.ledger.release(open.id, `abandoned before dispatch: ${reason}`);
    return move(deps, record, 'released', reason);
  });
}

/** Explicit operator resolution of a `submit_unknown` job, with the evidence they used. */
export function reconcileSubmitUnknown(
  deps: Pick<GenerationDeps, 'store' | 'ledger' | 'checkpoint'>,
  key: string,
  resolution: { found: { operationId: string }; evidence: string } | { notSubmitted: true; evidence: string } | { lostButBilled: { usd: number }; evidence: string },
): GenerationRecord {
  if (!resolution.evidence?.trim()) throw new Error('Reconciliation needs operator evidence.');
  return withJobLockSync(deps.store, key, () => {
    const record = deps.store.read(key);
    if (!record || record.state !== 'submit_unknown') throw new Error(`Generation ${key} is not awaiting reconciliation.`);
    if ('found' in resolution) {
      record.operationId = resolution.found.operationId;
      return move(deps, record, 'dispatched', `operator reconciled: ${resolution.evidence}`);
    }
    if ('notSubmitted' in resolution) {
      deps.ledger.release(record.reservationId!, `operator confirmed not submitted: ${resolution.evidence}`);
      return move(deps, record, 'released', resolution.evidence);
    }
    const s = deps.ledger.settle(record.reservationId!, resolution.lostButBilled.usd, 'provider', { outcome: 'billed_output_lost' });
    record.settlement = { actualUsd: resolution.lostButBilled.usd, estimateUsd: s.estimateUsd, source: 'provider' };
    return move(deps, record, 'settled', resolution.evidence);
  });
}

/**
 * For media whose bill is known at delivery (synchronous providers): run the lifecycle, settle the
 * money, and return a usable record, or throw saying exactly where it stopped and what it cost.
 */
export async function generateAndSettle(deps: GenerationDeps, request: GenerationRequest, estimateUsd: number): Promise<GenerationRecord & { media: VerifiedMedia; settlement: NonNullable<GenerationRecord['settlement']> }> {
  let record = await generate(deps, request, estimateUsd);
  if (record.state === 'released') throw new Error(`${request.provider}: not billed, reservation released: ${record.error ?? 'no detail'}`);
  if (record.state === 'provenanced') record = settleGeneration(deps, record.key);
  const usable = ['provenanced', 'accepted', 'settled'].includes(record.state) && record.review?.verdict !== 'rejected';
  if (!usable || !record.media || !record.settlement) {
    throw new Error(`${request.provider}: generation ${record.key} stopped at ${record.state}${record.error ? ` (${record.error})` : ''}; settled $${record.settlement?.actualUsd ?? 0}.`);
  }
  return record as GenerationRecord & { media: VerifiedMedia; settlement: NonNullable<GenerationRecord['settlement']> };
}
