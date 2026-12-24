import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { type CheckRun, type Finding, type LedgerEvent, type Review, STATES, oneOf } from './schema.js';

export const DEFAULT_LEDGER_PATH = '/Volumes/T9/Halyard-media/critique-ledger/ledger.jsonl';

export function ledgerPath(explicit?: string): string {
  return explicit ?? process.env.HALYARD_CRITIQUE_LEDGER ?? DEFAULT_LEDGER_PATH;
}

/** Append-only: the only write is one JSON line at the end of the file. */
export function appendEvents(file: string, events: LedgerEvent[]): void {
  if (!events.length) return;
  mkdirSync(path.dirname(file), { recursive: true });
  appendFileSync(file, events.map((e) => `${JSON.stringify(e)}\n`).join(''));
}

export function readEvents(file: string): LedgerEvent[] {
  if (!existsSync(file)) return [];
  const events: LedgerEvent[] = [];
  readFileSync(file, 'utf8').split('\n').forEach((line, i) => {
    if (!line.trim()) return;
    try {
      const e = JSON.parse(line) as LedgerEvent;
      if (e.type !== 'review' && e.type !== 'finding' && e.type !== 'state' && e.type !== 'check') throw new Error('unknown event type');
      events.push(e);
    } catch (err) {
      throw new Error(`ledger ${file} line ${i + 1} is not a valid event: ${err instanceof Error ? err.message : String(err)}`, { cause: err });
    }
  });
  return events;
}

export interface LedgerView {
  findings: Finding[];
  reviews: Review[];
  checks: CheckRun[];
}

/** The reducer: replay events in order; a state event changes the finding's current state, never its history. */
export function reduce(events: LedgerEvent[]): LedgerView {
  const byId = new Map<string, Finding>();
  const reviews: Review[] = [];
  const checks: CheckRun[] = [];
  for (const e of events) {
    if (e.type === 'review') reviews.push(e.review);
    else if (e.type === 'check') checks.push(e.run);
    else if (e.type === 'finding') {
      if (!byId.has(e.finding.id)) byId.set(e.finding.id, { ...e.finding });
    } else {
      const f = byId.get(e.findingId);
      if (!f) continue; // an event for a finding this file never held: ignored, not fatal
      const state = oneOf(STATES, e.state, 'state');
      f.state = state;
      if (state === 'open') {
        delete f.stateReason;
        delete f.resolvedAt;
      } else {
        if (e.reason !== undefined) f.stateReason = e.reason;
        f.resolvedAt = e.at;
      }
    }
  }
  return { findings: [...byId.values()], reviews, checks };
}

export function loadView(file: string): LedgerView {
  return reduce(readEvents(file));
}
