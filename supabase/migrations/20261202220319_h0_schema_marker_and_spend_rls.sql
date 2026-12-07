-- The spend ledger is private even for an owner without BYPASSRLS.
alter table public.halyard_spend_reservations force row level security;

-- Preserve the existing private-control-plane boundary. Hosted postgres and
-- service_role were verified BYPASSRLS; do not grant a blanket owner policy.
-- Fail before schema-marker advancement if foundation/owner prerequisites drift.
do $mc_private_rls$
declare t record; actual_count integer;
  targets constant text[] := array[
    'momentcircuit_ai_qc_reports',
    'momentcircuit_ai_repair_queue',
    'momentcircuit_campaign_burst_plans',
    'momentcircuit_campaign_contracts',
    'momentcircuit_campaign_exclusions',
    'momentcircuit_campaign_market_snapshots',
    'momentcircuit_campaign_rankings',
    'momentcircuit_candidate_moments',
    'momentcircuit_caption_packages',
    'momentcircuit_creative_quality_audits',
    'momentcircuit_creative_work_orders',
    'momentcircuit_forensic_frame_reviews',
    'momentcircuit_horizon_actions',
    'momentcircuit_market_candidates',
    'momentcircuit_moment_bank_reviews',
    'momentcircuit_money_guard_state',
    'momentcircuit_performance_observations',
    'momentcircuit_pipeline_control',
    'momentcircuit_platform_capabilities',
    'momentcircuit_prepare_dispatches',
    'momentcircuit_provider_identities',
    'momentcircuit_provider_readbacks',
    'momentcircuit_publication_intents',
    'momentcircuit_quality_circuit_breakers',
    'momentcircuit_ready_inventory',
    'momentcircuit_render_jobs',
    'momentcircuit_runtime_receipts',
    'momentcircuit_source_manifests',
    'momentcircuit_source_provider_adapters',
    'momentcircuit_submission_jobs',
    'momentcircuit_trend_signals',
    'momentcircuit_v4_artifacts',
    'momentcircuit_v4_brief_observations',
    'momentcircuit_v4_current_contract',
    'momentcircuit_v4_edit_plans',
    'momentcircuit_v4_events',
    'momentcircuit_v4_exact_final_qc',
    'momentcircuit_v4_jobs',
    'momentcircuit_v4_moments',
    'momentcircuit_v4_qc_verdicts',
    'momentcircuit_v4_quality_circuits',
    'momentcircuit_v4_ready_assets',
    'momentcircuit_v4_render_requests',
    'momentcircuit_v4_rendered_media',
    'momentcircuit_v4_segment_assets',
    'momentcircuit_v4_source_assets',
    'momentcircuit_v4_source_probes',
    'momentcircuit_v4_source_requests',
    'momentcircuit_v4_work',
    'momentcircuit_validation_results'
  ];
begin
  select count(*) into actual_count from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p') and c.relname=any(targets);
  if actual_count<>50 then
    raise exception 'Recovered MC foundation incomplete: % of 50 tables',actual_count;
  end if;
  for t in select c.relname, r.rolsuper, r.rolbypassrls
    from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    join pg_catalog.pg_roles r on r.oid=c.relowner
    where n.nspname='public' and c.relkind in ('r','p') and c.relname=any(targets)
  loop
    if not (t.rolsuper or t.rolbypassrls) then
      raise exception 'Recovered MC owner on % lacks BYPASSRLS; review runtime privileges before FORCE',t.relname;
    end if;
  end loop;
  for t in select c.relname from pg_catalog.pg_class c
    join pg_catalog.pg_namespace n on n.oid=c.relnamespace
    where n.nspname='public' and c.relkind in ('r','p') and c.relname=any(targets)
  loop
    execute pg_catalog.format('alter table public.%I enable row level security',t.relname);
    execute pg_catalog.format('alter table public.%I force row level security',t.relname);
  end loop;
end
$mc_private_rls$;

-- Forward repair as well as fresh replay: old 0093 may already be recorded.
-- EXECUTE ACLs admit the caller before SECURITY DEFINER switches identity.
-- Match only the captured legacy implementations or our canonical repair;
-- an unrecognized newer implementation is preserved and stops this migration.
do $bypass_forward_repair$
declare current_body text; body_sha text; metadata_matches boolean;
begin
  select p.prosrc,
         p.prosecdef and p.prorettype='pg_catalog.void'::pg_catalog.regtype
         and l.lanname='plpgsql'
         and p.proconfig=array['search_path=""']::text[]
         and (r.rolsuper or r.rolbypassrls)
    into current_body,metadata_matches
    from pg_catalog.pg_proc p
    join pg_catalog.pg_language l on l.oid=p.prolang
    join pg_catalog.pg_roles r on r.oid=p.proowner
    where p.oid=pg_catalog.to_regprocedure('public.set_momentcircuit_vercel_bypass(text)');
  if current_body is null then
    raise exception 'Credential operator prerequisite missing; apply legacy migrations first';
  end if;
  body_sha:=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(current_body,'UTF8')),'hex');
  if body_sha not in ('c857ce47d3b7a1ef9b4ef4bc6bcadb86ee2eaf0eb1432879bc3f5376e27ee8f0','d7ed15f2cc73a91d41db3e9f7ad84df4a2525dca0801961602a7cf97c1c4b1d7','938e75fbdc630d58cf53a7e6d8402d75392449ad8c7f28366d00e7005506a827') then
    raise exception 'Unrecognized credential operator implementation; preserved for review';
  end if;
  -- A known body alone cannot qualify altered execution privileges or name resolution.
  if metadata_matches is distinct from true then
    raise exception 'Unrecognized credential operator metadata or owner; preserved for review';
  end if;
  if body_sha<>'938e75fbdc630d58cf53a7e6d8402d75392449ad8c7f28366d00e7005506a827' then
    execute $canonical_bypass$
create or replace function public.set_momentcircuit_vercel_bypass(secret_value text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing_id uuid;
begin
  -- EXECUTE is admitted by the service-only ACL before SECURITY DEFINER
  -- switches current_user to the owner. Testing current_user here rejects the
  -- legitimate caller. The owner remains the trusted credential operator.
  if nullif(pg_catalog.btrim(secret_value), '') is null then
    raise exception 'bypass_value_required' using errcode='22023';
  end if;

  select id
  into existing_id
  from vault.decrypted_secrets
  where name = 'vercel_halyard_automation_bypass'
  limit 1;

  if existing_id is null then
    perform vault.create_secret(
      secret_value,
      'vercel_halyard_automation_bypass',
      'Vercel protection bypass for MomentCircuit Supabase webhook',
      null
    );
  else
    perform vault.update_secret(
      existing_id,
      secret_value,
      'vercel_halyard_automation_bypass',
      'Vercel protection bypass for MomentCircuit Supabase webhook',
      null
    );
  end if;
end;
$$;
$canonical_bypass$;
  end if;
end
$bypass_forward_repair$;


revoke all on function public.set_momentcircuit_vercel_bypass(text) from public;
-- These API roles exist on Supabase, but not on vanilla Postgres (see 0020).
-- Missing roles never imply a PUBLIC grant or a replacement credential store.
do $api_roles$
begin
  if exists(select 1 from pg_roles where rolname='anon') then
    revoke all on function public.set_momentcircuit_vercel_bypass(text) from anon;
  end if;
  if exists(select 1 from pg_roles where rolname='authenticated') then
    revoke all on function public.set_momentcircuit_vercel_bypass(text) from authenticated;
  end if;
  if exists(select 1 from pg_roles where rolname='service_role') then
    grant execute on function public.set_momentcircuit_vercel_bypass(text) to service_role;
  end if;
end
$api_roles$;

-- Timestamp migrations are part of the release schema marker too.
insert into public.schema_version (id, version, applied_at)
values (true, '20261202220319', now())
on conflict (id) do update
set version = excluded.version, applied_at = excluded.applied_at;
