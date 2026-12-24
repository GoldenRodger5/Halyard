-- Post-publication measurement, made correct before anything is published.
--
-- Four changes, each one a fact the old schema could not hold:
--
-- 1. A metric snapshot belongs to a WINDOW after publication (1h, 6h, 24h, 72h,
--    7d). `post_metrics` had no window and no uniqueness, so a retried job wrote
--    a second row and nothing said which age a row described.
-- 2. "We could not read this" is a recorded fact with a reason, kept in its own
--    table so it can never be read as a measurement by a query that forgot a
--    status filter.
-- 3. Performance is scored per FAMILY (attention, loyalty, acquisition). The old
--    `performance_scores.score` blends reach, engagement and conversion into one
--    number, which ranks a post that was merely seen against one that was saved.
-- 4. A learned belief is scoped to a PRODUCT and a FAMILY. The unique index
--    omitted `product_id`, so two brands that behaved the same way shared one
--    row and overwrote each other's evidence.

-- ── 1. Snapshots keyed by publication and window ────────────────────────────
alter table post_metrics
  add column if not exists window_hours integer
    check (window_hours is null or window_hours > 0),
  add column if not exists metric_reasons jsonb not null default '{}'::jsonb,
  add column if not exists source text
    check (source is null or source in ('direct', 'unified'));

comment on column post_metrics.window_hours is
  'Hours after publication this snapshot describes. Null only for rows written before windows existed.';
comment on column post_metrics.metric_reasons is
  'For each metric column left null, why. A null with no entry here means the row predates reasons.';

-- The dedupe key for a snapshot: one row per publication and window, so a
-- retried or duplicated job cannot write a second observation of the same age.
create unique index if not exists post_metrics_window_uniq
  on post_metrics (publication_id, window_hours)
  where window_hours is not null;

-- ── 2. A window that could not be read, and why ─────────────────────────────
create table if not exists post_metric_unavailable (
  id             uuid primary key default gen_random_uuid(),
  publication_id uuid not null references publications(id) on delete cascade,
  window_hours   integer not null check (window_hours > 0),
  reason_code    text not null,
  detail         text not null,
  source         text check (source is null or source in ('direct', 'unified')),
  recorded_at    timestamptz not null default now(),
  unique (publication_id, window_hours)
);
comment on table post_metric_unavailable is
  'A metrics window that could not be read, with the reason. Absence of a post_metrics row for a window is explained here, never left silent.';

-- ── 3. Family scores ────────────────────────────────────────────────────────
create table if not exists performance_family_scores (
  content_item_id uuid not null references content_items(id) on delete cascade,
  family          text not null check (family in ('attention', 'loyalty', 'acquisition')),
  window_hours    integer not null check (window_hours > 0),
  product_id      text not null references products(id) on delete cascade,
  -- Percentile within the same product, window and family only.
  score           numeric not null check (score >= 0 and score <= 1),
  metrics_measured text[] not null,
  -- metric -> reason it could not contribute. Not zero, not omitted.
  metrics_missing jsonb not null default '{}'::jsonb,
  low_confidence  boolean not null,
  computed_at     timestamptz not null default now(),
  primary key (content_item_id, family, window_hours)
);
create index if not exists performance_family_scores_learn_idx
  on performance_family_scores (product_id, family, window_hours);
comment on table performance_family_scores is
  'One score per post per family per window. Scores are never combined across families.';

-- ── 4. Brand-isolated, family-scoped beliefs ────────────────────────────────
alter table learned_insights
  add column if not exists family text
    check (family is null or family in ('attention', 'loyalty', 'acquisition')),
  add column if not exists metric_coverage jsonb;

comment on column learned_insights.family is
  'Which family of performance this belief was learned from. Null on rows written before families existed; readers filter on it and so never see those.';
comment on column learned_insights.metric_coverage is
  'For each metric in the family: how many posts in the cohort had it measured, out of how many posts.';

drop index if exists learned_insights_unique_idx;
create unique index learned_insights_unique_idx
  on learned_insights (
    scope,
    coalesce(platform, ''),
    coalesce(account_id, '00000000-0000-0000-0000-000000000000'::uuid),
    coalesce(product_id, ''),
    coalesce(family, ''),
    feature,
    feature_value
  );

-- RLS for the two tables created above, and ONLY those two. This migration used to
-- call the global RLS helper, which enables and forces RLS and adds an admin_all
-- policy on EVERY public table without forced RLS: on the hosted database that is
-- 28 momentcircuit_* tables that no Halyard migration owns. Enabled AND forced, one
-- admin_all policy on public.is_admin(), nothing for anon or authenticated (the same
-- shape 0048_social_engine.sql uses). Idempotent.
do $$
declare t text;
begin
  foreach t in array array['post_metric_unavailable', 'performance_family_scores'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    if not exists (
      select 1 from pg_policies
       where schemaname = 'public' and tablename = t and policyname = 'admin_all'
    ) then
      execute format(
        'create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())',
        t);
    end if;
  end loop;
end $$;

do $$
declare r text; t text;
begin
  foreach t in array array['post_metric_unavailable', 'performance_family_scores'] loop
    foreach r in array array['anon', 'authenticated'] loop
      if exists (select 1 from pg_roles where rolname = r) then
        execute format('revoke all on public.%I from %I', t, r);
      end if;
    end loop;
  end loop;
end $$;

-- Marker. `schemaVersion.test.ts` insists the row names the newest migration.
insert into public.schema_version(id, version, applied_at)
  values (true, '20261208150000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
