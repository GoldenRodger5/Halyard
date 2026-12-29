'use server';

import { query } from '@/lib/db';
import { requireReviewer } from '@/lib/reviewKey';
import type { Verdict } from './types';

const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;
const APPROVAL = { good: 'approved', change: 'needs_changes' } as const;

/** Marks posts good or to be changed. A post marked to be changed is not sent to the provider; one already scheduled there still goes out. */
export async function saveVerdict(ids: string[], verdict: Exclude<Verdict, ''>, note: string): Promise<{ saved: number }> {
  await requireReviewer();
  if (!Object.hasOwn(APPROVAL, verdict)) throw new Error('Unknown verdict.');
  const approvalNote = verdict === 'change' ? String(note).trim().slice(0, 2000) || null : null;
  return annotate(ids, { approval: APPROVAL[verdict], approvalNote });
}

export async function savePinned(id: string, pinned: boolean): Promise<{ saved: number }> {
  await requireReviewer();
  return annotate([id], { pinned: pinned === true });
}

async function annotate(ids: string[], change: Record<string, unknown>): Promise<{ saved: number }> {
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > 50 || !ids.every((id) => typeof id === 'string' && UUID.test(id))) throw new Error('Unknown post.');
  const [row] = await query<{ n: number }>('select publishing_annotate($1::jsonb) as n', [JSON.stringify(ids.map((id) => ({ id, ...change })))]);
  if (row!.n !== ids.length) throw new Error('Some of these posts are no longer in the ledger. Reload the page.');
  return { saved: row!.n };
}
