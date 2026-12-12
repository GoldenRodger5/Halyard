/** Typed owner qualification is distinct from findings and exact publication consent. */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { publicationDigest, type PublicationSnapshot } from './publicationApproval.js';
import { studioCanonicalDigest, type StudioImportEvidence } from './studioSourceReview.js';
import { publicationCopyLines, type PublicationPublicCopy } from './publicationPayload.js';
import { disclosureSatisfied, type AiComponent } from './qc/index.js';
import { verifyPublicationEvidence } from './publicationEvidence.js';
import { requireProductionReview } from './creative/productionReview.js';
import { legacyEvidenceOf, legacyHybridMediaProblems } from './production/reviewReceipt.js';
export interface StudioRightsProof {
  subjectSha256: string;
  licence: 'first_party_owned' | 'CC-BY-4.0' | 'CC0-1.0' | 'MIT' | 'Apache-2.0' | 'SIL-OFL-1.1' | 'Pexels' | 'specific_commercial_grant';
  evidenceId: string; evidenceSha256: string; evidenceBytes: number;
  commercialSocial: true; platforms: string[]; attribution: string; expiresAt: string | null;
  credit?: { subjectSha256: string; manifestSha256: string; evidenceSha256: string; creatorParts: string[]; sourceUrl: string; licenceUrl: string; modificationParts: string[] };
}
export interface StudioClaimProof {
  productId: string; scope: 'current_hosted' | 'native_installed' | 'recorded_example';
  knowledgeCommit: string; claimsFileSha256: string; verifiedAt: string; claimIds: string[]; copySha256: string;
}
export interface StudioFactProof {
  sourceId: string; sourceUrl: string; scope: 'primary_research' | 'cooking_reference';
  evidenceId: string; evidenceSha256: string; evidenceBytes: number;
}
export interface StudioQualification {
  schema: 1; status: 'qualified'; contentItemId: string; importDigest: string; canonicalDigest: string;
  media: PublicationSnapshot['media']; publicCopy: PublicationPublicCopy; rights: StudioRightsProof[]; claims: StudioClaimProof | null; facts: StudioFactProof[];
  owner: { id: string; email: string }; qualifiedAt: string;
  acceptance: { fullPlayback: true; audio: true; factual: true; creative: true; noProductPromotion?: true };
  signature: string;
}
const hex = /^[a-f0-9]{64}$/;
function requireThat(ok: unknown, reason: string): asserts ok { if (!ok) throw new Error(`Studio qualification blocked: ${reason}`); }
function sign(value: unknown, key: string | undefined) {
  requireThat(key && Buffer.byteLength(key) >= 32, 'server signing key is missing');
  return createHmac('sha256', key).update(`studio-qualification-v1\n${publicationDigest(value)}`).digest('hex');
}
export function studioQualificationProblems(item: Record<string, unknown>, source: StudioImportEvidence): string[] {
  const problems: string[] = legacyHybridMediaProblems(source.media as Array<{ sha256?: unknown }>, legacyEvidenceOf(source.snapshot.disclosures));
  try {
    const disclosures = source.snapshot.disclosures as Record<string, unknown> | undefined;
    const posts = Object.values((source.snapshot.posts ?? {}) as Record<string, { kind?: string }>);
    const moving = posts.some(p => p.kind === 'video') || /comedy|investigation|film|short|video/i.test(String(source.snapshot.format));
    requireProductionReview(disclosures?.productionReview,'final_media',{ media: source.media as Array<{sha256:string;bytes:number}>,moving });
  } catch (error) { problems.push((error as Error).message); }
  if ((source.snapshot.assets as Array<{ licence?: string }> | undefined)?.some(a => /personal.?use|non.?commercial|no commercial|not licensed for (advertising|commercial)/i.test(a.licence ?? ''))) problems.push('An original component has restricted commercial rights; a checkbox cannot grant a licence.');
  const intake = source.snapshot.intake as Record<string, unknown> | undefined;
  if (intake && /conditional|claim.gated/i.test([intake.sourceTier, intake.sourceStatus].join(' '))) problems.push('Original placement is conditional/claim-gated. Preserve it and create a qualified replacement; a review checkbox cannot promote it.');
  const voice = String((source.snapshot.disclosures as Record<string, unknown> | undefined)?.voiceCommercialRights ?? '');
  if (/personal.{0,30}non.?commercial|system voices|samantha/i.test(voice)) problems.push('Original system-voice commercial rights are restricted; replace the audio in a new immutable record.');
  if ((source.snapshot.qa as { passed?: boolean } | undefined)?.passed !== true) problems.push('Original technical checks have unresolved failures; findings are not a technical acceptance override.');
  const posts = Object.values((source.snapshot.posts ?? {}) as Record<string, { ai_voice?: boolean }>);
  const components = Array.isArray(item.ai_components) ? item.ai_components as AiComponent[] : [];
  if (posts.some(post => post.ai_voice === true) && (!components.includes('voiceover') || components.includes('none') || item.requires_ai_label !== true || !String(item.disclosure_text ?? '').trim())) problems.push('Imported synthetic voice must map to canonical voiceover, explicit AI label and disclosure text.');
  const disclosure = disclosureSatisfied({ aiComponents: components, body: String(item.body ?? ''), disclosureText: typeof item.disclosure_text === 'string' ? item.disclosure_text : null });
  if (!disclosure.ok) problems.push(disclosure.reason ?? 'Canonical AI disclosure is incomplete.');
  return problems;
}
export function createStudioQualification(input: Omit<StudioQualification, 'schema' | 'status' | 'contentItemId' | 'importDigest' | 'canonicalDigest' | 'signature' | 'qualifiedAt'>, item: Record<string, unknown>, source: StudioImportEvidence, key: string | undefined, now = Date.now()): StudioQualification {
  const problems = studioQualificationProblems(item, source);
  requireThat(!problems.length, problems.join(' '));
  requireThat(input.owner?.id && input.owner.email && input.owner.email !== 'dev@localhost', 'real authenticated owner identity is required');
  requireThat(['fullPlayback', 'audio', 'factual', 'creative'].every(k => input.acceptance[k as keyof typeof input.acceptance] === true), 'separate human full-playback, listening, factual and creative acceptance are required');
  requireThat(Array.isArray(input.media) && input.media.length === source.media.length && input.media.every((m,i) => { const original = source.media[i] as { sha256?: string; bytes?: number }; return m.id && hex.test(m.sha256) && m.sha256 === original.sha256 && m.bytes === original.bytes; }), 'actual ordered output byte hashes differ from the immutable import');
  requireThat(Array.isArray(input.rights), 'typed rights proofs are missing');
  const assets = source.snapshot.assets as Array<{ sha256?: string }> | undefined;
  requireThat(assets?.length && assets.every(a => hex.test(String(a.sha256)) && input.rights.some(r => r.subjectSha256 === a.sha256)), 'every original source/output component needs typed commercial rights proof');
  for (const r of input.rights) {
    requireThat(hex.test(r.subjectSha256) && hex.test(r.evidenceSha256) && r.evidenceId && r.evidenceBytes > 0 && r.commercialSocial === true && r.platforms.includes(String(item.platform)), 'commercial scope, exact evidence-document bytes or platform rights are missing');
    requireThat(['first_party_owned','CC-BY-4.0','CC0-1.0','MIT','Apache-2.0','SIL-OFL-1.1','Pexels','specific_commercial_grant'].includes(r.licence), 'licence is not a supported commercial grant');
    requireThat(!r.expiresAt || (Number.isFinite(Date.parse(r.expiresAt)) && Date.parse(r.expiresAt) > Math.max(now, Date.parse(String(item.scheduled_at ?? '')) || now)), 'rights expire before this exact publication time');
    if (r.licence === 'CC-BY-4.0') {
      const credit = r.credit;
      requireThat(credit && credit.subjectSha256===r.subjectSha256 && hex.test(credit.manifestSha256) && credit.evidenceSha256===r.evidenceSha256 && credit.creatorParts.length && credit.modificationParts.length && credit.licenceUrl==='https://creativecommons.org/licenses/by/4.0/', 'CC BY credit must come from a registered source manifest and its actual licence-bearing document');
      requireThat([...credit.creatorParts,credit.sourceUrl,credit.licenceUrl,...credit.modificationParts].every(part=>String(item.body??'').includes(part)), 'creator, source, licence and modification credit must remain in the canonical caption');
    }
  }
  requireThat(input.publicCopy && input.publicCopy.body===String(item.body??'') && input.publicCopy.title===(item.title??null) && input.publicCopy.altText===(item.alt_text??null) && input.publicCopy.disclosure===(item.disclosure_text??null) && publicationDigest(input.publicCopy.hashtags)===publicationDigest(item.hashtags??[]), 'qualification must cover every canonical caption/title/alt/hashtag/disclosure surface');
  const originalEducation = ['original-character-comedy','original-culinary-investigation'].includes(String(source.snapshot.format));
  if (originalEducation) {
    const disclosures=source.snapshot.disclosures as Record<string,unknown> | undefined;
    const editorial=disclosures?.editorial as {scope?:string;hasProductPromotion?:boolean;hasBrandMarks?:boolean;scriptManifestSha256?:string;script?:Array<{id:string;text:string}>;visibleCopy?:string[]} | undefined;
    const voice=disclosures?.voiceSource as {manifestSha256?:string;lines?:Array<{id:string;text:string}>} | undefined;
    const references=(source.snapshot.sources??[]) as Array<{url?:string}>;
    const factMap=(disclosures?.factMap??[]) as Array<{beat:string;kind?:string;sourceIds?:string[]}>;
    requireThat(Array.isArray(source.snapshot.claims) && source.snapshot.claims.length===0,'original product-claim IDs cannot be discarded through an educational format exemption');
    requireThat(editorial?.scope==='original_education' && editorial.hasProductPromotion===false && editorial.hasBrandMarks===false && input.acceptance.noProductPromotion===true,'educational scope requires explicit original nonpromotional intent and separate real-owner visual acceptance');
    requireThat(editorial.script?.length && voice?.lines?.length && hex.test(editorial.scriptManifestSha256??'') && editorial.scriptManifestSha256===voice.manifestSha256 && publicationDigest(editorial.script)===publicationDigest(voice.lines.map(l=>({id:l.id,text:l.text}))), 'exact original script/narration manifest evidence is missing');
    requireThat(editorial.visibleCopy?.length && editorial.visibleCopy.every(t=>typeof t==='string' && t.trim()),'original visible copy inventory is missing');
    requireThat(factMap.length && factMap.some(beat=>(beat.sourceIds??[]).length>0) && editorial.script.every(line=>factMap.some(beat=>beat.beat===line.id)),'nonempty per-beat primary factual/fictional mapping is required');
    requireThat(references.length && Array.isArray(input.facts) && references.every(r=>input.facts.some(p=>p.sourceUrl===r.url && ['primary_research','cooking_reference'].includes(p.scope) && p.sourceId && p.evidenceId && hex.test(p.evidenceSha256) && p.evidenceBytes>0)),'primary research/cooking-reference documents are separate from product feature claims');
    requireThat(factMap.every(beat=>(beat.sourceIds??[]).length ? beat.sourceIds!.every(id=>input.facts.some(p=>p.sourceId===id)) : beat.kind==='original_fiction'),'every fact-bearing beat must retain its actual source-ID mapping');
    requireThat(input.claims===null,'original food education cannot be qualified using app-feature release claims');
    const normalize=(text:string)=>text.toLowerCase().replace(/[^a-z0-9]/g,'');
    const sourcePosts=Object.values((source.snapshot.posts??{}) as Record<string,Record<string,unknown>>).flatMap(p=>['text','title','altText','alt_text','hashtags','disclosure','first_reply_text','thread','pinned_comment'].map(k=>typeof p[k]==='string'?String(p[k]):Array.isArray(p[k])?JSON.stringify(p[k]):''));
    const publicText=[...publicationCopyLines(input.publicCopy).map(l=>l.text),...editorial.visibleCopy,...editorial.script.map(l=>l.text),...sourcePosts];
    requireThat(!publicText.some(text=>normalize(text).includes(normalize(String(item.product_id??'')))),'original posts, script, visible media or current public copy contain product promotion; use the product workflow');
  }
  requireThat(!originalEducation || !publicationCopyLines(input.publicCopy).some(line=>line.text.toLowerCase().includes(String(item.product_id??'').toLowerCase())), 'educational exemption cannot carry product promotion');
  if (!originalEducation) {
    const proof = input.claims;
    requireThat(proof && proof.productId === item.product_id && /^[a-f0-9]{40}$/.test(proof.knowledgeCommit) && hex.test(proof.claimsFileSha256) && proof.claimIds.length && proof.copySha256 === publicationDigest(input.publicCopy), 'pinned current canonical claim proof is required for this exact copy');
    requireThat(['current_hosted', 'native_installed', 'recorded_example'].includes(proof.scope), 'unknown canonical evidence scope');
    if (source.snapshot.format === 'short-product-introduction' || source.snapshot.intake) requireThat(proof.scope === 'recorded_example' && /recorded|scripted/i.test(String(item.disclosure_text ?? '')), 'recorded product evidence must remain explicitly disclosed and cannot become a live-release claim');
    const sourceClaims = (source.snapshot.claims ?? []) as unknown[];
    requireThat(sourceClaims.every(c => typeof c === 'string' && /^[a-z][a-z0-9_]*(?:[.][a-z0-9_]+)+$/i.test(c) && proof.claimIds.includes(c)), 'every original product claim needs an explicit current canonical mapping; opaque/conditional claim text cannot be silently dropped');
    const observed = Date.parse(proof.verifiedAt);
    requireThat(Number.isFinite(observed) && observed <= now + 30000 && now - observed <= 7 * 86400_000, 'canonical claim proof is stale');
  }
  const value = { schema: 1 as const, status: 'qualified' as const, contentItemId: String(item.id), importDigest: publicationDigest(source), canonicalDigest: studioCanonicalDigest(item), media: input.media, publicCopy: input.publicCopy, rights: input.rights, claims: input.claims, facts: input.facts, owner: input.owner, acceptance: input.acceptance, qualifiedAt: new Date(now).toISOString() };
  return { ...value, signature: sign(value, key) };
}
export function requireStudioQualification(input: unknown, item: Record<string, unknown>, source: StudioImportEvidence, key: string | undefined, current: {media: PublicationSnapshot['media'];publicCopy:PublicationPublicCopy}, now = Date.now()): StudioQualification {
  requireThat(input && typeof input === 'object', 'typed signed qualification is missing; findings or approved status are insufficient');
  const { signature, ...value } = input as StudioQualification;
  requireThat(value.schema === 1 && value.status === 'qualified' && Number.isFinite(Date.parse(value.qualifiedAt)) && Date.parse(value.qualifiedAt) <= now + 30_000, 'qualification state or timestamp is invalid');
  requireThat(hex.test(signature) && timingSafeEqual(Buffer.from(signature,'hex'),Buffer.from(sign(value,key),'hex')), 'qualification signature differs');
  requireThat(publicationDigest(value.media)===publicationDigest(current.media) && publicationDigest(value.publicCopy)===publicationDigest(current.publicCopy), 'fresh execution media bytes or complete public-copy surfaces differ from qualification');
  const checked = createStudioQualification(value, item, source, key, now);
  requireThat(value.contentItemId === item.id && value.importDigest === checked.importDigest && value.canonicalDigest === checked.canonicalDigest, 'source, canonical copy/disclosures or target changed after qualification');
  return input as StudioQualification;
}

/** Re-read canonical evidence at review/consumption time, never trust old IDs alone. */
export async function revalidateStudioQualification(input: unknown, item: Record<string, unknown>, source: StudioImportEvidence, key: string | undefined, current: {media: PublicationSnapshot['media'];publicCopy:PublicationPublicCopy}, readers: {
  evidence(id: string): Promise<{id:string;product_id:string;kind:string;source_url:string;body:string;meta:Record<string,unknown>;collector:string;content_hash:string;superseded_by?:string|null}|null>;
  claims(proof: StudioClaimProof): Promise<StudioClaimProof>;
}, now = Date.now()): Promise<StudioQualification> {
  const q=requireStudioQualification(input,item,source,key,current,now);
  for (const proof of [...q.rights,...q.facts]) {
    const row=await readers.evidence(proof.evidenceId);
    requireThat(row && row.product_id===item.product_id && !row.superseded_by && Buffer.byteLength(row.body)<=100*1024,'canonical evidence is missing, superseded or outside this brand');
    const {superseded_by:_superseded,...stable}=row;
    requireThat(publicationDigest(stable)===proof.evidenceSha256 && Buffer.byteLength(row.body)===proof.evidenceBytes,'canonical evidence bytes or metadata changed');
    const witness=verifyPublicationEvidence(row.meta.publication_witness,String(item.product_id),row.source_url,row.body,key,now);
    if ('subjectSha256' in proof) {
      requireThat(witness.subjects?.includes(proof.subjectSha256) && witness.allowedLicences.includes(proof.licence) && ['commercial_licence','first_party_grant'].includes(witness.kind),'licence witness does not cover this exact component');
      if(proof.licence==='first_party_owned') requireThat(witness.kind==='first_party_grant' && witness.owner?.id===q.owner.id,'first-party ownership actor changed');
    } else requireThat(witness.referenceId===proof.sourceId && witness.sourceUrl===proof.sourceUrl && witness.kind===proof.scope,'factual source identity or scope changed');
  }
  if(q.claims) requireThat(publicationDigest(await readers.claims(q.claims))===publicationDigest(q.claims),'current canonical claim pack, scope, pause state or complete copy changed');
  return q;
}
