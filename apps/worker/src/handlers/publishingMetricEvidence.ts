/** Append-only source evidence in the existing ledger. Never erases a differently defined reading. */
import type { Db } from './publishingStore.js';
export interface PublishingMetricEvidence {
  source: 'provider' | 'public_page'; state: 'measured' | 'unavailable'; observedAt: string; collectedAt: string;
  providerPostId: string; metrics: Record<string, unknown>; reason: string | null;
}
export async function recordPublishingMetricEvidence(db: Db, placementId: string, evidence: PublishingMetricEvidence): Promise<void> {
  await db.query(`with inserted as (insert into publishing_events (placement_id,kind,detail)
    select $1,'metric_snapshot',$2::jsonb where not exists (
      select 1 from publishing_events where placement_id=$1 and kind='metric_snapshot'
        and detail->>'source'=$3 and detail->>'observedAt'=$4 and detail->>'state'=$5) returning placement_id)
    update publishing_placements set updated_at=now() where id in (select placement_id from inserted)`,
  [placementId, JSON.stringify(evidence), evidence.source, evidence.observedAt, evidence.state]);
}
