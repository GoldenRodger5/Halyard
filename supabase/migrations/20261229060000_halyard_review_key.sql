-- One access key that opens the post review room and nothing else. docs/POST_REVIEW_ROOM.md.
-- The key itself is never stored: only a salted scrypt hash, and only a hash of each device's sign-in.
create table if not exists review_key (
  id           boolean primary key default true check (id),
  salt         text not null,
  hash         text not null,
  set_at       timestamptz not null default now(),
  -- Wrong tries on `tries_on`, counted across every visitor.
  tries_on     date not null default current_date,
  wrong_tries  int not null default 0 check (wrong_tries >= 0)
);
comment on table review_key is 'The access key for the post review room, as a salted hash.';

create table if not exists review_key_sessions (
  token_hash   text primary key,
  created_at   timestamptz not null default now(),
  expires_at   timestamptz not null
);
comment on table review_key_sessions is 'Devices signed in with the access key. Emptied when the key changes.';

do $$
declare t text; r text;
begin
  foreach t in array array['review_key', 'review_key_sessions'] loop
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
  values (true, '20261229060000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
