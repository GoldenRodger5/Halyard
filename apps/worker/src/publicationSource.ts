/** Shared review/execution consumer. No scheduler, provider writes or approval creation. */
import type { Pool } from 'pg';
import { needsGeneratedProductionReview, requireGeneratedProductionReview } from '../../../packages/core/src/generatedProductionReview.js';
import { publicationPublicCopy } from '@halyard/core/publicationPayload';
import { revalidateStudioQualification, type StudioQualification } from '@halyard/core/studioQualification';
import type { StudioImportEvidence } from '@halyard/core/studioSourceReview';
import type { PublicationSnapshot } from '@halyard/core/publicationApproval';
import type { PublishItem } from '@halyard/core';
import { produceCanonicalClaimProof, type ConfiguredClaimSource } from '../../../packages/marketing/src/canonicalClaimProof.js';
export async function assertStudioPublication(db: Pick<Pool,'query'>, item: Record<string,unknown>, snapshot: PublicationSnapshot): Promise<void> {
  const source=(item.generation_meta as {studio_import?:StudioImportEvidence}|undefined)?.studio_import;
  if(!source) {
    if (!needsGeneratedProductionReview(item,snapshot)) return;
    const {rows}=await db.query<{detail:{review?:unknown}}>("select detail from audit_log where actor='human' and action='generated_production_reviewed' and entity_type='content_item' and entity_id=$1 order by created_at desc,id desc limit 1",[item.id]);
    requireGeneratedProductionReview(rows[0]?.detail.review,item,snapshot,process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
    return;
  }
  const {rows}=await db.query<{detail:{qualification?:StudioQualification}}>("select detail from audit_log where actor='human' and action='studio_source_qualified' and entity_type='content_item' and entity_id=$1 order by created_at desc,id desc limit 1",[item.id]);
  const copy=publicationPublicCopy(snapshot.payload.item as PublishItem);
  await revalidateStudioQualification(rows[0]?.detail.qualification,item,source,process.env.HALYARD_PUBLICATION_APPROVAL_KEY,{media:snapshot.media,publicCopy:copy},{
    async evidence(id) {
      const result=await db.query("select id,product_id,kind,source_url,body,meta,collector,content_hash,superseded_by from product_evidence where id=$1 and product_id=$2",[id,item.product_id]);
      return result.rows[0]??null;
    },
    async claims(proof) {
      const configured=(JSON.parse(process.env.HALYARD_PUBLICATION_KNOWLEDGE_SOURCES??'{}') as Record<string,ConfiguredClaimSource>)[String(item.product_id)];
      if(!configured) throw new Error('Studio qualification blocked: current trusted canonical claim source is missing.');
      return produceCanonicalClaimProof(String(item.product_id),copy,proof.claimIds,configured,(process.env.HALYARD_PUBLICATION_SOURCE_ROOTS??'').split('\n').filter(Boolean));
    },
  });
}
