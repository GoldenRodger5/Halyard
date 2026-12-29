/** How long is left. A guess from what the last ones took, corrected by how fast this one is going. Safe in the browser. */
import { isFilm, lookOf } from './catalog';
import type { Version } from './contract';

export interface Took { kind: string; look: string | null; stop: string | null; redo: boolean; minutes: number }
const middle = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)]!;

/** Minutes from start to finish. `learned` says whether it rests on finished work or on the catalog's guess. */
export function expected(v: Pick<Version, 'request' | 'lookCard'>, past: Took[]): { minutes: number; learned: boolean } {
  const r = v.request, film = isFilm(r.draft.kind), redo = !!r.redo?.length;
  const alike = past.filter((p) => isFilm(p.kind) === film && p.stop === r.stop_after && p.redo === redo);
  const same = alike.filter((p) => p.look === r.draft.look);
  if (same.length >= 2) return { minutes: middle(same.map((p) => p.minutes)), learned: true };
  const known = r.look_card?.minutes ?? lookOf(r.draft.look)?.minutes;
  if (!known && alike.length >= 3) return { minutes: middle(alike.map((p) => p.minutes)), learned: true };
  const whole = film ? (known ?? 60) * Math.max(0.6, Math.sqrt((r.seconds ?? 15) / 15)) : 20;
  const part = r.stop_after === 'plan' ? 0.15 : r.stop_after === 'look' ? 0.4 : r.stop_after === 'rough' ? 0.5 : redo ? 0.5 : 1;
  return { minutes: Math.max(5, whole * part), learned: false };
}

/** Minutes left at `now`, or null when it has run past every guess and a number would be made up. */
export function minutesLeft(v: Pick<Version, 'status' | 'sentAt' | 'heardAt'>, whole: number, now: number): number | null {
  if (!v.sentAt) return null;
  const heard = Date.parse(v.heardAt ?? v.sentAt), since = Math.max(0, now - heard) / 60_000;
  if (v.status?.minutes_left !== undefined) { const left = v.status.minutes_left - since; return left > 0 ? left : null; }
  const done = Math.min(99, Math.max(1, v.status?.percent ?? 1)) / 100, gone = Math.max(0, heard - Date.parse(v.sentAt)) / 60_000;
  // Early on the plan counts, later the pace. Half of what the percentage leaves open is the least it can still need.
  const plan = Math.max(whole - gone, whole * (1 - done) * 0.5), pace = gone * (1 - done) / done, trust = done * Math.min(1, gone / whole);
  const left = plan * (1 - trust) + pace * trust - since;
  return left > 0 ? left : null;
}
export const sayMinutes = (m: number) => { const n = m < 10 ? Math.max(1, Math.ceil(m)) : Math.ceil(m / 5) * 5; return n < 60 ? `${n} minute${n === 1 ? '' : 's'}` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`; };
