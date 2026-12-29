-- Undoes 20261229050000. Deploy the previous worker and web app first: both read these tables.
begin;
drop table if exists publishing_forecasts, publishing_hints;
update schema_version set version = '20261229040000', applied_at = now() where id = true;
commit;
