-- Rollback for supabase/migrations/20261208170000_halyard_typed_publication_outcome.sql.
--
-- Run only on a database where that migration was applied, and only after the worker
-- and web releases that write the typed columns are rolled back (an older release never
-- reads them, so it is safe to leave them in place until then).
--
-- Nothing is lost: `raw_response` and `audit_log` are untouched by the migration and by
-- this file. What IS discarded: the typed `outcome`, `submission_id`, `deleted_at`,
-- `deleted_by` values, the `replaces_publication_id` links and the
-- `publication_delete_attempts` history. Export them first if they matter:
--   copy (select id, outcome, submission_id, deleted_at, deleted_by from publications) to stdout csv;
--   copy (select id, replaces_publication_id from content_items where replaces_publication_id is not null) to stdout csv;
--   copy (select * from publication_delete_attempts) to stdout csv;
--
-- It does not touch RLS on any other table, and it never calls the global RLS helper.
-- The marker returns to the version the previous migration stamped.
begin;

drop table if exists public.publication_delete_attempts;

drop index if exists public.content_items_replaces_publication_uniq;
alter table public.content_items drop column if exists replaces_publication_id;

drop index if exists public.publications_outcome_idx;
alter table public.publications drop constraint if exists publications_deleted_marker_check;
alter table public.publications drop constraint if exists publications_outcome_check;
alter table public.publications
  drop column if exists deleted_by,
  drop column if exists deleted_at,
  drop column if exists submission_id,
  drop column if exists outcome;

update public.schema_version set version = '20261208150000', applied_at = now() where id = true;

commit;
