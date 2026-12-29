-- Undoes 20261229080000. Deploy the previous web app first. This deletes every piece, chat and saved thing.
-- The files in the private `creator` bucket stay; remove them in Supabase Storage if they are not wanted.
begin;
drop function if exists creator_claim(integer, text, integer);
drop table if exists creator_versions, creator_pieces, creator_messages, creator_chats, creator_saved, creator_maker;
update schema_version set version = '20261229070000', applied_at = now() where id = true;
commit;
