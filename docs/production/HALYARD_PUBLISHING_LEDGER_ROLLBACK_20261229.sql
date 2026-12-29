-- Undoes 20261229040000. Deploy the previous worker first: this one schedules the two job kinds.
begin;
delete from jobs where kind in ('sync_publishing', 'submit_publishing');
drop view if exists publishing_review, publishing_open_issues;
drop function if exists publishing_annotate(jsonb), publishing_enqueue(jsonb);
drop table if exists publishing_feed_keys, publishing_sync_runs, publishing_issues, publishing_metrics, publishing_media,
  publishing_attempts, publishing_events, publishing_placements, publishing_accounts, publishing_providers, publishing_control;
-- jobs_kind_check may keep the two extra names; nothing writes them once the worker is back.
update schema_version set version = '20261208170000', applied_at = now() where id = true;
commit;
