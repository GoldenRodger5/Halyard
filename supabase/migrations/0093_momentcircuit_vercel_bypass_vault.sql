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
