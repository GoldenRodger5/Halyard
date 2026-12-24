/**
 * The one exclusive-lock primitive shared by the spend ledger and the generation jobs.
 *
 * A lock is a file created with O_EXCL holding `<pid>:<uuid>`. It is broken only when
 * its holder process is gone (or, if no pid can be read, when it is older than
 * `staleMs`): a live but slow holder keeps its lock however old it is. Breaking moves
 * the file aside atomically and puts it back if what was moved is not the lock judged
 * stale, so two breakers can never both win.
 */
import { randomUUID } from 'node:crypto';
import { closeSync, linkSync, mkdirSync, openSync, readFileSync, renameSync, statSync, unlinkSync, writeSync } from 'node:fs';
import path from 'node:path';

export function processAlive(pid: number): boolean {
  try { process.kill(pid, 0); return true; } catch (e) { return (e as NodeJS.ErrnoException).code === 'EPERM'; }
}

/** Take the lock if it is free; returns the token to unlock with, or null if it is held. */
export function tryLock(lock: string): string | null {
  mkdirSync(path.dirname(lock), { recursive: true });
  const token = `${process.pid}:${randomUUID()}`;
  try {
    const fd = openSync(lock, 'wx');
    writeSync(fd, token);
    closeSync(fd);
    return token;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'EEXIST') throw e;
    return null;
  }
}

/** Remove the lock only if it is still ours. */
export function unlock(lock: string, token: string): void {
  try { if (readFileSync(lock, 'utf8') === token) unlinkSync(lock); } catch { /* already broken as stale */ }
}

/** Break the lock if (and only if) its holder is dead. */
export function breakStaleLock(lock: string, staleMs: number): void {
  let held: string;
  let age: number;
  try { held = readFileSync(lock, 'utf8'); age = Date.now() - statSync(lock).mtimeMs; } catch { return; }
  const pid = Number(held.split(':')[0]);
  const dead = Number.isInteger(pid) && pid > 0 ? !processAlive(pid) : age > staleMs;
  if (!dead) return;
  const tomb = `${lock}.stale-${process.pid}-${randomUUID()}`;
  try { renameSync(lock, tomb); } catch { return; }
  try {
    if (readFileSync(tomb, 'utf8') !== held) {
      try { linkSync(tomb, lock); } catch { /* someone already holds a fresh lock */ }
    }
  } finally { try { unlinkSync(tomb); } catch { /* ignore */ } }
}

/** Wait (asynchronously) for the lock; throws after `timeoutMs`. */
export async function acquireLock(lock: string, opts: { timeoutMs: number; staleMs?: number; pollMs?: number }): Promise<string> {
  const deadline = Date.now() + opts.timeoutMs;
  for (;;) {
    const token = tryLock(lock);
    if (token) return token;
    breakStaleLock(lock, opts.staleMs ?? 30_000);
    if (Date.now() > deadline) throw new LockBusyError(lock, opts.timeoutMs);
    await new Promise((r) => setTimeout(r, opts.pollMs ?? 100));
  }
}

export class LockBusyError extends Error {
  constructor(lock: string, ms: number) { super(`Lock ${lock} is held by a live process; gave up after ${ms} ms.`); this.name = 'LockBusyError'; }
}
