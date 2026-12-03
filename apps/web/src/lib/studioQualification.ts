import 'server-only';
import { createHash } from 'node:crypto';
import { stampUtm } from '@halyard/core';
import { chaptersForItem } from '../../../worker/src/chapters';
import { buildPublicationItem, publicationPublicCopy, type PublicationItemSource } from '@halyard/core/publicationPayload';
import { readStoredAssetBytes } from '@halyard/core/storedAssetBytes';
import { createStudioQualification, studioQualificationProblems, type StudioRightsProof, type StudioFactProof } from '@halyard/core/studioQualification';
import { studioCanonicalDigest, type StudioImportEvidence } from '@halyard/core/studioSourceReview';
import { verifyPublicationEvidence } from '@halyard/core/publicationEvidence';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { publicationAssets } from '@halyard/db/publicationAssets';
// Reuse the existing knowledge reader and copy gate; no duplicated claim engine.
import { CULINARY_SOURCE_EVIDENCE } from '../../../../packages/marketing/src/formats/culinarySources';
import { registeredCcByCredit } from '../../../../packages/marketing/src/canonicalRightsCredit';
import { produceCanonicalClaimProof, type ConfiguredClaimSource } from '../../../../packages/marketing/src/canonicalClaimProof';
import { requireOperator } from './auth';
import { pool } from './db';
const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const bytesConfig = () => ({ localDir: process.env.HALYARD_LOCAL_ASSET_DIR, supabaseUrl: process.env.SUPABASE_URL, serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY });
/** Requires actual stored bytes. A URL/string/QA flag is not evidence-document proof. */
export async function qualifyStudioSource(formData: FormData): Promise<void> {
  const operator = await requireOperator();
  if (!operator.id || !operator.email || operator.isDevBypass) throw new Error('A real authenticated owner is required for typed source qualification.');
  const client = await pool().connect();
  try {
    await client.query('begin');
    const { rows } = await client.query<Record<string, unknown>>('select * from content_items where id=$1 for update', [String(formData.get('id') ?? '')]);
    const original = rows[0]; const source = (original?.generation_meta as { studio_import?: StudioImportEvidence } | undefined)?.studio_import;
    if (!original || !source || !['draft','pending_approval','failed'].includes(String(original.status)) || formData.get('qualificationDigest') !== publicationDigest({ source, canonical: studioCanonicalDigest(original) })) throw new Error('Source/current copy changed or this item is not safely editable; reload the actual review.');
    const components = formData.getAll('canonicalAi').map(String);
    if (components.some(c=>!['copy','voiceover','imagery','motion','none'].includes(c))) throw new Error('Unknown canonical AI component.');
    const item: Record<string, unknown> & { body: string } = { ...original, body: String(formData.get('canonicalBody') ?? ''), ai_components: components, disclosure_text: String(formData.get('canonicalDisclosure') ?? ''), requires_ai_label: formData.get('canonicalAiLabel') === 'yes' };
    const problems = studioQualificationProblems(item, source);
    if (problems.length) throw new Error(problems.join(' '));
    const selection = await publicationAssets(client, (item.render_ids as string[]) ?? [], (item.attached_asset_ids as string[]) ?? []);
    const media = [];
    for (const a of selection.stored) {
      const bytes = await readStoredAssetBytes({ storagePath: a.storage_path, publicUrl: a.public_url }, bytesConfig());
      if (!bytes?.length || bytes.length > 100*1024*1024) throw new Error('Exact bounded output bytes are unavailable.');
      media.push({ id: a.id, sha256: sha(bytes), bytes: bytes.length });
    }
    const finalLink = typeof item.final_link_url==='string' ? item.final_link_url : typeof item.link_url==='string' ? stampUtm(item.link_url,{platform:String(item.platform),category:String(item.category),contentItemId:String(item.id)}) : null;
    const publicCopy = publicationPublicCopy(buildPublicationItem(item as unknown as PublicationItemSource,{finalLink,chapters:await chaptersForItem(client as unknown as Parameters<typeof chaptersForItem>[0],String(item.id),selection.assets.find(a=>a.kind==='video')?.durationSeconds??0)}));
    const rights: StudioRightsProof[] = [];
    const documents = new Map<string, {sha256:string;bytes:number;witness:ReturnType<typeof verifyPublicationEvidence>}>();
    const loadDocument = async (id: string) => {
      if (!/^[a-f0-9-]{36}$/i.test(id)) throw new Error('An existing canonical source-evidence UUID is required.');
      if (!documents.has(id)) {
        const doc = await client.query<{id:string;product_id:string;kind:string;source_url:string;body:string;meta:Record<string,unknown>;collector:string;content_hash:string}>('select id,product_id,kind,source_url,body,meta,collector,content_hash from product_evidence where id=$1 and product_id=$2 and superseded_by is null', [id,item.product_id]);
        const r=doc.rows[0];
        if (!r?.body || Buffer.byteLength(r.body)>100*1024) throw new Error('Canonical source evidence is unavailable, superseded or too large.');
        const witness=verifyPublicationEvidence(r.meta?.publication_witness,String(item.product_id),r.source_url,r.body,process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
        documents.set(id,{sha256:publicationDigest(r),bytes:Buffer.byteLength(r.body),witness});
      }
      return documents.get(id)!;
    };
    for (const asset of (source.snapshot.assets ?? []) as Array<{ sha256: string; licence?: string }>) {
      const id = String(formData.get(`rightsDocument:${asset.sha256}`) ?? '');
      if (!/^[a-f0-9-]{36}$/i.test(id)) throw new Error('Select actual canonical licence/ownership evidence for every component.');
      const doc = await loadDocument(id);
      const chosen = String(formData.get(`licence:${asset.sha256}`) ?? '') as StudioRightsProof['licence'];
      if (!doc.witness.subjects?.includes(asset.sha256)) throw new Error('The trusted licence/source witness does not cover this exact component hash.');
      if (!doc.witness.allowedLicences.includes(chosen) || !['commercial_licence','first_party_grant'].includes(doc.witness.kind)) throw new Error('Evidence source does not authorize this exact licence grant.');
      if (chosen==='first_party_owned' && (doc.witness.kind!=='first_party_grant' || !doc.witness.subjects?.includes(asset.sha256) || doc.witness.owner?.id!==operator.id)) throw new Error('Ownership needs a signed real-owner grant for this exact component.');
      const credit = registeredCcByCredit(asset.sha256);
      if (/^\s*CC.?BY/i.test(asset.licence??'') && !credit) throw new Error('This CC BY component has no registered creator/source/licence/modification manifest.');
      if (credit && (chosen!=='CC-BY-4.0' || doc.witness.binarySha256!==credit.evidenceSha256)) throw new Error('Use the actual registered CC BY paper as licence evidence; its licence cannot be replaced by an ownership checkbox.');
      rights.push({ ...(credit ? {credit:{...credit,evidenceSha256:doc.sha256}}:{}), subjectSha256: asset.sha256, licence: chosen, evidenceId: id, evidenceSha256: doc.sha256, evidenceBytes: doc.bytes,
        commercialSocial: (formData.get(`commercial:${asset.sha256}`)==='yes') as true, platforms: formData.get(`platformRights:${asset.sha256}`)==='yes' ? [String(item.platform)] : [], attribution: String(formData.get(`attribution:${asset.sha256}`)??''), expiresAt: String(formData.get(`rightsExpiry:${asset.sha256}`)??'') || null });
    }
    const facts: StudioFactProof[] = [];
    if (['original-character-comedy','original-culinary-investigation'].includes(String(source.snapshot.format))) {
      for (const reference of (source.snapshot.sources ?? []) as Array<{url:string}>) {
        const registered = CULINARY_SOURCE_EVIDENCE.find(s=>s.url===reference.url);
        if (!registered) throw new Error('This food reference has no registered primary-research/cooking-reference scope.');
        const id=String(formData.get(`factDocument:${publicationDigest(reference.url)}`)??'');
        const doc=await loadDocument(id);
        if (doc.witness.kind!==registered.scope || doc.witness.referenceId!==registered.id || doc.witness.sourceUrl!==registered.url) throw new Error('Primary factual source identity/scope differs from the registered beat reference.');
        facts.push({sourceId:registered.id,sourceUrl:registered.url,scope:registered.scope,evidenceId:id,evidenceSha256:doc.sha256,evidenceBytes:doc.bytes});
      }
    }
    let claims = null;
    if (!['original-character-comedy','original-culinary-investigation'].includes(String(source.snapshot.format))) {
      const configs = JSON.parse(process.env.HALYARD_PUBLICATION_KNOWLEDGE_SOURCES ?? '{}') as Record<string, ConfiguredClaimSource>;
      const configured = configs[String(item.product_id)];
      if (!configured) throw new Error('No trusted server-configured current canonical claim pack exists for this brand.');
      claims = produceCanonicalClaimProof(String(item.product_id), publicCopy, String(formData.get('canonicalClaimIds')??'').split(',').map(x=>x.trim()).filter(Boolean), configured, (process.env.HALYARD_PUBLICATION_SOURCE_ROOTS??'').split('\n').filter(Boolean));
    }
    const acceptance = Object.fromEntries(['fullPlayback','audio','factual','creative'].map(k=>[k,formData.get(`accept:${k}`)==='yes'])) as Parameters<typeof createStudioQualification>[0]['acceptance'];
    acceptance.noProductPromotion=formData.get('acceptNoProductPromotion')==='yes' ? true : undefined;
    const qualification = createStudioQualification({ media, publicCopy, rights, claims, facts, owner: { id: operator.id, email: operator.email }, acceptance }, item, source, process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
    await client.query('update content_items set body=$2,ai_components=$3,disclosure_text=$4,requires_ai_label=$5 where id=$1', [item.id,item.body,item.ai_components,item.disclosure_text,item.requires_ai_label]);
    await client.query("insert into audit_log(actor,action,entity_type,entity_id,detail) values('human','studio_source_qualified','content_item',$1,$2)", [item.id,{ qualification }]);
    await client.query('commit');
  } catch (error) { await client.query('rollback'); throw error; }
  finally { client.release(); }
}
