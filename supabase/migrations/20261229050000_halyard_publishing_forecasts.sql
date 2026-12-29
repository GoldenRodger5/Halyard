-- What a post was expected to do, kept beside what it did.
--
-- Real views live in publishing_metrics. A forecast is only worth keeping if it was made
-- before the post went out, so a row may change while the post waits and is then left alone.
-- Rollback: docs/production/HALYARD_PUBLISHING_FORECASTS_ROLLBACK_20261229.sql.
create table if not exists publishing_forecasts (
  placement_id  uuid primary key references publishing_placements(id) on delete cascade,
  made_at       timestamptz not null default now(),
  low           integer not null check (low >= 0),
  high          integer not null,
  -- { by: 'category' | 'account' | 'platform', posts: n, best: n }
  basis         jsonb not null,
  method        text not null,
  check (high > low)
);
comment on table publishing_forecasts is 'First-day view range, from our own earlier posts. Frozen once the post leaves the queue.';

-- Search words, trends and ideas the review room suggests. Filled from research, never from here:
-- the repository is public, and so is this file.
create table if not exists publishing_hints (
  id          text primary key,
  brand       text,
  kind        text not null check (kind in ('word', 'trend', 'avoid', 'idea')),
  -- word: { phrase, seen, fits }. trend, avoid: { use, why, links }. idea: { idea, opens }.
  body        jsonb not null,
  until       date,
  found_on    date not null default current_date
);

do $$
declare t text; r text;
begin
  foreach t in array array['publishing_forecasts', 'publishing_hints'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'admin_all') then
      execute format('create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
    end if;
    foreach r in array array['anon', 'authenticated'] loop
      if exists (select 1 from pg_roles where rolname = r) then
        execute format('revoke all on public.%I from %I', t, r);
      end if;
    end loop;
  end loop;
end $$;

insert into public.schema_version(id, version, applied_at)
  values (true, '20261229050000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
