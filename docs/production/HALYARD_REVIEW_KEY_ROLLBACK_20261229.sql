-- Undoes 20261229060000. Deploy the previous web app first. Everyone signed in with the key is signed out.
begin;
drop table if exists review_key, review_key_sessions;
update schema_version set version = '20261229050000', applied_at = now() where id = true;
commit;
