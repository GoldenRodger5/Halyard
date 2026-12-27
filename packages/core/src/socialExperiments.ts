/** A source-linked experiment is a proposal. It grants no scheduling or publishing authority. */
import { validInstant } from './scoring/observations.js';

export interface ResearchSource {
  id: string;
  kind: 'audience_question' | 'niche_reference' | 'product_truth' | 'supporting_fact';
  url: string;
  openedAt: string;
  publishedAt: string | null;
  finding: string;
  /** A creator's own outcome claim is never relabeled as independently measured. */
  evidence: 'observed' | 'self_reported' | 'unavailable';
}

export interface SocialExperiment {
  id: string;
  brand: string;
  hypothesis: string;
  audience: string;
  series: string;
  topic: string;
  format: 'carousel' | 'video' | 'image' | 'text';
  variant: string;
  productDestination: string;
  intendedFirstUsefulAction: { description: string; event: string | null; instrumentation: 'verified' | 'unverified' | 'unavailable' };
  research: ResearchSource[];
  researchMaxAgeDays: number;
  controls: Record<string, string>;
  observationWindowsHours: number[];
  /** Independent review does not substitute for the owner's review of final bytes. */
  review: {
    finalMediaSha256: string[];
    reviewedMediaSha256: string[];
    humanVisual: boolean;
    fullPlayback: boolean | null;
    listening: boolean | null;
    audioInspection?: { mediaSha256: string[]; sourceRef: string; hasAudio: boolean };
    ownerApproved: boolean;
  };
}

export function checkExperiment(experiment: SocialExperiment, now: string, expectedBrand: string, productOrigin: string): string[] {
  const problems: string[] = [];
  for (const key of ['id', 'brand', 'hypothesis', 'audience', 'series', 'topic', 'variant', 'productDestination'] as const) {
    if (typeof experiment[key] !== 'string' || !experiment[key].trim()) problems.push(`experiment.${key} is required`);
  }
  if (experiment.brand !== expectedBrand) problems.push('experiment brand does not match the owning kit');
  try {
    const destination = new URL(experiment.productDestination);
    if (destination.protocol !== 'https:' || destination.origin !== new URL(productOrigin).origin) problems.push('product destination is outside the owning product');
  } catch { problems.push('product destination must be a valid HTTPS URL'); }
  if (!experiment.intendedFirstUsefulAction?.description?.trim()) problems.push('intended first useful action is required');
  if (experiment.intendedFirstUsefulAction?.instrumentation === 'verified' && !experiment.intendedFirstUsefulAction.event) problems.push('verified activation instrumentation needs its actual event');
  if (!Number.isFinite(experiment.researchMaxAgeDays) || experiment.researchMaxAgeDays <= 0 || experiment.researchMaxAgeDays > 90) problems.push('research recency must be explicit, between 1 and 90 days');
  if (!validInstant(now)) problems.push('research review time must be explicit');
  const fresh = (source: ResearchSource) => validInstant(source.publishedAt) && Date.parse(source.publishedAt) <= Date.parse(now) && Date.parse(now) - Date.parse(source.publishedAt) <= experiment.researchMaxAgeDays * 86_400_000;
  for (const kind of ['audience_question', 'niche_reference'] as const) {
    if (!experiment.research?.some((s) => s.kind === kind && fresh(s) && s.evidence !== 'unavailable')) problems.push(`a recent source-linked ${kind} is required`);
  }
  const ids = new Set<string>();
  for (const source of experiment.research ?? []) {
    if (ids.has(source.id)) problems.push(`duplicate research source ${source.id}`);
    ids.add(source.id);
    try { if (new URL(source.url).protocol !== 'https:') problems.push(`source ${source.id} must use HTTPS`); } catch { problems.push(`source ${source.id} URL is invalid`); }
    if (!validInstant(source.openedAt) || Date.parse(source.openedAt) > Date.parse(now)) problems.push(`source ${source.id} has no valid opened-at evidence`);
    if (!source.finding.trim()) problems.push(`source ${source.id} needs the specific lesson, not just a link`);
  }
  if (!experiment.observationWindowsHours?.length || experiment.observationWindowsHours.some((w) => ![1, 6, 24, 72, 168].includes(w))) problems.push('use the existing declared metric windows');
  return problems;
}

export function experimentPublicationHolds(experiment: SocialExperiment, actualMediaSha256: readonly string[]): string[] {
  const holds: string[] = [];
  const same = (a: readonly string[], b: readonly string[]) => a.length === b.length && [...a].sort().every((hash, i) => hash === [...b].sort()[i]);
  if (!actualMediaSha256.length || actualMediaSha256.some((hash) => !/^[a-f0-9]{64}$/.test(hash))) holds.push('actual final media hashes required');
  if (!same(experiment.review.finalMediaSha256, actualMediaSha256)) holds.push('declared final media hashes do not match current bytes');
  if (!same(experiment.review.reviewedMediaSha256, actualMediaSha256)) holds.push('human review is missing or stale for current bytes');
  if (!experiment.review.humanVisual) holds.push('human visual review of final media required');
  if (experiment.format === 'video' && !experiment.review.fullPlayback) holds.push('full final-media playback required');
  const silent = experiment.review.audioInspection?.hasAudio === false && experiment.review.audioInspection.sourceRef.trim() && same(experiment.review.audioInspection.mediaSha256, actualMediaSha256);
  if (experiment.format === 'video' && !silent && !experiment.review.listening) holds.push('final audio listening required, or current-byte proof that the video is silent');
  if (!experiment.review.ownerApproved) holds.push('exact owner publication approval required');
  return holds;
}
