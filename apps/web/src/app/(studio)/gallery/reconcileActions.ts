'use server';

import { revalidatePath } from 'next/cache';
import { DELETE_RECONCILE_DECISIONS, RECONCILE_DECISIONS, reconcilePublication, type ReconcileEvidence, type ReconcileInput } from '@halyard/core/publicationControl';
import { webOperatorAuthority } from '@halyard/core/operatorAuthority';
import { pool } from '@/lib/db';
import { requireOperator } from '@/lib/auth';

const text = (formData: FormData, name: string): string | undefined => {
  const value = String(formData.get(name) ?? '').trim();
  return value || undefined;
};

/**
 * Operator-only: settle a publication whose outcome is unknown (`needs_reconciliation`).
 *
 * Records exactly one of published, not_published or still_unknown (or, for an unknown DELETE,
 * deleted, published or still_unknown). It never releases the claim, never re-publishes, and never
 * calls a provider. A verified `published` schedules the measurement windows. The authority is built
 * from the existing operator sign-in (`requireOperator`): a development bypass or a session with no
 * named email is refused, like the exact-approval action.
 */
export async function reconcileUnknownOutcome(boundDecision: string, formData: FormData): Promise<void> {
  const operator = await requireOperator();
  if (!operator.email || operator.isDevBypass) throw new Error('An authenticated operator identity is required to record a reconciliation.');
  const authority = webOperatorAuthority(operator);
  const publicationId = String(formData.get('publicationId') ?? '');
  // The decision is BOUND to each button (gallery/actions.ts §573: a submitter's name/value can arrive empty).
  const decision = boundDecision as ReconcileInput['decision'];
  if (![...RECONCILE_DECISIONS, ...DELETE_RECONCILE_DECISIONS].includes(decision as never)) throw new Error('Choose published, not published, deleted or still unknown.');
  const evidence: ReconcileEvidence = {
    permalink: text(formData, 'permalink'),
    platformPostId: text(formData, 'platformPostId'),
    note: text(formData, 'note'),
    publishedAt: text(formData, 'publishedAt'),
    accountConfirmed: formData.get('accountConfirmed') === 'on' ? true : undefined,
  };
  const result = await reconcilePublication(pool(), { publicationId, decision, authority, evidence });
  revalidatePath('/gallery');
  revalidatePath(`/gallery/${result.contentItemId}`);
}
