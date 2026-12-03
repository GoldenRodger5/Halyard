import { StudioQualificationForm } from './StudioQualificationForm';
import { getStudioSourceReview } from '@/lib/studioSourceReview';
import { reconcileStudioSource } from '@/app/(studio)/gallery/actions';

/** Reuses the shared piece page; this records evidence, never publish approval. */
export async function ImportedSourceReview({ id }: { id: string }) {
  const review = await getStudioSourceReview(id);
  if (!review) return null;
  return <section className="rounded-xl border border-line p-4">
    <h3 className="font-semibold">Imported source review</h3>
    <p className="mt-2 text-sm">Every original hold stays visible. Resolve rights, current claims, disclosures, audio and creative acceptance against actual evidence. These are findings only. Submitted evidence has not been qualified; conditional and unresolved requirements still block publication. This does not approve, schedule or publish anything.</p>
    <p className="mt-2 break-all text-xs">Original record SHA256: {review.source.sha256}</p>
    <details className="my-3"><summary>Current canonical copy, claims and disclosures</summary><pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify({ body: review.item.body, claims: review.item.claims, aiComponents: review.item.ai_components, disclosure: review.item.disclosure_text, requiresAiLabel: review.item.requires_ai_label }, null, 2)}</pre></details>
    <form action={reconcileStudioSource} className="grid gap-4">
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="sourceReviewDigest" value={review.digest} />
      {review.requirements.map((r, i) => <div key={r.id}>
        <details><summary className="text-sm font-medium">{i + 1}. {r.section}</summary><pre className="my-2 whitespace-pre-wrap break-all text-xs">{JSON.stringify(r.evidence, null, 2)}</pre></details>
        <label className="my-2 grid gap-1 text-sm">Disposition<select name={`outcome:${r.id}`} className="rounded border border-line bg-transparent p-2"><option value="blocked">Blocked / unresolved</option><option value="evidence_submitted">Evidence submitted — not yet qualified</option></select></label>
        <label className="grid gap-1 text-sm">Source URL, pinned commit or artifact SHA256<input name={`source:${r.id}`} className="rounded border border-line bg-transparent p-2" /></label>
        <label className="mt-2 grid gap-1 text-sm">Findings for this requirement
          <textarea name={`resolution:${r.id}`} required minLength={20} rows={3} className="rounded border border-line bg-transparent p-2" placeholder="Specific source URL/commit/file hash, what was verified and how the original hold was resolved. A QA pass or a score does not clear rights or human listening." />
        </label>
      </div>)}
      <label className="flex gap-2 text-sm"><input type="checkbox" name="confirmSourceReview" value="yes" required />I personally reviewed every source requirement and the exact current canonical fields. Unresolved or conditional requirements must stay blocked. I understand this records findings, not clearance.</label>
      <button type="submit" className="rounded border border-line px-3 py-2 text-sm font-semibold">Record source findings only</button>
      <p className="text-xs">A real authenticated owner is required. Development bypass cannot sign reviews. Verified account readback, exact publication preview and separate owner approval still apply.</p>
    </form>
    <StudioQualificationForm review={review} />
  </section>;
}
