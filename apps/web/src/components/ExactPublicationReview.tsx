import {one} from '@/lib/db';
import {publicationDigest,type PublicationSnapshot} from '@halyard/core/publicationApproval';
import {prepareExactPublication} from '@/app/(studio)/gallery/actions';
import {publicationAssets} from '@halyard/db/publicationAssets';
import {pool} from '@/lib/db';
import {requirePublicationDelivery} from '@halyard/core/publicationPayload';
export async function ExactPublicationConsent({id}:{id:string}){
  const row=await one<{snapshot:PublicationSnapshot|null}>("select generation_meta->'publication_review_request' as snapshot from content_items where id=$1",[id]);
  if(!row?.snapshot)return <p>Prepare and inspect the exact snapshot before approval.</p>;
  return <><input type="hidden" name="publicationSnapshotSha256" value={publicationDigest(row.snapshot)}/><label className="block py-3"><input type="checkbox" required name="confirmExactPublication" value="yes"/> I reviewed and approve the displayed exact media, copy, brand, account, time and disclosures.</label></>;
}
export async function ExactPublicationReview({id}:{id:string}){
  const current=await one<{format:string;render_ids:string[];attached_asset_ids:string[]}>('select format,render_ids,attached_asset_ids from content_items where id=$1',[id]);
  let deliveryHold='';if(current){try{const selection=await publicationAssets(pool(),current.render_ids??[],current.attached_asset_ids??[]);requirePublicationDelivery(current.format,selection.assets);}catch(error){deliveryHold=(error as Error).message;}}
  const row=await one<{snapshot:PublicationSnapshot|null}>("select generation_meta->'publication_review_request' as snapshot from content_items where id=$1",[id]);
  const s=row?.snapshot;
  return <section className="rounded-xl border p-4 space-y-3"><h2 className="font-semibold">Exact publication review</h2><p>Prepare a read-only account verification and current media snapshot. Missing rights, claims, listening or account evidence blocks preparation. This does not publish.</p>{deliveryHold&&<p role="status">{deliveryHold} Keep private previews private; configure approved delivery only after rights and owner review.</p>}<form action={prepareExactPublication}><input type="hidden" name="id" value={id}/><button type="submit" disabled={!!deliveryHold} className="underline">Prepare verified publication snapshot</button></form>{s&&<><p>{s.brand} · {s.platform} · @{s.identity.handle} · {s.scheduledAt||'Exact publication time missing'}</p><p>Provider scope: {s.identity.scopeKind??'unspecified'} {s.identity.workspaceId}; account {s.identity.providerAccountId}. This provider readback does not establish native account ownership.</p><details><summary>Exact copy, ordered media hashes, target and disclosures</summary><pre className="whitespace-pre-wrap break-all text-xs">{JSON.stringify(s,null,2)}</pre></details><p className="text-xs break-all">Snapshot SHA256: {publicationDigest(s)}</p><p>Use the explicit confirmation below only after reviewing this exact snapshot. Any media, evidence, target or copy change requires another review.</p></>}</section>;
}
