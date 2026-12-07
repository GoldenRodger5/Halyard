import { publicationDigest } from '@halyard/core/publicationApproval';
import type { getStudioSourceReview } from '@/lib/studioSourceReview';
import { studioQualificationProblems } from '@halyard/core/studioQualification';
import { qualifyImportedStudioSource } from '@/app/(studio)/gallery/actions';
export function StudioQualificationForm({ review }: { review: NonNullable<Awaited<ReturnType<typeof getStudioSourceReview>>> }) {
  const assets = [...new Map(((review.source.snapshot.assets ?? []) as Array<{ id: string; sha256: string; licence?: string; provenance?: string }>).map(a=>[a.sha256,a])).values()];
  const problems = studioQualificationProblems(review.item,review.source);
  return <details className="mt-5 border-t border-line pt-4">
    <summary className="font-semibold">Qualify exact rights, claims, disclosures and human review</summary>
    <p className="my-3 text-sm">This separate step requires actual canonical evidence documents and explicit human acceptance. Conditional placements, restricted audio and failed technical checks stay blocked. It still grants no publication consent.</p>
    {problems.length ? <ul className="mb-4 list-disc pl-5 text-sm">{problems.map(p=><li key={p}>{p}</li>)}</ul> : null}
    <form action={qualifyImportedStudioSource} className="grid gap-4">
      <input type="hidden" name="id" value={String(review.item.id)} /><input type="hidden" name="qualificationDigest" value={review.digest} />
      <label className="grid gap-1 text-sm">Exact canonical caption<textarea name="canonicalBody" rows={6} required defaultValue={String(review.item.body??'')} className="rounded border border-line bg-transparent p-2" /></label>
      <fieldset><legend className="text-sm font-semibold">Canonical AI disclosures</legend>{(['copy','voiceover','imagery','motion','none'] as const).map(c=><label className="mr-3 inline-flex gap-1 text-sm" key={c}><input name="canonicalAi" type="checkbox" value={c} defaultChecked={Array.isArray(review.item.ai_components) && review.item.ai_components.includes(c)} />{c}</label>)}
        <label className="my-2 flex gap-2 text-sm"><input name="canonicalAiLabel" type="checkbox" value="yes" defaultChecked={review.item.requires_ai_label===true} />Native AI label is required</label>
        <label className="grid gap-1 text-sm">Explicit disclosure text (keep recorded/scripted scope where applicable)<textarea name="canonicalDisclosure" rows={3} defaultValue={String(review.item.disclosure_text??'')} className="rounded border border-line bg-transparent p-2" /></label>
      </fieldset>
      <label className="grid gap-1 text-sm">Canonical claim IDs (comma separated)<input name="canonicalClaimIds" className="rounded border border-line bg-transparent p-2" /><span className="text-xs">The server reads the configured exact product-owned knowledge pin. Stale, unverified, wrong-scope or forbidden claims cannot qualify.</span></label>
      {assets.map(a=><details key={a.sha256} className="rounded border border-line p-3">
        <summary className="break-all text-sm">Commercial rights: {a.id.split('/').at(-1)}</summary>
        <p className="my-2 break-all text-xs">SHA256 {a.sha256}<br/>{a.licence}<br/>{a.provenance}</p>
        <label className="my-2 grid gap-1 text-sm">Existing canonical licence/provenance source-evidence UUID<input name={`rightsDocument:${a.sha256}`} required pattern="[a-fA-F0-9-]{36}" className="rounded border border-line bg-transparent p-2" /></label>
        <label className="my-2 grid gap-1 text-sm">Actual grant<select name={`licence:${a.sha256}`} required defaultValue="" className="rounded border border-line bg-transparent p-2"><option value="" disabled>Choose a verified grant</option>{['first_party_owned','CC-BY-4.0','CC0-1.0','MIT','Apache-2.0','SIL-OFL-1.1','Pexels','specific_commercial_grant'].map(l=><option key={l}>{l}</option>)}</select></label>
        <label className="my-2 grid gap-1 text-sm">Exact required attribution (also preserve it in the caption)<textarea name={`attribution:${a.sha256}`} rows={2} className="rounded border border-line bg-transparent p-2" /></label>
        <label className="my-2 grid gap-1 text-sm">Grant expiry, if any (UTC ISO timestamp)<input name={`rightsExpiry:${a.sha256}`} className="rounded border border-line bg-transparent p-2" /></label>
        <label className="my-2 flex gap-2 text-sm"><input name={`commercial:${a.sha256}`} type="checkbox" value="yes" required />I verified this exact component is licensed/owned for commercial social use.</label>
        <label className="flex gap-2 text-sm"><input name={`platformRights:${a.sha256}`} type="checkbox" value="yes" required />The grant covers {String(review.item.platform)} and its required disclosures.</label>
      </details>)}
      {['original-character-comedy','original-culinary-investigation'].includes(String(review.source.snapshot.format)) ? <fieldset className="grid gap-3"><legend className="text-sm font-semibold">Primary factual references (separate from product claims)</legend>{((review.source.snapshot.sources??[]) as Array<{name:string;url:string}>).map(s=><label key={s.url} className="grid gap-1 text-sm">{s.name}<a className="break-all underline" href={s.url}>{s.url}</a>Canonical primary-source evidence UUID<input name={`factDocument:${publicationDigest(s.url)}`} required pattern="[a-fA-F0-9-]{36}" className="rounded border border-line bg-transparent p-2" /></label>)}</fieldset>:null}
      <fieldset className="grid gap-2"><legend className="mb-2 text-sm font-semibold">Actual human acceptance of these exact movie bytes</legend>{(['fullPlayback','audio','factual','creative'] as const).map(k=><label className="flex gap-2 text-sm" key={k}><input name={`accept:${k}`} type="checkbox" value="yes" required />{({fullPlayback:'I watched the full film at normal speed.',audio:'I listened to the complete narration and sound.',factual:'I checked claims, sources and the stated evidence limitations.',creative:'I accept the actual hook, pacing, acting and payoff; this is not a numerical score.'})[k]}</label>)}</fieldset>
      {['original-character-comedy','original-culinary-investigation'].includes(String(review.source.snapshot.format)) ? <label className="flex gap-2 text-sm"><input name="acceptNoProductPromotion" type="checkbox" value="yes" required />I verified the complete original movie has no product promotion, logo or CTA; its script, visible copy and original posts match this educational scope.</label>:null}
      <button className="rounded border border-line px-3 py-2 font-semibold" type="submit">Record typed source qualification only</button>
    </form>
  </details>;
}
