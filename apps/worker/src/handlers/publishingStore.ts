/** The ledger's rows, read and written. Every status change also appends to `publishing_events`. */
import type pg from 'pg';
import { publishing as P } from '@halyard/core';

export type Db = Pick<pg.PoolClient, 'query'>;

const COLUMN: Partial<Record<keyof P.Placement, string>> = {
  title: 'title', caption: 'caption', mediaUrls: 'media_urls', mediaFingerprint: 'media_fingerprint', assetVersion: 'asset_version', settings: 'settings',
  approval: 'approval', plannedAt: 'planned_at', scheduledAt: 'scheduled_at', publishedAt: 'published_at', providerScheduleId: 'provider_schedule_id',
  providerPostId: 'provider_post_id', pastPostIds: 'past_post_ids', publicUrl: 'public_url', status: 'status', failureCategory: 'failure_category',
  failureMessage: 'failure_message', retryCount: 'retry_count', resolution: 'resolution', resolutionPlacementId: 'resolution_placement_id',
  validation: 'validation', verification: 'verification', analytics: 'analytics', missingSince: 'missing_since',
};
const JSON_COLUMNS = new Set(['media_urls', 'settings']);
const at = (v: Date | string | null): string | null => (v === null ? null : new Date(v).toISOString());

export interface Control { mode: P.PublishingMode; timezone: string }
export async function loadControl(db: Db, lock = false): Promise<Control> {
  const { rows } = await db.query<Control>(`select mode, timezone from publishing_control where id${lock ? ' for update' : ''}`);
  return rows[0] ?? { mode: 'observe', timezone: 'America/New_York' };
}
export async function loadLimits(db: Db, provider: string): Promise<P.ProviderLimits> {
  const { rows } = await db.query<{ limits: Partial<P.ProviderLimits> }>('select limits from publishing_providers where id = $1', [provider]);
  const l = rows[0]?.limits;
  // No limits on file means none are known, and an unknown limit must not read as "unlimited".
  if (!l || typeof l.queuedPosts !== 'number' || !Array.isArray(l.rolling)) throw new Error(`publishing_providers has no usable limits for ${provider}`);
  return { queuedPosts: l.queuedPosts, rolling: l.rolling };
}
export async function loadAccounts(db: Db, provider: string): Promise<P.PublishingAccount[]> {
  const { rows } = await db.query(`select id, provider, provider_account_id, brand, platform, handle, active, expect_every_days, health, health_evidence from publishing_accounts where provider = $1`, [provider]);
  return rows.map((r) => ({ id: r.id, provider: r.provider, providerAccountId: r.provider_account_id, brand: r.brand, platform: r.platform, handle: r.handle, active: r.active, expectEveryDays: r.expect_every_days, health: r.health, healthEvidence: r.health_evidence }));
}

/** Everything still open, and forty days of what is finished: longer than any rule looks back. */
export async function loadPlacements(db: Db, provider: string): Promise<P.Placement[]> {
  const { rows } = await db.query(
    `select p.*, (select t.scheduled_for from publishing_attempts t where t.placement_id = p.id and t.state in ('claimed','accepted','ambiguous')) as pending_for
       from publishing_placements p
      where p.provider = $1
        and (p.status in ('waiting','scheduled','submitted') or coalesce(p.published_at, p.scheduled_at, p.planned_at) > now() - interval '40 days')`,
    [provider],
  );
  return rows.map((r): P.Placement => ({
    id: r.id, brand: r.brand, accountId: r.account_id, platform: r.platform, title: r.title, caption: r.caption, mediaUrls: r.media_urls, mediaFingerprint: r.media_fingerprint,
    assetVersion: r.asset_version, settings: r.settings, approval: r.approval, plannedAt: at(r.planned_at)!, scheduledAt: at(r.scheduled_at), publishedAt: at(r.published_at),
    provider: r.provider, providerScheduleId: r.provider_schedule_id, providerPostId: r.provider_post_id, pastPostIds: r.past_post_ids, publicUrl: r.public_url,
    status: r.status, failureCategory: r.failure_category, failureMessage: r.failure_message, retryCount: r.retry_count, resolution: r.resolution,
    resolutionPlacementId: r.resolution_placement_id, validation: r.validation, verification: r.verification, analytics: r.analytics,
    missingSince: at(r.missing_since), pendingAttemptFor: at(r.pending_for),
  }));
}

export async function patchPlacement(db: Db, id: string, patch: Partial<P.Placement>, event: string | null, detail: Record<string, unknown> = {}): Promise<void> {
  const sets: string[] = [];
  const values: unknown[] = [id];
  for (const [key, value] of Object.entries(patch)) {
    const column = COLUMN[key as keyof P.Placement];
    if (!column) continue; // pendingAttemptFor lives in publishing_attempts
    values.push(JSON_COLUMNS.has(column) ? JSON.stringify(value) : value);
    sets.push(`${column} = $${values.length}`);
    if (key === 'caption') { values.push(P.captionSha256(String(value))); sets.push(`caption_sha256 = $${values.length}`); }
  }
  if (sets.length > 0) {
    const { rows } = await db.query<{ was: string; now: string }>(
      `with old as (select status from publishing_placements where id = $1)
       update publishing_placements p set ${sets.join(', ')}, updated_at = now() from old where p.id = $1 returning old.status as was, p.status as now`, values);
    if (event && rows[0]) await db.query('insert into publishing_events (placement_id, kind, from_status, to_status, detail) values ($1, $2, $3, $4, $5)', [id, event, rows[0].was, rows[0].now, JSON.stringify(detail)]);
  }
}

export async function insertPlacement(db: Db, account: P.PublishingAccount, x: P.ProviderPost, patch: Partial<P.Placement>): Promise<string> {
  const { rows } = await db.query<{ id: string }>(
    `insert into publishing_placements (placement_key, brand, account_id, platform, provider, title, caption, caption_sha256, media_urls, settings, planned_at, status, origin, provider_post_id, published_at)
     values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
     on conflict (placement_key) do update set updated_at = now() returning id`,
    [`${account.provider}:${x.kind === 'schedule' ? 'schedule' : 'post'}:${x.id}:${account.providerAccountId}`, account.brand, account.id, x.platform, account.provider, x.title, x.caption, P.captionSha256(x.caption),
      JSON.stringify(x.mediaUrls), JSON.stringify(x.settings ?? {}), patch.plannedAt ?? x.at, patch.status ?? 'scheduled', x.external ? 'external' : 'observed', patch.providerPostId ?? null, patch.publishedAt ?? null],
  );
  const id = rows[0]!.id;
  await patchPlacement(db, id, patch, 'first_seen', { as: x.kind });
  return id;
}
