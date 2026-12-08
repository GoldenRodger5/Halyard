import { Action, Label, Sheet } from '@halyard/ui/studio';
import { reconcileUnknownOutcome } from '@/app/(studio)/gallery/reconcileActions';

/**
 * Shown only while a publication is flagged `needs_reconciliation`. Look at the platform first;
 * these three buttons record what you saw. Nothing here posts, retries or releases the claim.
 */
export function ReconcileUnknownOutcome({ publicationId, platform, reason, outcome }: { publicationId: string; platform: string; reason: string | null; outcome?: string | null }) {
  if (outcome === 'delete_unknown') {
    return (
      <Sheet tone="lit">
        <Label>Delete outcome unknown</Label>
        <p className="text-sm">
          A delete request to {platform} got no usable answer, so the post may or may not be gone. It is never retried automatically. Open the
          account on {platform} and look, then record what you saw.
        </p>
        {reason ? <p className="text-xs text-quiet">{reason}</p> : null}
        <form className="mt-3 grid gap-2">
          <input type="hidden" name="publicationId" value={publicationId} />
          <textarea name="note" rows={2} placeholder="What you checked and saw (required)" className="input" />
          <div className="flex gap-2">
            <Action type="submit" formAction={reconcileUnknownOutcome.bind(null, 'deleted')}>It is gone</Action>
            <Action type="submit" formAction={reconcileUnknownOutcome.bind(null, 'published')}>It is still live</Action>
            <Action type="submit" formAction={reconcileUnknownOutcome.bind(null, 'still_unknown')}>Still unknown</Action>
          </div>
        </form>
      </Sheet>
    );
  }
  return (
    <Sheet tone="lit">
      <Label>Outcome unknown</Label>
      <p className="text-sm">
        The {platform} provider gave no usable answer after the final submit, so the post may be live. Open the account on {platform} and look
        before choosing. Nothing is retried, and the claim stays either way.
      </p>
      {reason ? <p className="text-xs text-quiet">{reason}</p> : null}
      <form className="mt-3 grid gap-2">
        <input type="hidden" name="publicationId" value={publicationId} />
        <input name="permalink" placeholder="https link to the live post (for Published)" className="input" />
        <input name="platformPostId" placeholder="or the platform post id" className="input" />
        <input name="publishedAt" placeholder="when it went live, ISO time (needed to be measured)" className="input" />
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" name="accountConfirmed" /> I saw this post under this account</label>
        <textarea name="note" rows={2} placeholder="What you checked and saw (required for Not published and Still unknown)" className="input" />
        <div className="flex gap-2">
          <Action type="submit" formAction={reconcileUnknownOutcome.bind(null, 'published')}>Published</Action>
          <Action type="submit" formAction={reconcileUnknownOutcome.bind(null, 'not_published')}>Not published</Action>
          <Action type="submit" formAction={reconcileUnknownOutcome.bind(null, 'still_unknown')}>Still unknown</Action>
        </div>
        <p className="text-xs text-quiet">Not published does not post again. A retry needs a new item and a fresh exact-snapshot approval.</p>
      </form>
    </Sheet>
  );
}
