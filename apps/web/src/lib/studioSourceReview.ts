import 'server-only';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { createStudioSourceReview, studioCanonicalDigest, studioReviewRequirements, type StudioImportEvidence } from '@halyard/core/studioSourceReview';
import { requireOperator } from './auth';
import { pool, one } from './db';

export async function getStudioSourceReview(id: string) {
  const row = await one<Record<string, unknown>>('select * from content_items where id=$1', [id]);
  const source = (row?.generation_meta as { studio_import?: StudioImportEvidence } | undefined)?.studio_import;
  if (!row || !source) return null;
  return { item: row, source, requirements: studioReviewRequirements(source), digest: publicationDigest({ source, canonical: studioCanonicalDigest(row) }) };
}
/** Existing human audit boundary only: no scheduling, approval or provider call. */
export async function recordStudioSourceReview(formData: FormData): Promise<void> {
  const operator = await requireOperator();
  if (!operator.email || operator.isDevBypass) throw new Error('Source reconciliation requires a real authenticated owner; development bypass cannot sign it.');
  const id = String(formData.get('id') ?? '');
  const client = await pool().connect();
  try {
    await client.query('begin');
    const { rows } = await client.query<Record<string, unknown>>('select * from content_items where id=$1 for update', [id]);
    const row = rows[0];
    const source = (row?.generation_meta as { studio_import?: StudioImportEvidence } | undefined)?.studio_import;
    if (!row || !source || formData.get('confirmSourceReview') !== 'yes' || formData.get('sourceReviewDigest') !== publicationDigest({ source, canonical: studioCanonicalDigest(row) })) throw new Error('Imported evidence or canonical fields changed; reload and review every source requirement.');
    const resolutions = studioReviewRequirements(source).map(r => ({ id: r.id, evidence: String(formData.get(`resolution:${r.id}`) ?? '').trim(), outcome: formData.get(`outcome:${r.id}`) === 'evidence_submitted' ? 'evidence_submitted' as const : 'blocked' as const, sourceReference: String(formData.get(`source:${r.id}`) ?? '').trim() }));
    const review = createStudioSourceReview(row, source, resolutions, operator.email, process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
    await client.query("insert into audit_log(actor,action,entity_type,entity_id,detail) values('human','studio_source_reviewed','content_item',$1,$2)", [id, { review }]);
    await client.query('commit');
  } catch (error) { await client.query('rollback'); throw error; }
  finally { client.release(); }
}
