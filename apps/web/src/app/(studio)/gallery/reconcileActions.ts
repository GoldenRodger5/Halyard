'use server';

import { revalidatePath } from 'next/cache';
import { RECONCILE_DECISIONS, reconcilePublication, type ReconcileDecision, type ReconcileEvidence } from '@halyard/core/publicationControl';
import { pool } from '@/lib/db';
import { requireOperator } from '@/lib/auth';

const text = (formData: FormData, name: string): string | undefined => {
  const value = String(formData.get(name) ?? '').trim();
  return value || undefined;
};

/**
 * Operator-only: settle a publication whose outcome is unknown (`needs_reconciliation`).
 *
 * Records exactly one of published, not_published or still_unknown. It never releases the
 * claim, never enqueues, and never calls a provider. The authenticated operator's email is the
 * actor; a development bypass has none and is refused, like the exact-approval action.
 */
export async function reconcileUnknownOutcome(boundDecision: string, formData: FormData): Promise<void> {
  const operator = await requireOperator();
  if (!operator.email || operator.isDevBypass) throw new Error('An authenticated operator identity is required to record a reconciliation.');
  const publicationId = String(formData.get('publicationId') ?? '');
  // The decision is BOUND to each button (gallery/actions.ts §573: a submitter's name/value can arrive empty).
  const decision = boundDecision as ReconcileDecision;
  if (!RECONCILE_DECISIONS.includes(decision)) throw new Error('Choose published, not published, or still unknown.');
  const evidence: ReconcileEvidence = {
    permalink: text(formData, 'permalink'),
    platformPostId: text(formData, 'platformPostId'),
    note: text(formData, 'note'),
    publishedAt: text(formData, 'publishedAt'),
  };
  const result = await reconcilePublication(pool(), { publicationId, decision, actor: operator.email, evidence });
  revalidatePath('/gallery');
  revalidatePath(`/gallery/${result.contentItemId}`);
}
