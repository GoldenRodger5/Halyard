/** Existing knowledge/copy gates, reused by the shared server review producer. */
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { realpathSync } from 'node:fs';
import path from 'node:path';
import { claimById, isQuotable, loadKnowledgePack, productPostsPaused, type KnowledgePack } from './knowledge.js';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { publicationCopyLines, type PublicationPublicCopy } from '@halyard/core/publicationPayload';
import { runCopyGate } from './copyGate.js';
export type ClaimEvidenceScope = 'current_hosted' | 'native_installed' | 'recorded_example';
export interface CanonicalClaimProof { scope: ClaimEvidenceScope; productId: string; knowledgeCommit: string; claimsFileSha256: string; verifiedAt: string; claimIds: string[]; copySha256: string }
export interface ConfiguredClaimSource { repo: string; ref: string; path: string; scope: ClaimEvidenceScope }
const sha = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');
/** Public for deterministic tests; a live_receipt flag alone never proves scope. */
export function verifyCanonicalClaimFacts(pack: KnowledgePack, claimIds: string[], scope: ClaimEvidenceScope, now = Date.now()): void {
  if (productPostsPaused(pack)) throw new Error('Product posts are paused by the canonical knowledge pack.');
  const verifiedAt = Date.parse(String(pack.verifiedAgainst.verified_at ?? ''));
  if (!Number.isFinite(verifiedAt) || verifiedAt > now + 30_000 || now - verifiedAt > 7 * 86400_000) throw new Error('Canonical release evidence is missing or older than seven days.');
  if (!claimIds.length || new Set(claimIds).size !== claimIds.length) throw new Error('Explicit unique canonical claim IDs are required.');
  for (const id of claimIds) {
    const claim = claimById(pack, id) as (ReturnType<typeof claimById> & { evidence_scope?: ClaimEvidenceScope });
    if (!isQuotable(claim) || claim?.needs_review || !claim?.evidence?.length || claim.evidence_scope !== scope) throw new Error(`Claim ${id} is not qualified for the exact requested release/evidence scope.`);
  }
}
/** All paths come from trusted server configuration, never form fields. */
export function produceCanonicalClaimProof(productId: string, copy: PublicationPublicCopy, claimIds: string[], configured: ConfiguredClaimSource, allowedRoots: string[], now = Date.now()): CanonicalClaimProof {
  if (!/^[a-f0-9]{40}$/.test(configured.ref) || configured.path !== 'docs/marketing/knowledge' || !['current_hosted', 'native_installed', 'recorded_example'].includes(configured.scope)) throw new Error('An exact trusted canonical knowledge pin and evidence scope are required.');
  const repo = realpathSync(configured.repo);
  if (!allowedRoots.some(root => { const rel = path.relative(realpathSync(root), repo); return rel === '' || (!rel.startsWith('..') && !path.isAbsolute(rel)); })) throw new Error('Canonical source repository is outside the configured realpath roots.');
  const pack = loadKnowledgePack({ kind: 'git', repo, ref: configured.ref, path: configured.path });
  if (pack.commit !== configured.ref) throw new Error('Canonical knowledge pin did not resolve exactly.');
  if (pack.state.product_id !== productId) throw new Error('Canonical knowledge product identity is missing or differs.');
  verifyCanonicalClaimFacts(pack, claimIds, configured.scope, now);
  const checked = runCopyGate({ pack, lines: publicationCopyLines(copy).map(line=>({...line,claimIds})), proofText: '', factSources: [], productTerms: [productId] });
  if (!checked.passed) throw new Error(`Canonical copy gate blocked: ${checked.checks.filter(c => !c.passed).map(c => c.detail).join('; ')}`);
  const file = execFileSync('git', ['-C', repo, 'show', `${configured.ref}:${configured.path}/claims.yaml`]);
  return { productId, scope: configured.scope, knowledgeCommit: configured.ref, claimsFileSha256: sha(file), verifiedAt: String(pack.verifiedAgainst.verified_at), claimIds, copySha256: publicationDigest(copy) };
}
