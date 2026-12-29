-- Undoes 20261229060000 and 20261229070000. Deploy the previous web app first. Everyone signed in with the key is signed out.
begin;
drop table if exists review_key, review_key_sessions, review_key_setup;
update schema_version set version = '20261229050000', applied_at = now() where id = true;
commit;
