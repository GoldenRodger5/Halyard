/**
 * The spend ledger: one JSON line per paid call, and a hard cap checked BEFORE
 * the call. A file, not a table — the lean lane has no database (ARCHITECTURE §5).
 *
 * The cap is total-to-date across every run that shares the ledger file, so a
 * POC's budget cannot be spent twice by running it twice.
 *
 * Two ways to spend:
 *  - legacy `assertCanSpend` then `record` (synchronous text calls);
 *  - `reserve` -> `settle` | `release` for paid generation that may run in
 *    parallel lanes. A reservation is taken under an exclusive lock file and
 *    counts against the cap until it is settled or released, so two processes
 *    can never both pass the check for the last dollars.
 *
 * Line kinds in the one JSONL file (old lines have no `kind` and are spend):
 *  - spend (legacy) and `settlement`: carry `usd` = the actual charge;
 *  - `reservation` and `release`: carry `usd: 0` so an older reader still sums.
 */
import { randomUUID } from 'node:crypto';
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { breakStaleLock, tryLock, unlock } from './fileLock.js';

export interface LedgerEntry {
  at: string;
  run: string;
  provider: string;
  model: string;
  purpose: string;
  /** e.g. `{ inputTokens, outputTokens }` or `{ characters }`. */
  units: Record<string, number>;
  usd: number;
  /** How `usd` was arrived at: the provider's own figure, or a price table (estimate). */
  basis: string;
}

export interface ReservationMeta {
  purpose: string;
  provider: string;
  model: string;
  /** Stable id of the operation this money is for (the generation idempotency key). */
  operationKey: string;
  run?: string;
}

export interface Reservation extends ReservationMeta {
  kind: 'reservation';
  id: string;
  at: string;
  run: string;
  estimateUsd: number;
  usd: 0;
}

export interface Settlement extends LedgerEntry {
  kind: 'settlement';
  reservationId: string;
  operationKey: string;
  estimateUsd: number;
  /** `provider`: the provider's billed figure; `estimate`: our price table, because none was returned. */
  source: 'provider' | 'estimate';
  outcome: string;
}

export interface Release {
  kind: 'release';
  reservationId: string;
  at: string;
  reason: string;
  usd: 0;
}

type LedgerLine = (LedgerEntry & { kind?: undefined }) | Settlement | Reservation | Release;

export class SpendCapError extends Error {
  constructor(spent: number, estimate: number, cap: number, reserved = 0) {
    super(`Spend cap: $${spent.toFixed(4)} spent${reserved ? ` + $${reserved.toFixed(4)} reserved` : ''} + $${estimate.toFixed(4)} estimated would exceed $${cap.toFixed(2)}. Nothing was called.`);
    this.name = 'SpendCapError';
  }
}

export interface LedgerOptions {
  /** A lock older than this whose holder is not alive is broken. */
  staleLockMs?: number;
  /** Give up waiting for the lock after this long. */
  lockTimeoutMs?: number;
  /** Test seam: hold the critical section open so a missing lock is observable. */
  criticalSectionDelayMs?: number;
}

const sleep = (ms: number) => Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, ms);

export class Ledger {
  private readonly options: Required<LedgerOptions>;
  constructor(
    public readonly file: string,
    public readonly capUsd: number,
    options: LedgerOptions = {},
  ) {
    this.options = { staleLockMs: 30_000, lockTimeoutMs: 15_000, criticalSectionDelayMs: 0, ...options };
  }

  private lines(): LedgerLine[] {
    if (!existsSync(this.file)) return [];
    return readFileSync(this.file, 'utf8')
      .split('\n')
      .filter((l) => l.trim())
      .map((l) => JSON.parse(l) as LedgerLine);
  }

  /** Money actually spent: legacy lines and settlements. Reservations and releases are not spend. */
  entries(): LedgerEntry[] {
    return this.lines().filter((l): l is LedgerEntry & { kind?: undefined } | Settlement => l.kind === undefined || l.kind === 'settlement');
  }

  spent(): number {
    return this.entries().reduce((sum, e) => sum + e.usd, 0);
  }

  /** Reservations neither settled nor released. */
  openReservations(): Reservation[] {
    const lines = this.lines();
    const closed = new Set(lines.flatMap((l) => (l.kind === 'settlement' || l.kind === 'release' ? [l.reservationId] : [])));
    return lines.filter((l): l is Reservation => l.kind === 'reservation' && !closed.has(l.id));
  }

  reserved(): number {
    return this.openReservations().reduce((sum, r) => sum + r.estimateUsd, 0);
  }

  /** What can still be reserved right now. */
  remaining(): number {
    return Math.max(0, this.capUsd - this.spent() - this.reserved());
  }

  /** Throws before a call that could break the cap. Estimate high: under-reporting is the dangerous error. */
  assertCanSpend(estimateUsd: number): void {
    const spent = this.spent();
    const reserved = this.reserved();
    if (spent + reserved + estimateUsd > this.capUsd) throw new SpendCapError(spent, estimateUsd, this.capUsd, reserved);
  }

  record(entry: Omit<LedgerEntry, 'at'>): LedgerEntry {
    const full: LedgerEntry = { at: new Date().toISOString(), ...entry };
    this.withLock(() => this.append(full));
    return full;
  }

  /** Atomically check the cap (counting open reservations) and hold `estimateUsd` against it. */
  reserve(estimateUsd: number, meta: ReservationMeta): Reservation {
    if (!Number.isFinite(estimateUsd) || estimateUsd < 0) throw new Error('A reservation needs a finite, non-negative estimate.');
    if (!meta.operationKey?.trim()) throw new Error('A reservation needs an operation key.');
    return this.withLock(() => {
      this.assertCanSpend(estimateUsd);
      if (this.options.criticalSectionDelayMs) sleep(this.options.criticalSectionDelayMs);
      const reservation: Reservation = { kind: 'reservation', id: randomUUID(), at: new Date().toISOString(), run: meta.run ?? 'studio', ...meta, estimateUsd, usd: 0 };
      this.append(reservation);
      return reservation;
    });
  }

  /** Record the actual charge for a reservation. Billed failures and rejected outputs settle; they are never released. */
  settle(reservationId: string, actualUsd: number, source: 'provider' | 'estimate', details: { outcome: string; units?: Record<string, number> }): Settlement {
    if (!Number.isFinite(actualUsd) || actualUsd < 0) throw new Error('A settlement needs a finite, non-negative amount.');
    return this.withLock(() => {
      const open = this.requireOpen(reservationId);
      const settlement: Settlement = {
        kind: 'settlement', reservationId, at: new Date().toISOString(), run: open.run, provider: open.provider, model: open.model,
        purpose: open.purpose, operationKey: open.operationKey, units: details.units ?? {}, usd: actualUsd, estimateUsd: open.estimateUsd,
        source, outcome: details.outcome, basis: source === 'provider' ? 'provider billed figure or returned usage at list price' : 'Halyard price table estimate',
      };
      this.append(settlement);
      return settlement;
    });
  }

  /** Return an unbilled reservation (nothing was sent, or the provider confirmed no charge). */
  release(reservationId: string, reason: string): Release {
    if (!reason?.trim()) throw new Error('A release needs a reason.');
    return this.withLock(() => {
      this.requireOpen(reservationId);
      const release: Release = { kind: 'release', reservationId, at: new Date().toISOString(), reason, usd: 0 };
      this.append(release);
      return release;
    });
  }

  /** The settlement already written for a reservation, if any (a crash may have hit between ledger and job file). */
  settlementFor(reservationId: string): Settlement | undefined {
    return this.lines().find((l): l is Settlement => l.kind === 'settlement' && l.reservationId === reservationId);
  }

  /** An open reservation already held for this operation (left by a crash before the job file recorded it). */
  openReservationFor(operationKey: string): Reservation | undefined {
    return this.openReservations().find((r) => r.operationKey === operationKey);
  }

  private requireOpen(reservationId: string): Reservation {
    const open = this.openReservations().find((r) => r.id === reservationId);
    if (!open) throw new Error(`Reservation ${reservationId} is not open (unknown, settled or released).`);
    return open;
  }

  private append(line: object): void {
    mkdirSync(path.dirname(this.file), { recursive: true });
    appendFileSync(this.file, `${JSON.stringify(line)}\n`);
  }

  /**
   * Exclusive O_EXCL lock file beside the ledger's REAL path: a ledger reached through a
   * symlink (every worktree's runs/ledger.jsonl points at one canonical file) must share
   * one lock with every other path to the same file, or two worktrees race.
   */
  private lockPath(): string {
    let real = this.file;
    try { real = realpathSync(this.file); } catch { /* not created yet: the path is the file */ }
    return `${real}.lock`;
  }

  private withLock<T>(fn: () => T): T {
    const lock = this.lockPath();
    mkdirSync(path.dirname(this.file), { recursive: true });
    const deadline = Date.now() + this.options.lockTimeoutMs;
    let token: string | null;
    while (!(token = tryLock(lock))) {
      breakStaleLock(lock, this.options.staleLockMs);
      if (Date.now() > deadline) throw new Error(`Ledger lock ${lock} is held; gave up after ${this.options.lockTimeoutMs} ms.`);
      sleep(5);
    }
    try {
      return fn();
    } finally {
      unlock(lock, token);
    }
  }
}

/** The provider certainly charged nothing (nothing sent, or an HTTP error with no output). */
export class NotBilledError extends Error {
  constructor(message: string) { super(message); this.name = 'NotBilledError'; }
}

export interface PaidCallResult<T> {
  value: T;
  /** The actual charge; omitted means the estimate stands. */
  actualUsd?: number;
  /** `provider`: billed figure or usage priced at list; `estimate`: no usage came back. */
  source?: 'provider' | 'estimate';
  units?: Record<string, number>;
  outcome?: string;
}

/**
 * Synchronous paid call (a text or vision completion) through the reservation lifecycle:
 * reserve the estimate -> call -> settle the actual (even above the estimate). A
 * `NotBilledError` releases; any other failure settles at the estimate, because a call
 * whose outcome is unknown may have been billed and under-reporting is the dangerous error.
 */
export async function paidCall<T>(ledger: Ledger, estimateUsd: number, meta: ReservationMeta, call: () => Promise<PaidCallResult<T>>): Promise<T> {
  const reservation = ledger.reserve(estimateUsd, meta);
  let result: PaidCallResult<T>;
  try {
    result = await call();
  } catch (e) {
    if (e instanceof NotBilledError) ledger.release(reservation.id, `not billed: ${e.message.slice(0, 200)}`);
    else ledger.settle(reservation.id, estimateUsd, 'estimate', { outcome: `failed_unknown_billing: ${(e as Error).message.slice(0, 120)}` });
    throw e;
  }
  ledger.settle(reservation.id, result.actualUsd ?? estimateUsd, result.actualUsd === undefined ? 'estimate' : (result.source ?? 'provider'), { outcome: result.outcome ?? 'completed', units: result.units });
  return result.value;
}
