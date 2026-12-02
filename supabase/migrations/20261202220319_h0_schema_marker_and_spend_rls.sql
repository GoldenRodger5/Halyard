-- The spend ledger is private even for a table owner without BYPASSRLS.
-- Existing privileged service-role functions continue to use BYPASSRLS.
alter table public.halyard_spend_reservations force row level security;

-- Timestamp migrations are part of the release schema marker too.
insert into public.schema_version (id, version, applied_at)
values (true, '20261202220319', now())
on conflict (id) do update
set version = excluded.version, applied_at = excluded.applied_at;
