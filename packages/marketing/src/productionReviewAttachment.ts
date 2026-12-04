/** Attach post-render critique as an immutable derivative; never edit the raw run. */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { CREATIVE_REVIEW_STAGES, productionMediaDigest, requireProductionReview, type ProductionReview } from '@halyard/core/productionReview';
import { publicationDigest } from '@halyard/core/publicationApproval';
import { REPO_ROOT } from './runContext.js';
import type { StudioRecord } from './studio.js';

const sha = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
export function attachProductionReview(options: { runDir: string; manifest: string; outDir: string; platform: string }) {
  const sourceDir = path.resolve(options.runDir), out = path.resolve(options.outDir);
  const relative = path.relative(sourceDir,out);
  if (!relative || (!relative.startsWith(`..${path.sep}`) && relative !== '..' && !path.isAbsolute(relative))) throw new Error('Choose a new derivative directory outside the original run.');
  if (existsSync(out)) throw new Error('Preserve existing review derivatives; choose a new output directory.');
  const originalFile = path.join(sourceDir,'record.json'), originalBytes = readFileSync(originalFile);
  const original = JSON.parse(originalBytes.toString('utf8')) as StudioRecord;
  const renderReceiptBytes = readFileSync(path.join(sourceDir,'render-receipt.json'));
  const renderReceipt = JSON.parse(renderReceiptBytes.toString('utf8')) as { files?: Array<{file:string;sha256:string}> };
  if (!Array.isArray(renderReceipt.files)) throw new Error('Original render receipt with output hashes is required.');
  const post = original.posts?.[options.platform];
  if (!post?.media?.length) throw new Error('Choose an existing rendered platform placement with media.');
  const manifestBytes = readFileSync(options.manifest);
  const packet = JSON.parse(manifestBytes.toString('utf8')) as { review: ProductionReview };
  const review = requireProductionReview(packet.review,'rendered_scene');
  const previous = requireProductionReview(original.disclosures?.productionReview,'rendered_scene');
  for (const stage of CREATIVE_REVIEW_STAGES.slice(0,3)) {
    if (previous.artifacts[stage] !== review.artifacts[stage] || publicationDigest(previous.reviews.find(r => r.stage === stage)) !== publicationDigest(review.reviews.find(r => r.stage === stage))) throw new Error('Earlier critiques changed; preserve them and re-export the revised production.');
  }
  const media = post.media.map(file => {
    const absolute = path.resolve(REPO_ROOT,file), bytes = readFileSync(absolute);
    const hash=sha(bytes);
    if (!renderReceipt.files!.some(f => path.resolve(REPO_ROOT,f.file) === absolute && f.sha256 === hash)) throw new Error('Original rendered media bytes changed or lack a render receipt.');
    return { file: absolute, sha256: hash, bytes: bytes.length };
  });
  if (review.artifacts.final_media !== productionMediaDigest(media)) throw new Error('Final critique does not match the exact ordered platform media bytes.');
  if (review.reviews.filter(r => r.stage === 'final_media').length !== 1) throw new Error('Attach an explicit final-media critique, including a HOLD when listening remains outstanding.');
  let finalAccepted = false, blockingReason: string | null = null;
  try { requireProductionReview(review,'final_media',{media,moving:post.kind === 'video'});finalAccepted=true; }
  catch (error) { blockingReason=(error as Error).message; }
  const record: StudioRecord = {
    ...original,
    id: `${original.id}-review-${sha(originalBytes).slice(0,10)}-${publicationDigest(review).slice(0,10)}-${options.platform}`,
    made_at: new Date().toISOString(),
    posts: { [options.platform]: { ...post,media:media.map(m => m.file) } },
    cost_usd: 0,
    disclosures: { ...original.disclosures,productionReview:review,
      reviewParent: { file:originalFile,sha256:sha(originalBytes),manifestSha256:sha(manifestBytes),renderReceiptSha256:sha(renderReceiptBytes),priorCostUsd:original.cost_usd },
      finalCreativeAcceptance: finalAccepted ? 'independent_creative_review_only' : 'held',
      review: 'Owner publication approval is still required. This derivative reuses the original media bytes; no rendering or publication occurred.',
    },
  };
  mkdirSync(out,{recursive:true});
  const recordFile=path.join(out,'record.json'),receiptFile=path.join(out,'review-attachment.json');
  writeFileSync(path.join(out,'render-receipt.json'),renderReceiptBytes,{flag:'wx'});
  writeFileSync(recordFile,`${JSON.stringify(record,null,2)}\n`,{flag:'wx'});
  writeFileSync(receiptFile,`${JSON.stringify({schema:1,parentRecordSha256:sha(originalBytes),manifestSha256:sha(manifestBytes),media,finalAccepted,blockingReason,ownerPublicationApproval:false},null,2)}\n`,{flag:'wx'});
  return {record,recordFile,receiptFile,finalAccepted,blockingReason};
}
