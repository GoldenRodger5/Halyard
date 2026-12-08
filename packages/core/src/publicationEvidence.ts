/** Server-sealed provenance of observed source documents; never media approval. */
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { publicationDigest } from './publicationApproval.js';
export interface PublicationEvidenceWitness {
  schema: 1; productId: string; referenceId: string; sourceUrl: string;
  kind: 'primary_research' | 'cooking_reference' | 'commercial_licence' | 'first_party_grant';
  observation: 'https_get' | 'registered_copy' | 'owner_grant';
  bodySha256: string; binarySha256?: string; observedAt: string; allowedLicences: string[];
  subjects?: string[]; owner?: {id:string;email:string}; signature: string;
}
function signature(value: unknown, key: string | undefined) {
  if (!key || Buffer.byteLength(key)<32) throw new Error('Evidence producer signing key is unavailable.');
  return createHmac('sha256',key).update(`publication-evidence-v1\n${publicationDigest(value)}`).digest('hex');
}
export function sealPublicationEvidence(value: Omit<PublicationEvidenceWitness,'schema'|'signature'|'bodySha256'>, body: string, key: string | undefined): PublicationEvidenceWitness {
  if (!value.productId || !value.referenceId || !value.sourceUrl || !body.trim() || !Number.isFinite(Date.parse(value.observedAt))) throw new Error('Observed evidence identity/content is incomplete.');
  if (value.kind==='first_party_grant' && (value.observation!=='owner_grant' || !value.owner?.id || !value.owner.email || value.owner.email==='dev@localhost' || !value.subjects?.length)) throw new Error('First-party grants require a real authenticated owner and exact subject hashes.');
  const unsigned={...value,schema:1 as const,bodySha256:createHash('sha256').update(body).digest('hex')};
  return {...unsigned,signature:signature(unsigned,key)};
}
export function verifyPublicationEvidence(input: unknown, productId: string, sourceUrl: string, body: string, key: string | undefined, now=Date.now()): PublicationEvidenceWitness {
  if (!input || typeof input!=='object') throw new Error('Trusted source evidence has no producer witness.');
  const {signature:actual,...value}=input as PublicationEvidenceWitness;
  const expected=signature(value,key);
  if (typeof actual!=='string' || !/^[a-f0-9]{64}$/.test(actual) || !timingSafeEqual(Buffer.from(actual,'hex'),Buffer.from(expected,'hex')) || value.schema!==1 || value.productId!==productId || value.sourceUrl!==sourceUrl || value.bodySha256!==createHash('sha256').update(body).digest('hex') || !Number.isFinite(Date.parse(value.observedAt)) || Date.parse(value.observedAt)>now+30_000) throw new Error('Canonical evidence content, source, actor or producer seal changed.');
  return input as PublicationEvidenceWitness;
}
