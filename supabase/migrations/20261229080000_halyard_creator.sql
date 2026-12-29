-- The social media creator: what was asked for, each version made of it, saved styles, characters, ideas, templates and prompts, chats,
-- and the connection to the Claude task that makes things. docs/CREATOR.md.
create table if not exists creator_chats (
  id          uuid primary key default gen_random_uuid(),
  title       text not null default 'New chat',
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create table if not exists creator_messages (
  id          bigint generated always as identity primary key,
  chat_id     uuid not null references creator_chats(id) on delete cascade,
  role        text not null check (role in ('user', 'assistant')),
  body        text not null,
  plan        jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists creator_messages_chat on creator_messages (chat_id, id);

create table if not exists creator_pieces (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  chat_id     uuid references creator_chats(id) on delete set null,
  created_at  timestamptz not null default now(),
  hidden_at   timestamptz
);
create table if not exists creator_versions (
  id           uuid primary key default gen_random_uuid(),
  piece_id     uuid not null references creator_pieces(id) on delete cascade,
  n            integer not null check (n > 0),
  request      jsonb not null,
  state        text not null default 'waiting' check (state in ('waiting', 'sending', 'working', 'question', 'done', 'failed', 'quiet', 'stopped')),
  status       jsonb,
  plan         jsonb,
  look_card    jsonb,
  pictures     jsonb not null default '[]'::jsonb,
  answer       jsonb,
  result       jsonb,
  problem      text,
  has_work     boolean not null default false,
  token_hash   text unique,
  session_url  text,
  queued_at    timestamptz not null default now(),
  sent_at      timestamptz,
  heard_at     timestamptz,
  finished_at  timestamptz,
  posted_at    timestamptz,
  unique (piece_id, n)
);
create index if not exists creator_versions_open on creator_versions (state, queued_at) where state in ('waiting', 'sending', 'working');
comment on column creator_versions.token_hash is 'SHA-256 of the one-job token. It opens this version only, and is cleared when the version ends.';
comment on column creator_versions.heard_at is 'Last time the maker reported. A long silence turns the version to quiet, which frees its place in the line.';

create table if not exists creator_saved (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('template', 'prompt', 'style', 'character', 'idea')),
  name        text not null,
  body        jsonb not null,
  created_at  timestamptz not null default now()
);

-- One row: which Claude task makes things. The token is sealed by the app (tokenCrypto) before it gets here.
create table if not exists creator_maker (
  id            boolean primary key default true check (id),
  url           text,
  sealed_token  bytea,
  set_at        timestamptz,
  pause_until   timestamptz
);
insert into creator_maker (id) values (true) on conflict do nothing;

/*
 * Takes the oldest waiting version for sending, or nothing if enough are being made already.
 * The row lock on creator_maker comes first, and each later statement sees what the last holder did,
 * so two visitors at once can neither send one version twice nor go over the limit.
 */
create or replace function creator_claim(at_once integer, new_token_hash text, quiet_minutes integer default 45)
returns setof creator_versions language plpgsql set search_path = public as $$
declare maker creator_maker;
begin
  select * into maker from creator_maker for update;
  update creator_versions set state = 'quiet', problem = 'No word from the maker for a while.'
   where (state = 'working' and heard_at < now() - make_interval(mins => quiet_minutes))
      or (state = 'sending' and sent_at < now() - interval '10 minutes');
  if maker.url is null or maker.pause_until > now() then return; end if;
  if (select count(*) from creator_versions where state in ('sending', 'working')) >= at_once then return; end if;
  return query update creator_versions set state = 'sending', token_hash = new_token_hash, sent_at = now(), problem = null
   where id = (select id from creator_versions where state = 'waiting' order by queued_at, id limit 1) returning *;
end $$;

do $$
declare t text; r text;
begin
  foreach t in array array['creator_chats', 'creator_messages', 'creator_pieces', 'creator_versions', 'creator_saved', 'creator_maker'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('alter table public.%I force row level security', t);
    if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'admin_all') then
      execute format('create policy admin_all on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
    end if;
  end loop;
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      foreach t in array array['creator_chats', 'creator_messages', 'creator_pieces', 'creator_versions', 'creator_saved', 'creator_maker'] loop
        execute format('revoke all on public.%I from %I', t, r);
      end loop;
      execute format('revoke all on function public.creator_claim(integer, text, integer) from %I', r);
    end if;
  end loop;
  -- The private folder for films, pictures and app kits. A plain Postgres has no storage.
  if to_regclass('storage.buckets') is not null then
    insert into storage.buckets (id, name, public) values ('creator', 'creator', false) on conflict (id) do nothing;
  end if;
end $$;
revoke all on function public.creator_claim(integer, text, integer) from public;

insert into public.schema_version(id, version, applied_at)
  values (true, '20261229080000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
