-- A one-time link that lets the owner choose the review room's access key without the studio's sign-in.
-- docs/POST_REVIEW_ROOM.md. Only a hash of the link's code is stored, and using it deletes the row.
create table if not exists review_key_setup (
  token_hash   text primary key,
  expires_at   timestamptz not null
);
comment on table review_key_setup is 'Unused one-time links for choosing the review room key, as hashes.';

alter table public.review_key_setup enable row level security;
alter table public.review_key_setup force row level security;
do $$
declare r text;
begin
  if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = 'review_key_setup' and policyname = 'admin_all') then
    create policy admin_all on public.review_key_setup for all using (public.is_admin()) with check (public.is_admin());
  end if;
  foreach r in array array['anon', 'authenticated'] loop
    if exists (select 1 from pg_roles where rolname = r) then
      execute format('revoke all on public.review_key_setup from %I', r);
    end if;
  end loop;
end $$;

insert into public.schema_version(id, version, applied_at)
  values (true, '20261229070000', now())
  on conflict (id) do update set version = excluded.version, applied_at = excluded.applied_at;
