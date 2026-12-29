-- The publishing ledger: one row per placement, from approved to measured.
--
-- `publications` is keyed to a content item Halyard generated. The posts that run the
-- brands' accounts today are made elsewhere and queued straight in the provider, so they
-- never had a content item and Halyard could not see them. This ledger tracks a PLACEMENT
-- (one asset, one account, one time) whoever created it. `publications` is untouched.
--
-- No account ids, handles or captions are in this file: the repository is public. Accounts
-- are discovered from the provider and given a brand by the operator.
--
-- Forward compatible: only new tables, two views, three functions and two job kinds.
-- Rollback: docs/production/HALYARD_PUBLISHING_LEDGER_ROLLBACK_20261229.sql.

-- ── 1. What the system may do ───────────────────────────────────────────────
-- observe: read and check only. recover: may also repost a failed, approved placement.
-- manage: may also move waiting posts into the provider's queue. Default is observe, and
-- it is separate from settings.publishing_enabled, which governs Halyard's own generated items.
create table if not exists publishing_control (
  id          boolean primary key default true check (id),
  mode        text not null default 'observe' check (mode in ('observe', 'recover', 'manage')),
  timezone    text not null default 'America/New_York',
  updated_at  timestamptz not null default now(),
  updated_by  text not null default 'migration'
);
insert into publishing_control (id) values (true) on conflict do nothing;

create table if not exists publishing_providers (
  id          text primary key,
  plan        text,
  -- Rules as data, so another provider or plan is a row and not a code change.
  -- { "queuedPosts": 200, "rolling": [{ "platform", "windowHours", "distinctAccounts", "postsPerAccount" }] }
  limits      jsonb not null default '{}'::jsonb,
  status      text not null default 'unknown' check (status in ('active', 'inactive', 'unknown')),
  queued      integer,
  checked_at  timestamptz,
  detail      text
);
insert into publishing_providers (id, plan, limits) values
  ('blotato', 'starter', '{"queuedPosts":200,"rolling":[{"platform":"tiktok","windowHours":24,"distinctAccounts":3,"postsPerAccount":10}]}')
on conflict (id) do nothing;

create table if not exists publishing_accounts (
  id                  text primary key,             -- '<provider>:<provider account id>'
  provider            text not null references publishing_providers(id),
  provider_account_id text not null,
  brand               text not null default 'unassigned',
  platform            text not null,
  handle              text not null default '',
  -- False keeps the row but expects nothing of it.
  active              boolean not null default true,
  -- How often this account should post. 0 = no expectation.
  expect_every_days   integer not null default 1 check (expect_every_days between 0 and 30),
  health              text not null default 'unknown' check (health in ('healthy', 'unknown', 'needs_reconnect', 'disconnected')),
  -- Where the health claim comes from, so "healthy" is never a guess.
  health_evidence     text,
  health_checked_at   timestamptz,
  last_published_at   timestamptz,
  last_failed_at      timestamptz,
  token_expires_at    timestamptz,                  -- null: the provider does not say
  updated_at          timestamptz not null default now(),
  unique (provider, provider_account_id)
);

-- ── 2. The ledger ───────────────────────────────────────────────────────────
create table if not exists publishing_placements (
  id                    uuid primary key default gen_random_uuid(),
  placement_key         text not null unique,
  brand                 text not null,
  campaign_id           text,
  asset_id              text,
  asset_version         integer not null default 1,
  media_urls            jsonb not null default '[]'::jsonb,
  media_fingerprint     text,
  account_id            text not null references publishing_accounts(id),
  platform              text not null,
  title                 text,
  caption               text not null default '',
  caption_sha256        text not null,
  settings              jsonb not null default '{}'::jsonb,
  category              text,
  pin_comment           text,
  pinned_at             timestamptz,

  -- Approved by a person. Verdicts come from the review page.
  approval              text not null default 'approved' check (approval in ('approved', 'needs_changes', 'pending')),
  approval_note         text,
  approval_at           timestamptz,

  planned_at            timestamptz not null,       -- when we meant it to go out; never rewritten by a delay
  scheduled_at          timestamptz,                -- what the provider currently holds
  published_at          timestamptz,                -- provider-confirmed only

  provider              text not null references publishing_providers(id),
  provider_schedule_id  text,
  provider_submission_id text,
  provider_post_id      text,
  past_post_ids         text[] not null default '{}',
  platform_post_id      text,
  public_url            text,

  status                text not null default 'waiting'
    check (status in ('waiting', 'scheduled', 'submitted', 'published', 'verified', 'failed', 'cancelled')),
  status_reason         text,
  failure_category      text,
  failure_message       text,
  retry_count           integer not null default 0,
  next_action           text,
  next_action_at        timestamptz,
  -- How a failure ended, when it ended.
  resolution            text check (resolution is null or resolution in ('recovered', 'already_published', 'replaced', 'dropped')),
  resolution_placement_id uuid references publishing_placements(id) on delete set null,
  resolution_note       text,

  validation            text not null default 'unchecked' check (validation in ('unchecked', 'passed', 'warning', 'failed')),
  validation_findings   jsonb not null default '[]'::jsonb,
  validated_at          timestamptz,

  verification          text not null default 'none'
    check (verification in ('none', 'provider_confirmed', 'public_confirmed', 'not_visible')),
  verification_attempts integer not null default 0,
  verified_at           timestamptz,

  analytics             text not null default 'none' check (analytics in ('none', 'waiting', 'collected', 'unavailable')),

  origin                text not null default 'observed' check (origin in ('planned', 'observed', 'external')),
  missing_since         timestamptz,                -- first complete read in which the provider no longer listed it
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now(),

  -- The rule the whole system exists for: never "published" on a hope.
  constraint publishing_published_needs_receipt check (
    status not in ('published', 'verified') or (provider_post_id is not null and published_at is not null)
  ),
  constraint publishing_verified_needs_url check (status <> 'verified' or public_url is not null)
);
create unique index if not exists publishing_placements_schedule_uniq
  on publishing_placements (provider, provider_schedule_id)
  where provider_schedule_id is not null and status in ('scheduled', 'submitted');
create unique index if not exists publishing_placements_post_uniq
  on publishing_placements (provider, provider_post_id) where provider_post_id is not null;
create index if not exists publishing_placements_account_time_idx on publishing_placements (account_id, planned_at);
create index if not exists publishing_placements_status_idx on publishing_placements (status, planned_at);
create index if not exists publishing_placements_updated_idx on publishing_placements (updated_at, id);
create index if not exists publishing_placements_fingerprint_idx on publishing_placements (media_fingerprint) where media_fingerprint is not null;

-- Every change of state, appended and never edited.
create table if not exists publishing_events (
  id            bigint generated always as identity primary key,
  placement_id  uuid not null references publishing_placements(id) on delete cascade,
  at            timestamptz not null default now(),
  kind          text not null,
  from_status   text,
  to_status     text,
  detail        jsonb not null default '{}'::jsonb
);
create index if not exists publishing_events_placement_idx on publishing_events (placement_id, at desc);

-- A write to the provider is claimed here, committed, and only then sent. An attempt with no
-- settled answer blocks every later attempt until someone has looked for the post, which is
-- what makes a crash between "sent" and "recorded" safe.
create table if not exists publishing_attempts (
  id                     uuid primary key default gen_random_uuid(),
  placement_id           uuid not null references publishing_placements(id) on delete cascade,
  attempt_no             integer not null check (attempt_no > 0),
  reason                 text not null check (reason in ('recovery', 'queue')),
  scheduled_for          timestamptz not null,
  state                  text not null default 'claimed' check (state in
    -- open: sent or possibly sent, not found yet.   settled: seen in the provider's own list, or ruled out.
    ('claimed', 'accepted', 'ambiguous', 'found', 'refused', 'not_created', 'lost')),
  provider_submission_id text,
  error                  text,
  created_at             timestamptz not null default now(),
  settled_at             timestamptz,
  unique (placement_id, attempt_no)
);
create unique index if not exists publishing_attempts_one_open
  on publishing_attempts (placement_id) where state in ('claimed', 'accepted', 'ambiguous');

create table if not exists publishing_media (
  url            text primary key,
  fingerprint    text,
  bytes          bigint,
  media_type     text,
  width          integer,
  height         integer,
  duration_s     numeric,
  video_codec    text,
  has_audio      boolean,
  reachable      boolean,
  error          text,
  checked_at     timestamptz not null default now(),
  probed_at      timestamptz
);

create table if not exists publishing_metrics (
  placement_id  uuid not null references publishing_placements(id) on delete cascade,
  measured_at   timestamptz not null,
  views         bigint, likes bigint, comments bigint, shares bigint, saves bigint,
  reach         bigint, impressions bigint, watch_seconds numeric,
  primary key (placement_id, measured_at)
);
comment on table publishing_metrics is 'Provider snapshots. Null means the provider did not report it; zero means it reported zero.';

create table if not exists publishing_issues (
  id            uuid primary key default gen_random_uuid(),
  issue_key     text not null,
  kind          text not null,
  severity      text not null check (severity in ('act', 'watch')),
  needs_person  boolean not null default false,
  brand         text,
  platform      text,
  account_id    text references publishing_accounts(id) on delete cascade,
  placement_id  uuid references publishing_placements(id) on delete cascade,
  title         text not null,
  what_to_do    text not null,
  opened_at     timestamptz not null default now(),
  last_seen_at  timestamptz not null default now(),
  notified_at   timestamptz,
  resolved_at   timestamptz
);
create unique index if not exists publishing_issues_open_uniq on publishing_issues (issue_key) where resolved_at is null;

create table if not exists publishing_sync_runs (
  id           bigint generated always as identity primary key,
  started_at   timestamptz not null default now(),
  finished_at  timestamptz,
  -- Only a complete read may conclude that something is missing.
  complete     boolean not null default false,
  counts       jsonb not null default '{}'::jsonb,
  error        text
);

-- Read-only feed keys. The reader keeps the key; only its sha256 is here.
create table if not exists publishing_feed_keys (
  name         text primary key,
  key_sha256   text not null unique check (key_sha256 ~ '^[0-9a-f]{64}$'),
  created_at   timestamptz not null default now(),
  revoked_at   timestamptz
);

-- ── 3. What the review page reads ───────────────────────────────────────────
create or replace view publishing_review as
select p.id, coalesce(p.provider_post_id, p.provider_schedule_id, p.placement_key) as provider_ref,
       p.brand, p.account_id, a.handle, p.platform, p.planned_at, p.scheduled_at, p.published_at,
       p.status, p.title, p.caption, p.media_urls, p.media_fingerprint, p.asset_id, p.asset_version,
       p.category, p.pin_comment, p.pinned_at, p.public_url, p.failure_category, p.failure_message,
       p.retry_count, p.next_action, p.next_action_at, p.approval, p.approval_note, p.approval_at,
       p.validation, p.validation_findings, p.verification, p.resolution, p.updated_at
  from publishing_placements p join publishing_accounts a on a.id = p.account_id;
alter view publishing_review set (security_invoker = true);

create or replace view publishing_open_issues as
select i.*, a.handle from publishing_issues i left join publishing_accounts a on a.id = i.account_id
 where i.resolved_at is null;
alter view publishing_open_issues set (security_invoker = true);

-- ── 4. The two writes other tools are allowed ───────────────────────────────
-- Verdicts, pin comments and categories. Never touches status, times or provider ids.
create or replace function publishing_annotate(items jsonb) returns integer
language plpgsql set search_path = public as $$
declare n integer;
begin
  with x as (
    select e->>'id' as id, e->>'providerId' as provider_id, e from jsonb_array_elements(items) e
  ), hit as (
    update publishing_placements p set
      category      = coalesce(x.e->>'category', p.category),
      pin_comment   = coalesce(x.e->>'pinComment', p.pin_comment),
      campaign_id   = coalesce(x.e->>'campaignId', p.campaign_id),
      asset_id      = coalesce(x.e->>'assetId', p.asset_id),
      pinned_at     = case when x.e ? 'pinned' then case when (x.e->>'pinned')::boolean then coalesce(p.pinned_at, now()) end else p.pinned_at end,
      approval      = coalesce(x.e->>'approval', p.approval),
      approval_note = case when x.e ? 'approval' then x.e->>'approvalNote' else p.approval_note end,
      approval_at   = case when x.e ? 'approval' then now() else p.approval_at end,
      updated_at    = now()
    from x
    where p.id::text = x.id or (x.provider_id is not null and x.provider_id in (p.provider_schedule_id, p.provider_post_id))
    returning p.id
  ) select count(*) into n from hit;
  return n;
end $$;

-- Approved posts waiting for room in the provider. Re-running with the same key changes the
-- words of a post still waiting, and never one that has already been handed over.
create or replace function publishing_enqueue(items jsonb) returns integer
language plpgsql set search_path = public as $$
declare n integer;
begin
  with x as (select e from jsonb_array_elements(items) e), up as (
    insert into publishing_placements (placement_key, brand, campaign_id, asset_id, media_urls, account_id, platform, title,
        caption, caption_sha256, settings, category, pin_comment, planned_at, provider, status, origin)
    select e->>'key', a.brand, e->>'campaignId', e->>'assetId', coalesce(e->'mediaUrls', '[]'::jsonb), a.id, a.platform, e->>'title',
        coalesce(e->>'caption', ''), encode(sha256(convert_to(coalesce(e->>'caption', ''), 'UTF8')), 'hex'), coalesce(e->'settings', '{}'::jsonb),
        e->>'category', e->>'pinComment', (e->>'plannedAt')::timestamptz, a.provider, 'waiting', 'planned'
      from x join publishing_accounts a on a.provider_account_id = e->>'accountId' and a.provider = coalesce(e->>'provider', 'blotato')
    on conflict (placement_key) do update set
        media_urls = excluded.media_urls, title = excluded.title, caption = excluded.caption, caption_sha256 = excluded.caption_sha256,
        settings = excluded.settings, planned_at = excluded.planned_at, category = coalesce(excluded.category, publishing_placements.category),
        pin_comment = coalesce(excluded.pin_comment, publishing_placements.pin_comment),
        asset_version = publishing_placements.asset_version + (publishing_placements.media_urls <> excluded.media_urls)::int,
        media_fingerprint = case when publishing_placements.media_urls <> excluded.media_urls then null else publishing_placements.media_fingerprint end,
        validation = 'unchecked', updated_at = now()
      where publishing_placements.status = 'waiting'
    returning id
  ) select count(*) into n from up;
  return n;
end $$;

-- ── 5. Job kinds. The same list as JOB_KINDS, written twice (CLAUDE.md, gotcha 1). ──
alter table jobs drop constraint if exists jobs_kind_check;
alter table jobs add constraint jobs_kind_check check (kind = any (array[
  'generate','render','tts','capture','publish',
  'collect_metrics','collect_signals','collect_comments','collect_attribution',
  'refresh_tokens','score_performance','digest_email','reconcile_schedule',
  'reconcile_delivery','generate_external_visual',
  'mark_stale_assets','collect_app_store','detect_release',
  'collect_watch_terms','draft_newsletter','send_newsletter','collect_reviews',
  'review_media','verify_feature','explore_product','cluster_rejections',
  'purge_logs','collect_product_evidence','build_product_brain',
  'verify_provider_capability','correct_content','learn_from_performance',
  'build_account_intelligence','generate_concepts','plan_editorial',
  'sync_publishing','submit_publishing'
]));

-- ── 6. RLS on the new tables only: enabled, forced, admin only ──────────────
do $$
declare t text; r text;
begin
  foreach t in array array['publishing_control','publishing_providers','publishing_accounts','publishing_placements',
    'publishing_events','publishing_attempts','publishing_media','publishing_metrics','publishing_issues',
    'publishing_sync_runs','publishing_feed_keys'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'admin_all') then
      execute format('create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
    end if;
  end loop;
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      foreach t in array array['publishing_control','publishing_providers','publishing_accounts','publishing_placements',
        'publishing_events','publishing_attempts','publishing_media','publishing_metrics','publishing_issues',
        'publishing_sync_runs','publishing_feed_keys','publishing_review','publishing_open_issues'] loop
        execute format('revoke all on public.%I from %I', t, r);
      end loop;
      execute format('revoke all on function public.publishing_annotate(jsonb) from %I', r);
      execute format('revoke all on function public.publishing_enqueue(jsonb) from %I', r);
    end if;
  end loop;
end $$;
revoke all on function public.publishing_annotate(jsonb) from public;
revoke all on function public.publishing_enqueue(jsonb) from public;

insert into public.schema_version(id, version, applied_at)
  values (true, '20261229040000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
