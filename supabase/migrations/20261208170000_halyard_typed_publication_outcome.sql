-- A publication's outcome as a typed column, not a string inside raw_response.
--
-- Until now "what became of this post" lived in `publications.raw_response->>'outcome'`
-- (unknown, not_published, deleted, published), next to the provider's own JSON. A
-- query that forgot to look there read an unknown post as published. This adds the
-- state as a column with a check constraint, keeps `raw_response` exactly as it was
-- (the audit trail is never rewritten), and backfills from it.
--
-- Forward compatible: every new column is nullable or defaulted, a reader that has
-- never heard of them keeps working, and a row written before this migration reads as
-- null and is interpreted from `raw_response` by the readers that tolerate null.
--
-- This migration does NOT call the global RLS helper. That helper enables and forces
-- RLS on every public table that lacks it, which on the hosted database includes
-- tables no Halyard migration owns. The one new table below gets explicit statements.
-- Rollback: docs/production/HALYARD_TYPED_OUTCOME_ROLLBACK_20261208.sql.

-- ── 1. Typed outcome, submission id, deletion marker ────────────────────────
alter table publications
  add column if not exists outcome text,
  add column if not exists submission_id text,
  add column if not exists deleted_at timestamptz,
  add column if not exists deleted_by text;

alter table publications drop constraint if exists publications_outcome_check;
alter table publications add constraint publications_outcome_check
  check (outcome is null or outcome in ('pending', 'published', 'unknown', 'not_published', 'deleted', 'delete_unknown'));

comment on column publications.outcome is
  'What became of the submission. pending: provider accepted a receipt, not yet settled. published: live, with a platform post id. unknown: the final submit was ambiguous and nobody has looked. not_published: confirmed not live. deleted: removed by an operator. delete_unknown: a delete request got no usable answer. Null only on rows written before this column; readers fall back to raw_response.';
comment on column publications.submission_id is
  'The provider''s receipt for an asynchronous submission (a Blotato postSubmissionId, a TikTok publish_id). Never a platform post id. Null on rows written before this column.';
comment on column publications.deleted_at is 'When an operator deleted the post (provider API or the platform''s own app). Set only with outcome = deleted.';
comment on column publications.deleted_by is 'The named operator who recorded the deletion.';

-- Backfill from raw_response. Only fills what raw_response states; never overwrites.
update publications
   set outcome = raw_response->>'outcome'
 where outcome is null
   and raw_response->>'outcome' in ('pending', 'published', 'unknown', 'not_published', 'deleted', 'delete_unknown');

-- Rows that carry no outcome but whose own columns state one unambiguously.
update publications set outcome = 'unknown'
 where outcome is null and needs_reconciliation = true;
update publications set outcome = 'published'
 where outcome is null and publish_mode = 'direct' and published_at is not null
   and platform_post_id is not null and needs_reconciliation = false;
update publications set outcome = 'pending', submission_id = platform_post_id
 where outcome is null and publish_mode = 'direct' and published_at is null
   and platform_post_id is not null and needs_reconciliation = false;

-- A receipt recorded by the settlement handlers.
update publications set submission_id = raw_response->>'receipt'
 where submission_id is null and jsonb_typeof(raw_response) = 'object'
   and jsonb_typeof(raw_response->'receipt') = 'string';

-- The deletion marker the constraint above requires, taken from the deletion record.
update publications
   set deleted_at = coalesce(
         case when raw_response#>>'{deletion,at}' ~ '^\d{4}-\d{2}-\d{2}T' then (raw_response#>>'{deletion,at}')::timestamptz end,
         published_at, created_at),
       deleted_by = coalesce(nullif(raw_response#>>'{deletion,by}', ''), 'unrecorded')
 where outcome = 'deleted' and deleted_at is null;

-- A deleted row names when and by whom; nothing else may carry those two fields. Added
-- AFTER the backfill so the rows it just marked deleted already satisfy it.
alter table publications drop constraint if exists publications_deleted_marker_check;
alter table publications add constraint publications_deleted_marker_check
  check (
    coalesce(outcome = 'deleted', false) = (deleted_at is not null)
    and (deleted_at is null) = (deleted_by is null)
  );

create index if not exists publications_outcome_idx on publications (outcome) where outcome is not null;

-- ── 2. A replacement is traceable to the placement it replaces ──────────────
-- Set only by an explicit operator action, never by the worker. Unique: a placement
-- is replaced at most once, so a replacement chain cannot fork.
alter table content_items
  add column if not exists replaces_publication_id uuid references publications(id) on delete set null;
create unique index if not exists content_items_replaces_publication_uniq
  on content_items (replaces_publication_id) where replaces_publication_id is not null;
comment on column content_items.replaces_publication_id is
  'The unknown or not_published placement this item was explicitly approved to replace. Operator-set only.';

-- ── 3. Deletion attempts: the claim, the single-use proof, the history ──────
-- One row per delete request. `nonce` is unique, so a signed deletion authorization
-- can be spent once. The partial unique index allows ONE in-flight request per
-- publication, so two operators cannot both send a delete.
create table if not exists publication_delete_attempts (
  id                          uuid primary key default gen_random_uuid(),
  publication_id              uuid not null references publications(id) on delete cascade,
  nonce                       text not null unique,
  account_id                  uuid not null,
  platform                    text not null,
  platform_post_id            text not null,
  state                       text not null check (state in ('requested', 'succeeded', 'failed', 'unknown')),
  authorized_by               text not null,
  requested_by                text not null,
  authorization_expires_at    timestamptz not null,
  requested_at                timestamptz not null default now(),
  settled_at                  timestamptz,
  detail                      jsonb
);
create unique index if not exists publication_delete_one_in_flight
  on publication_delete_attempts (publication_id) where state = 'requested';
create index if not exists publication_delete_attempts_publication_idx
  on publication_delete_attempts (publication_id, requested_at desc);
comment on table publication_delete_attempts is
  'One row per deletion request: the claim (one in flight per publication), the spent single-use authorization (nonce) and the result. Never deleted by code.';

-- RLS for the one new table, and only it: enabled AND forced, one admin_all policy on
-- public.is_admin(), nothing for anon or authenticated.
alter table public.publication_delete_attempts enable row level security;
alter table public.publication_delete_attempts force row level security;
do $$
begin
  if not exists (
    select 1 from pg_policies
     where schemaname = 'public' and tablename = 'publication_delete_attempts' and policyname = 'admin_all'
  ) then
    create policy admin_all on public.publication_delete_attempts
      for all using (public.is_admin()) with check (public.is_admin());
  end if;
end $$;
do $$
declare r text;
begin
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.publication_delete_attempts from %I', r);
    end if;
  end loop;
end $$;

-- Marker. `schemaVersion.test.ts` insists the row names the newest migration.
insert into public.schema_version(id, version, applied_at)
  values (true, '20261208170000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
