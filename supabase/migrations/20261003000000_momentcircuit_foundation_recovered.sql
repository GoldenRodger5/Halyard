-- Recovered real MomentCircuit prerequisite; PREPARED, NOT APPLIED to production.
-- Source: MomentCircuitV2@9e48ae59b1358440a5504282198b109a4c149d2d
-- docs/evidence/legacy-decommission/schema-public-2026-10-06.sql
-- Source SHA256: 08ec86bfde1985ae7e386648b6666c5e170c753b5a115acf7f54ce0ed38e19b8
-- Cross-checked against read-only pg_catalog in aleiahgcxhglnsvaajzn on 2026-12-03 UTC.
-- Includes the static FK/trigger/function dependency closure of horizon_actions and
-- unresolved MC calls in existing migrations: 50 tables / 138 functions.
-- No customer rows, scheduler jobs, secrets, provider calls or copied sequence values.
-- Ordered before the first missing %rowtype reference. This is a recovered prerequisite,
-- not a claim that the December recovery ran historically. Review backfill ordering
-- separately before any hosted application. Rows and existing function definitions
-- are preserved; missing schema, guards and private service ACLs are recovered.
-- New objects keep the real checks, FKs, triggers, RLS and service-role-only ACLs.
-- No fake table, cron schema or disabled function-body checks.
DO $halyard_mc_foundation$
DECLARE
  new_tables text[] := ARRAY[]::text[];
  new_functions text[] := ARRAY[]::text[];
  target_functions text[] := ARRAY[]::text[];
  target text;
  api_role text;
  existing_definition text;
  existing_body text;
  acl record;
BEGIN
  PERFORM pg_catalog.set_config('check_function_bodies', 'on', true);
  PERFORM pg_catalog.set_config('search_path', 'pg_catalog,public', true);

  IF pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_ai_qc_reports" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "work_order_id" uuid NOT NULL,
  "render_job_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "exact_final_media_url" text NOT NULL,
  "analysis_provider" text NOT NULL,
  "analysis_id" text,
  "status" text NOT NULL,
  "exact_final" boolean DEFAULT true NOT NULL,
  "visual_story_match" boolean DEFAULT false NOT NULL,
  "caption_visual_quality" boolean DEFAULT false NOT NULL,
  "professional_quality" boolean DEFAULT false NOT NULL,
  "artifact_scan" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "defects" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "repair_plan" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "ai_summary" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "failure_scope" text DEFAULT 'CREATIVE_LOCAL'::text NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_ai_qc_reports');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_ai_repair_queue" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_order_id" uuid NOT NULL,
  "failed_qc_report_id" uuid NOT NULL,
  "attempt" integer NOT NULL,
  "state" text NOT NULL,
  "dominant_problem" text NOT NULL,
  "repair_instruction" jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "failure_scope" text DEFAULT 'CREATIVE_LOCAL'::text NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_ai_repair_queue');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_campaign_burst_plans" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "writer" text NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "phase" text NOT NULL,
  "target_clips" integer NOT NULL,
  "min_distinct_story_families" integer DEFAULT 3 NOT NULL,
  "spacing_min_minutes" integer DEFAULT 30 NOT NULL,
  "spacing_max_minutes" integer DEFAULT 45 NOT NULL,
  "max_daily_share" numeric(4,3) DEFAULT 0.50 NOT NULL,
  "candidate_count" integer DEFAULT 0 NOT NULL,
  "selected_count" integer DEFAULT 0 NOT NULL,
  "ready_count" integer DEFAULT 0 NOT NULL,
  "armed_count" integer DEFAULT 0 NOT NULL,
  "early_signal" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "policy_snapshot" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "rationale" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "valid_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_campaign_burst_plans');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_campaign_contracts" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "campaign_id" text NOT NULL,
  "campaign_name" text NOT NULL,
  "brief_snapshot_id" text,
  "brief_hash" text NOT NULL,
  "decision" text NOT NULL,
  "source_work_allowed" boolean NOT NULL,
  "publish_allowed" boolean NOT NULL,
  "account_snapshot_id" text,
  "capability_snapshot_id" text,
  "requirements" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "valid_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "writer" text
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_campaign_contracts');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_exclusions') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_campaign_exclusions" (
  "campaign_id" text NOT NULL,
  "campaign_name" text,
  "exclusion_type" text NOT NULL,
  "reason" text NOT NULL,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "evidence_hash" text,
  "active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "cleared_at" timestamp with time zone,
  "cleared_reason" text
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_campaign_exclusions');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_market_snapshots') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_campaign_market_snapshots" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "campaign_id" text NOT NULL,
  "campaign_name" text,
  "status" text NOT NULL,
  "accepting" boolean NOT NULL,
  "budget_total_cents" bigint,
  "budget_spent_cents" bigint,
  "remaining_cents" bigint,
  "budget_progress_bps" integer,
  "max_payout_cents" bigint,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "source_url" text,
  "raw" jsonb DEFAULT '{}'::jsonb NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_campaign_market_snapshots');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_campaign_rankings" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "writer" text NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "ranking_stage" text NOT NULL,
  "platform" text DEFAULT ''::text NOT NULL,
  "story_family" text DEFAULT ''::text NOT NULL,
  "decision_bucket" text NOT NULL,
  "hard_gate_state" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "scores" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "penalties" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "final_score" numeric(6,4) DEFAULT 0 NOT NULL,
  "rank_order" integer,
  "rationale" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "valid_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "raw_score" numeric(6,4),
  "robust_score" numeric(6,4),
  "priority_band" text
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_campaign_rankings');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_candidate_moments') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_candidate_moments" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "source_manifest_id" uuid NOT NULL,
  "story_family" text NOT NULL,
  "start_seconds" numeric NOT NULL,
  "end_seconds" numeric NOT NULL,
  "semantic_state" text NOT NULL,
  "verified_story_claim" text,
  "verified_payoff" text,
  "semantic_evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "scores" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "shot_map" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "status" text DEFAULT 'provisional'::text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "writer" text
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_candidate_moments');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_caption_packages') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_caption_packages" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "candidate_moment_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "subtitle_mode" text DEFAULT 'VERBATIM_PHRASE_CHUNKS'::text NOT NULL,
  "onscreen_hook" text,
  "hook_mode" text NOT NULL,
  "post_caption" text NOT NULL,
  "required_hashtags" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "quality_inputs" jsonb NOT NULL,
  "quality_gate" jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_caption_packages');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_creative_quality_audits" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "work_order_id" uuid NOT NULL,
  "render_job_id" uuid,
  "stage" text NOT NULL,
  "status" text NOT NULL,
  "metrics" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "treatment" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "reasons" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_creative_quality_audits');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_creative_work_orders" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "campaign_contract_id" uuid NOT NULL,
  "candidate_moment_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "version" integer DEFAULT 1 NOT NULL,
  "status" text DEFAULT 'ready_to_render'::text NOT NULL,
  "payload" jsonb NOT NULL,
  "dependencies" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "writer" text
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_creative_work_orders');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_forensic_frame_reviews" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "work_order_id" uuid NOT NULL,
  "render_job_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "method" text NOT NULL,
  "sampled_frame_count" integer NOT NULL,
  "expected_overlay_text" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "artifact_free" boolean NOT NULL,
  "artifact_classes_checked" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "observed_artifacts" jsonb DEFAULT '[]'::jsonb NOT NULL,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "reviewed_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_forensic_frame_reviews');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_horizon_actions') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_horizon_actions" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "action_key" text NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid,
  "platform" text NOT NULL,
  "slot_at" timestamp with time zone,
  "action_type" text NOT NULL,
  "ready_inventory_id" uuid,
  "campaign_contract_id" uuid,
  "story_family" text,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "state" text DEFAULT 'PENDING'::text NOT NULL,
  "attempt_count" integer DEFAULT 0 NOT NULL,
  "last_attempt_at" timestamp with time zone,
  "last_error" text,
  "not_before" timestamp with time zone DEFAULT now() NOT NULL,
  "expires_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "v4_ready_asset_id" uuid
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_horizon_actions');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_market_candidates') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_market_candidates" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "writer" text NOT NULL,
  "campaign_id" text,
  "campaign_name" text NOT NULL,
  "market_position" integer,
  "raw_market_evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "coarse_lane" text,
  "triage_state" text NOT NULL,
  "deep_read_required" boolean DEFAULT false NOT NULL,
  "triage_reason" text NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "valid_until" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_market_candidates');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_moment_bank_reviews" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "candidate_moment_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "story_fingerprint" text NOT NULL,
  "payoff_archetype" text NOT NULL,
  "score_inputs" jsonb NOT NULL,
  "ideal_score" numeric NOT NULL,
  "hard_gate" jsonb NOT NULL,
  "portfolio_rank" integer,
  "selection_state" text NOT NULL,
  "rationale" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_moment_bank_reviews');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_money_guard_state') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_money_guard_state" (
  "singleton" boolean DEFAULT true NOT NULL,
  "state" text DEFAULT 'GREEN'::text NOT NULL,
  "freeze_reward_arming" boolean DEFAULT false NOT NULL,
  "active_alert_count" integer DEFAULT 0 NOT NULL,
  "oldest_unresolved_intent_id" uuid,
  "oldest_unresolved_age_minutes" numeric,
  "next_deadline_at" timestamp with time zone,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_money_guard_state');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_performance_observations') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_performance_observations" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "publication_intent_id" uuid NOT NULL,
  "campaign_id" text NOT NULL,
  "story_family" text,
  "platform" text NOT NULL,
  "observed_age_minutes" integer NOT NULL,
  "treatment" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "metrics" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "reward_state" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_performance_observations');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_pipeline_control') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_pipeline_control" (
  "singleton" boolean DEFAULT true NOT NULL,
  "generation" bigint DEFAULT 0 NOT NULL,
  "active_run_id" uuid,
  "active_writer" text,
  "architecture_version" text,
  "lease_expires_at" timestamp with time zone,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_pipeline_control');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_platform_capabilities') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_platform_capabilities" (
  "platform" text NOT NULL,
  "sponsorship_class" text NOT NULL,
  "transport_state" text NOT NULL,
  "provider" text,
  "native_disclosure_state" text,
  "owner_action" text,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "details" jsonb DEFAULT '{}'::jsonb NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_platform_capabilities');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_prepare_dispatches') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_prepare_dispatches" (
  "work_order_id" uuid NOT NULL,
  "state" text DEFAULT 'PENDING'::text NOT NULL,
  "request_id" bigint,
  "attempt_count" integer DEFAULT 0 NOT NULL,
  "last_attempt_at" timestamp with time zone,
  "last_error" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_prepare_dispatches');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_provider_identities') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_provider_identities" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "provider" text NOT NULL,
  "account_key" text NOT NULL,
  "external_id" text NOT NULL,
  "display_name" text,
  "status" text NOT NULL,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_provider_identities');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_provider_readbacks') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_provider_readbacks" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "provider" text NOT NULL,
  "provider_uuid" text NOT NULL,
  "platform" text NOT NULL,
  "provider_post_id" text,
  "scheduled_at" timestamp with time zone,
  "provider_status" text,
  "detailed_status" text,
  "auto_publish" boolean,
  "draft" boolean,
  "public_url" text,
  "raw" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_provider_readbacks');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_publication_intents') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_publication_intents" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "campaign_id" text NOT NULL,
  "campaign_name" text,
  "story_family" text,
  "platform" text NOT NULL,
  "provider" text DEFAULT 'metricool'::text NOT NULL,
  "provider_uuid" text NOT NULL,
  "provider_post_id" text,
  "scheduled_at" timestamp with time zone NOT NULL,
  "submission_deadline_minutes" integer DEFAULT 30 NOT NULL,
  "eligible_for_rewards" boolean DEFAULT true NOT NULL,
  "status" text DEFAULT 'armed'::text NOT NULL,
  "public_url" text,
  "published_at" timestamp with time zone,
  "caption_fingerprint" text,
  "provider_payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "last_reconciled_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_publication_intents');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_quality_circuit_breakers') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_quality_circuit_breakers" (
  "platform" text NOT NULL,
  "failure_scope" text NOT NULL,
  "state" text DEFAULT 'OPEN'::text NOT NULL,
  "renderer_release" text,
  "reason" text NOT NULL,
  "consecutive_failures" integer DEFAULT 1 NOT NULL,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "opened_at" timestamp with time zone DEFAULT now() NOT NULL,
  "last_failure_at" timestamp with time zone DEFAULT now() NOT NULL,
  "closed_at" timestamp with time zone,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_quality_circuit_breakers');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_ready_inventory') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_ready_inventory" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "work_order_id" uuid NOT NULL,
  "render_job_id" uuid,
  "validation_result_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "story_family" text NOT NULL,
  "media_url" text NOT NULL,
  "packaging" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "disclosure_route" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "dependencies" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "valid_until" timestamp with time zone,
  "status" text DEFAULT 'ready'::text NOT NULL,
  "provider_uuid" text,
  "scheduled_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_ready_inventory');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_render_jobs') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_render_jobs" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "github_issue_number" bigint,
  "github_delivery_id" text,
  "workflow_run_id" text,
  "campaign_id" text,
  "campaign_name" text,
  "story_family" text,
  "status" text DEFAULT 'queued'::text NOT NULL,
  "payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "result" jsonb,
  "error" text,
  "sandbox_name" text,
  "active_cpu_ms" bigint,
  "network_ingress_bytes" bigint,
  "network_egress_bytes" bigint,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "started_at" timestamp with time zone,
  "completed_at" timestamp with time zone,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "work_order_id" uuid
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_render_jobs');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_runtime_receipts') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_runtime_receipts" (
  "key" text NOT NULL,
  "payload" jsonb NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_runtime_receipts');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_source_manifests') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_source_manifests" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "source_key" text NOT NULL,
  "source_url" text NOT NULL,
  "rights_state" text NOT NULL,
  "access_state" text NOT NULL,
  "fingerprint" text,
  "metadata" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "writer" text,
  "valid_until" timestamp with time zone
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_source_manifests');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_source_provider_adapters" (
  "provider_key" text NOT NULL,
  "adapter_family" text NOT NULL,
  "state" text NOT NULL,
  "discovery_function" regprocedure,
  "supports_catalog_discovery" boolean DEFAULT false NOT NULL,
  "supports_manifest_refresh" boolean DEFAULT false NOT NULL,
  "supports_private_auth" boolean DEFAULT false NOT NULL,
  "max_source_bytes" bigint,
  "owner_action" text DEFAULT ''::text NOT NULL,
  "capabilities" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_source_provider_adapters');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_submission_jobs') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_submission_jobs" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "campaign_id" text NOT NULL,
  "campaign_name" text,
  "story_family" text,
  "metricool_uuid" text,
  "platform" text NOT NULL,
  "public_url" text NOT NULL,
  "published_at" timestamp with time zone NOT NULL,
  "submission_deadline_minutes" integer DEFAULT 30 NOT NULL,
  "status" text DEFAULT 'queued'::text NOT NULL,
  "result" jsonb,
  "error" text,
  "workflow_run_id" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "started_at" timestamp with time zone,
  "completed_at" timestamp with time zone,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_submission_jobs');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_trend_signals') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_trend_signals" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint NOT NULL,
  "run_id" uuid NOT NULL,
  "writer" text NOT NULL,
  "platform" text NOT NULL,
  "campaign_id" text,
  "topic_key" text NOT NULL,
  "source" text NOT NULL,
  "heat" numeric NOT NULL,
  "velocity" numeric NOT NULL,
  "saturation" numeric NOT NULL,
  "novelty" numeric NOT NULL,
  "audience_adjacent_fit" numeric NOT NULL,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "valid_until" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_trend_signals');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_artifacts" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_id" uuid NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "source_sha256" text NOT NULL,
  "media_sha256" text NOT NULL,
  "brief_version" text NOT NULL,
  "rights_version" text NOT NULL,
  "source_window_start" numeric(12,3) NOT NULL,
  "source_window_end" numeric(12,3) NOT NULL,
  "duration_seconds" numeric(8,3) NOT NULL,
  "render_release" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_artifacts');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_brief_observations" (
  "campaign_contract_id" uuid NOT NULL,
  "document_id" text NOT NULL,
  "baseline_sha256" text NOT NULL,
  "baseline_size_bytes" integer NOT NULL,
  "baseline_attestation" text NOT NULL,
  "status" text DEFAULT 'CURRENT'::text NOT NULL,
  "last_sha256" text,
  "last_size_bytes" integer,
  "observed_at" timestamp with time zone,
  "valid_until" timestamp with time zone,
  "next_check_at" timestamp with time zone DEFAULT now() NOT NULL,
  "lease_epoch" bigint DEFAULT 0 NOT NULL,
  "lease_owner" text,
  "lease_until" timestamp with time zone,
  "last_completed_epoch" bigint,
  "last_error" text,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_brief_observations');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_current_contract" (
  "work_id" uuid NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "source_sha256" text,
  "brief_version" text NOT NULL,
  "rights_version" text NOT NULL,
  "rights_current" boolean NOT NULL,
  "publish_allowed" boolean NOT NULL,
  "budget_state" text NOT NULL,
  "min_video_seconds" numeric(8,3) NOT NULL,
  "max_video_seconds" numeric(8,3),
  "qc_policy_version" text NOT NULL,
  "expected_render_release" text,
  "valid_until" timestamp with time zone NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_current_contract');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_edit_plans" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_id" uuid NOT NULL,
  "revision" integer NOT NULL,
  "candidate_moment_id" uuid NOT NULL,
  "segment_sha256" text NOT NULL,
  "plan_sha256" text NOT NULL,
  "edit_plan" jsonb NOT NULL,
  "post_caption" text NOT NULL,
  "content_class" text NOT NULL,
  "planner_model" text NOT NULL,
  "planner_release" text NOT NULL,
  "registered_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "platform" text NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_edit_plans');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_events') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_events" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_id" uuid NOT NULL,
  "state_version" bigint NOT NULL,
  "from_state" text NOT NULL,
  "event" text NOT NULL,
  "to_state" text NOT NULL,
  "job_id" uuid,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_events');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_exact_final_qc" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "qc_job_id" uuid NOT NULL,
  "work_id" uuid NOT NULL,
  "rendered_media_id" uuid NOT NULL,
  "artifact_id" uuid NOT NULL,
  "media_sha256" text NOT NULL,
  "qc_policy_version" text NOT NULL,
  "verdict" text NOT NULL,
  "qc_verdict_id" uuid NOT NULL,
  "critic_model" text NOT NULL,
  "analysis_id" text NOT NULL,
  "evidence" jsonb NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_exact_final_qc');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_jobs') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_jobs" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_id" uuid NOT NULL,
  "kind" text NOT NULL,
  "idempotency_key" text NOT NULL,
  "status" text DEFAULT 'QUEUED'::text NOT NULL,
  "attempt" integer DEFAULT 0 NOT NULL,
  "max_attempts" integer DEFAULT 3 NOT NULL,
  "not_before" timestamp with time zone DEFAULT now() NOT NULL,
  "lease_owner" text,
  "lease_epoch" bigint DEFAULT 0 NOT NULL,
  "lease_until" timestamp with time zone,
  "failure_class" text,
  "last_error" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_jobs');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_moments') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_moments" (
  "id" uuid NOT NULL,
  "source_work_id" uuid NOT NULL,
  "start_seconds" numeric(12,3) NOT NULL,
  "end_seconds" numeric(12,3) NOT NULL,
  "story_family" text NOT NULL,
  "proposed_story_claim" text NOT NULL,
  "transcript_evidence" jsonb NOT NULL,
  "discovered_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_moments');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_qc_verdicts" (
  "seq" bigint GENERATED ALWAYS AS IDENTITY (SEQUENCE NAME public.momentcircuit_v4_qc_verdicts_seq_seq START WITH 1 INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 CACHE 1 NO CYCLE) NOT NULL,
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "artifact_id" uuid NOT NULL,
  "callback_key" text NOT NULL,
  "verdict" text NOT NULL,
  "qc_policy_version" text NOT NULL,
  "evidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
  "observed_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_qc_verdicts');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_quality_circuits" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "platform" text NOT NULL,
  "lane" text NOT NULL,
  "worker_release" text NOT NULL,
  "status" text NOT NULL,
  "failure_scope" text NOT NULL,
  "reason" text NOT NULL,
  "evidence" jsonb NOT NULL,
  "opened_at" timestamp with time zone DEFAULT now() NOT NULL,
  "closed_at" timestamp with time zone,
  "recovery_artifact_id" uuid
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_quality_circuits');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_ready_assets" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "ready_job_id" uuid NOT NULL,
  "work_id" uuid NOT NULL,
  "platform" text NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "candidate_moment_id" uuid NOT NULL,
  "rendered_media_id" uuid NOT NULL,
  "artifact_id" uuid NOT NULL,
  "media_sha256" text NOT NULL,
  "qc_verdict_id" uuid NOT NULL,
  "edit_plan_id" uuid NOT NULL,
  "post_caption" text NOT NULL,
  "content_class" text NOT NULL,
  "storage_bucket" text NOT NULL,
  "storage_path" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_ready_assets');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_render_requests" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_id" uuid NOT NULL,
  "plan_id" uuid NOT NULL,
  "plan_sha256" text NOT NULL,
  "segment_sha256" text NOT NULL,
  "request_sha256" text NOT NULL,
  "render_request" jsonb NOT NULL,
  "prepared_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_render_requests');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_rendered_media" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "work_id" uuid NOT NULL,
  "render_request_id" uuid NOT NULL,
  "request_sha256" text NOT NULL,
  "artifact_id" uuid NOT NULL,
  "media_sha256" text NOT NULL,
  "storage_bucket" text NOT NULL,
  "storage_path" text NOT NULL,
  "size_bytes" bigint NOT NULL,
  "duration_seconds" numeric(8,3) NOT NULL,
  "width" integer NOT NULL,
  "height" integer NOT NULL,
  "video_codec" text NOT NULL,
  "audio_present" boolean NOT NULL,
  "render_release" text NOT NULL,
  "technical_evidence" jsonb NOT NULL,
  "rendered_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_rendered_media');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_segment_assets" (
  "work_id" uuid NOT NULL,
  "candidate_moment_id" uuid NOT NULL,
  "source_fingerprint" text NOT NULL,
  "source_window_start" numeric(12,3) NOT NULL,
  "source_window_end" numeric(12,3) NOT NULL,
  "duration_seconds" numeric(8,3) NOT NULL,
  "source_sha256" text NOT NULL,
  "size_bytes" bigint NOT NULL,
  "storage_bucket" text NOT NULL,
  "storage_path" text NOT NULL,
  "staged_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_segment_assets');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_source_assets" (
  "source_work_id" uuid NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "source_fingerprint" text NOT NULL,
  "storage_bucket" text NOT NULL,
  "storage_path" text NOT NULL,
  "content_type" text NOT NULL,
  "size_bytes" bigint NOT NULL,
  "full_source_sha256" text NOT NULL,
  "rights_evidence" jsonb NOT NULL,
  "rights_valid_until" timestamp with time zone NOT NULL,
  "registered_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_source_assets');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_source_probes" (
  "source_work_id" uuid NOT NULL,
  "source_sha256" text NOT NULL,
  "duration_seconds" numeric(10,3) NOT NULL,
  "video_codec" text NOT NULL,
  "width" integer NOT NULL,
  "height" integer NOT NULL,
  "evidence" jsonb NOT NULL,
  "probed_by_job_id" uuid NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_source_probes');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_source_requests" (
  "source_work_id" uuid NOT NULL,
  "legacy_manifest_id" uuid NOT NULL,
  "campaign_contract_id" uuid NOT NULL,
  "source_key" text NOT NULL,
  "expected_provider_fingerprint" text NOT NULL,
  "brief_snapshot_id" text NOT NULL,
  "brief_hash" text NOT NULL,
  "rights_state" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "authorization_observed_at" timestamp with time zone NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_source_requests');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_work') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_v4_work" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "business_key" text NOT NULL,
  "platform" text NOT NULL,
  "state" text DEFAULT 'CAMPAIGN_SELECTED'::text NOT NULL,
  "state_version" bigint DEFAULT 0 NOT NULL,
  "campaign_contract_id" uuid,
  "candidate_moment_id" uuid,
  "source_sha256" text,
  "brief_version" text,
  "rights_version" text,
  "media_sha256" text,
  "latest_qc_id" uuid,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  "current_artifact_id" uuid,
  "work_kind" text DEFAULT 'source'::text NOT NULL,
  "parent_source_work_id" uuid,
  "source_fingerprint" text
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_v4_work');
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_validation_results') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TABLE public."momentcircuit_validation_results" (
  "id" uuid DEFAULT gen_random_uuid() NOT NULL,
  "generation" bigint,
  "run_id" uuid,
  "work_order_id" uuid,
  "render_job_id" uuid,
  "variant" text NOT NULL,
  "revision" integer DEFAULT 1 NOT NULL,
  "status" text NOT NULL,
  "failure_class" text,
  "critique" jsonb NOT NULL,
  "evidence" jsonb NOT NULL,
  "reviewed_at" timestamp with time zone DEFAULT now() NOT NULL
);
$halyard_recovered_ddl$;
    new_tables := pg_catalog.array_append(new_tables, 'momentcircuit_validation_results');
  END IF;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public.momentcircuit_render_jobs ADD COLUMN IF NOT EXISTS work_order_id uuid;
$halyard_recovered_ddl$;

  FOR acl IN
    SELECT expected.*, a.atttypid, a.attnotnull, a.attidentity, a.attgenerated,
           pg_catalog.format_type(a.atttypid,a.atttypmod) AS actual_type,
           pg_catalog.pg_get_expr(d.adbin,d.adrelid) AS actual_default
    FROM (VALUES
('momentcircuit_ai_qc_reports','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_ai_qc_reports','generation','bigint',NULL,true,'',''),
('momentcircuit_ai_qc_reports','run_id','uuid',NULL,true,'',''),
('momentcircuit_ai_qc_reports','work_order_id','uuid',NULL,true,'',''),
('momentcircuit_ai_qc_reports','render_job_id','uuid',NULL,true,'',''),
('momentcircuit_ai_qc_reports','platform','text',NULL,true,'',''),
('momentcircuit_ai_qc_reports','exact_final_media_url','text',NULL,true,'',''),
('momentcircuit_ai_qc_reports','analysis_provider','text',NULL,true,'',''),
('momentcircuit_ai_qc_reports','analysis_id','text',NULL,false,'',''),
('momentcircuit_ai_qc_reports','status','text',NULL,true,'',''),
('momentcircuit_ai_qc_reports','exact_final','boolean','true',true,'',''),
('momentcircuit_ai_qc_reports','visual_story_match','boolean','false',true,'',''),
('momentcircuit_ai_qc_reports','caption_visual_quality','boolean','false',true,'',''),
('momentcircuit_ai_qc_reports','professional_quality','boolean','false',true,'',''),
('momentcircuit_ai_qc_reports','artifact_scan','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_ai_qc_reports','defects','jsonb','''[]''::jsonb',true,'',''),
('momentcircuit_ai_qc_reports','repair_plan','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_ai_qc_reports','ai_summary','text',NULL,false,'',''),
('momentcircuit_ai_qc_reports','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_ai_qc_reports','failure_scope','text','''CREATIVE_LOCAL''::text',true,'',''),
('momentcircuit_ai_repair_queue','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_ai_repair_queue','work_order_id','uuid',NULL,true,'',''),
('momentcircuit_ai_repair_queue','failed_qc_report_id','uuid',NULL,true,'',''),
('momentcircuit_ai_repair_queue','attempt','integer',NULL,true,'',''),
('momentcircuit_ai_repair_queue','state','text',NULL,true,'',''),
('momentcircuit_ai_repair_queue','dominant_problem','text',NULL,true,'',''),
('momentcircuit_ai_repair_queue','repair_instruction','jsonb',NULL,true,'',''),
('momentcircuit_ai_repair_queue','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_ai_repair_queue','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_ai_repair_queue','failure_scope','text','''CREATIVE_LOCAL''::text',true,'',''),
('momentcircuit_campaign_burst_plans','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_campaign_burst_plans','generation','bigint',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','run_id','uuid',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','writer','text',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','platform','text',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','phase','text',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','target_clips','integer',NULL,true,'',''),
('momentcircuit_campaign_burst_plans','min_distinct_story_families','integer','3',true,'',''),
('momentcircuit_campaign_burst_plans','spacing_min_minutes','integer','30',true,'',''),
('momentcircuit_campaign_burst_plans','spacing_max_minutes','integer','45',true,'',''),
('momentcircuit_campaign_burst_plans','max_daily_share','numeric(4,3)','0.50',true,'',''),
('momentcircuit_campaign_burst_plans','candidate_count','integer','0',true,'',''),
('momentcircuit_campaign_burst_plans','selected_count','integer','0',true,'',''),
('momentcircuit_campaign_burst_plans','ready_count','integer','0',true,'',''),
('momentcircuit_campaign_burst_plans','armed_count','integer','0',true,'',''),
('momentcircuit_campaign_burst_plans','early_signal','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_burst_plans','policy_snapshot','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_burst_plans','rationale','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_burst_plans','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_campaign_burst_plans','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_burst_plans','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_contracts','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_campaign_contracts','campaign_id','text',NULL,true,'',''),
('momentcircuit_campaign_contracts','campaign_name','text',NULL,true,'',''),
('momentcircuit_campaign_contracts','brief_snapshot_id','text',NULL,false,'',''),
('momentcircuit_campaign_contracts','brief_hash','text',NULL,true,'',''),
('momentcircuit_campaign_contracts','decision','text',NULL,true,'',''),
('momentcircuit_campaign_contracts','source_work_allowed','boolean',NULL,true,'',''),
('momentcircuit_campaign_contracts','publish_allowed','boolean',NULL,true,'',''),
('momentcircuit_campaign_contracts','account_snapshot_id','text',NULL,false,'',''),
('momentcircuit_campaign_contracts','capability_snapshot_id','text',NULL,false,'',''),
('momentcircuit_campaign_contracts','requirements','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_contracts','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_contracts','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_contracts','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_campaign_contracts','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_contracts','generation','bigint',NULL,false,'',''),
('momentcircuit_campaign_contracts','run_id','uuid',NULL,false,'',''),
('momentcircuit_campaign_contracts','writer','text',NULL,false,'',''),
('momentcircuit_campaign_exclusions','campaign_id','text',NULL,true,'',''),
('momentcircuit_campaign_exclusions','campaign_name','text',NULL,false,'',''),
('momentcircuit_campaign_exclusions','exclusion_type','text',NULL,true,'',''),
('momentcircuit_campaign_exclusions','reason','text',NULL,true,'',''),
('momentcircuit_campaign_exclusions','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_exclusions','evidence_hash','text',NULL,false,'',''),
('momentcircuit_campaign_exclusions','active','boolean','true',true,'',''),
('momentcircuit_campaign_exclusions','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_exclusions','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_exclusions','cleared_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_campaign_exclusions','cleared_reason','text',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_campaign_market_snapshots','campaign_id','text',NULL,true,'',''),
('momentcircuit_campaign_market_snapshots','campaign_name','text',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','status','text',NULL,true,'',''),
('momentcircuit_campaign_market_snapshots','accepting','boolean',NULL,true,'',''),
('momentcircuit_campaign_market_snapshots','budget_total_cents','bigint',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','budget_spent_cents','bigint',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','remaining_cents','bigint',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','budget_progress_bps','integer',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','max_payout_cents','bigint',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_market_snapshots','source_url','text',NULL,false,'',''),
('momentcircuit_campaign_market_snapshots','raw','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_rankings','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_campaign_rankings','generation','bigint',NULL,true,'',''),
('momentcircuit_campaign_rankings','run_id','uuid',NULL,true,'',''),
('momentcircuit_campaign_rankings','writer','text',NULL,true,'',''),
('momentcircuit_campaign_rankings','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_campaign_rankings','ranking_stage','text',NULL,true,'',''),
('momentcircuit_campaign_rankings','platform','text','''''::text',true,'',''),
('momentcircuit_campaign_rankings','story_family','text','''''::text',true,'',''),
('momentcircuit_campaign_rankings','decision_bucket','text',NULL,true,'',''),
('momentcircuit_campaign_rankings','hard_gate_state','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_rankings','scores','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_rankings','penalties','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_rankings','final_score','numeric(6,4)','0',true,'',''),
('momentcircuit_campaign_rankings','rank_order','integer',NULL,false,'',''),
('momentcircuit_campaign_rankings','rationale','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_campaign_rankings','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_campaign_rankings','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_rankings','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_campaign_rankings','raw_score','numeric(6,4)',NULL,false,'',''),
('momentcircuit_campaign_rankings','robust_score','numeric(6,4)',NULL,false,'',''),
('momentcircuit_campaign_rankings','priority_band','text',NULL,false,'',''),
('momentcircuit_candidate_moments','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_candidate_moments','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_candidate_moments','source_manifest_id','uuid',NULL,true,'',''),
('momentcircuit_candidate_moments','story_family','text',NULL,true,'',''),
('momentcircuit_candidate_moments','start_seconds','numeric',NULL,true,'',''),
('momentcircuit_candidate_moments','end_seconds','numeric',NULL,true,'',''),
('momentcircuit_candidate_moments','semantic_state','text',NULL,true,'',''),
('momentcircuit_candidate_moments','verified_story_claim','text',NULL,false,'',''),
('momentcircuit_candidate_moments','verified_payoff','text',NULL,false,'',''),
('momentcircuit_candidate_moments','semantic_evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_candidate_moments','scores','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_candidate_moments','shot_map','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_candidate_moments','status','text','''provisional''::text',true,'',''),
('momentcircuit_candidate_moments','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_candidate_moments','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_candidate_moments','generation','bigint',NULL,false,'',''),
('momentcircuit_candidate_moments','run_id','uuid',NULL,false,'',''),
('momentcircuit_candidate_moments','writer','text',NULL,false,'',''),
('momentcircuit_caption_packages','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_caption_packages','generation','bigint',NULL,true,'',''),
('momentcircuit_caption_packages','run_id','uuid',NULL,true,'',''),
('momentcircuit_caption_packages','candidate_moment_id','uuid',NULL,true,'',''),
('momentcircuit_caption_packages','platform','text',NULL,true,'',''),
('momentcircuit_caption_packages','subtitle_mode','text','''VERBATIM_PHRASE_CHUNKS''::text',true,'',''),
('momentcircuit_caption_packages','onscreen_hook','text',NULL,false,'',''),
('momentcircuit_caption_packages','hook_mode','text',NULL,true,'',''),
('momentcircuit_caption_packages','post_caption','text',NULL,true,'',''),
('momentcircuit_caption_packages','required_hashtags','jsonb','''[]''::jsonb',true,'',''),
('momentcircuit_caption_packages','quality_inputs','jsonb',NULL,true,'',''),
('momentcircuit_caption_packages','quality_gate','jsonb',NULL,true,'',''),
('momentcircuit_caption_packages','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_caption_packages','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_creative_quality_audits','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_creative_quality_audits','generation','bigint',NULL,true,'',''),
('momentcircuit_creative_quality_audits','run_id','uuid',NULL,true,'',''),
('momentcircuit_creative_quality_audits','work_order_id','uuid',NULL,true,'',''),
('momentcircuit_creative_quality_audits','render_job_id','uuid',NULL,false,'',''),
('momentcircuit_creative_quality_audits','stage','text',NULL,true,'',''),
('momentcircuit_creative_quality_audits','status','text',NULL,true,'',''),
('momentcircuit_creative_quality_audits','metrics','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_creative_quality_audits','treatment','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_creative_quality_audits','reasons','jsonb','''[]''::jsonb',true,'',''),
('momentcircuit_creative_quality_audits','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_creative_work_orders','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_creative_work_orders','generation','bigint',NULL,false,'',''),
('momentcircuit_creative_work_orders','run_id','uuid',NULL,false,'',''),
('momentcircuit_creative_work_orders','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_creative_work_orders','candidate_moment_id','uuid',NULL,true,'',''),
('momentcircuit_creative_work_orders','platform','text',NULL,true,'',''),
('momentcircuit_creative_work_orders','version','integer','1',true,'',''),
('momentcircuit_creative_work_orders','status','text','''ready_to_render''::text',true,'',''),
('momentcircuit_creative_work_orders','payload','jsonb',NULL,true,'',''),
('momentcircuit_creative_work_orders','dependencies','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_creative_work_orders','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_creative_work_orders','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_creative_work_orders','writer','text',NULL,false,'',''),
('momentcircuit_forensic_frame_reviews','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_forensic_frame_reviews','generation','bigint',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','run_id','uuid',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','work_order_id','uuid',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','render_job_id','uuid',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','platform','text',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','method','text',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','sampled_frame_count','integer',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','expected_overlay_text','jsonb','''[]''::jsonb',true,'',''),
('momentcircuit_forensic_frame_reviews','artifact_free','boolean',NULL,true,'',''),
('momentcircuit_forensic_frame_reviews','artifact_classes_checked','jsonb','''[]''::jsonb',true,'',''),
('momentcircuit_forensic_frame_reviews','observed_artifacts','jsonb','''[]''::jsonb',true,'',''),
('momentcircuit_forensic_frame_reviews','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_forensic_frame_reviews','reviewed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_horizon_actions','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_horizon_actions','action_key','text',NULL,true,'',''),
('momentcircuit_horizon_actions','generation','bigint',NULL,true,'',''),
('momentcircuit_horizon_actions','run_id','uuid',NULL,false,'',''),
('momentcircuit_horizon_actions','platform','text',NULL,true,'',''),
('momentcircuit_horizon_actions','slot_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_horizon_actions','action_type','text',NULL,true,'',''),
('momentcircuit_horizon_actions','ready_inventory_id','uuid',NULL,false,'',''),
('momentcircuit_horizon_actions','campaign_contract_id','uuid',NULL,false,'',''),
('momentcircuit_horizon_actions','story_family','text',NULL,false,'',''),
('momentcircuit_horizon_actions','payload','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_horizon_actions','state','text','''PENDING''::text',true,'',''),
('momentcircuit_horizon_actions','attempt_count','integer','0',true,'',''),
('momentcircuit_horizon_actions','last_attempt_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_horizon_actions','last_error','text',NULL,false,'',''),
('momentcircuit_horizon_actions','not_before','timestamp with time zone','now()',true,'',''),
('momentcircuit_horizon_actions','expires_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_horizon_actions','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_horizon_actions','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_horizon_actions','v4_ready_asset_id','uuid',NULL,false,'',''),
('momentcircuit_market_candidates','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_market_candidates','generation','bigint',NULL,true,'',''),
('momentcircuit_market_candidates','run_id','uuid',NULL,true,'',''),
('momentcircuit_market_candidates','writer','text',NULL,true,'',''),
('momentcircuit_market_candidates','campaign_id','text',NULL,false,'',''),
('momentcircuit_market_candidates','campaign_name','text',NULL,true,'',''),
('momentcircuit_market_candidates','market_position','integer',NULL,false,'',''),
('momentcircuit_market_candidates','raw_market_evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_market_candidates','coarse_lane','text',NULL,false,'',''),
('momentcircuit_market_candidates','triage_state','text',NULL,true,'',''),
('momentcircuit_market_candidates','deep_read_required','boolean','false',true,'',''),
('momentcircuit_market_candidates','triage_reason','text',NULL,true,'',''),
('momentcircuit_market_candidates','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_market_candidates','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_market_candidates','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_market_candidates','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_moment_bank_reviews','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_moment_bank_reviews','generation','bigint',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','run_id','uuid',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','candidate_moment_id','uuid',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','platform','text',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','story_fingerprint','text',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','payoff_archetype','text',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','score_inputs','jsonb',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','ideal_score','numeric',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','hard_gate','jsonb',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','portfolio_rank','integer',NULL,false,'',''),
('momentcircuit_moment_bank_reviews','selection_state','text',NULL,true,'',''),
('momentcircuit_moment_bank_reviews','rationale','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_moment_bank_reviews','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_moment_bank_reviews','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_money_guard_state','singleton','boolean','true',true,'',''),
('momentcircuit_money_guard_state','state','text','''GREEN''::text',true,'',''),
('momentcircuit_money_guard_state','freeze_reward_arming','boolean','false',true,'',''),
('momentcircuit_money_guard_state','active_alert_count','integer','0',true,'',''),
('momentcircuit_money_guard_state','oldest_unresolved_intent_id','uuid',NULL,false,'',''),
('momentcircuit_money_guard_state','oldest_unresolved_age_minutes','numeric',NULL,false,'',''),
('momentcircuit_money_guard_state','next_deadline_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_money_guard_state','payload','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_money_guard_state','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_performance_observations','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_performance_observations','publication_intent_id','uuid',NULL,true,'',''),
('momentcircuit_performance_observations','campaign_id','text',NULL,true,'',''),
('momentcircuit_performance_observations','story_family','text',NULL,false,'',''),
('momentcircuit_performance_observations','platform','text',NULL,true,'',''),
('momentcircuit_performance_observations','observed_age_minutes','integer',NULL,true,'',''),
('momentcircuit_performance_observations','treatment','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_performance_observations','metrics','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_performance_observations','reward_state','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_performance_observations','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_performance_observations','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_pipeline_control','singleton','boolean','true',true,'',''),
('momentcircuit_pipeline_control','generation','bigint','0',true,'',''),
('momentcircuit_pipeline_control','active_run_id','uuid',NULL,false,'',''),
('momentcircuit_pipeline_control','active_writer','text',NULL,false,'',''),
('momentcircuit_pipeline_control','architecture_version','text',NULL,false,'',''),
('momentcircuit_pipeline_control','lease_expires_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_pipeline_control','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_platform_capabilities','platform','text',NULL,true,'',''),
('momentcircuit_platform_capabilities','sponsorship_class','text',NULL,true,'',''),
('momentcircuit_platform_capabilities','transport_state','text',NULL,true,'',''),
('momentcircuit_platform_capabilities','provider','text',NULL,false,'',''),
('momentcircuit_platform_capabilities','native_disclosure_state','text',NULL,false,'',''),
('momentcircuit_platform_capabilities','owner_action','text',NULL,false,'',''),
('momentcircuit_platform_capabilities','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_platform_capabilities','details','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_prepare_dispatches','work_order_id','uuid',NULL,true,'',''),
('momentcircuit_prepare_dispatches','state','text','''PENDING''::text',true,'',''),
('momentcircuit_prepare_dispatches','request_id','bigint',NULL,false,'',''),
('momentcircuit_prepare_dispatches','attempt_count','integer','0',true,'',''),
('momentcircuit_prepare_dispatches','last_attempt_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_prepare_dispatches','last_error','text',NULL,false,'',''),
('momentcircuit_prepare_dispatches','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_provider_identities','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_provider_identities','provider','text',NULL,true,'',''),
('momentcircuit_provider_identities','account_key','text',NULL,true,'',''),
('momentcircuit_provider_identities','external_id','text',NULL,true,'',''),
('momentcircuit_provider_identities','display_name','text',NULL,false,'',''),
('momentcircuit_provider_identities','status','text',NULL,true,'',''),
('momentcircuit_provider_identities','metadata','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_provider_identities','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_provider_readbacks','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_provider_readbacks','provider','text',NULL,true,'',''),
('momentcircuit_provider_readbacks','provider_uuid','text',NULL,true,'',''),
('momentcircuit_provider_readbacks','platform','text',NULL,true,'',''),
('momentcircuit_provider_readbacks','provider_post_id','text',NULL,false,'',''),
('momentcircuit_provider_readbacks','scheduled_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_provider_readbacks','provider_status','text',NULL,false,'',''),
('momentcircuit_provider_readbacks','detailed_status','text',NULL,false,'',''),
('momentcircuit_provider_readbacks','auto_publish','boolean',NULL,false,'',''),
('momentcircuit_provider_readbacks','draft','boolean',NULL,false,'',''),
('momentcircuit_provider_readbacks','public_url','text',NULL,false,'',''),
('momentcircuit_provider_readbacks','raw','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_provider_readbacks','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_provider_readbacks','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_publication_intents','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_publication_intents','generation','bigint',NULL,false,'',''),
('momentcircuit_publication_intents','run_id','uuid',NULL,false,'',''),
('momentcircuit_publication_intents','campaign_id','text',NULL,true,'',''),
('momentcircuit_publication_intents','campaign_name','text',NULL,false,'',''),
('momentcircuit_publication_intents','story_family','text',NULL,false,'',''),
('momentcircuit_publication_intents','platform','text',NULL,true,'',''),
('momentcircuit_publication_intents','provider','text','''metricool''::text',true,'',''),
('momentcircuit_publication_intents','provider_uuid','text',NULL,true,'',''),
('momentcircuit_publication_intents','provider_post_id','text',NULL,false,'',''),
('momentcircuit_publication_intents','scheduled_at','timestamp with time zone',NULL,true,'',''),
('momentcircuit_publication_intents','submission_deadline_minutes','integer','30',true,'',''),
('momentcircuit_publication_intents','eligible_for_rewards','boolean','true',true,'',''),
('momentcircuit_publication_intents','status','text','''armed''::text',true,'',''),
('momentcircuit_publication_intents','public_url','text',NULL,false,'',''),
('momentcircuit_publication_intents','published_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_publication_intents','caption_fingerprint','text',NULL,false,'',''),
('momentcircuit_publication_intents','provider_payload','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_publication_intents','last_reconciled_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_publication_intents','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_publication_intents','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_quality_circuit_breakers','platform','text',NULL,true,'',''),
('momentcircuit_quality_circuit_breakers','failure_scope','text',NULL,true,'',''),
('momentcircuit_quality_circuit_breakers','state','text','''OPEN''::text',true,'',''),
('momentcircuit_quality_circuit_breakers','renderer_release','text',NULL,false,'',''),
('momentcircuit_quality_circuit_breakers','reason','text',NULL,true,'',''),
('momentcircuit_quality_circuit_breakers','consecutive_failures','integer','1',true,'',''),
('momentcircuit_quality_circuit_breakers','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_quality_circuit_breakers','opened_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_quality_circuit_breakers','last_failure_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_quality_circuit_breakers','closed_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_quality_circuit_breakers','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_ready_inventory','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_ready_inventory','generation','bigint',NULL,false,'',''),
('momentcircuit_ready_inventory','run_id','uuid',NULL,false,'',''),
('momentcircuit_ready_inventory','work_order_id','uuid',NULL,true,'',''),
('momentcircuit_ready_inventory','render_job_id','uuid',NULL,false,'',''),
('momentcircuit_ready_inventory','validation_result_id','uuid',NULL,true,'',''),
('momentcircuit_ready_inventory','platform','text',NULL,true,'',''),
('momentcircuit_ready_inventory','story_family','text',NULL,true,'',''),
('momentcircuit_ready_inventory','media_url','text',NULL,true,'',''),
('momentcircuit_ready_inventory','packaging','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_ready_inventory','disclosure_route','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_ready_inventory','dependencies','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_ready_inventory','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_ready_inventory','status','text','''ready''::text',true,'',''),
('momentcircuit_ready_inventory','provider_uuid','text',NULL,false,'',''),
('momentcircuit_ready_inventory','scheduled_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_ready_inventory','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_ready_inventory','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_render_jobs','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_render_jobs','github_issue_number','bigint',NULL,false,'',''),
('momentcircuit_render_jobs','github_delivery_id','text',NULL,false,'',''),
('momentcircuit_render_jobs','workflow_run_id','text',NULL,false,'',''),
('momentcircuit_render_jobs','campaign_id','text',NULL,false,'',''),
('momentcircuit_render_jobs','campaign_name','text',NULL,false,'',''),
('momentcircuit_render_jobs','story_family','text',NULL,false,'',''),
('momentcircuit_render_jobs','status','text','''queued''::text',true,'',''),
('momentcircuit_render_jobs','payload','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_render_jobs','result','jsonb',NULL,false,'',''),
('momentcircuit_render_jobs','error','text',NULL,false,'',''),
('momentcircuit_render_jobs','sandbox_name','text',NULL,false,'',''),
('momentcircuit_render_jobs','active_cpu_ms','bigint',NULL,false,'',''),
('momentcircuit_render_jobs','network_ingress_bytes','bigint',NULL,false,'',''),
('momentcircuit_render_jobs','network_egress_bytes','bigint',NULL,false,'',''),
('momentcircuit_render_jobs','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_render_jobs','started_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_render_jobs','completed_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_render_jobs','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_render_jobs','work_order_id','uuid',NULL,false,'',''),
('momentcircuit_runtime_receipts','key','text',NULL,true,'',''),
('momentcircuit_runtime_receipts','payload','jsonb',NULL,true,'',''),
('momentcircuit_runtime_receipts','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_source_manifests','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_source_manifests','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_source_manifests','source_key','text',NULL,true,'',''),
('momentcircuit_source_manifests','source_url','text',NULL,true,'',''),
('momentcircuit_source_manifests','rights_state','text',NULL,true,'',''),
('momentcircuit_source_manifests','access_state','text',NULL,true,'',''),
('momentcircuit_source_manifests','fingerprint','text',NULL,false,'',''),
('momentcircuit_source_manifests','metadata','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_source_manifests','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_source_manifests','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_source_manifests','generation','bigint',NULL,false,'',''),
('momentcircuit_source_manifests','run_id','uuid',NULL,false,'',''),
('momentcircuit_source_manifests','writer','text',NULL,false,'',''),
('momentcircuit_source_manifests','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_source_provider_adapters','provider_key','text',NULL,true,'',''),
('momentcircuit_source_provider_adapters','adapter_family','text',NULL,true,'',''),
('momentcircuit_source_provider_adapters','state','text',NULL,true,'',''),
('momentcircuit_source_provider_adapters','discovery_function','regprocedure',NULL,false,'',''),
('momentcircuit_source_provider_adapters','supports_catalog_discovery','boolean','false',true,'',''),
('momentcircuit_source_provider_adapters','supports_manifest_refresh','boolean','false',true,'',''),
('momentcircuit_source_provider_adapters','supports_private_auth','boolean','false',true,'',''),
('momentcircuit_source_provider_adapters','max_source_bytes','bigint',NULL,false,'',''),
('momentcircuit_source_provider_adapters','owner_action','text','''''::text',true,'',''),
('momentcircuit_source_provider_adapters','capabilities','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_source_provider_adapters','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_source_provider_adapters','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_submission_jobs','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_submission_jobs','campaign_id','text',NULL,true,'',''),
('momentcircuit_submission_jobs','campaign_name','text',NULL,false,'',''),
('momentcircuit_submission_jobs','story_family','text',NULL,false,'',''),
('momentcircuit_submission_jobs','metricool_uuid','text',NULL,false,'',''),
('momentcircuit_submission_jobs','platform','text',NULL,true,'',''),
('momentcircuit_submission_jobs','public_url','text',NULL,true,'',''),
('momentcircuit_submission_jobs','published_at','timestamp with time zone',NULL,true,'',''),
('momentcircuit_submission_jobs','submission_deadline_minutes','integer','30',true,'',''),
('momentcircuit_submission_jobs','status','text','''queued''::text',true,'',''),
('momentcircuit_submission_jobs','result','jsonb',NULL,false,'',''),
('momentcircuit_submission_jobs','error','text',NULL,false,'',''),
('momentcircuit_submission_jobs','workflow_run_id','text',NULL,false,'',''),
('momentcircuit_submission_jobs','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_submission_jobs','started_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_submission_jobs','completed_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_submission_jobs','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_trend_signals','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_trend_signals','generation','bigint',NULL,true,'',''),
('momentcircuit_trend_signals','run_id','uuid',NULL,true,'',''),
('momentcircuit_trend_signals','writer','text',NULL,true,'',''),
('momentcircuit_trend_signals','platform','text',NULL,true,'',''),
('momentcircuit_trend_signals','campaign_id','text',NULL,false,'',''),
('momentcircuit_trend_signals','topic_key','text',NULL,true,'',''),
('momentcircuit_trend_signals','source','text',NULL,true,'',''),
('momentcircuit_trend_signals','heat','numeric',NULL,true,'',''),
('momentcircuit_trend_signals','velocity','numeric',NULL,true,'',''),
('momentcircuit_trend_signals','saturation','numeric',NULL,true,'',''),
('momentcircuit_trend_signals','novelty','numeric',NULL,true,'',''),
('momentcircuit_trend_signals','audience_adjacent_fit','numeric',NULL,true,'',''),
('momentcircuit_trend_signals','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_trend_signals','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_trend_signals','valid_until','timestamp with time zone',NULL,true,'',''),
('momentcircuit_trend_signals','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_trend_signals','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_artifacts','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_artifacts','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_artifacts','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_v4_artifacts','source_sha256','text',NULL,true,'',''),
('momentcircuit_v4_artifacts','media_sha256','text',NULL,true,'',''),
('momentcircuit_v4_artifacts','brief_version','text',NULL,true,'',''),
('momentcircuit_v4_artifacts','rights_version','text',NULL,true,'',''),
('momentcircuit_v4_artifacts','source_window_start','numeric(12,3)',NULL,true,'',''),
('momentcircuit_v4_artifacts','source_window_end','numeric(12,3)',NULL,true,'',''),
('momentcircuit_v4_artifacts','duration_seconds','numeric(8,3)',NULL,true,'',''),
('momentcircuit_v4_artifacts','render_release','text',NULL,true,'',''),
('momentcircuit_v4_artifacts','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_brief_observations','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_v4_brief_observations','document_id','text',NULL,true,'',''),
('momentcircuit_v4_brief_observations','baseline_sha256','text',NULL,true,'',''),
('momentcircuit_v4_brief_observations','baseline_size_bytes','integer',NULL,true,'',''),
('momentcircuit_v4_brief_observations','baseline_attestation','text',NULL,true,'',''),
('momentcircuit_v4_brief_observations','status','text','''CURRENT''::text',true,'',''),
('momentcircuit_v4_brief_observations','last_sha256','text',NULL,false,'',''),
('momentcircuit_v4_brief_observations','last_size_bytes','integer',NULL,false,'',''),
('momentcircuit_v4_brief_observations','observed_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_v4_brief_observations','valid_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_v4_brief_observations','next_check_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_brief_observations','lease_epoch','bigint','0',true,'',''),
('momentcircuit_v4_brief_observations','lease_owner','text',NULL,false,'',''),
('momentcircuit_v4_brief_observations','lease_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_v4_brief_observations','last_completed_epoch','bigint',NULL,false,'',''),
('momentcircuit_v4_brief_observations','last_error','text',NULL,false,'',''),
('momentcircuit_v4_brief_observations','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_current_contract','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_current_contract','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_v4_current_contract','source_sha256','text',NULL,false,'',''),
('momentcircuit_v4_current_contract','brief_version','text',NULL,true,'',''),
('momentcircuit_v4_current_contract','rights_version','text',NULL,true,'',''),
('momentcircuit_v4_current_contract','rights_current','boolean',NULL,true,'',''),
('momentcircuit_v4_current_contract','publish_allowed','boolean',NULL,true,'',''),
('momentcircuit_v4_current_contract','budget_state','text',NULL,true,'',''),
('momentcircuit_v4_current_contract','min_video_seconds','numeric(8,3)',NULL,true,'',''),
('momentcircuit_v4_current_contract','max_video_seconds','numeric(8,3)',NULL,false,'',''),
('momentcircuit_v4_current_contract','qc_policy_version','text',NULL,true,'',''),
('momentcircuit_v4_current_contract','expected_render_release','text',NULL,false,'',''),
('momentcircuit_v4_current_contract','valid_until','timestamp with time zone',NULL,true,'',''),
('momentcircuit_v4_current_contract','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_current_contract','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_edit_plans','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_edit_plans','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_edit_plans','revision','integer',NULL,true,'',''),
('momentcircuit_v4_edit_plans','candidate_moment_id','uuid',NULL,true,'',''),
('momentcircuit_v4_edit_plans','segment_sha256','text',NULL,true,'',''),
('momentcircuit_v4_edit_plans','plan_sha256','text',NULL,true,'',''),
('momentcircuit_v4_edit_plans','edit_plan','jsonb',NULL,true,'',''),
('momentcircuit_v4_edit_plans','post_caption','text',NULL,true,'',''),
('momentcircuit_v4_edit_plans','content_class','text',NULL,true,'',''),
('momentcircuit_v4_edit_plans','planner_model','text',NULL,true,'',''),
('momentcircuit_v4_edit_plans','planner_release','text',NULL,true,'',''),
('momentcircuit_v4_edit_plans','registered_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_edit_plans','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_edit_plans','platform','text',NULL,true,'',''),
('momentcircuit_v4_events','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_events','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_events','state_version','bigint',NULL,true,'',''),
('momentcircuit_v4_events','from_state','text',NULL,true,'',''),
('momentcircuit_v4_events','event','text',NULL,true,'',''),
('momentcircuit_v4_events','to_state','text',NULL,true,'',''),
('momentcircuit_v4_events','job_id','uuid',NULL,false,'',''),
('momentcircuit_v4_events','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_v4_events','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_exact_final_qc','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_exact_final_qc','qc_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','rendered_media_id','uuid',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','artifact_id','uuid',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','media_sha256','text',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','qc_policy_version','text',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','verdict','text',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','qc_verdict_id','uuid',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','critic_model','text',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','analysis_id','text',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','evidence','jsonb',NULL,true,'',''),
('momentcircuit_v4_exact_final_qc','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_jobs','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_jobs','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_jobs','kind','text',NULL,true,'',''),
('momentcircuit_v4_jobs','idempotency_key','text',NULL,true,'',''),
('momentcircuit_v4_jobs','status','text','''QUEUED''::text',true,'',''),
('momentcircuit_v4_jobs','attempt','integer','0',true,'',''),
('momentcircuit_v4_jobs','max_attempts','integer','3',true,'',''),
('momentcircuit_v4_jobs','not_before','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_jobs','lease_owner','text',NULL,false,'',''),
('momentcircuit_v4_jobs','lease_epoch','bigint','0',true,'',''),
('momentcircuit_v4_jobs','lease_until','timestamp with time zone',NULL,false,'',''),
('momentcircuit_v4_jobs','failure_class','text',NULL,false,'',''),
('momentcircuit_v4_jobs','last_error','text',NULL,false,'',''),
('momentcircuit_v4_jobs','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_jobs','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_moments','id','uuid',NULL,true,'',''),
('momentcircuit_v4_moments','source_work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_moments','start_seconds','numeric(12,3)',NULL,true,'',''),
('momentcircuit_v4_moments','end_seconds','numeric(12,3)',NULL,true,'',''),
('momentcircuit_v4_moments','story_family','text',NULL,true,'',''),
('momentcircuit_v4_moments','proposed_story_claim','text',NULL,true,'',''),
('momentcircuit_v4_moments','transcript_evidence','jsonb',NULL,true,'',''),
('momentcircuit_v4_moments','discovered_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_moments','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_qc_verdicts','seq','bigint',NULL,true,'a',''),
('momentcircuit_v4_qc_verdicts','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_qc_verdicts','artifact_id','uuid',NULL,true,'',''),
('momentcircuit_v4_qc_verdicts','callback_key','text',NULL,true,'',''),
('momentcircuit_v4_qc_verdicts','verdict','text',NULL,true,'',''),
('momentcircuit_v4_qc_verdicts','qc_policy_version','text',NULL,true,'',''),
('momentcircuit_v4_qc_verdicts','evidence','jsonb','''{}''::jsonb',true,'',''),
('momentcircuit_v4_qc_verdicts','observed_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_quality_circuits','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_quality_circuits','platform','text',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','lane','text',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','worker_release','text',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','status','text',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','failure_scope','text',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','reason','text',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','evidence','jsonb',NULL,true,'',''),
('momentcircuit_v4_quality_circuits','opened_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_quality_circuits','closed_at','timestamp with time zone',NULL,false,'',''),
('momentcircuit_v4_quality_circuits','recovery_artifact_id','uuid',NULL,false,'',''),
('momentcircuit_v4_ready_assets','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_ready_assets','ready_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','platform','text',NULL,true,'',''),
('momentcircuit_v4_ready_assets','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','candidate_moment_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','rendered_media_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','artifact_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','media_sha256','text',NULL,true,'',''),
('momentcircuit_v4_ready_assets','qc_verdict_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','edit_plan_id','uuid',NULL,true,'',''),
('momentcircuit_v4_ready_assets','post_caption','text',NULL,true,'',''),
('momentcircuit_v4_ready_assets','content_class','text',NULL,true,'',''),
('momentcircuit_v4_ready_assets','storage_bucket','text',NULL,true,'',''),
('momentcircuit_v4_ready_assets','storage_path','text',NULL,true,'',''),
('momentcircuit_v4_ready_assets','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_render_requests','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_render_requests','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_render_requests','plan_id','uuid',NULL,true,'',''),
('momentcircuit_v4_render_requests','plan_sha256','text',NULL,true,'',''),
('momentcircuit_v4_render_requests','segment_sha256','text',NULL,true,'',''),
('momentcircuit_v4_render_requests','request_sha256','text',NULL,true,'',''),
('momentcircuit_v4_render_requests','render_request','jsonb',NULL,true,'',''),
('momentcircuit_v4_render_requests','prepared_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_render_requests','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_rendered_media','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_rendered_media','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_rendered_media','render_request_id','uuid',NULL,true,'',''),
('momentcircuit_v4_rendered_media','request_sha256','text',NULL,true,'',''),
('momentcircuit_v4_rendered_media','artifact_id','uuid',NULL,true,'',''),
('momentcircuit_v4_rendered_media','media_sha256','text',NULL,true,'',''),
('momentcircuit_v4_rendered_media','storage_bucket','text',NULL,true,'',''),
('momentcircuit_v4_rendered_media','storage_path','text',NULL,true,'',''),
('momentcircuit_v4_rendered_media','size_bytes','bigint',NULL,true,'',''),
('momentcircuit_v4_rendered_media','duration_seconds','numeric(8,3)',NULL,true,'',''),
('momentcircuit_v4_rendered_media','width','integer',NULL,true,'',''),
('momentcircuit_v4_rendered_media','height','integer',NULL,true,'',''),
('momentcircuit_v4_rendered_media','video_codec','text',NULL,true,'',''),
('momentcircuit_v4_rendered_media','audio_present','boolean',NULL,true,'',''),
('momentcircuit_v4_rendered_media','render_release','text',NULL,true,'',''),
('momentcircuit_v4_rendered_media','technical_evidence','jsonb',NULL,true,'',''),
('momentcircuit_v4_rendered_media','rendered_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_rendered_media','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_segment_assets','work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_segment_assets','candidate_moment_id','uuid',NULL,true,'',''),
('momentcircuit_v4_segment_assets','source_fingerprint','text',NULL,true,'',''),
('momentcircuit_v4_segment_assets','source_window_start','numeric(12,3)',NULL,true,'',''),
('momentcircuit_v4_segment_assets','source_window_end','numeric(12,3)',NULL,true,'',''),
('momentcircuit_v4_segment_assets','duration_seconds','numeric(8,3)',NULL,true,'',''),
('momentcircuit_v4_segment_assets','source_sha256','text',NULL,true,'',''),
('momentcircuit_v4_segment_assets','size_bytes','bigint',NULL,true,'',''),
('momentcircuit_v4_segment_assets','storage_bucket','text',NULL,true,'',''),
('momentcircuit_v4_segment_assets','storage_path','text',NULL,true,'',''),
('momentcircuit_v4_segment_assets','staged_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_segment_assets','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_source_assets','source_work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_assets','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_assets','source_fingerprint','text',NULL,true,'',''),
('momentcircuit_v4_source_assets','storage_bucket','text',NULL,true,'',''),
('momentcircuit_v4_source_assets','storage_path','text',NULL,true,'',''),
('momentcircuit_v4_source_assets','content_type','text',NULL,true,'',''),
('momentcircuit_v4_source_assets','size_bytes','bigint',NULL,true,'',''),
('momentcircuit_v4_source_assets','full_source_sha256','text',NULL,true,'',''),
('momentcircuit_v4_source_assets','rights_evidence','jsonb',NULL,true,'',''),
('momentcircuit_v4_source_assets','rights_valid_until','timestamp with time zone',NULL,true,'',''),
('momentcircuit_v4_source_assets','registered_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_assets','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_source_probes','source_work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_probes','source_sha256','text',NULL,true,'',''),
('momentcircuit_v4_source_probes','duration_seconds','numeric(10,3)',NULL,true,'',''),
('momentcircuit_v4_source_probes','video_codec','text',NULL,true,'',''),
('momentcircuit_v4_source_probes','width','integer',NULL,true,'',''),
('momentcircuit_v4_source_probes','height','integer',NULL,true,'',''),
('momentcircuit_v4_source_probes','evidence','jsonb',NULL,true,'',''),
('momentcircuit_v4_source_probes','probed_by_job_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_probes','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_source_requests','source_work_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_requests','legacy_manifest_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_requests','campaign_contract_id','uuid',NULL,true,'',''),
('momentcircuit_v4_source_requests','source_key','text',NULL,true,'',''),
('momentcircuit_v4_source_requests','expected_provider_fingerprint','text',NULL,true,'',''),
('momentcircuit_v4_source_requests','brief_snapshot_id','text',NULL,true,'',''),
('momentcircuit_v4_source_requests','brief_hash','text',NULL,true,'',''),
('momentcircuit_v4_source_requests','rights_state','text',NULL,true,'',''),
('momentcircuit_v4_source_requests','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_source_requests','authorization_observed_at','timestamp with time zone',NULL,true,'',''),
('momentcircuit_v4_work','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_v4_work','business_key','text',NULL,true,'',''),
('momentcircuit_v4_work','platform','text',NULL,true,'',''),
('momentcircuit_v4_work','state','text','''CAMPAIGN_SELECTED''::text',true,'',''),
('momentcircuit_v4_work','state_version','bigint','0',true,'',''),
('momentcircuit_v4_work','campaign_contract_id','uuid',NULL,false,'',''),
('momentcircuit_v4_work','candidate_moment_id','uuid',NULL,false,'',''),
('momentcircuit_v4_work','source_sha256','text',NULL,false,'',''),
('momentcircuit_v4_work','brief_version','text',NULL,false,'',''),
('momentcircuit_v4_work','rights_version','text',NULL,false,'',''),
('momentcircuit_v4_work','media_sha256','text',NULL,false,'',''),
('momentcircuit_v4_work','latest_qc_id','uuid',NULL,false,'',''),
('momentcircuit_v4_work','created_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_work','updated_at','timestamp with time zone','now()',true,'',''),
('momentcircuit_v4_work','current_artifact_id','uuid',NULL,false,'',''),
('momentcircuit_v4_work','work_kind','text','''source''::text',true,'',''),
('momentcircuit_v4_work','parent_source_work_id','uuid',NULL,false,'',''),
('momentcircuit_v4_work','source_fingerprint','text',NULL,false,'',''),
('momentcircuit_validation_results','id','uuid','gen_random_uuid()',true,'',''),
('momentcircuit_validation_results','generation','bigint',NULL,false,'',''),
('momentcircuit_validation_results','run_id','uuid',NULL,false,'',''),
('momentcircuit_validation_results','work_order_id','uuid',NULL,false,'',''),
('momentcircuit_validation_results','render_job_id','uuid',NULL,false,'',''),
('momentcircuit_validation_results','variant','text',NULL,true,'',''),
('momentcircuit_validation_results','revision','integer','1',true,'',''),
('momentcircuit_validation_results','status','text',NULL,true,'',''),
('momentcircuit_validation_results','failure_class','text',NULL,false,'',''),
('momentcircuit_validation_results','critique','jsonb',NULL,true,'',''),
('momentcircuit_validation_results','evidence','jsonb',NULL,true,'',''),
('momentcircuit_validation_results','reviewed_at','timestamp with time zone','now()',true,'','')
    ) expected(table_name,column_name,type_name,default_sql,not_null,identity_kind,generated_kind)
    LEFT JOIN pg_catalog.pg_attribute a ON a.attrelid=pg_catalog.to_regclass('public.'||expected.table_name)
      AND a.attname=expected.column_name AND a.attnum>0 AND NOT a.attisdropped
    LEFT JOIN pg_catalog.pg_attrdef d ON d.adrelid=a.attrelid AND d.adnum=a.attnum
  LOOP
    IF acl.atttypid IS NULL OR acl.actual_type IS DISTINCT FROM acl.type_name
       OR acl.actual_default IS DISTINCT FROM acl.default_sql
       OR acl.attnotnull IS DISTINCT FROM acl.not_null
       OR acl.attidentity::text IS DISTINCT FROM acl.identity_kind
       OR acl.attgenerated::text IS DISTINCT FROM acl.generated_kind THEN
      RAISE EXCEPTION 'Recovered column definition drift: %.%; preserved for review',acl.table_name,acl.column_name;
    END IF;
  END LOOP;

  IF pg_catalog.to_regprocedure('public.invoke_momentcircuit_ai_qc()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.invoke_momentcircuit_ai_qc()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  request_id bigint;
  v_endpoint text:=public.momentcircuit_render_worker_endpoint();
begin
  if new.status <> 'ready' then return new; end if;
  if exists(select 1 from public.momentcircuit_ai_qc_reports q where q.render_job_id=new.id) then return new; end if;

  select net.http_post(
    url := v_endpoint||'/api/internal/momentcircuit/qc',
    headers := public.momentcircuit_worker_headers(),
    body := jsonb_build_object('id',new.id::text),
    timeout_milliseconds := 120000
  ) into request_id;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    'ai_qc_dispatch_latest',
    jsonb_build_object('observed_at',now(),'job_id',new.id,'request_id',request_id,'endpoint',v_endpoint||'/api/internal/momentcircuit/qc','state','DISPATCHED','mac_required',false),
    now()
  )
  on conflict(key) do update set payload=excluded.payload,updated_at=excluded.updated_at;

  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.invoke_momentcircuit_ai_qc()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.invoke_momentcircuit_ai_qc()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'146015bb6d638dace372ed7e329d1413ed2af67e02eebefcc1800928fd237533' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.invoke_momentcircuit_ai_qc()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.invoke_momentcircuit_ai_qc()');

  IF pg_catalog.to_regprocedure('public.invoke_momentcircuit_render_job()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.invoke_momentcircuit_render_job()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  worker_secret text;
  protection_cookie text;
  request_id bigint;
  needs_overlay boolean;
  endpoint text;
  renderer_receipt jsonb;
  renderer_release text;
  deployment_host text;
  headers jsonb;
begin
  if new.status <> 'queued' then return new; end if;

  select decrypted_secret into worker_secret
  from vault.decrypted_secrets
  where name='momentcircuit_render_worker_secret'
  limit 1;

  select decrypted_secret into protection_cookie
  from vault.decrypted_secrets
  where name='momentcircuit_vercel_worker_cookie'
  limit 1;

  if worker_secret is null or worker_secret='' then
    update public.momentcircuit_render_jobs
       set workflow_run_id='HALYARD_V4_SECRET_MISSING',updated_at=now()
     where id=new.id;
    return new;
  end if;

  select payload into renderer_receipt
  from public.momentcircuit_runtime_receipts
  where key='renderer_deploy_latest';

  deployment_host:=coalesce(renderer_receipt->>'deployment_url','');
  if deployment_host<>'' then
    endpoint:='https://' || deployment_host || '/api/internal/momentcircuit/render';
  else
    endpoint:=rtrim(public.momentcircuit_renderer_base_url(),'/') || '/api/internal/momentcircuit/render';
  end if;

  renderer_release := coalesce(
    renderer_receipt->>'live_sha',
    renderer_receipt->>'sha',
    renderer_receipt->>'renderer_release',
    'unknown'
  );

  headers:=jsonb_build_object(
    'Content-Type','application/json',
    'x-momentcircuit-render-secret',worker_secret
  );
  if protection_cookie is not null and protection_cookie<>'' then
    headers:=headers||jsonb_build_object('Cookie',protection_cookie);
  end if;

  needs_overlay:=public.momentcircuit_render_requires_overlay(new.payload);

  select net.http_post(
    url := endpoint,
    headers := headers,
    body := jsonb_build_object('id',new.id::text),
    timeout_milliseconds := 120000
  ) into request_id;

  update public.momentcircuit_render_jobs
     set workflow_run_id='halyard_v4_public_pgnet:'||request_id::text,
         updated_at=now()
   where id=new.id;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    case when needs_overlay then 'overlay_render_queue_latest' else 'render_dispatch_latest' end,
    jsonb_build_object(
      'observed_at',now(),'job_id',new.id,'endpoint',endpoint,
      'dispatch_mode',case when needs_overlay then 'HALYARD_PUBLIC_V4_CAPTION_SAFE' else 'HALYARD_PUBLIC_V4_NO_OVERLAY' end,
      'state','DISPATCHED','request_id',request_id,'mac_required',false,
      'verified_release',renderer_release,
      'vercel_protection_cookie_present',protection_cookie is not null and protection_cookie<>''
    ),now()
  )
  on conflict(key) do update set payload=excluded.payload,updated_at=excluded.updated_at;

  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.invoke_momentcircuit_render_job()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.invoke_momentcircuit_render_job()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'7167af0b90d8b2e2e063f04c0a5739f52929cb5eddb7f60112f6f1fbb428fe0d' THEN

      IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_body,'UTF8')),'hex') IN ('5c5995ca137f69d3096f3121e423bce0ff3d1002278222adc4af2d4a9a73408d','7d95c17a8340f9a8f9b3da3995a25c9fc359010047870b8bd5ec96756a189b81') AND pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.replace(existing_definition,existing_body,'
declare
  worker_secret text;
  protection_cookie text;
  request_id bigint;
  needs_overlay boolean;
  endpoint text;
  renderer_receipt jsonb;
  renderer_release text;
  deployment_host text;
  headers jsonb;
begin
  if new.status <> ''queued'' then return new; end if;

  select decrypted_secret into worker_secret
  from vault.decrypted_secrets
  where name=''momentcircuit_render_worker_secret''
  limit 1;

  select decrypted_secret into protection_cookie
  from vault.decrypted_secrets
  where name=''momentcircuit_vercel_worker_cookie''
  limit 1;

  if worker_secret is null or worker_secret='''' then
    update public.momentcircuit_render_jobs
       set workflow_run_id=''HALYARD_V4_SECRET_MISSING'',updated_at=now()
     where id=new.id;
    return new;
  end if;

  select payload into renderer_receipt
  from public.momentcircuit_runtime_receipts
  where key=''renderer_deploy_latest'';

  deployment_host:=coalesce(renderer_receipt->>''deployment_url'','''');
  if deployment_host<>'''' then
    endpoint:=''https://'' || deployment_host || ''/api/internal/momentcircuit/render'';
  else
    endpoint:=rtrim(public.momentcircuit_renderer_base_url(),''/'') || ''/api/internal/momentcircuit/render'';
  end if;

  renderer_release := coalesce(
    renderer_receipt->>''live_sha'',
    renderer_receipt->>''sha'',
    renderer_receipt->>''renderer_release'',
    ''unknown''
  );

  headers:=jsonb_build_object(
    ''Content-Type'',''application/json'',
    ''x-momentcircuit-render-secret'',worker_secret
  );
  if protection_cookie is not null and protection_cookie<>'''' then
    headers:=headers||jsonb_build_object(''Cookie'',protection_cookie);
  end if;

  needs_overlay:=public.momentcircuit_render_requires_overlay(new.payload);

  select net.http_post(
    url := endpoint,
    headers := headers,
    body := jsonb_build_object(''id'',new.id::text),
    timeout_milliseconds := 120000
  ) into request_id;

  update public.momentcircuit_render_jobs
     set workflow_run_id=''halyard_v4_public_pgnet:''||request_id::text,
         updated_at=now()
   where id=new.id;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    case when needs_overlay then ''overlay_render_queue_latest'' else ''render_dispatch_latest'' end,
    jsonb_build_object(
      ''observed_at'',now(),''job_id'',new.id,''endpoint'',endpoint,
      ''dispatch_mode'',case when needs_overlay then ''HALYARD_PUBLIC_V4_CAPTION_SAFE'' else ''HALYARD_PUBLIC_V4_NO_OVERLAY'' end,
      ''state'',''DISPATCHED'',''request_id'',request_id,''mac_required'',false,
      ''verified_release'',renderer_release,
      ''vercel_protection_cookie_present'',protection_cookie is not null and protection_cookie<>''''
    ),now()
  )
  on conflict(key) do update set payload=excluded.payload,updated_at=excluded.updated_at;

  return new;
end
'),'UTF8')),'hex')='7167af0b90d8b2e2e063f04c0a5739f52929cb5eddb7f60112f6f1fbb428fe0d' THEN
        EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.invoke_momentcircuit_render_job()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  worker_secret text;
  protection_cookie text;
  request_id bigint;
  needs_overlay boolean;
  endpoint text;
  renderer_receipt jsonb;
  renderer_release text;
  deployment_host text;
  headers jsonb;
begin
  if new.status <> 'queued' then return new; end if;

  select decrypted_secret into worker_secret
  from vault.decrypted_secrets
  where name='momentcircuit_render_worker_secret'
  limit 1;

  select decrypted_secret into protection_cookie
  from vault.decrypted_secrets
  where name='momentcircuit_vercel_worker_cookie'
  limit 1;

  if worker_secret is null or worker_secret='' then
    update public.momentcircuit_render_jobs
       set workflow_run_id='HALYARD_V4_SECRET_MISSING',updated_at=now()
     where id=new.id;
    return new;
  end if;

  select payload into renderer_receipt
  from public.momentcircuit_runtime_receipts
  where key='renderer_deploy_latest';

  deployment_host:=coalesce(renderer_receipt->>'deployment_url','');
  if deployment_host<>'' then
    endpoint:='https://' || deployment_host || '/api/internal/momentcircuit/render';
  else
    endpoint:=rtrim(public.momentcircuit_renderer_base_url(),'/') || '/api/internal/momentcircuit/render';
  end if;

  renderer_release := coalesce(
    renderer_receipt->>'live_sha',
    renderer_receipt->>'sha',
    renderer_receipt->>'renderer_release',
    'unknown'
  );

  headers:=jsonb_build_object(
    'Content-Type','application/json',
    'x-momentcircuit-render-secret',worker_secret
  );
  if protection_cookie is not null and protection_cookie<>'' then
    headers:=headers||jsonb_build_object('Cookie',protection_cookie);
  end if;

  needs_overlay:=public.momentcircuit_render_requires_overlay(new.payload);

  select net.http_post(
    url := endpoint,
    headers := headers,
    body := jsonb_build_object('id',new.id::text),
    timeout_milliseconds := 120000
  ) into request_id;

  update public.momentcircuit_render_jobs
     set workflow_run_id='halyard_v4_public_pgnet:'||request_id::text,
         updated_at=now()
   where id=new.id;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    case when needs_overlay then 'overlay_render_queue_latest' else 'render_dispatch_latest' end,
    jsonb_build_object(
      'observed_at',now(),'job_id',new.id,'endpoint',endpoint,
      'dispatch_mode',case when needs_overlay then 'HALYARD_PUBLIC_V4_CAPTION_SAFE' else 'HALYARD_PUBLIC_V4_NO_OVERLAY' end,
      'state','DISPATCHED','request_id',request_id,'mac_required',false,
      'verified_release',renderer_release,
      'vercel_protection_cookie_present',protection_cookie is not null and protection_cookie<>''
    ),now()
  )
  on conflict(key) do update set payload=excluded.payload,updated_at=excluded.updated_at;

  return new;
end
$function$;
$halyard_recovered_ddl$;
      ELSE
        RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.invoke_momentcircuit_render_job()';
      END IF;

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.invoke_momentcircuit_render_job()');

  IF pg_catalog.to_regprocedure('public.invoke_momentcircuit_submission_job()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.invoke_momentcircuit_submission_job()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  worker_secret text;
  request_id bigint;
begin
  if new.status <> 'queued' then
    return new;
  end if;

  select decrypted_secret
    into worker_secret
  from vault.decrypted_secrets
  where name = 'momentcircuit_render_worker_secret'
  limit 1;

  if worker_secret is null or worker_secret = '' then
    raise exception 'momentcircuit worker secret missing';
  end if;

  select net.http_post(
    url := 'https://aleiahgcxhglnsvaajzn.supabase.co/functions/v1/momentcircuit-cr-submit',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-momentcircuit-render-secret', worker_secret
    ),
    body := jsonb_build_object('id', new.id::text),
    timeout_milliseconds := 2000
  ) into request_id;

  update public.momentcircuit_submission_jobs
    set workflow_run_id = 'pgnet:' || request_id::text,
        updated_at = now()
  where id = new.id;

  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.invoke_momentcircuit_submission_job()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.invoke_momentcircuit_submission_job()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'02a11b0069879d423b5e3db9bb61afd0549961e72ac827001aa01a01e4b34145' THEN

      IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_body,'UTF8')),'hex') IN ('03d7dbd812089dcb0e1595dbb50775444c9cae7e9524bb7f625755225c418be4') AND pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.replace(existing_definition,existing_body,'
declare
  worker_secret text;
  request_id bigint;
begin
  if new.status <> ''queued'' then
    return new;
  end if;

  select decrypted_secret
    into worker_secret
  from vault.decrypted_secrets
  where name = ''momentcircuit_render_worker_secret''
  limit 1;

  if worker_secret is null or worker_secret = '''' then
    raise exception ''momentcircuit worker secret missing'';
  end if;

  select net.http_post(
    url := ''https://aleiahgcxhglnsvaajzn.supabase.co/functions/v1/momentcircuit-cr-submit'',
    headers := jsonb_build_object(
      ''Content-Type'', ''application/json'',
      ''x-momentcircuit-render-secret'', worker_secret
    ),
    body := jsonb_build_object(''id'', new.id::text),
    timeout_milliseconds := 2000
  ) into request_id;

  update public.momentcircuit_submission_jobs
    set workflow_run_id = ''pgnet:'' || request_id::text,
        updated_at = now()
  where id = new.id;

  return new;
end;
'),'UTF8')),'hex')='02a11b0069879d423b5e3db9bb61afd0549961e72ac827001aa01a01e4b34145' THEN
        EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.invoke_momentcircuit_submission_job()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  worker_secret text;
  request_id bigint;
begin
  if new.status <> 'queued' then
    return new;
  end if;

  select decrypted_secret
    into worker_secret
  from vault.decrypted_secrets
  where name = 'momentcircuit_render_worker_secret'
  limit 1;

  if worker_secret is null or worker_secret = '' then
    raise exception 'momentcircuit worker secret missing';
  end if;

  select net.http_post(
    url := 'https://aleiahgcxhglnsvaajzn.supabase.co/functions/v1/momentcircuit-cr-submit',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-momentcircuit-render-secret', worker_secret
    ),
    body := jsonb_build_object('id', new.id::text),
    timeout_milliseconds := 2000
  ) into request_id;

  update public.momentcircuit_submission_jobs
    set workflow_run_id = 'pgnet:' || request_id::text,
        updated_at = now()
  where id = new.id;

  return new;
end;
$function$;
$halyard_recovered_ddl$;
      ELSE
        RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.invoke_momentcircuit_submission_job()';
      END IF;

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.invoke_momentcircuit_submission_job()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_auto_invalidate_exhausted_ready()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_auto_invalidate_exhausted_ready()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if upper(coalesce(new.failure_scope,''))='CREATIVE_LOCAL' then
    perform public.momentcircuit_invalidate_exhausted_ready_for_work_order(new.work_order_id);
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_auto_invalidate_exhausted_ready()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_auto_invalidate_exhausted_ready()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'fbcaac805a6e2766628cbb26f8d7a3ccff3872c73bd5e75025da8331af8fc166' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_auto_invalidate_exhausted_ready()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_auto_invalidate_exhausted_ready()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_batch_allocation_decision(text, integer, integer, numeric, boolean, boolean)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_batch_allocation_decision(p_phase text, p_prior_same integer, p_alternative_ready integer, p_breakout_multiplier numeric, p_money_green boolean, p_budget_allow boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  v_allow boolean:=true;
  v_reason text:='PASS';
begin
  if not p_money_green then
    v_allow:=false; v_reason:='MONEY_GUARD_NOT_GREEN';
  elsif not p_budget_allow then
    v_allow:=false; v_reason:='CAMPAIGN_BUDGET_GUARD_FAIL';
  elsif coalesce(p_phase,'PROBE') in ('HOLD','RETIRE') then
    v_allow:=false; v_reason:='BURST_PHASE_NOT_ARMABLE';
  elsif p_alternative_ready>0 and p_prior_same>=2
        and not (p_phase='ACCELERATE' and coalesce(p_breakout_multiplier,0)>=1.5) then
    v_allow:=false; v_reason:='ROTATE_TO_QUALIFIED_ALTERNATIVE';
  elsif coalesce(p_phase,'PROBE')<>'ACCELERATE' and p_prior_same>=3 then
    v_allow:=false; v_reason:='PROBE_CONSECUTIVE_CAP_REACHED';
  elsif p_phase='ACCELERATE' and coalesce(p_breakout_multiplier,0)<2 and p_prior_same>=4 then
    v_allow:=false; v_reason:='ACCELERATE_CONSECUTIVE_CAP_REACHED';
  elsif p_phase='ACCELERATE' and p_prior_same>=6 then
    v_allow:=false; v_reason:='HOT_STREAK_HARD_CAP_REACHED';
  end if;

  return jsonb_build_object(
    'allow',v_allow,'reason',v_reason,
    'phase',coalesce(p_phase,'PROBE'),
    'prior_same_campaign_consecutive',p_prior_same,
    'alternative_ready_count',p_alternative_ready,
    'breakout_multiplier',coalesce(p_breakout_multiplier,0)
  );
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_batch_allocation_decision(text, integer, integer, numeric, boolean, boolean)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_batch_allocation_decision(text, integer, integer, numeric, boolean, boolean)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a1615b15862e1074fe6f074c16691f43468f2300ab6cdc8c4b7450035dc9284d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_batch_allocation_decision(text, integer, integer, numeric, boolean, boolean)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_batch_allocation_decision(text, integer, integer, numeric, boolean, boolean)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_budget_health(text, timestamp with time zone)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_budget_health(p_campaign_id text, p_scheduled_at timestamp with time zone DEFAULT now())
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  a record;
  v_age numeric;
  v_minutes numeric;
  v_burn numeric:=0;
  v_projected numeric;
  v_floor numeric;
  v_allow boolean:=false;
  v_reason text:='UNKNOWN';
  v_safe_minutes numeric:=0;
  v_rate_samples integer:=0;
begin
  select * into a
  from public.momentcircuit_campaign_market_snapshots
  where campaign_id=p_campaign_id
  order by observed_at desc
  limit 1;

  if not found then
    return jsonb_build_object('allow',false,'reason','CAMPAIGN_MARKET_SNAPSHOT_REQUIRED','campaign_id',p_campaign_id);
  end if;

  v_age:=extract(epoch from(now()-a.observed_at))/60.0;

  with ordered as (
    select observed_at,budget_spent_cents,
           lag(observed_at) over(order by observed_at) prev_at,
           lag(budget_spent_cents) over(order by observed_at) prev_spent
    from public.momentcircuit_campaign_market_snapshots
    where campaign_id=p_campaign_id
      and observed_at between a.observed_at-interval '15 minutes' and a.observed_at
      and budget_spent_cents is not null
  ), rates as (
    select
      (budget_spent_cents-prev_spent)
      / greatest(.5,extract(epoch from(observed_at-prev_at))/60.0) rate
    from ordered
    where prev_at is not null
      and prev_spent is not null
      and budget_spent_cents>=prev_spent
      and extract(epoch from(observed_at-prev_at)) between 20 and 360
  )
  select coalesce(percentile_cont(.75) within group(order by rate),0),count(*)
    into v_burn,v_rate_samples
  from rates;

  v_burn:=greatest(0,coalesce(v_burn,0));
  v_floor:=greatest(10000::numeric,coalesce(a.max_payout_cents,0)::numeric*1.25);
  v_minutes:=greatest(0,extract(epoch from(p_scheduled_at-now()))/60.0);
  v_projected:=coalesce(a.remaining_cents,0)::numeric-v_burn*v_minutes;

  v_safe_minutes:=case
    when not coalesce(a.accepting,false) or a.status<>'ACTIVE' or coalesce(a.remaining_cents,0)<=v_floor then 0
    when v_burn<=0 then 1440
    else greatest(0,least(1440,(a.remaining_cents-v_floor)/v_burn))
  end;

  if v_age>5 then v_reason:='CAMPAIGN_MARKET_SNAPSHOT_STALE';
  elsif not a.accepting or a.status<>'ACTIVE' then v_reason:='CAMPAIGN_NOT_ACCEPTING';
  elsif a.remaining_cents is null then v_reason:='CAMPAIGN_BUDGET_UNKNOWN';
  elsif a.remaining_cents<=0 then v_reason:='CAMPAIGN_BUDGET_EXHAUSTED';
  elsif v_projected<v_floor then v_reason:='CAMPAIGN_BUDGET_HEADROOM_TOO_LOW';
  else v_allow:=true; v_reason:='PASS';
  end if;

  return jsonb_build_object(
    'allow',v_allow,'reason',v_reason,'campaign_id',p_campaign_id,
    'accepting',a.accepting,'status',a.status,'observed_at',a.observed_at,
    'snapshot_age_minutes',round(v_age,2),
    'budget_total_cents',a.budget_total_cents,'budget_spent_cents',a.budget_spent_cents,
    'remaining_cents',a.remaining_cents,'max_payout_cents',a.max_payout_cents,
    'headroom_floor_cents',round(v_floor),
    'burn_estimator','RECENT_15M_P75_PAIRWISE',
    'burn_rate_samples',v_rate_samples,
    'burn_cents_per_minute',round(v_burn,2),
    'safe_runway_minutes',round(v_safe_minutes,2),
    'minutes_to_slot',round(v_minutes,2),
    'projected_remaining_at_slot_cents',round(v_projected)
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_budget_health(text, timestamp with time zone)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_budget_health(text, timestamp with time zone)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a527a768c3c301bda520cf4ec3d0948087cccde2624e3a78bb0aa54b1f003bce' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_budget_health(text, timestamp with time zone)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_budget_health(text, timestamp with time zone)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_cash_model(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_cash_model(p_cpm_cents numeric, p_min_payout_cents numeric, p_max_payout_cents numeric, p25_views numeric, p50_views numeric, p75_views numeric, p90_views numeric, p_approval_prior numeric DEFAULT 0.80)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  cpm numeric:=coalesce(p_cpm_cents,0);
  minpay numeric:=coalesce(p_min_payout_cents,0);
  maxpay numeric:=coalesce(p_max_payout_cents,0);
  floor_views numeric;
  prob numeric;
  approval numeric:=greatest(.50,least(.98,coalesce(p_approval_prior,.80)));
  conditional_cents numeric;
  expected_cents numeric;
  expected_usd numeric;
  economics_score numeric;
begin
  if cpm<=0 or minpay<=0 or maxpay<=0 then
    return jsonb_build_object(
      'state','ECONOMICS_TERMS_INCOMPLETE','economics_score',0,
      'probability_clear_payout_floor',0,'expected_approved_payout_usd',0
    );
  end if;
  floor_views:=ceil(minpay*1000/cpm);
  prob:=public.momentcircuit_floor_attainability(
    floor_views,p25_views,p50_views,p75_views,p90_views);
  conditional_cents:=least(maxpay,greatest(minpay,
    greatest(coalesce(p75_views,0),floor_views)*cpm/1000));
  expected_cents:=prob*approval*conditional_cents;
  expected_usd:=expected_cents/100;
  economics_score:=greatest(0,least(1,
    .55*prob + .45*(ln(1+expected_usd)/ln(11))
  ));
  return jsonb_build_object(
    'state','MODELED',
    'cpm_cents_per_1k',round(cpm,2),
    'min_payout_cents',round(minpay,2),
    'max_payout_cents',round(maxpay,2),
    'required_views_to_get_paid',floor_views,
    'probability_clear_payout_floor',round(prob,5),
    'approval_prior',round(approval,4),
    'conditional_payout_if_floor_clears_usd',round(conditional_cents/100,4),
    'expected_approved_payout_usd',round(expected_usd,4),
    'economics_score',round(economics_score,4),
    'model_note','Conservative quantile-based floor attainability; sparse data is not a breakout prediction.'
  );
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_cash_model(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_cash_model(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'656f525ad1c797100acb3bb0a4263a0b4a66b59f8e436351a04d1ae1716027ee' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_cash_model(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_cash_model(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(p_limit integer DEFAULT 4)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  a public.momentcircuit_horizon_actions%rowtype;
  response record;
  body jsonb;
  reconciled integer:=0;
  retried integer:=0;
  blocked integer:=0;
  portfolio_refreshes integer:=0;
begin
  if p_limit is null or p_limit<1 or p_limit>12 then
    raise exception 'CAMPAIGN_DEEP_READ_CLOUD_RECONCILE_LIMIT_INVALID';
  end if;

  for a in
    select *
    from public.momentcircuit_horizon_actions
    where action_type='DEEP_READ_CAMPAIGN_CANDIDATE'
      and state='IN_PROGRESS'
      and coalesce(payload->>'cloud_deep_read_request_id','') ~ '^[0-9]+$'
    order by coalesce(
      nullif(payload->>'cloud_deep_read_requested_at','')::timestamptz,
      updated_at
    ),id
    limit p_limit
    for update skip locked
  loop
    select id,status_code,timed_out,error_msg,content,created
      into response
    from net._http_response
    where id=(a.payload->>'cloud_deep_read_request_id')::bigint;

    if response.id is null then
      if coalesce(
        nullif(a.payload->>'cloud_deep_read_requested_at','')::timestamptz,
        a.updated_at
      )<=now()-interval '6 minutes' then
        update public.momentcircuit_horizon_actions
        set state=case
              when coalesce(nullif(payload->>'cloud_deep_read_attempt_count','')::integer,0)>=3
                then 'BLOCKED'
              else 'PENDING'
            end,
            payload=(coalesce(payload,'{}'::jsonb)
              - 'cloud_deep_read_request_id'
              - 'cloud_deep_read_requested_at')
              ||jsonb_build_object(
                'cloud_deep_read_last_error','CLOUD_DEEP_READ_RESPONSE_MISSING',
                'cloud_deep_read_last_error_at',now()
              ),
            last_error='CLOUD_DEEP_READ_RESPONSE_MISSING',
            not_before=case
              when coalesce(nullif(payload->>'cloud_deep_read_attempt_count','')::integer,0)>=3
                then now()+interval '30 minutes'
              else now()+interval '3 minutes'
            end,
            updated_at=now()
        where id=a.id;

        if coalesce(nullif(a.payload->>'cloud_deep_read_attempt_count','')::integer,0)>=3
          then blocked:=blocked+1;
        else retried:=retried+1;
        end if;
      end if;
      continue;
    end if;

    body:=null;
    begin body:=response.content::jsonb;
    exception when others then body:=null;
    end;

    if response.status_code=200
       and not coalesce(response.timed_out,false)
       and body is not null
       and coalesce((body->>'ok')::boolean,false) then

      update public.momentcircuit_horizon_actions
      set payload=(coalesce(payload,'{}'::jsonb)
            - 'cloud_deep_read_request_id'
            - 'cloud_deep_read_requested_at')
            ||jsonb_build_object(
              'cloud_deep_read_last_request_id',response.id,
              'cloud_deep_read_last_response',body,
              'cloud_deep_read_reconciled_at',now()
            ),
          last_error=null,
          updated_at=now()
      where id=a.id;

      reconciled:=reconciled+1;
      perform public.momentcircuit_campaign_portfolio_pressure_tick();
      perform public.momentcircuit_enqueue_campaign_rotation_actions(6);
      portfolio_refreshes:=portfolio_refreshes+1;
    else
      update public.momentcircuit_horizon_actions
      set state=case
            when coalesce(nullif(payload->>'cloud_deep_read_attempt_count','')::integer,0)>=3
              then 'BLOCKED'
            else 'PENDING'
          end,
          payload=(coalesce(payload,'{}'::jsonb)
            - 'cloud_deep_read_request_id'
            - 'cloud_deep_read_requested_at')
            ||jsonb_build_object(
              'cloud_deep_read_last_request_id',response.id,
              'cloud_deep_read_last_error',coalesce(
                body->>'error',
                response.error_msg,
                'CLOUD_DEEP_READ_HTTP_'||coalesce(response.status_code::text,'UNKNOWN')
              ),
              'cloud_deep_read_last_status',response.status_code,
              'cloud_deep_read_last_error_at',now()
            ),
          last_error=coalesce(
            body->>'error',
            response.error_msg,
            'CLOUD_DEEP_READ_HTTP_'||coalesce(response.status_code::text,'UNKNOWN')
          ),
          not_before=case
            when coalesce(nullif(payload->>'cloud_deep_read_attempt_count','')::integer,0)>=3
              then now()+interval '30 minutes'
            else now()+interval '3 minutes'
          end,
          updated_at=now()
      where id=a.id;

      if coalesce(nullif(a.payload->>'cloud_deep_read_attempt_count','')::integer,0)>=3
        then blocked:=blocked+1;
      else retried:=retried+1;
      end if;
    end if;
  end loop;

  return jsonb_build_object(
    'reconciled',reconciled,
    'retried',retried,
    'blocked',blocked,
    'portfolio_refreshes',portfolio_refreshes,
    'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4c5c19c96775b35c24645ae6cc3b2af0933e37473a91fd1c82916e515fb2694a' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_mode_decision(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_mode_decision(p_campaign_contract_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cc record;
  bp record;
  h jsonb;
  v_budget jsonb;
  v_learning jsonb;
  v_absolute jsonb;
  v_absolute_state text;
  v_decision jsonb;
  v_action text;
  v_samples integer:=0;
  v_index numeric:=1;
  v_max_share numeric:=0.20;
  v_hard_hold boolean:=false;
  v_second_probe boolean:=false;
  v_safe_minutes numeric:=0;
  v_exhausted boolean:=false;
  v_target integer:=1;
begin
  select * into cc
  from public.momentcircuit_campaign_contracts
  where id=p_campaign_contract_id;
  if not found then
    return jsonb_build_object('mode','HOLD','reason','CONTRACT_MISSING');
  end if;

  select * into bp
  from public.momentcircuit_campaign_burst_plans
  where campaign_contract_id=p_campaign_contract_id
    and platform=lower(p_platform)
    and generation=(
      select generation
      from public.momentcircuit_pipeline_control
      where singleton=true
    )
  order by updated_at desc
  limit 1;

  if cc.publish_allowed is not true
     or cc.source_work_allowed is not true
     or cc.valid_until is null
     or cc.valid_until<=now() then
    return jsonb_build_object(
      'mode','HOLD','reason','CONTRACT_NOT_EXECUTABLE',
      'target_clips',0,'max_daily_share',0
    );
  end if;

  v_budget:=public.momentcircuit_campaign_budget_health(
    cc.campaign_id,now()+interval '30 minutes'
  );
  if not coalesce((v_budget->>'allow')::boolean,false) then
    return jsonb_build_object(
      'mode','HOLD',
      'reason',coalesce(v_budget->>'reason','CAMPAIGN_BUDGET_GUARD_FAIL'),
      'target_clips',0,'max_daily_share',0,'budget',v_budget
    );
  end if;
  v_safe_minutes:=coalesce(
    (v_budget->>'safe_runway_minutes')::numeric,0
  );

  v_exhausted:=coalesce(
    (bp.early_signal->>'campaign_exhausted')::boolean,false
  );
  if v_exhausted or coalesce(bp.phase,'') in ('EXHAUSTED','RETIRE') then
    return jsonb_build_object(
      'mode','EXHAUSTED','reason','CAMPAIGN_EXHAUSTED',
      'target_clips',0,'max_daily_share',0
    );
  end if;

  v_learning:=public.momentcircuit_campaign_learning_signal(
    cc.campaign_id,lower(p_platform)
  );
  v_decision:=coalesce(v_learning->'decision','{}'::jsonb);
  v_action:=coalesce(v_decision->>'action','NEW_EXPLORATION');
  v_samples:=coalesce((v_learning->>'samples')::integer,0);
  v_index:=coalesce((v_learning->>'shrunk_view_index')::numeric,1);
  v_max_share:=coalesce(
    (v_decision->>'max_daily_share')::numeric,0.20
  );
  v_absolute:=public.momentcircuit_campaign_absolute_growth_gate(cc.campaign_id,lower(p_platform));
  v_absolute_state:=coalesce(v_absolute->>'state','ABSOLUTE_SIGNAL_ACCEPTABLE');
  v_hard_hold:=coalesce(
    (v_decision->>'hard_hold')::boolean,false
  );
  v_second_probe:=coalesce(
    (v_decision->>'second_probe_only')::boolean,false
  );

  if v_absolute_state='HARD_HOLD_ABSOLUTE_UNDERPERFORMANCE' then
    return jsonb_build_object(
      'mode','HOLD',
      'reason','ABSOLUTE_GROWTH_FLOOR_FAIL',
      'target_clips',0,
      'max_daily_share',0,
      'absolute_growth',v_absolute,
      'learning',v_learning
    );
  elsif v_absolute_state='ROTATE_ONE_PROBE_ONLY' then
    return jsonb_build_object(
      'mode','PROBE',
      'reason','ABSOLUTE_GROWTH_ROTATION_PROBE',
      'target_clips',1,
      'max_daily_share',0.10,
      'absolute_growth',v_absolute,
      'learning',v_learning
    );
  elsif v_absolute_state='WEAK_ABSOLUTE_SIGNAL' then
    v_max_share:=least(v_max_share,0.20);
  end if;

  if v_hard_hold then
    return jsonb_build_object(
      'mode','HOLD',
      'reason',v_action,
      'target_clips',0,
      'max_daily_share',0,
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  if v_safe_minutes<45 then
    return jsonb_build_object(
      'mode','HOLD',
      'reason','RUNWAY_TOO_SHORT_FOR_SAFE_NEW_PRODUCTION',
      'target_clips',0,
      'max_daily_share',0,
      'safe_runway_minutes',v_safe_minutes,
      'budget',v_budget,
      'learning',v_learning
    );
  end if;

  h:=public.momentcircuit_moment_bank_health(
    p_campaign_contract_id,lower(p_platform)
  );

  if coalesce((h#>>'{probe,ready}')::boolean,false) is not true then
    v_target:=case
      when v_second_probe then 1
      when v_safe_minutes<120 then 1
      else 3
    end;
    return jsonb_build_object(
      'mode','DISCOVER',
      'reason','PROBE_BANK_NOT_READY',
      'target_clips',v_target,
      'max_daily_share',least(v_max_share,
        case when v_safe_minutes<120 then 0.20 else 0.34 end),
      'safe_runway_minutes',v_safe_minutes,
      'bank_health',h,
      'learning',v_learning
    );
  end if;

  if v_action='DISTRIBUTION_DIAGNOSTIC' then
    return jsonb_build_object(
      'mode','PROBE',
      'reason','DISTRIBUTION_DIAGNOSTIC',
      'target_clips',1,
      'max_daily_share',least(v_max_share,0.10),
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  if v_safe_minutes<120 then
    return jsonb_build_object(
      'mode','PROBE',
      'reason','LIMITED_SAFE_RUNWAY',
      'target_clips',1,
      'max_daily_share',least(v_max_share,0.20),
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  if v_action in (
    'SECOND_PROBE_ONLY','PREFERRED_SECOND_PROBE',
    'CONTINUE_PROBE','NEW_EXPLORATION'
  ) or v_samples<3 then
    return jsonb_build_object(
      'mode','PROBE',
      'reason',v_action,
      'target_clips',case
        when v_second_probe or v_action='PREFERRED_SECOND_PROBE' then 2
        else 3
      end,
      'max_daily_share',least(v_max_share,0.34),
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  if coalesce((h#>>'{burst,ready}')::boolean,false)
     and v_index>=1.25 then
    return jsonb_build_object(
      'mode','ACCELERATE',
      'reason','STRONG_COMPARABLE_OUTPERFORMANCE',
      'target_clips',least(12,greatest(3,floor(v_safe_minutes/30)::int)),
      'max_daily_share',least(v_max_share,0.60),
      'performance_index',v_index,
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  if coalesce((h#>>'{burst,ready}')::boolean,false)
     and v_index>=0.95 then
    return jsonb_build_object(
      'mode','BURST',
      'reason','DEEP_BANK_AND_HEALTHY_SIGNAL',
      'target_clips',least(8,greatest(3,floor(v_safe_minutes/30)::int)),
      'max_daily_share',least(v_max_share,0.50),
      'performance_index',v_index,
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  if v_index>=0.75 and v_absolute_state='ABSOLUTE_SIGNAL_ACCEPTABLE' then
    return jsonb_build_object(
      'mode','EVERGREEN',
      'reason','ADEQUATE_STABLE_SIGNAL',
      'target_clips',least(4,greatest(1,floor(v_safe_minutes/30)::int)),
      'max_daily_share',least(v_max_share,0.34),
      'performance_index',v_index,
      'safe_runway_minutes',v_safe_minutes,
      'learning',v_learning
    );
  end if;

  return jsonb_build_object(
    'mode','HOLD',
    'reason','EVIDENCE_WEIGHTED_UNDERPERFORMING',
    'target_clips',0,
    'max_daily_share',0,
    'performance_index',v_index,
    'safe_runway_minutes',v_safe_minutes,
    'learning',v_learning
  );
exception
  when invalid_text_representation then
    return jsonb_build_object(
      'mode','HOLD','reason','MALFORMED_LEARNING_OR_MARKET_EVIDENCE'
    );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_mode_decision(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_mode_decision(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'963644b50916d8880b884b1aad3d429e2bd3a266dc4e7914ac1b33dddd67d935' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_mode_decision(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_mode_decision(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_portfolio_pressure_tick()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_portfolio_pressure_tick()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare h jsonb; q jsonb:=jsonb_build_object('queued',0,'reason','PORTFOLIO_HEALTHY');
begin
  h:=public.momentcircuit_campaign_portfolio_health();
  if coalesce((h->>'rotation_required')::boolean,false) then
    q:=public.momentcircuit_enqueue_market_trend_refresh_actions(12);
  end if;
  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values('campaign_portfolio_health_latest',
    jsonb_build_object('health',h,'trend_queue',q,'observed_at',now()),now())
  on conflict(key) do update set payload=excluded.payload,updated_at=excluded.updated_at;
  return jsonb_build_object('health',h,'trend_queue',q,'observed_at',now());
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_portfolio_pressure_tick()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_portfolio_pressure_tick()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'3c6c6140f59f5085b097c5357073f7f417aaabc61a3c3a557d81aead343a953e' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_portfolio_pressure_tick()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_portfolio_pressure_tick()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_candidate_brief_content_compatible(uuid, uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_candidate_brief_content_compatible(p_candidate_moment_id uuid, p_campaign_contract_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  req jsonb;
  claim text;
  payoff text;
  prohibited jsonb;
begin
  select cc.requirements,cm.verified_story_claim,cm.verified_payoff
    into req,claim,payoff
  from public.momentcircuit_campaign_contracts cc
  join public.momentcircuit_candidate_moments cm
    on cm.id=p_candidate_moment_id
  where cc.id=p_campaign_contract_id;

  if not found then
    return false;
  end if;

  prohibited:=coalesce(req->'prohibited_content','[]'::jsonb);

  if prohibited ? 'violent'
     and lower(coalesce(claim,'')||' '||coalesce(payoff,'')) ~
       '(painful death|kill(ed|ing)?|murder|blood|gore|behead|tear .* apart|punch(ed|ing)? .* head|death painful)'
  then
    return false;
  end if;

  return true;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_candidate_brief_content_compatible(uuid, uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_candidate_brief_content_compatible(uuid, uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'b982935f63f3713ee38f0f161f0fa018eda9b2c0abfd384cb367a52becd0355d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_candidate_brief_content_compatible(uuid, uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_candidate_brief_content_compatible(uuid, uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_caption_cues_are_structurally_safe(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_caption_cues_are_structurally_safe(p_cues jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare x jsonb; k text; s numeric; e numeric; t text;
begin
  if p_cues is null then return true; end if;
  if jsonb_typeof(p_cues) <> 'array' then return false; end if;
  for x in select * from jsonb_array_elements(p_cues)
  loop
    if jsonb_typeof(x) <> 'object' then return false; end if;
    for k in select jsonb_object_keys(x)
    loop
      if k not in ('start','end','text') then return false; end if;
    end loop;
    begin
      s := (x->>'start')::numeric;
      e := (x->>'end')::numeric;
    exception when others then
      return false;
    end;
    t := trim(coalesce(x->>'text',''));
    if t='' or e<=s or s<0 then return false; end if;
    if length(t)>44 then return false; end if;
    if not public.momentcircuit_overlay_text_is_clean(t) then return false; end if;
    if t ~* '(^|[^0-9])([0-9]{1,2}:){1,2}[0-9]{2}([\.,][0-9]+)?([^0-9]|$)' then return false; end if;
    if t ~* '(dialogue:|style:|format:|cap,,|-->|"start"|"end")' then return false; end if;
  end loop;
  return true;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_caption_cues_are_structurally_safe(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_caption_cues_are_structurally_safe(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1d0d2dcea693271bc1f02af5c2729dd10f71c2ea0f8851bc4d6b01af82f71ff6' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_caption_cues_are_structurally_safe(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_caption_cues_are_structurally_safe(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_caption_package_required_before_ready()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_caption_package_required_before_ready()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_moment uuid;v_gen bigint;v_count int;
begin
 if new.status in ('ready','armed') and old.status is distinct from new.status then
  select candidate_moment_id,generation into v_moment,v_gen from public.momentcircuit_creative_work_orders where id=new.work_order_id;
  select count(*) into v_count from public.momentcircuit_caption_packages where generation=v_gen and candidate_moment_id=v_moment and platform=new.platform and coalesce((quality_gate->>'pass')::boolean,false)=true;
  if v_count=0 then raise exception 'CAPTION_PACKAGE_V3_REQUIRED'; end if;
 end if;
 return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_caption_package_required_before_ready()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_caption_package_required_before_ready()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'09204f43d4de5158ab8248266922209487090a16c96f64c87f719a289e030e2d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_caption_package_required_before_ready()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_caption_package_required_before_ready()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_capture_campaign_exclusion()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_capture_campaign_exclusion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_name text; v_reason text; v_evidence jsonb;
begin
  if tg_table_name='momentcircuit_campaign_rankings' then
    if new.ranking_stage='CAMPAIGN_OPPORTUNITY'
       and new.decision_bucket in ('SKIP_MAIN_OFF_PILLAR','SATELLITE_ONLY','SKIP_MAIN') then
      select campaign_name into v_name from public.momentcircuit_campaign_contracts where id=new.campaign_contract_id;
      v_reason:=coalesce(new.rationale->>'why',new.hard_gate_state->>'reason',new.decision_bucket);
      v_evidence:=jsonb_build_object(
        'source','campaign_ranking',
        'ranking_id',new.id,
        'generation',new.generation,
        'decision_bucket',new.decision_bucket,
        'hard_gate_state',new.hard_gate_state,
        'scores',new.scores,
        'rationale',new.rationale
      );
      insert into public.momentcircuit_campaign_exclusions(
        campaign_id,campaign_name,exclusion_type,reason,evidence,evidence_hash,active,updated_at
      )
      select cc.campaign_id,v_name,new.decision_bucket,v_reason,v_evidence,
             md5(v_evidence::text),true,now()
      from public.momentcircuit_campaign_contracts cc where cc.id=new.campaign_contract_id
      on conflict(campaign_id) do update set
        campaign_name=excluded.campaign_name,
        exclusion_type=excluded.exclusion_type,
        reason=excluded.reason,
        evidence=excluded.evidence,
        evidence_hash=excluded.evidence_hash,
        active=true,
        updated_at=now(),
        cleared_at=null,
        cleared_reason=null;
    end if;
  elsif tg_table_name='momentcircuit_campaign_contracts' then
    if new.decision in ('SKIP_MAIN_OFF_PILLAR','SATELLITE_ONLY','SKIP_MAIN') then
      v_reason:=coalesce(new.evidence->>'reason',new.evidence->>'why',new.decision);
      v_evidence:=jsonb_build_object(
        'source','campaign_contract',
        'contract_id',new.id,
        'generation',new.generation,
        'decision',new.decision,
        'requirements',new.requirements,
        'evidence',new.evidence,
        'brief_hash',new.brief_hash
      );
      insert into public.momentcircuit_campaign_exclusions(
        campaign_id,campaign_name,exclusion_type,reason,evidence,evidence_hash,active,updated_at
      ) values(
        new.campaign_id,new.campaign_name,new.decision,v_reason,v_evidence,md5(v_evidence::text),true,now()
      )
      on conflict(campaign_id) do update set
        campaign_name=excluded.campaign_name,
        exclusion_type=excluded.exclusion_type,
        reason=excluded.reason,
        evidence=excluded.evidence,
        evidence_hash=excluded.evidence_hash,
        active=true,
        updated_at=now(),
        cleared_at=null,
        cleared_reason=null;
    end if;
  end if;
  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_capture_campaign_exclusion()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_capture_campaign_exclusion()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'60d72265641620168053bb313e277224d46dfac7bf6846ddc7e7b091a1067d7f' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_capture_campaign_exclusion()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_capture_campaign_exclusion()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_consecutive_campaign_posts(text, timestamp with time zone, text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_consecutive_campaign_posts(p_platform text, p_before timestamp with time zone, p_campaign_id text, p_exclude_provider_uuid text DEFAULT NULL::text)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare r record; v_count integer:=0;
begin
  for r in
    select campaign_id,provider_uuid
    from public.momentcircuit_publication_intents
    where platform=p_platform
      and scheduled_at < p_before
      and status not in ('cancelled','expired','failed')
      and (p_exclude_provider_uuid is null or provider_uuid<>p_exclude_provider_uuid)
    order by scheduled_at desc
    limit 12
  loop
    if r.campaign_id=p_campaign_id then
      v_count:=v_count+1;
    else
      exit;
    end if;
  end loop;
  return v_count;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_consecutive_campaign_posts(text, timestamp with time zone, text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_consecutive_campaign_posts(text, timestamp with time zone, text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1b3670850be68ed8c2e1c9c047b1b35d65414f5968a359e278920147a3309da1' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_consecutive_campaign_posts(text, timestamp with time zone, text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_consecutive_campaign_posts(text, timestamp with time zone, text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_editorial_candidate_value(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_editorial_candidate_value(p_candidate_moment_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cm record; v_base numeric:=0; v_trait text; v_trait_sum numeric:=0; v_trait_n integer:=0;
  v_trait_adjust numeric:=0; v_trait_signal jsonb; v_thesis text; v_thesis_signal jsonb:='{}'::jsonb;
  v_thesis_adjust numeric:=0; v_trend jsonb:='{}'::jsonb; v_live_trend_adjust numeric:=0; v_final numeric:=0;
begin
  select * into cm from public.momentcircuit_candidate_moments where id=p_candidate_moment_id;
  if not found then return jsonb_build_object('allow',false,'reason','CANDIDATE_NOT_FOUND'); end if;
  v_base:=public.momentcircuit_editorial_hit_score(coalesce(cm.scores,'{}'::jsonb));
  v_thesis:=nullif(trim(coalesce(cm.semantic_evidence->>'editorial_thesis','')),'');

  if jsonb_typeof(cm.semantic_evidence->'audience_traits')='array' then
    for v_trait in select jsonb_array_elements_text(cm.semantic_evidence->'audience_traits') loop
      v_trait_signal:=public.momentcircuit_editorial_trait_signal(lower(p_platform),v_trait);
      v_trait_sum:=v_trait_sum+coalesce((v_trait_signal->>'adjustment')::numeric,0);
      v_trait_n:=v_trait_n+1;
    end loop;
  end if;
  if v_trait_n>0 then v_trait_adjust:=least(.05,greatest(-.05,v_trait_sum/v_trait_n)); end if;

  if v_thesis is not null then
    v_thesis_signal:=public.momentcircuit_editorial_thesis_signal(lower(p_platform),v_thesis);
    v_thesis_adjust:=coalesce((v_thesis_signal->>'adjustment')::numeric,0);
  end if;

  v_trend:=public.momentcircuit_campaign_trend_signal(cm.campaign_contract_id,lower(p_platform));
  v_live_trend_adjust:=coalesce((v_trend->>'adjustment')::numeric,0)*.50;
  v_final:=least(1,greatest(0,v_base+v_trait_adjust+v_thesis_adjust+v_live_trend_adjust));

  return jsonb_build_object(
    'allow',true,'candidate_moment_id',cm.id,'platform',lower(p_platform),
    'base_editorial_hit_index',round(v_base,4),'trait_adjustment',round(v_trait_adjust,4),
    'thesis',v_thesis,'thesis_adjustment',round(v_thesis_adjust,4),
    'live_trend',v_trend,'live_trend_candidate_adjustment',round(v_live_trend_adjust,4),
    'editorial_candidate_score',round(v_final,4),'interpretation','relative ranking index, not viral probability'
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_editorial_candidate_value(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_editorial_candidate_value(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'6a7d9006c4f58456dabf284ca33941fd2b8390f00cf45f07113a9cbdfee8ff02' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_editorial_candidate_value(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_editorial_candidate_value(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_editorial_treatment_decision(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_editorial_treatment_decision(p_candidate_moment_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare cm record; v_first numeric:=0; v_cold numeric:=0; v_payoff numeric:=0; v_mode text; v_strategy text;
begin
  select * into cm from public.momentcircuit_candidate_moments where id=p_candidate_moment_id;
  if not found then return jsonb_build_object('allow',false,'reason','CANDIDATE_NOT_FOUND'); end if;
  v_first:=coalesce((cm.scores->>'first_second')::numeric,(cm.scores->>'first_second_stop_power')::numeric,0);
  v_cold:=coalesce((cm.scores->>'cold_clarity')::numeric,(cm.scores->>'cold_viewer_clarity')::numeric,0);
  v_payoff:=coalesce((cm.scores->>'payoff')::numeric,(cm.scores->>'payoff_strength')::numeric,0);

  if v_first>=.86 and v_cold>=.84 then v_mode:='NATIVE_SOURCE_ONLY'; v_strategy:='NATIVE_COLD_OPEN';
  elsif v_first>=.76 and v_cold<.86 then v_mode:='HEADLINE_CARD_OPENING'; v_strategy:='HEADLINE_CONTEXT';
  elsif v_first>=.76 and v_payoff>=.90 then v_mode:='NATIVE_SOURCE_ONLY'; v_strategy:='AI_TRIM_REVIEW';
  else v_mode:='NATIVE_SOURCE_ONLY'; v_strategy:='AI_REVIEW_REQUIRED'; end if;

  return jsonb_build_object(
    'allow',true,'candidate_moment_id',cm.id,'platform',lower(p_platform),
    'recommended_presentation_mode',v_mode,'first_second_strategy',v_strategy,
    'first_second',round(v_first,4),'cold_clarity',round(v_cold,4),'payoff',round(v_payoff,4),
    'rule','Contextual headline is allowed only to improve cold clarity; source-native opening wins when already strong. No deceptive reordering.'
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_editorial_treatment_decision(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_editorial_treatment_decision(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'b21c6c9e831256aa058aa5b55fabaa4e0e9a0190699460b021f859168d8b00b4' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_editorial_treatment_decision(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_editorial_treatment_decision(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_editorial_v3_gate(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_editorial_v3_gate(p_candidate_moment_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cm record;
  reasons text[]:=array[]::text[];
  v_traits int:=0;
  v_hard jsonb;
  v_version text;
begin
  select * into cm
  from public.momentcircuit_candidate_moments
  where id=p_candidate_moment_id;

  if not found then
    return jsonb_build_object('pass',false,'reasons',jsonb_build_array('CANDIDATE_MISSING'));
  end if;

  v_hard:=public.momentcircuit_moment_hard_gate(cm.scores);
  if not coalesce((v_hard->>'pass')::boolean,false) then reasons:=array_append(reasons,'MOMENT_HARD_GATE_FAIL'); end if;
  if not coalesce((cm.semantic_evidence->>'source_visual_story_match')::boolean,false) then reasons:=array_append(reasons,'SOURCE_VISUAL_STORY_MATCH_REQUIRED'); end if;
  if nullif(cm.semantic_evidence->>'visual_reviewed_at','') is null then reasons:=array_append(reasons,'EXACT_VISUAL_REVIEW_REQUIRED'); end if;
  if nullif(cm.semantic_evidence->>'first_second_evidence','') is null then reasons:=array_append(reasons,'FIRST_SECOND_EVIDENCE_REQUIRED'); end if;

  v_version:=upper(coalesce(cm.semantic_evidence->>'editorial_intelligence_version',''));
  if v_version<>'V3' then reasons:=array_append(reasons,'EDITORIAL_V3_PROFILE_REQUIRED'); end if;
  if nullif(trim(coalesce(cm.semantic_evidence->>'editorial_thesis','')),'') is null then reasons:=array_append(reasons,'EDITORIAL_THESIS_REQUIRED'); end if;

  if jsonb_typeof(cm.semantic_evidence->'audience_traits')='array' then
    v_traits:=jsonb_array_length(cm.semantic_evidence->'audience_traits');
  end if;
  if v_traits<2 then reasons:=array_append(reasons,'AUDIENCE_TRAITS_REQUIRED'); end if;

  if jsonb_typeof(cm.semantic_evidence->'trend_topics')<>'array' then reasons:=array_append(reasons,'TREND_TOPICS_ASSESSMENT_REQUIRED'); end if;
  if coalesce(cm.semantic_evidence->>'trend_assessment_state','') not in ('CURRENT_SIGNAL','NO_CURRENT_SIGNAL_NEUTRAL') then
    reasons:=array_append(reasons,'TREND_ASSESSMENT_STATE_REQUIRED');
  end if;
  if coalesce(cm.semantic_evidence->>'cold_open_type','') not in (
    'NATIVE_COLD_OPEN','REACTION_FIRST_TRIM','HEADLINE_CONTEXT','PAYOFF_FORWARD_TRIM','AI_REVIEW_REQUIRED'
  ) then reasons:=array_append(reasons,'COLD_OPEN_TYPE_REQUIRED'); end if;
  if coalesce(cm.semantic_evidence->>'hook_strategy','') not in (
    'NATIVE_SOURCE_ONLY','HEADLINE_CONTEXT','TRIM_START','PAYOFF_FORWARD','NONE'
  ) then reasons:=array_append(reasons,'HOOK_STRATEGY_REQUIRED'); end if;

  return jsonb_build_object(
    'pass',cardinality(reasons)=0,
    'reasons',to_jsonb(reasons),
    'candidate_moment_id',cm.id,
    'platform',lower(p_platform),
    'hard_gate',v_hard,
    'editorial_hit',public.momentcircuit_editorial_candidate_value(cm.id,lower(p_platform)),
    'treatment',public.momentcircuit_editorial_treatment_decision(cm.id,lower(p_platform))
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_editorial_v3_gate(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_editorial_v3_gate(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'e3da732b745d3cf79747c278676c3e32a42a83dec68fba7cda3c38406a67304d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_editorial_v3_gate(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_editorial_v3_gate(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_enforce_source_caption_policy_on_render_v2()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_enforce_source_caption_policy_on_render_v2()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_metadata jsonb;
  v_segment jsonb;
begin
  select coalesce(sm.metadata,'{}'::jsonb)
    into v_metadata
  from public.momentcircuit_creative_work_orders wo
  join public.momentcircuit_candidate_moments cm on cm.id=wo.candidate_moment_id
  join public.momentcircuit_source_manifests sm on sm.id=cm.source_manifest_id
  where wo.id=new.work_order_id
  limit 1;

  if coalesce((v_metadata->>'official_pre_subtitled')::boolean,false) then
    v_segment:=coalesce(new.payload#>'{variants,0,segments,0}','{}'::jsonb);
    v_segment:=public.momentcircuit_render_segment_for_source(v_segment,v_metadata);
    new.payload:=jsonb_set(coalesce(new.payload,'{}'::jsonb),'{variants,0,segments,0}',v_segment,true)
      || jsonb_build_object('source_caption_policy','SOURCE_NATIVE_PRE_SUBTITLED');
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_enforce_source_caption_policy_on_render_v2()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_enforce_source_caption_policy_on_render_v2()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'cec6e761c8a8ac6fc83633b8ea077f1a9c861fc95540023e8dabee488aed7d06' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_enforce_source_caption_policy_on_render_v2()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_enforce_source_caption_policy_on_render_v2()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_enforce_youtube_arm_contract()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_enforce_youtube_arm_contract()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_route jsonb;
  v_required boolean:=false;
  v_pre jsonb;
begin
  if new.action_type<>'ARM_READY' or lower(coalesce(new.platform,''))<>'youtube' or new.ready_inventory_id is null then
    return new;
  end if;

  select coalesce(disclosure_route,'{}'::jsonb)
    into v_route
  from public.momentcircuit_ready_inventory
  where id=new.ready_inventory_id;

  v_required:=coalesce((v_route->>'youtube_paid_promotion_required')::boolean,false);
  if not v_required then return new; end if;

  if not public.momentcircuit_sponsored_disclosure_route_ready('youtube',v_route) then
    raise exception 'YOUTUBE_SPONSORED_DISCLOSURE_ROUTE_NOT_READY';
  end if;

  v_pre:=coalesce(new.payload->'required_preconditions','[]'::jsonb);
  if not (v_pre ? 'YOUTUBE_PRIVATE_STAGE_EXACT_IDENTITY') then
    v_pre:=v_pre||jsonb_build_array('YOUTUBE_PRIVATE_STAGE_EXACT_IDENTITY');
  end if;
  if not (v_pre ? 'YOUTUBE_NATIVE_DISCLOSURE_PREPUBLICATION_VERIFIED') then
    v_pre:=v_pre||jsonb_build_array('YOUTUBE_NATIVE_DISCLOSURE_PREPUBLICATION_VERIFIED');
  end if;
  if not (v_pre ? 'YOUTUBE_PRIVATE_PUBLISHAT_READBACK') then
    v_pre:=v_pre||jsonb_build_array('YOUTUBE_PRIVATE_PUBLISHAT_READBACK');
  end if;

  new.payload:=coalesce(new.payload,'{}'::jsonb)
    ||jsonb_build_object(
      'required_preconditions',v_pre,
      'youtube_sponsored_flow',jsonb_build_object(
        'provider','metricool+youtube_data_api',
        'private_stage_required',true,
        'exact_identity_required',true,
        'native_paid_placement_readback_required',true,
        'public_release_must_follow_verified_disclosure',true
      )
    );
  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_enforce_youtube_arm_contract()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_enforce_youtube_arm_contract()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d3ad4f397ba49042298c956dedb7121080d6705519e3b2c2b32fd3c91a6c9687' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_enforce_youtube_arm_contract()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_enforce_youtube_arm_contract()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_enqueue_campaign_rotation_actions(integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_enqueue_campaign_rotation_actions(p_limit integer DEFAULT 6)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  ctl record;
  h jsonb;
  rec record;
  v_key text;
  v_count integer:=0;
  v_items jsonb:='[]'::jsonb;
begin
  if p_limit is null or p_limit<1 or p_limit>12 then
    raise exception 'CAMPAIGN_ROTATION_LIMIT_INVALID';
  end if;

  select generation,active_run_id,lease_expires_at
  into ctl
  from public.momentcircuit_pipeline_control
  where singleton=true;

  if ctl.active_run_id is null
     or ctl.lease_expires_at is null
     or ctl.lease_expires_at<=now()+interval '2 minutes' then
    return jsonb_build_object('queued',0,'reason','NO_CURRENT_FENCED_RUN','observed_at',now());
  end if;

  perform public.momentcircuit_reconcile_campaign_rotation_actions();
  h:=public.momentcircuit_campaign_portfolio_health();
  if not coalesce((h->>'rotation_required')::boolean,false) then
    return jsonb_build_object('queued',0,'reason','PORTFOLIO_HEALTHY','health',h,'observed_at',now());
  end if;

  for rec in
    select *
    from public.momentcircuit_campaign_intelligence_shortlist(greatest(p_limit*2,12))
    where trend_state='CURRENT_EXTERNAL_SIGNAL'
      and intelligence_score is not null
    order by intelligence_score desc,market_position nulls last
    limit p_limit
  loop
    v_key:='campaign_rotation:'||ctl.generation::text||':'||rec.market_candidate_id::text;

    insert into public.momentcircuit_horizon_actions(
      action_key,generation,run_id,platform,slot_at,action_type,
      campaign_contract_id,payload,state,attempt_count,
      not_before,expires_at,created_at,updated_at
    ) values (
      v_key,ctl.generation,ctl.active_run_id,'portfolio',now(),
      'DEEP_READ_CAMPAIGN_CANDIDATE',null,
      jsonb_build_object(
        'market_candidate_id',rec.market_candidate_id,
        'campaign_id',rec.campaign_id,
        'campaign_name',rec.campaign_name,
        'market_position',rec.market_position,
        'triage_state',rec.triage_state,
        'intelligence_score',rec.intelligence_score,
        'trend_signal_id',rec.current_signal_id,
        'trend_valid_until',rec.current_signal_valid_until,
        'trend',jsonb_build_object(
          'heat',rec.heat,'velocity',rec.velocity,'saturation',rec.saturation,
          'novelty',rec.novelty,'audience_adjacent_fit',rec.audience_adjacent_fit
        ),
        'market',jsonb_build_object(
          'runway_ratio',rec.runway_ratio,
          'market_freshness',rec.market_freshness,
          'clip_inverse_saturation',rec.clip_inverse_saturation,
          'cpm_dollars',rec.cpm_dollars
        ),
        'selection_reason',rec.selection_reason,
        'research_contract',
          'Deep-read the current campaign brief/page and source/account requirements. Trend is opportunity evidence, never an eligibility override. Create a current contract only after rights, profile, language, disclosure, platform and source-provider checks. Continue after blockers until portfolio targets are met.'
      ),
      'PENDING',0,now(),now()+interval '90 minutes',now(),now()
    )
    on conflict(action_key) do update set
      run_id=excluded.run_id,
      payload=coalesce(public.momentcircuit_horizon_actions.payload,'{}'::jsonb)||excluded.payload,
      state=case
        when public.momentcircuit_horizon_actions.state='DONE'
       and public.momentcircuit_horizon_actions.campaign_contract_id is not null
       and coalesce(public.momentcircuit_horizon_actions.payload->>'outcome','')
         in ('EXECUTABLE','BLOCKED','SKIP')
       and exists (
         select 1
         from public.momentcircuit_campaign_contracts ccdone
         where ccdone.id=public.momentcircuit_horizon_actions.campaign_contract_id
           and ccdone.generation=ctl.generation
           and ccdone.valid_until>now()
       )
      then 'DONE'
        else 'PENDING'
      end,
      not_before=excluded.not_before,
      expires_at=excluded.expires_at,
      updated_at=now();

    v_count:=v_count+1;
    v_items:=v_items||jsonb_build_array(jsonb_build_object(
      'action_key',v_key,
      'market_candidate_id',rec.market_candidate_id,
      'campaign_id',rec.campaign_id,
      'campaign_name',rec.campaign_name,
      'intelligence_score',rec.intelligence_score
    ));
  end loop;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    'campaign_rotation_queue_latest',
    jsonb_build_object(
      'generation',ctl.generation,
      'portfolio_health',h,
      'queued',v_count,
      'items',v_items,
      'observed_at',now()
    ),
    now()
  )
  on conflict(key) do update
  set payload=excluded.payload,updated_at=excluded.updated_at;

  return jsonb_build_object(
    'generation',ctl.generation,'queued',v_count,'items',v_items,
    'portfolio_health',h,'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_enqueue_campaign_rotation_actions(integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_enqueue_campaign_rotation_actions(integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1c551f3f811b03a7e950a402c57d81dc3e1889b75cc386ce2a6b02e4b07b46f5' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_enqueue_campaign_rotation_actions(integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_enqueue_campaign_rotation_actions(integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_enqueue_market_trend_refresh_actions(integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_enqueue_market_trend_refresh_actions(p_limit integer DEFAULT 12)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  ctl record;
  rec record;
  v_key text;
  v_count integer:=0;
  v_items jsonb:='[]'::jsonb;
begin
  select generation,active_run_id,lease_expires_at
  into ctl
  from public.momentcircuit_pipeline_control
  where singleton=true;

  if ctl.active_run_id is null
     or ctl.lease_expires_at is null
     or ctl.lease_expires_at<=now() then
    return jsonb_build_object('state','NO_ACTIVE_RUN','queued',0,'observed_at',now());
  end if;

  update public.momentcircuit_horizon_actions
  set state='SUPERSEDED',updated_at=now(),
      last_error=coalesce(last_error,'SUPERSEDED_BY_NEW_GENERATION')
  where action_type='REFRESH_MARKET_TREND_SIGNAL'
    and generation<>ctl.generation
    and state in ('PENDING','IN_PROGRESS','BLOCKED');

  for rec in
    select * from public.momentcircuit_market_trend_refresh_due(p_limit)
  loop
    v_key:='market_trend:'||ctl.generation::text||':'||rec.market_candidate_id::text;

    insert into public.momentcircuit_horizon_actions(
      action_key,generation,run_id,platform,slot_at,action_type,
      payload,state,attempt_count,not_before,expires_at,created_at,updated_at
    ) values(
      v_key,ctl.generation,ctl.active_run_id,'cross_platform',now(),
      'REFRESH_MARKET_TREND_SIGNAL',
      jsonb_build_object(
        'market_candidate_id',rec.market_candidate_id,
        'campaign_id',rec.campaign_id,
        'campaign_name',rec.campaign_name,
        'market_position',rec.market_position,
        'coarse_lane',rec.coarse_lane,
        'triage_state',rec.triage_state,
        'raw_market_evidence',rec.raw_market_evidence,
        'topic_key',rec.topic_key,
        'due_reason',rec.due_reason,
        'required_dimensions',jsonb_build_array(
          'heat','velocity','saturation','novelty','audience_adjacent_fit'
        ),
        'research_contract',
          'Use current external web/search/news/social/platform evidence, not campaign payout or source availability, to estimate whether the subject is hot/rising/culturally relevant for MomentCircuit. Prefer multiple independent current sources. Explicitly penalize stale topics and oversaturated campaigns. Missing evidence stays neutral, never fabricated.',
        'selection_use',
          'This is PRE-CONTRACT campaign intelligence. It should influence which candidates deserve deep-read/source work before convenience of source access.'
      ),
      'PENDING',0,now(),now()+interval '55 minutes',now(),now()
    )
    on conflict(action_key) do update set
      run_id=excluded.run_id,
      payload=coalesce(momentcircuit_horizon_actions.payload,'{}'::jsonb)||excluded.payload,
      state=case
        when exists(
          select 1 from public.momentcircuit_trend_signals ts
          where ts.generation=ctl.generation
            and ts.platform='cross_platform'
            and ts.valid_until>now()+interval '15 minutes'
            and (
              (rec.campaign_id is not null and ts.campaign_id=rec.campaign_id)
              or ts.topic_key=rec.topic_key
            )
        ) then 'DONE'
        else 'PENDING'
      end,
      not_before=excluded.not_before,
      expires_at=excluded.expires_at,
      updated_at=now();

    v_count:=v_count+1;
    v_items:=v_items||jsonb_build_array(jsonb_build_object(
      'action_key',v_key,
      'market_candidate_id',rec.market_candidate_id,
      'campaign_id',rec.campaign_id,
      'campaign_name',rec.campaign_name,
      'market_position',rec.market_position,
      'topic_key',rec.topic_key
    ));
  end loop;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    'market_trend_radar_queue_latest',
    jsonb_build_object(
      'generation',ctl.generation,'queued',v_count,'items',v_items,
      'policy','Research current audience demand before contract/source allocation; payout and source convenience are not trend evidence.',
      'observed_at',now()
    ),
    now()
  )
  on conflict(key) do update
  set payload=excluded.payload,updated_at=excluded.updated_at;

  return jsonb_build_object(
    'generation',ctl.generation,'queued',v_count,'items',v_items,'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_enqueue_market_trend_refresh_actions(integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_enqueue_market_trend_refresh_actions(integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'6df1cc909f1f64847a2ba9abccea0e62aa3058948cd108a2b619278176fab890' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_enqueue_market_trend_refresh_actions(integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_enqueue_market_trend_refresh_actions(integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_enqueue_submission_from_intent()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_enqueue_submission_from_intent()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  -- Absolute kill switch for intentional deletion / quality rollback.
  if coalesce((new.provider_payload->>'do_not_retry_submission')::boolean,false)
     or new.status in ('cancelled','failed','expired') then
    new.updated_at:=now();
    return new;
  end if;

  if new.public_url is not null
     and new.eligible_for_rewards
     and new.campaign_id is not null
     and new.platform in ('tiktok','instagram','youtube') then

    insert into public.momentcircuit_submission_jobs(
      campaign_id,campaign_name,story_family,metricool_uuid,platform,public_url,
      published_at,submission_deadline_minutes,status,created_at,updated_at
    ) values (
      new.campaign_id,new.campaign_name,new.story_family,
      case when new.provider='metricool' then new.provider_uuid else null end,
      new.platform,new.public_url,coalesce(new.published_at,new.scheduled_at,now()),
      new.submission_deadline_minutes,'queued',now(),now()
    )
    on conflict(campaign_id,platform,public_url) do nothing;

    new.status:='submission_queued';
  end if;

  new.updated_at:=now();
  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_enqueue_submission_from_intent()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_enqueue_submission_from_intent()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'bbf5e01c86185e1c255791cb0ba4e680a597855dd18946631c89f390522a0db8' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_enqueue_submission_from_intent()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_enqueue_submission_from_intent()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_enqueue_trend_refresh_actions()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_enqueue_trend_refresh_actions()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  ctl record;
  rec record;
  v_count integer:=0;
  v_items jsonb:='[]'::jsonb;
  v_key text;
begin
  select generation,active_run_id,lease_expires_at
  into ctl
  from public.momentcircuit_pipeline_control
  where singleton=true;

  if ctl.active_run_id is null
     or ctl.lease_expires_at is null
     or ctl.lease_expires_at<=now() then
    return jsonb_build_object(
      'state','NO_ACTIVE_RUN',
      'queued',0,
      'observed_at',now()
    );
  end if;

  -- Old-generation trend actions are evidence history, not current work.
  update public.momentcircuit_horizon_actions ha
  set state='SUPERSEDED',
      updated_at=now(),
      last_error=coalesce(ha.last_error,'SUPERSEDED_BY_NEW_GENERATION')
  where ha.action_type='REFRESH_TREND_SIGNAL'
    and ha.generation<>ctl.generation
    and ha.state in ('PENDING','IN_PROGRESS','BLOCKED');

  for rec in
    select *
    from public.momentcircuit_trend_refresh_due(null)
  loop
    v_key:='trend_refresh:'||ctl.generation::text||':'||
      rec.campaign_contract_id::text||':'||rec.platform;

    insert into public.momentcircuit_horizon_actions(
      action_key,generation,run_id,platform,slot_at,action_type,
      campaign_contract_id,payload,state,attempt_count,
      not_before,expires_at,created_at,updated_at
    ) values(
      v_key,
      ctl.generation,
      ctl.active_run_id,
      rec.platform,
      now(),
      'REFRESH_TREND_SIGNAL',
      rec.campaign_contract_id,
      jsonb_build_object(
        'campaign_id',rec.campaign_id,
        'campaign_name',rec.campaign_name,
        'platform',rec.platform,
        'due_reason',rec.due_reason,
        'prior_signal_count',rec.signal_count,
        'prior_signal_observed_at',rec.newest_observed_at,
        'prior_signal_valid_until',rec.newest_valid_until,
        'live_priority_score',rec.live_priority_score,
        'source_hit_density',rec.source_hit_density,
        'required_dimensions',jsonb_build_array(
          'heat','velocity','saturation','novelty','audience_adjacent_fit'
        ),
        'evidence_contract',
          'Use current external evidence only. Persist through momentcircuit_upsert_trend_signal. Missing or unresolvable evidence must remain NO_CURRENT_SIGNAL_NEUTRAL; never fabricate heat or velocity.',
        'ttl_policy',
          'Prefer a short evidence TTL (normally <=45 minutes). A trend signal is an allocation modifier, never an eligibility override.'
      ),
      'PENDING',
      0,
      now(),
      now()+interval '20 minutes',
      now(),
      now()
    )
    on conflict(action_key) do update set
      run_id=excluded.run_id,
      platform=excluded.platform,
      campaign_contract_id=excluded.campaign_contract_id,
      payload=coalesce(momentcircuit_horizon_actions.payload,'{}'::jsonb)||excluded.payload,
      state=case
        when public.momentcircuit_horizon_actions.state='DONE'
             and not exists(
               select 1
               from public.momentcircuit_trend_refresh_due(rec.platform) d
               where d.campaign_contract_id=rec.campaign_contract_id
             )
          then 'DONE'
        else 'PENDING'
      end,
      not_before=excluded.not_before,
      expires_at=excluded.expires_at,
      updated_at=excluded.updated_at;

    v_count:=v_count+1;
    v_items:=v_items||jsonb_build_array(jsonb_build_object(
      'action_key',v_key,
      'campaign_contract_id',rec.campaign_contract_id,
      'campaign_id',rec.campaign_id,
      'campaign_name',rec.campaign_name,
      'platform',rec.platform,
      'due_reason',rec.due_reason
    ));
  end loop;

  insert into public.momentcircuit_runtime_receipts(key,payload,updated_at)
  values(
    'trend_radar_queue_latest',
    jsonb_build_object(
      'generation',ctl.generation,
      'queued',v_count,
      'items',v_items,
      'observed_at',now(),
      'policy','Trend refresh is explicit AI intelligence work. It is bounded, short-TTL, platform-specific, and cannot override hard gates.'
    ),
    now()
  )
  on conflict(key) do update
  set payload=excluded.payload,updated_at=excluded.updated_at;

  return jsonb_build_object(
    'generation',ctl.generation,
    'queued',v_count,
    'items',v_items,
    'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_enqueue_trend_refresh_actions()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_enqueue_trend_refresh_actions()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'84dcf3a62e3197752a4d93f399a48e7a89fe90ab1ab17c48c9226e1c0e2efdaf' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_enqueue_trend_refresh_actions()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_enqueue_trend_refresh_actions()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_floor_attainability(numeric, numeric, numeric, numeric, numeric)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_floor_attainability(p_floor_views numeric, p25 numeric, p50 numeric, p75 numeric, p90 numeric)
 RETURNS numeric
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  f numeric:=greatest(0,coalesce(p_floor_views,0));
  a numeric:=greatest(0,coalesce(p25,0));
  b numeric:=greatest(0,coalesce(p50,0));
  c numeric:=greatest(0,coalesce(p75,0));
  d numeric:=greatest(0,coalesce(p90,0));
  v numeric;
begin
  if f<=0 then return 1; end if;
  if d<=0 then return .002; end if;
  if f<=a then v:=.80;
  elsif f<=b then
    v:=case when b<=a then .50 else .75-(f-a)/(b-a)*.25 end;
  elsif f<=c then
    v:=case when c<=b then .25 else .50-(f-b)/(c-b)*.25 end;
  elsif f<=d then
    v:=case when d<=c then .10 else .25-(f-c)/(d-c)*.15 end;
  else
    v:=.10*sqrt(d/f);
  end if;
  return round(greatest(.002::numeric,least(.95::numeric,v)),5);
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_floor_attainability(numeric, numeric, numeric, numeric, numeric)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_floor_attainability(numeric, numeric, numeric, numeric, numeric)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d6a7c846f756e3ea72aa0adab7a758c2cdbca4dc143435b69780d0dca8ff8175' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_floor_attainability(numeric, numeric, numeric, numeric, numeric)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_floor_attainability(numeric, numeric, numeric, numeric, numeric)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_forensic_frame_required_before_ready()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_forensic_frame_required_before_ready()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status in ('ready','armed') and (tg_op='INSERT' or old.status is distinct from new.status) then
    if not public.momentcircuit_forensic_frame_pass(new.render_job_id,new.platform) then
      raise exception 'FORENSIC_PIXEL_TEXT_REVIEW_REQUIRED';
    end if;
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_forensic_frame_required_before_ready()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_forensic_frame_required_before_ready()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'32e375e6cd7ccfa058d8f2770b6560a3ef45e1adf620df654862e5ff8a0b9d63' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_forensic_frame_required_before_ready()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_forensic_frame_required_before_ready()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_active_work_order_candidate()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_active_work_order_candidate()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare g jsonb;
begin
  if new.status in ('cancelled','superseded','failed') then
    return new;
  end if;

  if new.status in ('draft','ready_to_render','rendering','rendered','critic_pass','repair_required','ready') then
    g:=public.momentcircuit_work_order_candidate_gate(new.candidate_moment_id,new.campaign_contract_id);
    if not coalesce((g->>'allow')::boolean,false) then
      raise exception 'WORK_ORDER_CANDIDATE_GATE:%',coalesce(g->'reasons','[]'::jsonb)::text;
    end if;
  end if;

  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_active_work_order_candidate()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_active_work_order_candidate()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'8c2dd4b8c726364079e3b135c7666ee6f20fe96f4e67a45d06462adfc3ee59db' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_active_work_order_candidate()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_active_work_order_candidate()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_ai_caption_package()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_ai_caption_package()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.generation >= 47 then
    if coalesce((new.quality_inputs->>'ai_editorial_generated')::boolean,false)<>true then
      raise exception 'AI_EDITORIAL_CAPTION_REQUIRED';
    end if;
    if coalesce((new.quality_inputs->>'spoken_text_from_verified_transcript')::boolean,false)<>true then
      raise exception 'VERIFIED_TRANSCRIPT_SUBTITLE_SOURCE_REQUIRED';
    end if;
    if coalesce((new.quality_inputs->>'timing_metadata_rendered')::boolean,true)<>false then
      raise exception 'TIMING_METADATA_MUST_NOT_BE_RENDERED';
    end if;
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_ai_caption_package()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_ai_caption_package()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'f48c9eb25ad0635b59a02e18277ebcdbc773e076a488b8b7d4266fabba01162c' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_ai_caption_package()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_ai_caption_package()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_ai_qc_before_ready()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_ai_qc_before_ready()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status in ('ready','armed') then
    if not public.momentcircuit_ai_qc_passes(new.render_job_id) then
      raise exception 'AI_EXACT_FINAL_QC_REQUIRED';
    end if;
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_ai_qc_before_ready()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_ai_qc_before_ready()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'b61331ed336d3b19371550e35406865d11da41e2356ccda3fc869c48d70e445e' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_ai_qc_before_ready()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_ai_qc_before_ready()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_campaign_contract_write()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_campaign_contract_write()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_generation bigint;
  v_run uuid;
  v_writer text;
begin
  select generation,active_run_id,active_writer
  into v_generation,v_run,v_writer
  from public.momentcircuit_pipeline_control
  where singleton=true;

  if v_run is null then
    raise exception 'NO_ACTIVE_PIPELINE_RUN';
  end if;

  if new.generation is null then new.generation:=v_generation; end if;
  if new.run_id is null then new.run_id:=v_run; end if;
  if new.writer is null then new.writer:=v_writer; end if;

  if new.generation <> v_generation or new.run_id is distinct from v_run then
    raise exception 'STALE_PIPELINE_RUN';
  end if;

  new.writer:=v_writer;
  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_campaign_contract_write()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_campaign_contract_write()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'10802c6f4da0c229331265e8badd76817b844dee176eb6d83deef860981b9b72' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_campaign_contract_write()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_campaign_contract_write()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_campaign_exclusion()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_campaign_exclusion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v_active boolean:=false; v_id text;
begin
  if tg_table_name='momentcircuit_campaign_contracts' then
    v_id:=new.campaign_id;
    select exists(
      select 1 from public.momentcircuit_campaign_exclusions
      where campaign_id=v_id and active=true
    ) into v_active;

    if v_active
       and new.decision not in ('SKIP_MAIN_OFF_PILLAR','SATELLITE_ONLY','SKIP_MAIN','BUDGET_EXHAUSTED')
       and (new.source_work_allowed or new.publish_allowed) then
      raise exception 'CAMPAIGN_EXCLUSION_ACTIVE:%',v_id;
    end if;
  elsif tg_table_name='momentcircuit_campaign_rankings' then
    select cc.campaign_id into v_id
    from public.momentcircuit_campaign_contracts cc
    where cc.id=new.campaign_contract_id;

    select exists(
      select 1 from public.momentcircuit_campaign_exclusions
      where campaign_id=v_id and active=true
    ) into v_active;

    if v_active
       and new.ranking_stage='CAMPAIGN_OPPORTUNITY'
       and new.decision_bucket not in ('SKIP_MAIN_OFF_PILLAR','SATELLITE_ONLY','SKIP_MAIN','BUDGET_EXHAUSTED') then
      raise exception 'CAMPAIGN_EXCLUSION_ACTIVE:%',v_id;
    end if;
  end if;
  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_campaign_exclusion()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_campaign_exclusion()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'35eaf5ad4604a7ac427c7955d3743a5a3eb70206158fbe15bc36942f9d036df8' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_campaign_exclusion()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_campaign_exclusion()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_caption_artifact_tokens()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_caption_artifact_tokens()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare v jsonb;
begin
  if new.status='ready_to_render' and (tg_op='INSERT' or old.status is distinct from new.status) then
    v:=coalesce(new.payload->'render_segment','{}'::jsonb);

    if not public.momentcircuit_overlay_text_is_clean(v->>'hook_text') then
      raise exception 'RAW_SUBTITLE_ARTIFACT_TOKEN_IN_HOOK';
    end if;

    if v ? 'caption_cues' then
      if not public.momentcircuit_caption_cues_are_structurally_safe(v->'caption_cues') then
        raise exception 'CAPTION_CUES_NOT_STRUCTURALLY_SAFE';
      end if;
    elsif v ? 'caption_words' then
      raise exception 'LEGACY_CAPTION_WORDS_FORBIDDEN';
    end if;
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_caption_artifact_tokens()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_caption_artifact_tokens()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'773d11262083e27e3d0d28ead56f65b08bb5c64788210d64b48acd689ae70b07' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_caption_artifact_tokens()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_caption_artifact_tokens()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_caption_payload_before_render()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_caption_payload_before_render()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_seg jsonb:=coalesce(new.payload->'render_segment','{}'::jsonb);
  v_req jsonb:='{}'::jsonb;
  v_requires boolean:=false;
  v_safe boolean:=true;
begin
  if new.status='ready_to_render' and (tg_op='INSERT' or old.status is distinct from new.status) then
    select coalesce(cc.requirements,'{}'::jsonb) into v_req
    from public.momentcircuit_campaign_contracts cc
    where cc.id=new.campaign_contract_id;

    v_requires:=coalesce((v_req->>'subtitles_required')::boolean,false)
      or coalesce((v_seg->>'require_word_captions')::boolean,false)
      or coalesce(v_seg->>'caption_mode','')='PHRASE_CUES_ONLY';

    if v_requires then
      v_safe:=jsonb_typeof(v_seg->'caption_cues')='array'
        and jsonb_array_length(v_seg->'caption_cues')>0
        and public.momentcircuit_caption_cues_are_structurally_safe(v_seg->'caption_cues');
    end if;

    if not v_safe then
      if coalesce((new.dependencies->>'ai_qc_v4_required')::boolean,false)
         and coalesce(new.payload->>'renderer_lane','')='AUTONOMOUS_CAPTION_SAFE_V4' then
        new.status:='draft';
        new.dependencies:=coalesce(new.dependencies,'{}'::jsonb)||jsonb_build_object(
          'prepare_required',true,
          'prepare_reason','CAPTION_V4_CUES_REQUIRED_BEFORE_RENDER',
          'prepare_redirected_at',now()
        );
      else
        raise exception 'CAPTION_CUES_REQUIRED_BEFORE_RENDER';
      end if;
    end if;
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_caption_payload_before_render()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_caption_payload_before_render()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d56abe70f8a5dbddc3d55dd8831f3547e41b08df9befe6c9a3e816b428fffd8e' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_caption_payload_before_render()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_caption_payload_before_render()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_profile_requirements_before_arm()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_profile_requirements_before_arm()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_required boolean:=false;
  v_required_url text;
  v_verified_url text;
  v_verified_at timestamptz;
begin
  if new.status='armed' and old.status is distinct from new.status then
    select
      coalesce((cc.requirements->>'link_in_bio_required')::boolean,false),
      nullif(trim(cc.requirements->>'link_in_bio_url'),''),
      nullif(trim(cc.evidence->>'profile_link_verified_url'),''),
      case
        when nullif(trim(cc.evidence->>'profile_link_verified_at'),'') is null then null
        else (cc.evidence->>'profile_link_verified_at')::timestamptz
      end
    into v_required,v_required_url,v_verified_url,v_verified_at
    from public.momentcircuit_creative_work_orders wo
    join public.momentcircuit_campaign_contracts cc on cc.id=wo.campaign_contract_id
    where wo.id=new.work_order_id;

    if v_required then
      if v_required_url is null
         or v_verified_url is distinct from v_required_url
         or v_verified_at is null
         or v_verified_at < now()-interval '24 hours' then
        raise exception
          'PROFILE_LINK_REQUIREMENT_NOT_VERIFIED:required=% verified=% verified_at=%',
          coalesce(v_required_url,'<null>'),
          coalesce(v_verified_url,'<null>'),
          coalesce(v_verified_at::text,'<null>');
      end if;
    end if;
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_profile_requirements_before_arm()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_profile_requirements_before_arm()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a967e4f6e3f95b579a0bee0a898b9a01162260a8593c511121c6d171347660d6' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_profile_requirements_before_arm()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_profile_requirements_before_arm()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_ready_inventory()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_ready_inventory()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_generation bigint;
  v_run uuid;
  v_validation_status text;
  v_work_order_status text;
  v_render_status text;
  v_publish_allowed boolean;
  v_contract_valid_until timestamptz;
  v_contract_observed_at timestamptz;
  v_contract_id uuid;
  v_campaign_id text;
  v_intent_count integer;
  v_reward_eligible boolean;
  v_money_freeze boolean;
  v_budget jsonb;
  v_prior_same integer:=0;
  v_alt_ready integer:=0;
  v_phase text;
  v_breakout numeric:=0;
  v_alloc jsonb; v_quality jsonb;
begin
  if new.status not in ('ready','armed') then return new; end if;

  select generation,active_run_id into v_generation,v_run
  from public.momentcircuit_pipeline_control where singleton=true;

  if v_run is null then raise exception 'NO_ACTIVE_PIPELINE_RUN'; end if;
  if new.generation <> v_generation or new.run_id is distinct from v_run then
    raise exception 'STALE_PIPELINE_RUN';
  end if;

  select vr.status,wo.status,rj.status,cc.publish_allowed,cc.valid_until,cc.observed_at,cc.id,cc.campaign_id
  into v_validation_status,v_work_order_status,v_render_status,v_publish_allowed,
       v_contract_valid_until,v_contract_observed_at,v_contract_id,v_campaign_id
  from public.momentcircuit_validation_results vr
  join public.momentcircuit_creative_work_orders wo on wo.id=vr.work_order_id
  join public.momentcircuit_render_jobs rj on rj.id=vr.render_job_id
  join public.momentcircuit_campaign_contracts cc on cc.id=wo.campaign_contract_id
  where vr.id=new.validation_result_id
    and wo.id=new.work_order_id
    and rj.id=new.render_job_id;

  if not found then raise exception 'READY_DEPENDENCY_MISMATCH'; end if;
  if v_validation_status not in ('PASS_FIRST_RENDER','PASS_AFTER_REPAIR') then raise exception 'VALIDATION_NOT_PASS'; end if;
    v_quality:=public.momentcircuit_work_order_publish_quality(new.work_order_id);
    if not coalesce((v_quality->>'publish_quality_pass')::boolean,false) then
      raise exception 'HARD_VISUAL_CONTEXT_QUALITY_GATE_REQUIRED:%',v_quality::text;
    end if;
  if v_work_order_status not in ('critic_pass','ready') then raise exception 'WORK_ORDER_NOT_CRITIC_PASS'; end if;
  if v_render_status <> 'ready' then raise exception 'RENDER_NOT_READY'; end if;
  if not v_publish_allowed then raise exception 'CAMPAIGN_NOT_PUBLISH_ALLOWED'; end if;
  if v_contract_valid_until is not null and v_contract_valid_until <= now() then raise exception 'CAMPAIGN_CONTRACT_STALE'; end if;
  if new.valid_until is not null and new.valid_until <= now() then raise exception 'READY_ALREADY_STALE'; end if;

  if new.status='armed' then
    if coalesce(new.provider_uuid,'')='' or new.scheduled_at is null then
      raise exception 'ARMED_PROVIDER_IDENTITY_REQUIRED';
    end if;

    select count(*),coalesce(bool_or(pi.eligible_for_rewards),false)
      into v_intent_count,v_reward_eligible
    from public.momentcircuit_publication_intents pi
    where pi.provider_uuid=new.provider_uuid
      and pi.platform=new.platform
      and pi.status in ('armed','published_pending_url','published','submission_queued','submitted');

    if v_intent_count=0 then raise exception 'PUBLICATION_INTENT_REQUIRED_BEFORE_ARMED'; end if;

    if v_reward_eligible then
      select freeze_reward_arming into v_money_freeze
      from public.momentcircuit_money_guard_state where singleton=true;
      if coalesce(v_money_freeze,false) then
        raise exception 'MONEY_GUARD_FREEZE_REWARD_ARMING';
      end if;

      if v_contract_observed_at < now()-interval '10 minutes' then
        raise exception 'CAMPAIGN_CONTRACT_RECHECK_REQUIRED';
      end if;

      v_budget:=public.momentcircuit_campaign_budget_health(v_campaign_id,new.scheduled_at);
      if not coalesce((v_budget->>'allow')::boolean,false) then
        raise exception 'CAMPAIGN_BUDGET_GUARD:%',coalesce(v_budget->>'reason','UNKNOWN');
      end if;

      v_prior_same:=public.momentcircuit_consecutive_campaign_posts(
        new.platform,new.scheduled_at,v_campaign_id,new.provider_uuid
      );

      select count(*) into v_alt_ready
      from public.momentcircuit_ready_inventory ri
      join public.momentcircuit_creative_work_orders wo2 on wo2.id=ri.work_order_id
      join public.momentcircuit_campaign_contracts cc2 on cc2.id=wo2.campaign_contract_id
      join public.momentcircuit_validation_results vr2 on vr2.id=ri.validation_result_id
      where ri.generation=new.generation
        and ri.platform=new.platform
        and ri.status='ready'
        and (ri.valid_until is null or ri.valid_until>now())
        and cc2.campaign_id<>v_campaign_id
        and cc2.publish_allowed=true
        and (cc2.valid_until is null or cc2.valid_until>now())
        and vr2.status in ('PASS_FIRST_RENDER','PASS_AFTER_REPAIR');

      select bp.phase,
             coalesce((bp.early_signal->>'breakout_multiplier')::numeric,0)
        into v_phase,v_breakout
      from public.momentcircuit_campaign_burst_plans bp
      where bp.campaign_contract_id=v_contract_id
        and bp.platform=new.platform
        and bp.generation=new.generation
        and bp.valid_until>now()
      order by bp.updated_at desc
      limit 1;

      v_alloc:=public.momentcircuit_batch_allocation_decision(
        coalesce(v_phase,'PROBE'),v_prior_same,v_alt_ready,v_breakout,
        not coalesce(v_money_freeze,false),
        coalesce((v_budget->>'allow')::boolean,false)
      );

      if not coalesce((v_alloc->>'allow')::boolean,false) then
        raise exception 'BATCH_ALLOCATION_BLOCK:%',coalesce(v_alloc->>'reason','UNKNOWN');
      end if;
    end if;
  end if;

  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_ready_inventory()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_ready_inventory()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d057966ea11062d3ae09adbc7ca660588166a23904f25b6c4741e36974e788f3' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_ready_inventory()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_ready_inventory()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_schedule_safety_before_arm()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_schedule_safety_before_arm()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare d jsonb;
begin
  if new.status='armed' and old.status is distinct from new.status then
    d:=public.momentcircuit_ready_schedule_safety(new.id);
    if not coalesce((d->>'allow')::boolean,false) then
      raise exception 'READY_SCHEDULE_SAFETY_BLOCK:%',coalesce(d->'reasons','[]'::jsonb)::text;
    end if;
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_schedule_safety_before_arm()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_schedule_safety_before_arm()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4da513877ea9c604f6cef06039b82fdcb6e209985439d72ccd4593856f4e9f0f' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_schedule_safety_before_arm()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_schedule_safety_before_arm()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_source_story_match()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_source_story_match()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_evidence jsonb;
  v_status text;
begin
  if new.status='ready_to_render'
     and (tg_op='INSERT' or old.status is distinct from new.status) then
    select semantic_evidence,status into v_evidence,v_status
    from public.momentcircuit_candidate_moments
    where id=new.candidate_moment_id;

    if v_status not in ('verified','selected') then
      raise exception 'MOMENT_NOT_VERIFIED_OR_SELECTED';
    end if;

    if not coalesce((v_evidence->>'source_visual_story_match')::boolean,false) then
      raise exception 'SOURCE_VISUAL_STORY_MATCH_REQUIRED';
    end if;
  end if;
  return new;
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_source_story_match()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_source_story_match()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'6c8fcf7e9d14c0decfdf9a2f20de3e5e88129b52bbb735f6f5987fda32d55ddc' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_source_story_match()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_source_story_match()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_trend_action_completion()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_trend_action_completion()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.action_type in ('REFRESH_TREND_SIGNAL','REFRESH_MARKET_TREND_SIGNAL')
     and new.state='DONE'
     and not exists (
       select 1
       from public.momentcircuit_trend_signals ts
       where ts.id::text=nullif(new.payload->>'trend_signal_id','')
         and ts.generation=new.generation
         and ts.valid_until>now()
     ) then
    new.state:='PENDING';
    new.last_error:='TREND_DONE_WITHOUT_CURRENT_SIGNAL';
    new.not_before:=least(coalesce(new.not_before,now()),now());
    new.expires_at:=greatest(coalesce(new.expires_at,now()),now()+interval '55 minutes');
    new.updated_at:=now();
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_trend_action_completion()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_trend_action_completion()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1c2fdfecd7b2576ee6345e2bba2657ec49a6824dae01f1eefb84a919c2c0f9d3' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_trend_action_completion()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_trend_action_completion()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_verified_source_layout()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_verified_source_layout()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$ declare old_layout text; new_layout text; begin old_layout:=upper(nullif(old.semantic_evidence->>'source_layout','')); new_layout:=upper(nullif(coalesce(new.shot_map->>'source_layout',new.shot_map->>'layout'),'')); if coalesce((old.semantic_evidence->>'source_layout_verified')::boolean,false) and old_layout is not null and new_layout is not null and new_layout<>old_layout then raise exception 'VERIFIED_SOURCE_LAYOUT_IMMUTABLE'; end if; return new; end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_verified_source_layout()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_verified_source_layout()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'03466e338f7077dfa2b85e10f25c7894879c9bfdd4dcec2033fe7657de99ba44' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_verified_source_layout()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_verified_source_layout()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_guard_work_order_brief_content()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_guard_work_order_brief_content()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status in ('cancelled','superseded') then
    return new;
  end if;

  if not public.momentcircuit_candidate_brief_content_compatible(
    new.candidate_moment_id,
    new.campaign_contract_id
  ) then
    raise exception 'BRIEF_CONTENT_POLICY_VIOLATION';
  end if;

  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_guard_work_order_brief_content()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_guard_work_order_brief_content()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'b2f185a1aef1fb26be714c2308cf53f0dc864c650bffb3c43ce36a5bd2ffec7b' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_guard_work_order_brief_content()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_guard_work_order_brief_content()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_horizon_action_idempotency()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_horizon_action_idempotency()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  update public.momentcircuit_horizon_actions
  set generation=new.generation,
      run_id=new.run_id,
      platform=new.platform,
      slot_at=new.slot_at,
      action_type=new.action_type,
      ready_inventory_id=new.ready_inventory_id,
      campaign_contract_id=new.campaign_contract_id,
      story_family=new.story_family,
      payload=new.payload,
      state=case when state='DONE' then 'DONE' else new.state end,
      not_before=new.not_before,
      expires_at=new.expires_at,
      updated_at=now()
  where action_key=new.action_key;
  if found then return null; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_horizon_action_idempotency()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_horizon_action_idempotency()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'0d25228d300982f34fd06058b257af091f18285d2df1a508912d561524a8af16' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_horizon_action_idempotency()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_horizon_action_idempotency()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_invalidate_exhausted_ready_for_work_order(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_invalidate_exhausted_ready_for_work_order(p_work_order_id uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare n integer:=0; changed integer:=0;
begin
  n:=public.momentcircuit_true_creative_repair_count(p_work_order_id);
  if n<2 then return 0; end if;

  update public.momentcircuit_ready_inventory
     set status='invalidated',
         dependencies=coalesce(dependencies,'{}'::jsonb)||jsonb_build_object(
           'invalidated_reason','CREATIVE_REPAIR_EXHAUSTED',
           'creative_local_failure_count',n,
           'invalidated_at',now()
         ),
         updated_at=now()
   where work_order_id=p_work_order_id
     and status='ready';
  get diagnostics changed=row_count;
  return changed;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_invalidate_exhausted_ready_for_work_order(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_invalidate_exhausted_ready_for_work_order(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'3947d80876377128c8eb8dd96e1c4400815fc36f1ab787cef4394b322e49d612' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_invalidate_exhausted_ready_for_work_order(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_invalidate_exhausted_ready_for_work_order(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_learning_policy_decision(integer, integer, integer, integer, integer, integer, numeric)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_learning_policy_decision(p_samples integer, p_zero_unknown integer, p_zero_content integer, p_zero_distribution integer, p_nonzero integer, p_breakouts integer, p_shrunk_index numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  z_bad integer:=coalesce(p_zero_unknown,0)+coalesce(p_zero_content,0);
  action text:='NEW_EXPLORATION'; hard_hold boolean:=false; second_probe boolean:=false;
  distribution_check boolean:=false; adjust numeric:=0; max_share numeric:=0.20;
begin
  if coalesce(p_samples,0)=0 then
    action:='NEW_EXPLORATION'; adjust:=0; max_share:=0.20;
  elsif coalesce(p_zero_distribution,0)>=2 and z_bad=0 and coalesce(p_nonzero,0)=0 then
    action:='DISTRIBUTION_DIAGNOSTIC'; distribution_check:=true; adjust:=-0.05; max_share:=0.10;
  elsif z_bad>=2 and coalesce(p_nonzero,0)=0 then
    action:='HOLD_REPEATED_ZERO'; hard_hold:=true; adjust:=-0.35; max_share:=0;
  elsif z_bad=1 and coalesce(p_nonzero,0)=0 then
    action:='SECOND_PROBE_ONLY'; second_probe:=true; adjust:=-0.20; max_share:=0.15;
  elsif coalesce(p_breakouts,0)>=1 and coalesce(p_samples,0)<3 then
    action:='PREFERRED_SECOND_PROBE'; second_probe:=true; adjust:=0.08; max_share:=0.30;
  elsif coalesce(p_samples,0)<3 then
    action:='CONTINUE_PROBE'; adjust:=least(0.05,greatest(-0.08,(coalesce(p_shrunk_index,1)-1)*0.12)); max_share:=0.25;
  else
    action:='EVIDENCE_WEIGHTED'; adjust:=least(0.15,greatest(-0.18,(coalesce(p_shrunk_index,1)-1)*0.20));
    max_share:=case when coalesce(p_shrunk_index,1)>=1.35 then 0.60
                    when coalesce(p_shrunk_index,1)>=0.95 then 0.50
                    when coalesce(p_shrunk_index,1)>=0.75 then 0.34 else 0.15 end;
  end if;
  return jsonb_build_object(
    'action',action,'hard_hold',hard_hold,'second_probe_only',second_probe,
    'distribution_investigation',distribution_check,'priority_adjustment',round(adjust,4),
    'max_daily_share',max_share,'exploration_target_share',0.15,
    'policy','Explore new campaigns, sharply demote one mature zero, hold after two mature non-distribution zeros, and only accelerate from repeated comparable traction.'
  );
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_learning_policy_decision(integer, integer, integer, integer, integer, integer, numeric)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_learning_policy_decision(integer, integer, integer, integer, integer, integer, numeric)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d662718683b603566f824295827fc0687def849f71302302b4c5071b293ecbbd' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_learning_policy_decision(integer, integer, integer, integer, integer, integer, numeric)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_learning_policy_decision(integer, integer, integer, integer, integer, integer, numeric)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_link_ready_reservation_from_intent()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_link_ready_reservation_from_intent()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare rid uuid;
begin
  begin
    rid:=nullif(new.provider_payload->>'ready_inventory_id','')::uuid;
  exception when invalid_text_representation then
    rid:=null;
  end;
  if rid is not null
     and coalesce(new.provider_uuid,'')<>''
     and new.status in ('armed','published_pending_url','published','submission_queued','submitted')
     and exists (
       select 1
       from public.momentcircuit_ready_inventory ri
       where ri.id=rid
         and ri.platform=new.platform
         and ri.status in ('ready','armed')
         and (
           ri.provider_uuid is null
           or ri.scheduled_at is null
           or ri.provider_uuid is distinct from new.provider_uuid
           or ri.scheduled_at is distinct from new.scheduled_at
         )
     )
  then
    update public.momentcircuit_ready_inventory
       set provider_uuid=new.provider_uuid,
           scheduled_at=new.scheduled_at,
           updated_at=now()
     where id=rid
       and platform=new.platform
       and status in ('ready','armed')
       and (provider_uuid is null or provider_uuid=new.provider_uuid);
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_link_ready_reservation_from_intent()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_link_ready_reservation_from_intent()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'abe13fa82eb50a9685e304039d9838d6ba9601753c1f6add0bc7828a912718a4' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_link_ready_reservation_from_intent()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_link_ready_reservation_from_intent()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_live_campaign_growth_priority(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_live_campaign_growth_priority(p_campaign_contract_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cc record; v_generation bigint; v_base numeric:=0.60; v_pv jsonb:='{}'::jsonb;
  v_learning jsonb:='{}'::jsonb; v_learning_decision jsonb:='{}'::jsonb; v_budget jsonb:='{}'::jsonb;
  v_trend jsonb:='{}'::jsonb; v_depth jsonb:='{}'::jsonb; v_early jsonb:='{}'::jsonb;
  v_adjusted numeric:=0.60; v_learning_adjust numeric:=0; v_trend_adjust numeric:=0;
  v_depth_adjust numeric:=0; v_early_adjust numeric:=0; v_runway_penalty numeric:=0;
  v_safe_minutes numeric:=0; v_has_ranking boolean:=false; v_hard_hold boolean:=false;
begin
  select generation into v_generation from public.momentcircuit_pipeline_control where singleton=true;
  select * into cc from public.momentcircuit_campaign_contracts where id=p_campaign_contract_id;
  if not found then return jsonb_build_object('allow',false,'reason','CONTRACT_MISSING'); end if;

  if cc.generation<>v_generation or cc.publish_allowed is not true or cc.source_work_allowed is not true
     or cc.valid_until is null or cc.valid_until<=now() then
    return jsonb_build_object('allow',false,'reason','CONTRACT_NOT_EXECUTABLE','campaign_id',cc.campaign_id,'platform',lower(p_platform));
  end if;

  if not exists(select 1 from jsonb_array_elements_text(coalesce(cc.requirements->'platforms','[]'::jsonb)) p(v)
                where lower(p.v)=lower(p_platform)) then
    return jsonb_build_object('allow',false,'reason','PLATFORM_NOT_AUTHORIZED','campaign_id',cc.campaign_id,'platform',lower(p_platform));
  end if;

  v_budget:=public.momentcircuit_campaign_budget_health(cc.campaign_id,now()+interval '30 minutes');
  if not coalesce((v_budget->>'allow')::boolean,false) then
    return jsonb_build_object('allow',false,'reason',coalesce(v_budget->>'reason','CAMPAIGN_BUDGET_GUARD_FAIL'),
      'campaign_id',cc.campaign_id,'campaign_name',cc.campaign_name,'platform',lower(p_platform),'budget',v_budget);
  end if;
  v_safe_minutes:=coalesce((v_budget->>'safe_runway_minutes')::numeric,0);

  select exists(select 1 from public.momentcircuit_campaign_rankings r
    where r.generation=v_generation and r.campaign_contract_id=cc.id
      and r.ranking_stage='CAMPAIGN_OPPORTUNITY' and r.valid_until>now()) into v_has_ranking;

  select coalesce(
    max(case when lower(coalesce(r.platform,''))=lower(p_platform) then coalesce(r.robust_score,r.final_score) end),
    max(coalesce(r.robust_score,r.final_score)),0.60)
  into v_base
  from public.momentcircuit_campaign_rankings r
  where r.generation=v_generation and r.campaign_contract_id=cc.id and r.ranking_stage='CAMPAIGN_OPPORTUNITY'
    and r.decision_bucket not in ('SKIP_MAIN','SKIP_MAIN_OFF_PILLAR','SATELLITE_ONLY','BUDGET_EXHAUSTED');

  v_pv:=public.momentcircuit_platform_campaign_value(
    case when jsonb_typeof(cc.requirements->'platforms')='array' then cc.requirements->'platforms' else '[]'::jsonb end,v_base);
  v_adjusted:=coalesce((v_pv->>'portfolio_adjusted_score')::numeric,v_base);

  v_learning:=public.momentcircuit_campaign_learning_signal(cc.campaign_id,lower(p_platform));
  v_learning_decision:=coalesce(v_learning->'decision','{}'::jsonb);
  v_learning_adjust:=coalesce((v_learning_decision->>'priority_adjustment')::numeric,0);
  v_hard_hold:=coalesce((v_learning_decision->>'hard_hold')::boolean,false);

  if v_hard_hold then
    return jsonb_build_object('allow',false,'reason',coalesce(v_learning_decision->>'action','LEARNING_HARD_HOLD'),
      'campaign_contract_id',cc.id,'campaign_id',cc.campaign_id,'campaign_name',cc.campaign_name,
      'platform',lower(p_platform),'learning',v_learning,'budget',v_budget,'safe_runway_minutes',round(v_safe_minutes,2));
  end if;

  v_trend:=public.momentcircuit_campaign_trend_signal(cc.id,lower(p_platform));
  v_trend_adjust:=coalesce((v_trend->>'adjustment')::numeric,0);
  v_depth:=public.momentcircuit_source_hit_density(cc.id,lower(p_platform));
  v_depth_adjust:=coalesce((v_depth->>'adjustment')::numeric,0);
  v_early:=public.momentcircuit_early_campaign_signal(cc.campaign_id,lower(p_platform));
  v_early_adjust:=coalesce((v_early->>'adjustment')::numeric,0);

  v_runway_penalty:=case when v_safe_minutes<60 then .08 when v_safe_minutes<120 then .05
                         when v_safe_minutes<180 then .025 else 0 end;
  v_adjusted:=least(1,greatest(0,v_adjusted+v_learning_adjust+v_trend_adjust+v_depth_adjust+v_early_adjust-v_runway_penalty));

  return jsonb_build_object(
    'allow',true,'reason','PASS','campaign_contract_id',cc.id,'campaign_id',cc.campaign_id,
    'campaign_name',cc.campaign_name,'platform',lower(p_platform),'base_score',round(v_base,4),
    'ranking_evidence_present',v_has_ranking,
    'allocation_confidence',case when not v_has_ranking then 'LOW_FALLBACK_RANKING_REQUIRED'
      when coalesce((v_learning->>'samples')::integer,0)<3 then 'CURRENT_RANKING_DIRECTIONAL_LEARNING'
      else 'CURRENT_RANKING_EVIDENCE_WEIGHTED_LEARNING' end,
    'platform_value',v_pv,'learning',v_learning,'learning_action',v_learning_decision->>'action',
    'learning_adjustment',round(v_learning_adjust,4),
    'learning_max_daily_share',coalesce((v_learning_decision->>'max_daily_share')::numeric,0.20),
    'trend',v_trend,'trend_adjustment',round(v_trend_adjust,4),
    'source_hit_density',v_depth,'source_depth_adjustment',round(v_depth_adjust,4),
    'early_signal',v_early,'early_positive_adjustment',round(v_early_adjust,4),
    'budget',v_budget,'safe_runway_minutes',round(v_safe_minutes,2),'runway_penalty',round(v_runway_penalty,4),
    'live_priority_score',round(v_adjusted,4),
    'ranking_rule','Hard gates and slot safety first; ranking/platform deficit next; mature Learning V2 + bounded current trend + verified source hit density + positive-only early signal may reorder new/open work. Exact scheduled slot is checked again.'
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_live_campaign_growth_priority(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_live_campaign_growth_priority(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'09a7c5281b80f01ab0c32a6a1a0e190ab80fe9e232821eefc783efcaa6a63f45' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_live_campaign_growth_priority(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_live_campaign_growth_priority(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_live_campaign_priority(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_live_campaign_priority(p_campaign_contract_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g jsonb;
  e jsonb;
  growth_score numeric:=0;
  econ_score numeric:=0;
  learning_samples numeric:=0;
  exploration_value numeric:=0;
  stage_score numeric:=0;
begin
  g:=public.momentcircuit_live_campaign_growth_priority(
    p_campaign_contract_id,lower(p_platform));
  if not coalesce((g->>'allow')::boolean,false) then
    return g;
  end if;

  e:=public.momentcircuit_campaign_economic_value(
    g->>'campaign_id',lower(p_platform));
  growth_score:=greatest(0,least(1,
    coalesce((g->>'live_priority_score')::numeric,0)));
  econ_score:=greatest(0,least(1,
    coalesce((e->>'economics_score')::numeric,0)));
  learning_samples:=greatest(0,
    coalesce((g#>>'{learning,samples}')::numeric,0));
  exploration_value:=case
    when learning_samples=0 then 1.00
    when learning_samples=1 then 0.70
    when learning_samples=2 then 0.40
    when learning_samples<5 then 0.20
    else 0.08
  end;

  stage_score:=least(1,greatest(0,
    0.74*growth_score +
    0.20*econ_score +
    0.06*exploration_value
  ));

  return g || jsonb_build_object(
    'growth_priority_score',round(growth_score,4),
    'economic_value',e,
    'economics_score',round(econ_score,4),
    'exploration_value',round(exploration_value,4),
    'utility_weights',jsonb_build_object(
      'growth_breakout',0.74,
      'expected_cash',0.20,
      'learning_exploration',0.06
    ),
    'live_priority_score',round(stage_score,4),
    'ranking_rule',
      'Hard gates first. Among executable campaigns: 74% growth/breakout priority, 20% conservative modeled cash value, 6% bounded exploration. Exact moment quality remains a later hard gate; high CPM cannot rescue weak source.'
  );
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_live_campaign_priority(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_live_campaign_priority(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4cdc417fa315beef60c3424996c0d9cd03f0e3c085296b1c4cee07e838384a0d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_live_campaign_priority(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_live_campaign_priority(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_normalize_caption_cues(jsonb, integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_normalize_caption_cues(p_cues jsonb, p_max_chars integer DEFAULT 44)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  x jsonb;
  s numeric;
  e numeric;
  t text;
  chunks text[];
  n integer;
  i integer;
  part_start numeric;
  part_end numeric;
  out jsonb:='[]'::jsonb;
begin
  if p_cues is null then return '[]'::jsonb; end if;
  if jsonb_typeof(p_cues)<>'array' then return '[]'::jsonb; end if;

  for x in select * from jsonb_array_elements(p_cues)
  loop
    begin
      s:=(x->>'start')::numeric;
      e:=(x->>'end')::numeric;
    exception when others then
      continue;
    end;
    t:=public.momentcircuit_sanitize_burned_text(x->>'text');
    if t is null or e<=s then continue; end if;

    chunks:=public.momentcircuit_split_caption_text(t,p_max_chars);
    n:=coalesce(array_length(chunks,1),0);
    if n=0 then continue; end if;

    for i in 1..n
    loop
      part_start:=s+((e-s)*(i-1)/n);
      part_end:=case when i=n then e else s+((e-s)*i/n) end;
      out:=out||jsonb_build_array(jsonb_build_object(
        'start',round(part_start,3),
        'end',round(part_end,3),
        'text',chunks[i]
      ));
    end loop;
  end loop;

  return out;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_normalize_caption_cues(jsonb, integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_normalize_caption_cues(jsonb, integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'78f2734065a976ad2a49d6212a92b688c60bff551526a86d4be7a3e0e213d59c' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_normalize_caption_cues(jsonb, integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_normalize_caption_cues(jsonb, integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_platform_bonus_from_health(jsonb, jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_platform_bonus_from_health(p_platforms jsonb, p_supply_health jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  p jsonb;
  bonus numeric:=0;
  repaired text[]:='{}';
  plat text;
  deficit integer;
  ready_def integer;
begin
  for p in select * from jsonb_array_elements(coalesce(p_supply_health->'platforms','[]'::jsonb))
  loop
    plat:=lower(p->>'platform');
    if exists(
      select 1 from jsonb_array_elements_text(coalesce(p_platforms,'[]'::jsonb)) x(v)
      where lower(x.v)=plat
    ) then
      deficit:=coalesce((p->>'cluster_deficit')::int,0);
      ready_def:=coalesce((p->>'ready_deficit')::int,0);
      if deficit>0 then
        bonus:=bonus+least(0.12,0.04*deficit);
        repaired:=array_append(repaired,plat);
      elsif ready_def>0 then
        bonus:=bonus+0.02;
        repaired:=array_append(repaired,plat);
      end if;
    end if;
  end loop;
  return jsonb_build_object(
    'platform_deficit_bonus',round(least(0.15,bonus),4),
    'repairs_platforms',to_jsonb(repaired)
  );
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_platform_bonus_from_health(jsonb, jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_platform_bonus_from_health(jsonb, jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'c06a1b4e3c5e7d03bf0ad9e4657ac6eff943a734e687c078690d9e5c6809e2cc' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_platform_bonus_from_health(jsonb, jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_platform_bonus_from_health(jsonb, jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_platform_campaign_value(jsonb, numeric)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_platform_campaign_value(p_platforms jsonb, p_base_score numeric)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  h jsonb;
  b jsonb;
  bonus numeric;
begin
  h:=public.momentcircuit_platform_supply_health();
  b:=public.momentcircuit_platform_bonus_from_health(p_platforms,h);
  bonus:=coalesce((b->>'platform_deficit_bonus')::numeric,0);
  return b||jsonb_build_object(
    'base_score',p_base_score,
    'portfolio_adjusted_score',round(least(1,p_base_score+bonus),4),
    'supply_observed_at',h->'observed_at'
  );
end;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_platform_campaign_value(jsonb, numeric)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_platform_campaign_value(jsonb, numeric)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'f813e9397cd8b13de8776970be0052252789dbcf0a8cdf395b5c406e7d01f0b7' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_platform_campaign_value(jsonb, numeric)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_platform_campaign_value(jsonb, numeric)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_prepare_v4_work_order_text()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_prepare_v4_work_order_text()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  seg jsonb;
  cues jsonb:='[]'::jsonb;
  hook text;
  qi jsonb;
begin
  if new.status='ready_to_render' then
    seg:=coalesce(new.payload->'render_segment','{}'::jsonb);

    hook:=public.momentcircuit_sanitize_burned_text(seg->>'hook_text');
    if hook is null then
      seg:=seg-'hook_text';
    else
      seg:=jsonb_set(seg,'{hook_text}',to_jsonb(hook),true);
    end if;

    if seg ? 'caption_cues' then
      cues:=public.momentcircuit_normalize_caption_cues(seg->'caption_cues',44);
      seg:=jsonb_set(seg,'{caption_cues}',coalesce(cues,'[]'::jsonb),true);
      seg:=seg-'caption_words';
      seg:=jsonb_set(seg,'{caption_mode}','"PHRASE_CUES_ONLY"'::jsonb,true);
    end if;

    new.payload:=jsonb_set(coalesce(new.payload,'{}'::jsonb),'{render_segment}',seg,true);

    qi:=coalesce(new.payload->'quality_inputs','{}'::jsonb)
        || jsonb_build_object(
          'caption_cues_structurally_safe',
          public.momentcircuit_caption_cues_are_structurally_safe(cues),
          'timing_metadata_rendered',false,
          'caption_version','V4'
        );
    new.payload:=jsonb_set(new.payload,'{quality_inputs}',qi,true);
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_prepare_v4_work_order_text()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_prepare_v4_work_order_text()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'cbcb1f483ee405fa11483bb4fffdd8312405b2617127711c4185f2e677bc6bca' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_prepare_v4_work_order_text()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_prepare_v4_work_order_text()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_readback_is_armed(jsonb, timestamp with time zone, timestamp with time zone)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_readback_is_armed(p jsonb, p_expected timestamp with time zone, p_now timestamp with time zone)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
begin
 return coalesce(p->'auto_publish'='true'::jsonb and p->'draft'='false'::jsonb
  and upper(p->>'provider_status')='PENDING' and p_expected>p_now
  and (p->>'observed_at')::timestamptz between p_now-interval '10 minutes' and p_now+interval '30 seconds'
  and abs(extract(epoch from ((p->>'scheduled_at')::timestamptz-p_expected)))<=120,false);
exception when others then return false;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_readback_is_armed(jsonb, timestamp with time zone, timestamp with time zone)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_readback_is_armed(jsonb, timestamp with time zone, timestamp with time zone)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'046473cd6779d1eb94d0ac01ba10bc0ff492e26e4090864794191a85dd357eed' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_readback_is_armed(jsonb, timestamp with time zone, timestamp with time zone)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_readback_is_armed(jsonb, timestamp with time zone, timestamp with time zone)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_ready_schedulability(uuid, timestamp with time zone)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_ready_schedulability(p_ready_id uuid, p_slot_at timestamp with time zone DEFAULT NULL::timestamp with time zone)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r record;
  ctl record;
  m record;
  cap record;
  v_slot timestamptz:=coalesce(p_slot_at,now()+interval '5 minutes');
  v_budget jsonb;
  v_youtube jsonb;
  v_editorial jsonb;
  v_spec jsonb;
  reasons text[]:=array[]::text[];
  v_sponsorship text:='ordinary';
begin
  select ri.*,wo.campaign_contract_id,wo.candidate_moment_id,cc.campaign_id,cc.campaign_name,
         cc.publish_allowed,cc.source_work_allowed,cc.valid_until contract_valid_until,
         cc.requirements,cc.observed_at contract_observed_at
    into r
  from public.momentcircuit_ready_inventory ri
  join public.momentcircuit_creative_work_orders wo on wo.id=ri.work_order_id
  join public.momentcircuit_campaign_contracts cc on cc.id=wo.campaign_contract_id
  where ri.id=p_ready_id;

  if not found then
    return jsonb_build_object('allow',false,'reasons',jsonb_build_array('READY_MISSING'),'ready_inventory_id',p_ready_id);
  end if;

  select generation,active_run_id into ctl
  from public.momentcircuit_pipeline_control where singleton=true;

  if r.status not in ('ready','armed') then reasons:=array_append(reasons,'READY_STATUS_NOT_SCHEDULABLE'); end if;
  if r.generation is distinct from ctl.generation then reasons:=array_append(reasons,'STALE_GENERATION'); end if;
  if r.valid_until is null or r.valid_until<=v_slot then reasons:=array_append(reasons,'ARTIFACT_EXPIRES_BEFORE_SLOT'); end if;
  if r.publish_allowed is not true or r.source_work_allowed is not true then reasons:=array_append(reasons,'CAMPAIGN_NOT_EXECUTABLE'); end if;
  if r.contract_valid_until is null or r.contract_valid_until<=v_slot then reasons:=array_append(reasons,'CAMPAIGN_CONTRACT_NOT_CURRENT_THROUGH_SLOT'); end if;

  v_spec:=public.momentcircuit_work_order_campaign_spec_gate(r.work_order_id,r.render_job_id);
  if not coalesce((v_spec->>'pass')::boolean,false) then reasons:=array_append(reasons,'CAMPAIGN_POST_SPEC_NOT_PASS'); end if;

  v_editorial:=public.momentcircuit_work_order_editorial_v3_gate(r.work_order_id);
  if not coalesce((v_editorial->>'pass')::boolean,false) then reasons:=array_append(reasons,'EDITORIAL_V3_NOT_PASS'); end if;

  if public.momentcircuit_creative_failure_count(r.campaign_id,r.story_family,r.platform)>=2 then
    reasons:=array_append(reasons,'CREATIVE_STORY_PLATFORM_RETIRED');
  end if;
  if not public.momentcircuit_ai_qc_passes(r.render_job_id) then reasons:=array_append(reasons,'LATEST_EXACT_FINAL_AI_NOT_PASS'); end if;
  if not public.momentcircuit_forensic_frame_pass(r.render_job_id,r.platform) then reasons:=array_append(reasons,'LATEST_FORENSIC_NOT_PASS'); end if;
  if not coalesce((public.momentcircuit_work_order_publish_quality(r.work_order_id)->>'publish_quality_pass')::boolean,false) then
    reasons:=array_append(reasons,'PUBLISH_QUALITY_NOT_PASS');
  end if;
  if public.momentcircuit_quality_lane_open(r.platform) then reasons:=array_append(reasons,'PLATFORM_QUALITY_CIRCUIT_OPEN'); end if;
  if not public.momentcircuit_campaign_can_schedule(r.campaign_contract_id,r.platform) then reasons:=array_append(reasons,'CAMPAIGN_MODE_NOT_SCHEDULABLE'); end if;

  select * into m from public.momentcircuit_money_guard_state where singleton=true;
  if not found or m.state is distinct from 'GREEN' or coalesce(m.freeze_reward_arming,true) then
    reasons:=array_append(reasons,'MONEY_GUARD_NOT_GREEN');
  end if;

  v_budget:=public.momentcircuit_campaign_budget_health(r.campaign_id,v_slot);
  if not coalesce((v_budget->>'allow')::boolean,false) then
    reasons:=array_append(reasons,coalesce(v_budget->>'reason','CAMPAIGN_BUDGET_GUARD_FAIL'));
  end if;

  if r.platform='youtube' and coalesce((r.disclosure_route->>'youtube_paid_promotion_required')::boolean,false) then
    v_sponsorship:='sponsored';
  elsif r.platform='tiktok' and coalesce((r.disclosure_route->>'commercialContentThirdParty')::boolean,false) then
    v_sponsorship:='sponsored';
  elsif r.platform='instagram' and (
    coalesce((r.disclosure_route->>'paid_partnership_required')::boolean,false)
    or lower(coalesce(r.disclosure_route->>'sponsorship_class',''))='sponsored'
  ) then
    v_sponsorship:='sponsored';
  end if;

  select * into cap
  from public.momentcircuit_platform_capabilities
  where platform=r.platform and sponsorship_class=v_sponsorship
  limit 1;
  if not found or cap.transport_state is distinct from 'READY' then
    reasons:=array_append(reasons,'PLATFORM_TRANSPORT_NOT_READY');
  end if;

  if r.platform='youtube' and v_sponsorship='sponsored' then
    v_youtube:=public.momentcircuit_youtube_ready_transport_decision(r.id);
    if not coalesce((v_youtube->>'allow_stage')::boolean,false) then
      reasons:=array_append(reasons,'YOUTUBE_SPONSORED_PREPUBLICATION_ROUTE_NOT_PROVEN');
    end if;
  end if;

  return jsonb_build_object(
    'allow',cardinality(reasons)=0,
    'reasons',to_jsonb(reasons),
    'ready_inventory_id',r.id,
    'platform',r.platform,
    'campaign_id',r.campaign_id,
    'story_family',r.story_family,
    'slot_at',v_slot,
    'sponsorship_class',v_sponsorship,
    'budget',v_budget,
    'campaign_post_spec_gate',v_spec,
    'editorial_v3_gate',v_editorial,
    'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_ready_schedulability(uuid, timestamp with time zone)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_ready_schedulability(uuid, timestamp with time zone)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'cbbe1db44cba478438cf99ced794d285ac1cbaba4535b5873ae431e731e363f7' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_ready_schedulability(uuid, timestamp with time zone)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_ready_schedulability(uuid, timestamp with time zone)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_ready_schedule_safety(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_ready_schedule_safety(p_ready_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  r public.momentcircuit_ready_inventory%rowtype;
  base jsonb;
  reasons text[]:=array[]::text[];
  n integer:=0;
  vr text;
  v_slot timestamptz;
begin
  select * into r
  from public.momentcircuit_ready_inventory
  where id=p_ready_id;

  if not found then
    return jsonb_build_object('allow',false,'reasons',jsonb_build_array('READY_MISSING'));
  end if;

  v_slot:=coalesce(r.scheduled_at,now()+interval '5 minutes');
  base:=public.momentcircuit_ready_schedulability(r.id,v_slot);

  select coalesce(array_agg(value),array[]::text[])
    into reasons
  from jsonb_array_elements_text(coalesce(base->'reasons','[]'::jsonb));

  n:=public.momentcircuit_true_creative_repair_count(r.work_order_id);

  select status into vr
  from public.momentcircuit_validation_results
  where work_order_id=r.work_order_id
  order by reviewed_at desc,id desc
  limit 1;

  if coalesce(vr,'') ilike 'FAIL%' and not ('LATEST_VALIDATION_FAIL'=any(reasons)) then
    reasons:=array_append(reasons,'LATEST_VALIDATION_FAIL');
  end if;

  return base || jsonb_build_object(
    'allow',cardinality(reasons)=0,
    'reasons',to_jsonb(reasons),
    'creative_local_work_order_repair_count',n,
    'latest_validation_status',vr,
    'ready_inventory_id',r.id,
    'slot_at',v_slot,
    'observed_at',now(),
    'canonical_predicate','momentcircuit_ready_schedulability'
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_ready_schedule_safety(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_ready_schedule_safety(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'c5a2bccf00fb97934e0839fbcc8c6846a4cbd50ba05833d25650670ea794e250' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_ready_schedule_safety(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_ready_schedule_safety(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_reconcile_campaign_rotation_actions()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_reconcile_campaign_rotation_actions()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_generation bigint;
  v_reopened integer:=0;
  v_done_superseded integer:=0;
  v_pending_superseded integer:=0;
begin
  select generation into v_generation
  from public.momentcircuit_pipeline_control
  where singleton=true;

  with eligible as (
    select market_candidate_id
    from public.momentcircuit_campaign_intelligence_shortlist(30)
    where trend_state='CURRENT_EXTERNAL_SIGNAL'
      and intelligence_score is not null
  ), invalid_done as (
    select a.id,
           exists (
             select 1 from eligible e
             where e.market_candidate_id::text=a.payload->>'market_candidate_id'
           ) still_eligible
    from public.momentcircuit_horizon_actions a
    where a.generation=v_generation
      and a.action_type='DEEP_READ_CAMPAIGN_CANDIDATE'
      and a.state='DONE'
      and (
        a.campaign_contract_id is null
        or coalesce(a.payload->>'outcome','') not in ('EXECUTABLE','BLOCKED','SKIP')
        or not exists (
          select 1
          from public.momentcircuit_campaign_contracts cc
          where cc.id=a.campaign_contract_id
            and cc.generation=a.generation
            and cc.valid_until>now()
        )
      )
  ), u as (
    update public.momentcircuit_horizon_actions a
    set state=case when d.still_eligible then 'PENDING' else 'SUPERSEDED' end,
        campaign_contract_id=null,
        payload=(
          coalesce(a.payload,'{}'::jsonb)
          - 'outcome'
          - 'campaign_contract_id'
          - 'contract_decision'
          - 'publish_allowed'
          - 'source_work_allowed'
          - 'completed_by'
          - 'completed_at'
          - 'completion_evidence'
          - 'cloud_deep_read_request_id'
          - 'cloud_deep_read_requested_at'
        )||jsonb_build_object(
          'rotation_integrity_reconciled_at',now(),
          'rotation_integrity_previous_state','DONE'
        ),
        last_error=case when d.still_eligible
          then null
          else 'CAMPAIGN_ROTATION_INVALID_DONE_NO_LONGER_ELIGIBLE'
        end,
        not_before=case when d.still_eligible then now() else a.not_before end,
        expires_at=case when d.still_eligible
          then greatest(coalesce(a.expires_at,now()),now()+interval '90 minutes')
          else a.expires_at
        end,
        updated_at=now()
    from invalid_done d
    where a.id=d.id
    returning d.still_eligible
  )
  select count(*) filter(where still_eligible),
         count(*) filter(where not still_eligible)
  into v_reopened,v_done_superseded
  from u;

  with eligible as (
    select market_candidate_id
    from public.momentcircuit_campaign_intelligence_shortlist(30)
    where trend_state='CURRENT_EXTERNAL_SIGNAL'
      and intelligence_score is not null
  ), u as (
    update public.momentcircuit_horizon_actions a
    set state='SUPERSEDED',
        last_error='CAMPAIGN_ROTATION_NO_LONGER_ELIGIBLE',
        updated_at=now()
    where a.generation=v_generation
      and a.action_type='DEEP_READ_CAMPAIGN_CANDIDATE'
      and a.state='PENDING'
      and not exists (
        select 1
        from eligible e
        where e.market_candidate_id::text=a.payload->>'market_candidate_id'
      )
    returning a.id
  )
  select count(*) into v_pending_superseded from u;

  return jsonb_build_object(
    'generation',v_generation,
    'invalid_done_reopened',v_reopened,
    'invalid_done_superseded',v_done_superseded,
    'pending_superseded',v_pending_superseded,
    'integrity',public.momentcircuit_campaign_rotation_integrity_health(),
    'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_reconcile_campaign_rotation_actions()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_reconcile_campaign_rotation_actions()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'9466e437eb40434f9740529592919244c4df342232440b5dd5ac84d7ede6b448' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_reconcile_campaign_rotation_actions()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_reconcile_campaign_rotation_actions()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_reconcile_platform_trend_actions()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_reconcile_platform_trend_actions()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  g bigint;
  n integer:=0;
begin
  select generation into g
  from public.momentcircuit_pipeline_control
  where singleton=true;

  with u as (
    update public.momentcircuit_horizon_actions a
    set state='SUPERSEDED',
        last_error='TREND_REFRESH_STALE',
        updated_at=now()
    where a.generation=g
      and a.action_type='REFRESH_TREND_SIGNAL'
      and a.state in ('PENDING','IN_PROGRESS','BLOCKED')
      and (
        not exists (
          select 1
          from public.momentcircuit_campaign_contracts c
          where c.id=a.campaign_contract_id
            and c.generation=g
            and c.publish_allowed=true
            and c.source_work_allowed=true
            and c.valid_until>now()
        )
        or not exists (
          select 1
          from public.momentcircuit_trend_refresh_due(a.platform) d
          where d.campaign_contract_id=a.campaign_contract_id
        )
      )
    returning a.id
  )
  select count(*) into n from u;

  return jsonb_build_object('generation',g,'superseded',n,'observed_at',now());
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_reconcile_platform_trend_actions()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_reconcile_platform_trend_actions()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a2c7cd4a68efe937d89cbfcb120190f4b393f97208b713ddac2c4e4fde7e00f8' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_reconcile_platform_trend_actions()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_reconcile_platform_trend_actions()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
begin
  if new.status='draft'
     and coalesce(new.payload->>'prepare_version','')='PENDING_AI_EDIT_PLAN_EDITORIAL_V3'
     and coalesce(old.payload->>'prepare_version','') is distinct from coalesce(new.payload->>'prepare_version','') then
    update public.momentcircuit_prepare_dispatches
       set state='RETRY_EDITORIAL_V3',attempt_count=0,last_attempt_at=null,last_error=null,request_id=null,updated_at=now()
     where work_order_id=new.id;
  end if;
  return new;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'0942fdb24139de8f4327dabac29e5d0315cf091996f417c6f0031a96728a2e14' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_source_adapter_contract_health(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_source_adapter_contract_health(p_campaign_contract_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  c public.momentcircuit_campaign_contracts%rowtype;
  v_provider_key text;
  a public.momentcircuit_source_provider_adapters%rowtype;
  current_manifest_count integer:=0;
begin
  select * into c
  from public.momentcircuit_campaign_contracts
  where id=p_campaign_contract_id;

  if c.id is null then
    return jsonb_build_object(
      'allow_current_source_use',false,
      'autonomous_refill',false,
      'reason','CAMPAIGN_CONTRACT_MISSING'
    );
  end if;

  v_provider_key:=nullif(trim(c.requirements->>'source_provider'),'');
  if v_provider_key is null then
    return jsonb_build_object(
      'campaign_contract_id',c.id,
      'campaign_id',c.campaign_id,
      'provider',null,
      'allow_current_source_use',false,
      'autonomous_refill',false,
      'reason','SOURCE_PROVIDER_MISSING'
    );
  end if;

  select * into a
  from public.momentcircuit_source_provider_adapters
  where public.momentcircuit_source_provider_adapters.provider_key=v_provider_key;

  select count(*) into current_manifest_count
  from public.momentcircuit_source_manifests m
  where m.campaign_contract_id=c.id
    and m.valid_until>now()+interval '10 minutes'
    and m.source_url like 'https://%'
    and (
      m.rights_state like 'AUTHORIZED%'
      or m.rights_state like 'CAMPAIGN_APPROVED_OFFICIAL%'
    );

  if a.provider_key is null then
    return jsonb_build_object(
      'campaign_contract_id',c.id,
      'campaign_id',c.campaign_id,
      'provider',v_provider_key,
      'adapter_state','UNREGISTERED',
      'allow_current_source_use',current_manifest_count>0,
      'autonomous_refill',false,
      'current_manifest_count',current_manifest_count,
      'reason','SOURCE_PROVIDER_ADAPTER_UNREGISTERED',
      'owner_action','Register an approved source adapter for this provider.'
    );
  end if;

  return jsonb_build_object(
    'campaign_contract_id',c.id,
    'campaign_id',c.campaign_id,
    'campaign_name',c.campaign_name,
    'provider',v_provider_key,
    'adapter_family',a.adapter_family,
    'adapter_state',a.state,
    'allow_current_source_use',current_manifest_count>0
      or a.state='READY_AUTONOMOUS',
    'autonomous_refill',a.state='READY_AUTONOMOUS'
      and a.supports_catalog_discovery
      and a.discovery_function is not null,
    'supports_manifest_refresh',a.supports_manifest_refresh,
    'supports_private_auth',a.supports_private_auth,
    'current_manifest_count',current_manifest_count,
    'owner_action',nullif(a.owner_action,''),
    'capabilities',a.capabilities,
    'reason',case
      when a.state='READY_AUTONOMOUS' then 'ADAPTER_READY'
      when current_manifest_count>0 then 'CURRENT_MANIFESTS_USABLE_BUT_REFILL_NOT_AUTONOMOUS'
      else 'SOURCE_ADAPTER_CAPABILITY_GAP'
    end
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_source_adapter_contract_health(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_source_adapter_contract_health(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'e0e5a9cf09875be54803772e2c21c9f0badd4970718e1431374bf5fdf759979b' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_source_adapter_contract_health(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_source_adapter_contract_health(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_split_caption_text(text, integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_split_caption_text(p_text text, p_max_chars integer DEFAULT 44)
 RETURNS text[]
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare
  words text[];
  w text;
  current text:='';
  chunks text[]:='{}';
  maxc integer:=greatest(20,least(coalesce(p_max_chars,44),60));
begin
  words:=regexp_split_to_array(trim(regexp_replace(coalesce(p_text,''),'[[:space:]]+',' ','g')),' ');
  foreach w in array words
  loop
    if current='' then
      current:=w;
    elsif length(current)+1+length(w)<=maxc then
      current:=current||' '||w;
    else
      chunks:=array_append(chunks,current);
      current:=w;
    end if;
  end loop;
  if current<>'' then chunks:=array_append(chunks,current); end if;
  return chunks;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_split_caption_text(text, integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_split_caption_text(text, integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4a7818461d93967aadd17594668e4038c885d66e480edaf223523de1b0c0f209' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_split_caption_text(text, integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_split_caption_text(text, integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_sponsored_disclosure_route_ready(text, jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_sponsored_disclosure_route_ready(p_platform text, p_disclosure_route jsonb)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_required boolean:=coalesce((p_disclosure_route->>'youtube_paid_promotion_required')::boolean,false);
  v_capability boolean:=false;
begin
  if lower(coalesce(p_platform,''))<>'youtube' or not v_required then
    return true;
  end if;

  select exists(
    select 1
    from public.momentcircuit_platform_capabilities pc
    join public.momentcircuit_provider_identities ident
      on ident.provider='youtube'
     and ident.account_key='momentcircuit0'
     and ident.status='CONNECTED'
     and ident.external_id=pc.details->>'youtube_channel_id'
    where pc.platform='youtube'
      and pc.sponsorship_class='sponsored'
      and pc.transport_state='READY'
      and pc.provider='metricool+youtube_data_api'
      and ident.metadata->>'scope' like '%youtube.force-ssl%'
      and ident.metadata->>'scope' like '%youtube.upload%'
  ) into v_capability;

  return coalesce(v_capability,false)
     and public.momentcircuit_youtube_disclosure_capability_proven();
exception when others then
  return false;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_sponsored_disclosure_route_ready(text, jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_sponsored_disclosure_route_ready(text, jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'8eaeaef7e5d6311d264cbf8b0ea7978f548c0b17981572850b618886e5126a6b' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_sponsored_disclosure_route_ready(text, jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_sponsored_disclosure_route_ready(text, jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_trend_cloud_reconcile_tick(integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_trend_cloud_reconcile_tick(p_limit integer DEFAULT 4)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  a public.momentcircuit_horizon_actions%rowtype;
  response record;
  body jsonb;
  reconciled integer:=0;
  retried integer:=0;
  blocked integer:=0;
  rotation_refreshes integer:=0;
begin
  if p_limit is null or p_limit<1 or p_limit>12 then
    raise exception 'TREND_CLOUD_RECONCILE_LIMIT_INVALID';
  end if;

  for a in
    select *
    from public.momentcircuit_horizon_actions
    where action_type in ('REFRESH_MARKET_TREND_SIGNAL','REFRESH_TREND_SIGNAL')
      and state='IN_PROGRESS'
      and coalesce(payload->>'cloud_trend_request_id','') ~ '^[0-9]+$'
    order by coalesce(
      nullif(payload->>'cloud_trend_requested_at','')::timestamptz,
      updated_at
    ),id
    limit p_limit
    for update skip locked
  loop
    select id,status_code,timed_out,error_msg,content,created
      into response
    from net._http_response
    where id=(a.payload->>'cloud_trend_request_id')::bigint;

    if response.id is null then
      if coalesce(
        nullif(a.payload->>'cloud_trend_requested_at','')::timestamptz,
        a.updated_at
      )<=now()-interval '6 minutes' then
        update public.momentcircuit_horizon_actions
        set state=case when coalesce(nullif(payload->>'cloud_trend_attempt_count','')::integer,0)>=3 then 'BLOCKED' else 'PENDING' end,
            payload=(coalesce(payload,'{}'::jsonb)
              - 'cloud_trend_request_id'
              - 'cloud_trend_requested_at')
              ||jsonb_build_object(
                'cloud_trend_last_error','CLOUD_TREND_RESPONSE_MISSING',
                'cloud_trend_last_error_at',now()
              ),
            last_error='CLOUD_TREND_RESPONSE_MISSING',
            not_before=case when coalesce(nullif(payload->>'cloud_trend_attempt_count','')::integer,0)>=3
              then now()+interval '30 minutes'
              else now()+interval '3 minutes' end,
            updated_at=now()
        where id=a.id;
        if coalesce(a.attempt_count,0)>=3 then blocked:=blocked+1;
        else retried:=retried+1;
        end if;
      end if;
      continue;
    end if;

    body:=null;
    begin body:=response.content::jsonb;
    exception when others then body:=null;
    end;

    if response.status_code=200
       and not coalesce(response.timed_out,false)
       and body is not null
       and coalesce((body->>'ok')::boolean,false) then
      update public.momentcircuit_horizon_actions
      set payload=(coalesce(payload,'{}'::jsonb)
            - 'cloud_trend_request_id'
            - 'cloud_trend_requested_at')
            ||jsonb_build_object(
              'cloud_trend_last_request_id',response.id,
              'cloud_trend_last_response',body,
              'cloud_trend_reconciled_at',now()
            ),
          last_error=case
            when coalesce((body->>'recorded')::boolean,false)
              then null
            else coalesce(body->>'reason',last_error)
          end,
          updated_at=now()
      where id=a.id;

      reconciled:=reconciled+1;

      if coalesce((body->>'recorded')::boolean,false) then
        perform public.momentcircuit_enqueue_campaign_rotation_actions(6);
        perform public.momentcircuit_campaign_portfolio_pressure_tick();
        rotation_refreshes:=rotation_refreshes+1;
      end if;
    else
      update public.momentcircuit_horizon_actions
      set state=case when coalesce(nullif(payload->>'cloud_trend_attempt_count','')::integer,0)>=3 then 'BLOCKED' else 'PENDING' end,
          payload=(coalesce(payload,'{}'::jsonb)
            - 'cloud_trend_request_id'
            - 'cloud_trend_requested_at')
            ||jsonb_build_object(
              'cloud_trend_last_request_id',response.id,
              'cloud_trend_last_error',coalesce(
                body->>'error',
                response.error_msg,
                'CLOUD_TREND_HTTP_'||coalesce(response.status_code::text,'UNKNOWN')
              ),
              'cloud_trend_last_status',response.status_code,
              'cloud_trend_last_error_at',now()
            ),
          last_error=coalesce(
            body->>'error',
            response.error_msg,
            'CLOUD_TREND_HTTP_'||coalesce(response.status_code::text,'UNKNOWN')
          ),
          not_before=case when coalesce(nullif(payload->>'cloud_trend_attempt_count','')::integer,0)>=3
            then now()+interval '30 minutes'
            else now()+interval '3 minutes' end,
          updated_at=now()
      where id=a.id;
      if coalesce(a.attempt_count,0)>=3 then blocked:=blocked+1;
      else retried:=retried+1;
      end if;
    end if;
  end loop;

  return jsonb_build_object(
    'reconciled',reconciled,
    'retried',retried,
    'blocked',blocked,
    'rotation_refreshes',rotation_refreshes,
    'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_trend_cloud_reconcile_tick(integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_trend_cloud_reconcile_tick(integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'9ccb0878f1c1e6fdacf8febab793064bda2d1952b0e4679cbbbee1fc348d902e' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_trend_cloud_reconcile_tick(integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_trend_cloud_reconcile_tick(integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_artifact_validity(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_artifact_validity(p_artifact_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare result jsonb; v_work_id uuid;
begin
  result:=public.momentcircuit_v4_artifact_validity_static(p_artifact_id);
  if result->>'pass'<>'true' then return result; end if;
  select work_id into v_work_id from public.momentcircuit_v4_artifacts
    where id=p_artifact_id;
  begin
    perform public.momentcircuit_v4_assert_clip_live(v_work_id);
  exception when others then
    return result||jsonb_build_object('pass',false,
      'reason','SOURCE_OR_CAMPAIGN_NOT_CURRENT');
  end;
  return result;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_artifact_validity(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_artifact_validity(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'52a08bb9dbb912664e349157f6df9b7006ac50f3b6b9caeab5c2bb0557b2cb6f' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_artifact_validity(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_artifact_validity(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_artifact_validity_static(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_artifact_validity_static(p_artifact_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare a public.momentcircuit_v4_artifacts%rowtype;
        c public.momentcircuit_v4_current_contract%rowtype;
        w public.momentcircuit_v4_work%rowtype;
        q public.momentcircuit_v4_qc_verdicts%rowtype;
        v_reason text;
begin
  select * into a from public.momentcircuit_v4_artifacts where id=p_artifact_id;
  if not found then return jsonb_build_object('pass',false,'reason','ARTIFACT_MISSING'); end if;
  select * into w from public.momentcircuit_v4_work where id=a.work_id;
  select * into c from public.momentcircuit_v4_current_contract where work_id=a.work_id;
  if not found then v_reason:='CONTRACT_MISSING';
  elsif w.current_artifact_id is distinct from a.id then v_reason:='SUPERSEDED_ARTIFACT';
  elsif w.media_sha256 is distinct from a.media_sha256 then v_reason:='MEDIA_IDENTITY_CHANGED';
  elsif w.source_sha256 is distinct from a.source_sha256 then v_reason:='SEGMENT_IDENTITY_CHANGED';
  elsif c.campaign_contract_id<>a.campaign_contract_id then v_reason:='CONTRACT_CHANGED';
  elsif not c.rights_current or not c.publish_allowed then v_reason:='RIGHTS_OR_PUBLISH_HOLD';
  elsif c.budget_state<>'ACCEPTING' then v_reason:='BUDGET_HOLD';
  elsif c.valid_until<=now() then v_reason:='CONTRACT_EXPIRED';
  elsif c.source_sha256<>a.source_sha256 then v_reason:='SOURCE_CHANGED';
  elsif c.brief_version<>a.brief_version then v_reason:='BRIEF_CHANGED';
  elsif c.rights_version<>a.rights_version then v_reason:='RIGHTS_VERSION_CHANGED';
  elsif c.expected_render_release is not null
      and c.expected_render_release<>a.render_release then v_reason:='RENDER_RELEASE_MISMATCH';
  elsif a.duration_seconds<c.min_video_seconds
      or a.source_window_end-a.source_window_start<c.min_video_seconds then
    v_reason:='BELOW_CAMPAIGN_MINIMUM';
  elsif c.max_video_seconds is not null and a.duration_seconds>c.max_video_seconds then
    v_reason:='ABOVE_CAMPAIGN_MAXIMUM';
  else
    select * into q from public.momentcircuit_v4_qc_verdicts
      where artifact_id=a.id order by seq desc limit 1;
    if not found then v_reason:='QC_MISSING';
    elsif q.qc_policy_version<>c.qc_policy_version then v_reason:='QC_POLICY_CHANGED';
    elsif q.verdict<>'PASS' then v_reason:='LATEST_QC_FAIL';
    end if;
  end if;
  return jsonb_build_object('pass',v_reason is null,'reason',coalesce(v_reason,'VALID'),
    'artifact_id',a.id,'media_sha256',a.media_sha256,
    'qc_verdict_id',q.id,'contract_observed_at',c.observed_at);
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_artifact_validity_static(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_artifact_validity_static(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'b8b4675f2281fc365d9280747178f6dd687b9ef1089a619adca0e4d1baae35ef' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_artifact_validity_static(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_artifact_validity_static(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_assert_clip_live(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_assert_clip_live(p_work_id uuid)
 RETURNS boolean
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  w public.momentcircuit_v4_work%rowtype;
  c public.momentcircuit_v4_current_contract%rowtype;
  source_work public.momentcircuit_v4_work%rowtype;
  source_asset public.momentcircuit_v4_source_assets%rowtype;
  source_probe public.momentcircuit_v4_source_probes%rowtype;
  m public.momentcircuit_v4_moments%rowtype;
  s record;
  legacy public.momentcircuit_campaign_contracts%rowtype;
begin
  select * into w
  from public.momentcircuit_v4_work
  where id=p_work_id;

  if not found or w.work_kind<>'clip' then raise exception 'CLIP_WORK_REQUIRED'; end if;

  select * into m
  from public.momentcircuit_v4_moments
  where id=w.candidate_moment_id;
  if m.id is null then raise exception 'CLIP_MOMENT_MISSING'; end if;

  if public.momentcircuit_story_platform_consumed(
       w.campaign_contract_id,m.story_family,w.platform
     ) then
    raise exception 'STORY_PLATFORM_ALREADY_CONSUMED';
  end if;

  select * into c
  from public.momentcircuit_v4_current_contract
  where work_id=w.id;

  select * into source_work
  from public.momentcircuit_v4_work
  where id=w.parent_source_work_id;

  select * into source_asset
  from public.momentcircuit_v4_source_assets
  where source_work_id=w.parent_source_work_id;

  select * into source_probe
  from public.momentcircuit_v4_source_probes
  where source_work_id=w.parent_source_work_id;

  select * into s
  from public.momentcircuit_v4_current_source_request(w.parent_source_work_id);

  select * into legacy
  from public.momentcircuit_campaign_contracts
  where id=s.campaign_contract_id;

  if c.work_id is null
     or source_work.state<>'MOMENTS_DISCOVERED'
     or source_work.source_sha256 is distinct from source_asset.full_source_sha256
     or source_work.source_sha256 is distinct from source_probe.source_sha256
     or source_asset.rights_valid_until<=now()
     or s.campaign_contract_id is distinct from w.campaign_contract_id
     or c.campaign_contract_id is distinct from w.campaign_contract_id
     or s.brief_hash is distinct from w.brief_version
     or c.brief_version is distinct from w.brief_version
     or s.rights_state||':'||s.provider_fingerprint is distinct from w.rights_version
     or c.rights_version is distinct from w.rights_version
     or (legacy.requirements->>'min_video_seconds')::numeric
        is distinct from c.min_video_seconds
     or jsonb_typeof(legacy.requirements->'platforms') is distinct from 'array'
     or not coalesce(legacy.requirements->'platforms' ? w.platform,false)
     or (legacy.requirements->>'max_video_seconds')::numeric
        is distinct from c.max_video_seconds
     or c.valid_until<=now() then
    raise exception 'CLIP_CONTRACT_OR_SOURCE_NOT_CURRENT';
  end if;

  return true;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_assert_clip_live(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_assert_clip_live(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'de00aff680e3df96eb1532e4ab9c103450950089467871e33880aa1963068c28' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_assert_clip_live(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_assert_clip_live(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_brief_effective_until(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_brief_effective_until(p_campaign_contract_id uuid)
 RETURNS timestamp with time zone
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare c public.momentcircuit_campaign_contracts%rowtype;
        b public.momentcircuit_v4_brief_observations%rowtype;
begin
  select * into c from public.momentcircuit_campaign_contracts
    where id=p_campaign_contract_id;
  if c.id is null then return null; end if;
  select * into b from public.momentcircuit_v4_brief_observations
    where campaign_contract_id=c.id;
  if not found then return c.valid_until; end if;
  if c.brief_snapshot_id is distinct from 'gdrive:'||b.document_id
     or b.status<>'CURRENT'
     or b.last_sha256 is distinct from b.baseline_sha256
     or b.last_size_bytes is distinct from b.baseline_size_bytes
     or b.observed_at is null or b.observed_at<now()-interval '60 minutes'
     or b.valid_until<=now() then
    return null;
  end if;
  return b.valid_until;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_brief_effective_until(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_brief_effective_until(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'6b1e0135100e1f29e52dd765d462344cdeba87770163ea96abfdbe9260798e83' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_brief_effective_until(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_brief_effective_until(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_current_source_request(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_current_source_request(p_source_work_id uuid)
 RETURNS TABLE(source_url text, provider_fingerprint text, campaign_contract_id uuid, source_manifest_id uuid, rights_state text, brief_snapshot_id text, brief_hash text, rights_valid_until timestamp with time zone, market_snapshot_id uuid)
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare r public.momentcircuit_v4_source_requests%rowtype;
        m public.momentcircuit_source_manifests%rowtype;
        c public.momentcircuit_campaign_contracts%rowtype;
        market public.momentcircuit_campaign_market_snapshots%rowtype;
        latest_contract_id uuid;
begin
  select * into r from public.momentcircuit_v4_source_requests
    where source_work_id=p_source_work_id;
  if not found then raise exception 'SOURCE_REQUEST_MISSING'; end if;
  select * into m from public.momentcircuit_source_manifests
    where id=r.legacy_manifest_id;
  select * into c from public.momentcircuit_campaign_contracts
    where id=r.campaign_contract_id;
  if m.id is null or c.id is null
     or m.campaign_contract_id is distinct from c.id
     or m.source_key is distinct from r.source_key
     or m.fingerprint is distinct from r.expected_provider_fingerprint
     or m.rights_state is distinct from r.rights_state
     or c.brief_snapshot_id is distinct from r.brief_snapshot_id
     or c.brief_hash is distinct from r.brief_hash
     or not c.source_work_allowed or not c.publish_allowed
     or public.momentcircuit_v4_brief_effective_until(c.id) is null
     or public.momentcircuit_v4_brief_effective_until(c.id)<=now()+interval '10 minutes'
     or m.valid_until is null or m.valid_until<=now()+interval '10 minutes'
     or m.source_url not like 'https://%'
     or m.access_state not in ('DURABLE_CLOUD_OBJECT','CLOUD_API_PROVEN')
     or not (m.rights_state like 'AUTHORIZED%'
       or m.rights_state like 'CAMPAIGN_APPROVED_OFFICIAL%') then
    raise exception 'SOURCE_REQUEST_NO_LONGER_AUTHORIZED'; end if;
  select id into latest_contract_id
  from public.momentcircuit_campaign_contracts
  where campaign_id=c.campaign_id
  order by observed_at desc,id desc limit 1;
  if latest_contract_id is distinct from c.id then
    raise exception 'SOURCE_CONTRACT_SUPERSEDED'; end if;
  select * into market from public.momentcircuit_campaign_market_snapshots
    where campaign_id=c.campaign_id
    order by observed_at desc,id desc limit 1;
  if market.id is null or market.observed_at<=now()-interval '30 minutes'
     or market.status<>'ACTIVE' or not market.accepting
     or market.remaining_cents is null or market.remaining_cents<=0 then
    raise exception 'SOURCE_CAMPAIGN_BUDGET_NOT_CURRENT'; end if;
  return query select m.source_url,m.fingerprint,c.id,m.id,m.rights_state,
    c.brief_snapshot_id,c.brief_hash,least(m.valid_until,public.momentcircuit_v4_brief_effective_until(c.id)),market.id;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_current_source_request(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_current_source_request(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'36cc0096a9208674ab13e97e608543029a868a07c2e44e2211421f1fb3f1eb97' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_current_source_request(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_current_source_request(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_artifact_source()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_artifact_source()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a public.momentcircuit_v4_segment_assets%rowtype;
        c public.momentcircuit_v4_current_contract%rowtype;
begin
  select * into a from public.momentcircuit_v4_segment_assets where work_id=new.work_id;
  select * into c from public.momentcircuit_v4_current_contract where work_id=new.work_id;
  if a.work_id is null or new.source_sha256 is distinct from a.source_sha256
     or new.source_window_start<a.source_window_start
     or new.source_window_end>a.source_window_end
     or c.source_sha256 is distinct from a.source_sha256
     or new.duration_seconds<c.min_video_seconds then
    raise exception 'ARTIFACT_OUTSIDE_VERIFIED_SEGMENT_OR_SPEC'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_artifact_source()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_artifact_source()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'ab4c52b1bcbfb3689f42594b0ff78404fbdb6323d25742acfe7f95a8851690e6' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_artifact_source()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_artifact_source()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_clip_live_asset()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_clip_live_asset()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  perform public.momentcircuit_v4_assert_clip_live(new.work_id);
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_clip_live_asset()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_clip_live_asset()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'ad18e31b9801ef40f391cf7c66c25a45b63fcde0e2fd197b2af01c333beba5d1' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_clip_live_asset()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_clip_live_asset()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_clip_live_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_clip_live_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.event in ('MOMENT_REJECTED','EDITORIAL_REJECTED',
      'QC_BAD_MOMENT','REPAIR_UNAVAILABLE','REPAIR_NO_CHANGE',
      'RENDER_SPEC_REJECTED','RENDER_SPEC_FAILED') then
    return new; end if;
  if exists(select 1 from public.momentcircuit_v4_work
      where id=new.work_id and work_kind='clip') then
    perform public.momentcircuit_v4_assert_clip_live(new.work_id);
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_clip_live_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_clip_live_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a5bab325fa4e1a8da7e0a24b386625f1e778d6bb64208d0bfb9359fb9c99ba63' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_clip_live_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_clip_live_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_clip_moment()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_clip_moment()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare m public.momentcircuit_v4_moments%rowtype;
begin
  if new.work_kind<>'clip' then return new; end if;
  select * into m from public.momentcircuit_v4_moments where id=new.candidate_moment_id;
  if not found or m.source_work_id is distinct from new.parent_source_work_id then
    raise exception 'REGISTERED_SOURCE_MOMENT_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_clip_moment()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_clip_moment()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'807254bb13c3bc44676f16b9006e38a6ac8b393f502e9a5c2537d50ca663f109' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_clip_moment()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_clip_moment()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_editorial_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_editorial_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare p public.momentcircuit_v4_edit_plans%rowtype;
        w public.momentcircuit_v4_work%rowtype;
begin
  if new.event not in ('EDITORIAL_READY','EDITORIAL_REJECTED') then
    return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  if new.event='EDITORIAL_REJECTED' then
    if new.evidence->>'candidate_id' is distinct from w.candidate_moment_id::text
       or new.evidence->>'segment_sha256' is distinct from w.source_sha256
       or (new.evidence->>'failure_stage'<>'NO_TIMED_SPEECH'
         and not (new.evidence->>'failure_stage'='DUPLICATE_SEGMENT'
           and nullif(new.evidence->>'canonical_work_id','') is not null
           and new.evidence->>'canonical_work_id' is not distinct from
             public.momentcircuit_v4_duplicate_editorial_plan(w.id)::text))
       or length(trim(coalesce(new.evidence->>'reason','')))<12 then
      raise exception 'EDITORIAL_REJECTION_EVIDENCE_REQUIRED'; end if;
    return new;
  end if;
  select * into p from public.momentcircuit_v4_edit_plans
    where registered_by_job_id=new.job_id;
  if p.id is null or p.work_id is distinct from new.work_id
     or p.revision<>1 or p.candidate_moment_id is distinct from w.candidate_moment_id
     or p.segment_sha256 is distinct from w.source_sha256
     or new.evidence->>'plan_id' is distinct from p.id::text
     or new.evidence->>'plan_sha256' is distinct from p.plan_sha256
     or new.evidence->>'segment_sha256' is distinct from p.segment_sha256
     or new.evidence->>'planner_release' is distinct from p.planner_release then
    raise exception 'SEALED_EDITORIAL_PLAN_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_editorial_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_editorial_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a420257fcf793e16a70c86ca71e32890073d774ac282161325e0d0ebe8e7bc98' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_editorial_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_editorial_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_empty_mining()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_empty_mining()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w public.momentcircuit_v4_work%rowtype;
        p public.momentcircuit_v4_source_probes%rowtype;
begin
  if new.event<>'MOMENT_BANK_EMPTY' then return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  select * into p from public.momentcircuit_v4_source_probes
    where source_work_id=new.work_id;
  if w.work_kind<>'source' or p.source_work_id is null
     or new.evidence->>'source_sha256' is distinct from p.source_sha256
     or (new.evidence->>'duration_seconds')::numeric
        is distinct from p.duration_seconds
     or length(trim(coalesce(new.evidence->>'reason','')))<12
     or length(trim(coalesce(new.evidence->>'model','')))<3
     or coalesce((new.evidence->>'reviewed_frame_count')::integer,0)<4
     or exists(select 1 from public.momentcircuit_v4_moments
       where source_work_id=new.work_id) then
    raise exception 'EMPTY_MINING_EVIDENCE_INCOMPLETE'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_empty_mining()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_empty_mining()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'b5c374ce9b85db8cdaf776442109c2b43ce8e84a4fc623d005ea94dd39f94259' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_empty_mining()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_empty_mining()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_exact_qc_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_exact_qc_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare q public.momentcircuit_v4_exact_final_qc%rowtype;
begin
  if new.event not in ('QC_PASS','QC_LOCAL_FAIL','QC_BAD_MOMENT') then
    return new; end if;
  select * into q from public.momentcircuit_v4_exact_final_qc
    where qc_job_id=new.job_id;
  if q.id is null or q.work_id is distinct from new.work_id
     or new.evidence->>'exact_final_qc_id' is distinct from q.id::text
     or new.evidence->>'qc_verdict_id' is distinct from q.qc_verdict_id::text
     or new.evidence->>'rendered_media_id' is distinct from q.rendered_media_id::text
     or new.evidence->>'artifact_id' is distinct from q.artifact_id::text
     or new.evidence->>'media_sha256' is distinct from q.media_sha256
     or (new.event='QC_PASS' and q.verdict<>'PASS')
     or (new.event='QC_LOCAL_FAIL' and q.verdict<>'LOCAL_FAIL')
     or (new.event='QC_BAD_MOMENT' and q.verdict='PASS') then
    raise exception 'EXACT_FINAL_QC_RECEIPT_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_exact_qc_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_exact_qc_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'cad0a098ad7971b066a4862b06f2352ea186844a456479d04082a0e886aea5f4' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_exact_qc_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_exact_qc_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_failed_render_spec()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_failed_render_spec()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare j public.momentcircuit_v4_jobs%rowtype;
        r public.momentcircuit_v4_render_requests%rowtype;
        p public.momentcircuit_v4_edit_plans%rowtype;
        s public.momentcircuit_v4_segment_assets%rowtype;
        c public.momentcircuit_v4_current_contract%rowtype;
begin
  if new.event<>'RENDER_SPEC_FAILED' then return new; end if;
  select * into j from public.momentcircuit_v4_jobs where id=new.job_id;
  select * into r from public.momentcircuit_v4_render_requests
    where id=(new.evidence->>'render_request_id')::uuid;
  select * into p from public.momentcircuit_v4_edit_plans where id=r.plan_id;
  select * into s from public.momentcircuit_v4_segment_assets
    where work_id=new.work_id;
  select * into c from public.momentcircuit_v4_current_contract
    where work_id=new.work_id;
  if j.id is null or r.id is null or p.id is null
     or s.work_id is null or new.from_state<>'RENDERING'
     or new.to_state<>'RETIRED'
     or j.kind<>'renderer' or j.status<>'DEAD'
     or j.work_id is distinct from new.work_id
     or j.last_error<>'RENDER_DURATION_OUTSIDE_CAMPAIGN_SPEC'
     or r.work_id is distinct from new.work_id
     or r.request_sha256 is distinct from new.evidence->>'request_sha256'
     or p.plan_sha256 is distinct from new.evidence->>'plan_sha256'
     or s.source_sha256 is distinct from new.evidence->>'segment_sha256'
     or c.work_id is null
     or public.momentcircuit_v4_render_duration_headroom(
       (p.edit_plan->>'duration')::numeric,s.duration_seconds,
       c.min_video_seconds)
     or exists(select 1 from public.momentcircuit_v4_rendered_media
       where rendered_by_job_id=j.id)
     or new.evidence->>'reason' is distinct from
       'ENCODED_OUTPUT_BELOW_CAMPAIGN_MINIMUM' then
    raise exception 'DEAD_RENDER_SPEC_EVIDENCE_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_failed_render_spec()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_failed_render_spec()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'7b345a0c4b3e92095576e12b886b9671ea860334ad5b08c06f20eab0f672d830' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_failed_render_spec()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_failed_render_spec()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_mined_window()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_mined_window()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare p public.momentcircuit_v4_source_probes%rowtype;
begin
  select * into p from public.momentcircuit_v4_source_probes
    where source_work_id=new.source_work_id;
  if p.source_work_id is null or new.end_seconds>p.duration_seconds
     or new.start_seconds>=p.duration_seconds then
    raise exception 'MINED_WINDOW_OUTSIDE_PROBED_SOURCE'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_mined_window()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_mined_window()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'038366c9b75b5cf6904b310f2a88027082892c27fde1951978448d924624c301' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_mined_window()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_mined_window()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_prepared_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_prepared_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.momentcircuit_v4_render_requests%rowtype;
begin
  if new.event<>'PREPARED' then return new; end if;
  select * into r from public.momentcircuit_v4_render_requests
    where prepared_by_job_id=new.job_id;
  if r.id is null or r.work_id is distinct from new.work_id
     or new.evidence->>'render_request_id' is distinct from r.id::text
     or new.evidence->>'request_sha256' is distinct from r.request_sha256
     or new.evidence->>'plan_id' is distinct from r.plan_id::text
     or new.evidence->>'plan_sha256' is distinct from r.plan_sha256
     or new.evidence->>'segment_sha256' is distinct from r.segment_sha256 then
    raise exception 'SEALED_RENDER_REQUEST_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_prepared_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_prepared_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1ca2a9eff805580f9e676e9bec01742377834d537992c5b0a3c2aa66cdf1a409' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_prepared_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_prepared_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_qc_start_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_qc_start_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w public.momentcircuit_v4_work%rowtype;
        m public.momentcircuit_v4_rendered_media%rowtype;
begin
  if new.event<>'QC_STARTED' then return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  select * into m from public.momentcircuit_v4_rendered_media
    where work_id=w.id and artifact_id=w.current_artifact_id;
  if w.work_kind<>'clip' or m.id is null
     or m.media_sha256 is distinct from w.media_sha256
     or new.evidence->>'rendered_media_id' is distinct from m.id::text
     or new.evidence->>'artifact_id' is distinct from m.artifact_id::text
     or new.evidence->>'media_sha256' is distinct from m.media_sha256 then
    raise exception 'EXACT_RENDERED_MEDIA_REQUIRED_FOR_QC'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_qc_start_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_qc_start_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'86837ffc7f402b30c85cf13ade9aa303f484bff38948ef8440e22868c34b6ba0' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_qc_start_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_qc_start_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_quality_circuit_ready()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_quality_circuit_ready()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare m public.momentcircuit_v4_rendered_media%rowtype;
        q public.momentcircuit_v4_exact_final_qc%rowtype;
begin
  if tg_table_name='momentcircuit_v4_events' then
    if new.event<>'READY_CONFIRMED' then return new; end if;
    select * into m from public.momentcircuit_v4_rendered_media
      where id=(new.evidence->>'rendered_media_id')::uuid;
    select * into q from public.momentcircuit_v4_exact_final_qc
      where qc_verdict_id=(new.evidence->>'qc_verdict_id')::uuid;
  else
    select * into m from public.momentcircuit_v4_rendered_media
      where id=new.rendered_media_id;
    select * into q from public.momentcircuit_v4_exact_final_qc
      where qc_verdict_id=new.qc_verdict_id;
  end if;
  if m.id is null or q.id is null
     or public.momentcircuit_v4_quality_circuit_open(
       (select platform from public.momentcircuit_v4_work where id=m.work_id),
       'renderer',m.render_release)
     or public.momentcircuit_v4_quality_circuit_open(
       (select platform from public.momentcircuit_v4_work where id=m.work_id),
       'qc',q.evidence->>'qc_worker_release') then
    raise exception 'QUALITY_CIRCUIT_OPEN_FOR_READY'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_quality_circuit_ready()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_quality_circuit_ready()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a3c3c24a6f8a8b1786b8b3497d26624821287ad3b1645b15dd7a0bcac5193d80' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_quality_circuit_ready()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_quality_circuit_ready()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_ready_confirmation()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_ready_confirmation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.momentcircuit_v4_ready_assets%rowtype;
        w public.momentcircuit_v4_work%rowtype;
begin
  if new.event<>'READY_CONFIRMED' then return new; end if;
  select * into r from public.momentcircuit_v4_ready_assets
    where ready_job_id=new.job_id;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  if r.id is null or r.work_id is distinct from new.work_id
     or r.artifact_id is distinct from w.current_artifact_id
     or r.media_sha256 is distinct from w.media_sha256
     or r.qc_verdict_id is distinct from w.latest_qc_id
     or new.evidence->>'ready_id' is distinct from r.id::text
     or new.evidence->>'artifact_id' is distinct from r.artifact_id::text
     or new.evidence->>'rendered_media_id' is distinct from r.rendered_media_id::text
     or new.evidence->>'qc_verdict_id' is distinct from r.qc_verdict_id::text
     or new.evidence->>'media_sha256' is distinct from r.media_sha256 then
    raise exception 'EXACT_READY_RECEIPT_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_ready_confirmation()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_ready_confirmation()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1d026b27fd63429c982a52ca552e0a191dcac71179837856fc23a4a66779330e' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_ready_confirmation()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_ready_confirmation()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_ready_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_ready_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare v_artifact uuid; v_result jsonb; v_work uuid;
begin
  if new.event not in ('QC_PASS','READY_CONFIRMED','ARM_REQUEST') then return new; end if;
  if coalesce(new.evidence->>'artifact_id','') !~
     '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    raise exception 'EXACT_ARTIFACT_ID_REQUIRED';
  end if;
  v_artifact:=(new.evidence->>'artifact_id')::uuid;
  select work_id into v_work from public.momentcircuit_v4_artifacts where id=v_artifact;
  if v_work is distinct from new.work_id then raise exception 'ARTIFACT_WORK_MISMATCH'; end if;
  v_result:=public.momentcircuit_v4_artifact_validity(v_artifact);
  if v_result->>'pass'<>'true' then
    raise exception 'ARTIFACT_NOT_ELIGIBLE: %',v_result->>'reason';
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_ready_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_ready_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'7de203fb710dfc5a1d228fdb1abc6cb4e605caa100802f08eda0103e79560e74' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_ready_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_ready_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_render_duration()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_render_duration()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.momentcircuit_v4_render_requests%rowtype;
        p public.momentcircuit_v4_edit_plans%rowtype;
        s public.momentcircuit_v4_segment_assets%rowtype;
        c public.momentcircuit_v4_current_contract%rowtype;
        v_safe boolean;
begin
  if new.event not in ('RENDER_START','RENDER_SPEC_REJECTED') then
    return new; end if;
  select * into r from public.momentcircuit_v4_render_requests
    where id=(new.evidence->>'render_request_id')::uuid;
  select * into p from public.momentcircuit_v4_edit_plans where id=r.plan_id;
  select * into s from public.momentcircuit_v4_segment_assets
    where work_id=new.work_id;
  select * into c from public.momentcircuit_v4_current_contract
    where work_id=new.work_id;
  if r.id is null or r.work_id is distinct from new.work_id
     or p.id is null or s.work_id is null or c.work_id is null
     or new.evidence->>'request_sha256' is distinct from r.request_sha256
     or new.evidence->>'plan_sha256' is distinct from p.plan_sha256
     or new.evidence->>'segment_sha256' is distinct from s.source_sha256
     or r.plan_sha256 is distinct from p.plan_sha256
     or r.segment_sha256 is distinct from s.source_sha256 then
    raise exception 'EXACT_RENDER_DURATION_INPUT_REQUIRED'; end if;
  v_safe:=public.momentcircuit_v4_render_duration_headroom(
    (p.edit_plan->>'duration')::numeric,s.duration_seconds,
    c.min_video_seconds);
  if new.event='RENDER_START' and not v_safe then
    raise exception 'RENDER_DURATION_HEADROOM_REQUIRED'; end if;
  if new.event='RENDER_SPEC_REJECTED' and
     (v_safe or new.evidence->>'reason' is distinct from
       'INSUFFICIENT_ENCODE_HEADROOM') then
    raise exception 'RENDER_SPEC_REJECTION_NOT_PROVEN'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_render_duration()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_render_duration()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'67add9d2b7f7f07bfe32bc77ecae2358cb308d598f3c938e690cd53348c73e60' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_render_duration()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_render_duration()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_render_events()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_render_events()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare r public.momentcircuit_v4_render_requests%rowtype;
        m public.momentcircuit_v4_rendered_media%rowtype;
        w public.momentcircuit_v4_work%rowtype;
begin
  if new.event='RENDER_START' then
    select * into r from public.momentcircuit_v4_render_requests
      where id=(new.evidence->>'render_request_id')::uuid;
    if r.id is null or r.work_id is distinct from new.work_id
       or r.plan_id is distinct from (select id from public.momentcircuit_v4_edit_plans where work_id=new.work_id order by revision desc limit 1)
       or new.evidence->>'render_request_id' is distinct from r.id::text
       or new.evidence->>'request_sha256' is distinct from r.request_sha256
       or new.evidence->>'plan_sha256' is distinct from r.plan_sha256
       or new.evidence->>'segment_sha256' is distinct from r.segment_sha256 then
      raise exception 'SEALED_RENDER_START_REQUIRED'; end if;
  elsif new.event='RENDER_COMPLETE' then
    select * into m from public.momentcircuit_v4_rendered_media
      where rendered_by_job_id=new.job_id;
    select * into w from public.momentcircuit_v4_work where id=new.work_id;
    if m.id is null or m.work_id is distinct from new.work_id
       or w.current_artifact_id is distinct from m.artifact_id
       or w.media_sha256 is distinct from m.media_sha256
       or new.evidence->>'rendered_media_id' is distinct from m.id::text
       or new.evidence->>'artifact_id' is distinct from m.artifact_id::text
       or new.evidence->>'render_request_id' is distinct from m.render_request_id::text
       or new.evidence->>'request_sha256' is distinct from m.request_sha256
       or new.evidence->>'media_sha256' is distinct from m.media_sha256
       or new.evidence->>'render_release' is distinct from m.render_release then
      raise exception 'EXACT_RENDER_RECEIPT_REQUIRED'; end if;
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_render_events()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_render_events()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'c6204486ad133d66dbc7982221795d91743686876e631026390d0e27ae1f958a' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_render_events()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_render_events()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_repair_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_repair_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w public.momentcircuit_v4_work%rowtype;
        p public.momentcircuit_v4_edit_plans%rowtype;
        q public.momentcircuit_v4_exact_final_qc%rowtype;
begin
  if new.event not in ('REVISION_READY','REPAIR_UNAVAILABLE') then
    return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  select * into q from public.momentcircuit_v4_exact_final_qc
    where work_id=w.id and qc_verdict_id=w.latest_qc_id;
  if q.id is null or q.verdict<>'LOCAL_FAIL'
     or q.artifact_id is distinct from w.current_artifact_id
     or new.evidence->>'prior_qc_id' is distinct from q.qc_verdict_id::text then
    raise exception 'LOCAL_QC_REPAIR_EVIDENCE_REQUIRED'; end if;
  if new.event='REPAIR_UNAVAILABLE' then
    if length(trim(coalesce(new.evidence->>'reason','')))<12
       or exists(select 1 from public.momentcircuit_v4_edit_plans
         where work_id=w.id and revision=2) then
      raise exception 'REPAIR_UNAVAILABLE_EVIDENCE_REQUIRED'; end if;
    return new;
  end if;
  select * into p from public.momentcircuit_v4_edit_plans
    where registered_by_job_id=new.job_id;
  if p.id is null or p.work_id is distinct from w.id or p.revision<>2
     or new.evidence->>'plan_id' is distinct from p.id::text
     or new.evidence->>'plan_sha256' is distinct from p.plan_sha256
     or new.evidence->>'segment_sha256' is distinct from p.segment_sha256
     or new.evidence->>'planner_release' is distinct from p.planner_release then
    raise exception 'SEALED_REPAIR_REVISION_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_repair_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_repair_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'0829f59624e3e28aaec3e7ca77fe85127cfcaaefd1096b6f6356c49ebb2ee8e4' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_repair_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_repair_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_repair_no_change()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_repair_no_change()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w public.momentcircuit_v4_work%rowtype;
        r public.momentcircuit_v4_render_requests%rowtype;
        p public.momentcircuit_v4_edit_plans%rowtype;
        q public.momentcircuit_v4_exact_final_qc%rowtype;
begin
  if new.event<>'REPAIR_NO_CHANGE' then return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  select * into r from public.momentcircuit_v4_render_requests
    where id=(new.evidence->>'render_request_id')::uuid;
  select * into p from public.momentcircuit_v4_edit_plans where id=r.plan_id;
  select * into q from public.momentcircuit_v4_exact_final_qc
    where work_id=w.id and qc_verdict_id=w.latest_qc_id;
  if w.work_kind<>'clip' or w.current_artifact_id is null
     or w.media_sha256 is null or r.work_id is distinct from w.id
     or p.revision<>2 or q.verdict<>'LOCAL_FAIL'
     or q.artifact_id is distinct from w.current_artifact_id
     or new.evidence->>'media_sha256' is distinct from w.media_sha256
     or new.evidence->>'prior_artifact_id' is distinct from
       w.current_artifact_id::text
     or new.evidence->>'request_sha256' is distinct from r.request_sha256
     or new.evidence->>'plan_id' is distinct from p.id::text then
    raise exception 'IDENTICAL_REPAIR_MEDIA_EVIDENCE_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_repair_no_change()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_repair_no_change()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'23037f4da999e853fd75c8b3b1379791160d7627a6bf4aa8e99244d82a8dde3d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_repair_no_change()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_repair_no_change()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_segment_source_asset()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_segment_source_asset()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare s public.momentcircuit_v4_work%rowtype;
        a public.momentcircuit_v4_source_assets%rowtype;
begin
  select src.* into s from public.momentcircuit_v4_work w
    join public.momentcircuit_v4_work src on src.id=w.parent_source_work_id
    where w.id=new.work_id;
  select * into a from public.momentcircuit_v4_source_assets
    where source_work_id=s.id;
  if a.source_work_id is null
     or a.source_fingerprint is distinct from new.source_fingerprint
     or a.rights_valid_until<=now() then
    raise exception 'STAGED_SEGMENT_SOURCE_ASSET_EXPIRED_OR_MISSING'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_segment_source_asset()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_segment_source_asset()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'ed258e70070270a39b00494a713d6c6bb16e94b4d9bac86768c1299c4a9b9670' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_segment_source_asset()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_segment_source_asset()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_source_intake_current()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_source_intake_current()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare current_source record; v_source_work_id uuid;
begin
  if tg_table_name='momentcircuit_v4_events' then
    if new.event<>'SOURCE_READY' then return new; end if;
    v_source_work_id:=new.work_id;
  else
    v_source_work_id:=new.source_work_id;
  end if;
  select * into current_source from
    public.momentcircuit_v4_current_source_request(v_source_work_id);
  if current_source.source_manifest_id is null then
    raise exception 'SOURCE_REQUEST_NO_LONGER_AUTHORIZED'; end if;
  if tg_table_name='momentcircuit_v4_source_assets' then
    if new.campaign_contract_id is distinct from current_source.campaign_contract_id
       or new.source_fingerprint is distinct from current_source.provider_fingerprint
       or new.rights_valid_until>current_source.rights_valid_until
       or new.rights_evidence->>'authorization_ref' is distinct from
          'legacy-manifest:'||current_source.source_manifest_id::text then
      raise exception 'SOURCE_ASSET_CURRENT_IDENTITY_MISMATCH'; end if;
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_source_intake_current()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_source_intake_current()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'56cf24c0646b96fd8016a51ce12d854067c055d6f52ae009df56b8689d401077' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_source_intake_current()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_source_intake_current()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_source_ready_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_source_ready_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a public.momentcircuit_v4_source_assets%rowtype;
        w public.momentcircuit_v4_work%rowtype;
begin
  if new.event<>'SOURCE_READY' then return new; end if;
  select * into a from public.momentcircuit_v4_source_assets
    where source_work_id=new.work_id;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  if a.source_work_id is null or a.registered_by_job_id is distinct from new.job_id
     or a.campaign_contract_id is distinct from w.campaign_contract_id
     or a.source_fingerprint is distinct from new.evidence->>'source_fingerprint'
     or a.source_fingerprint is distinct from w.source_fingerprint
     or a.full_source_sha256 is distinct from new.evidence->>'source_sha256'
     or a.rights_valid_until<=now() then
    raise exception 'CURRENT_SOURCE_ASSET_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_source_ready_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_source_ready_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'aa72a126f21641310e11619dca2b419afea60be118f82d24631929ab514031bb' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_source_ready_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_source_ready_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_systemic_rerender_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_systemic_rerender_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare w public.momentcircuit_v4_work%rowtype;
        q public.momentcircuit_v4_exact_final_qc%rowtype;
        m public.momentcircuit_v4_rendered_media%rowtype;
        r public.momentcircuit_v4_render_requests%rowtype;
        p public.momentcircuit_v4_edit_plans%rowtype;
        j public.momentcircuit_v4_jobs%rowtype;
        v_new_release text;
begin
  if new.event<>'SYSTEMIC_RERENDER' then return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  select * into q from public.momentcircuit_v4_exact_final_qc
    where id=(new.evidence->>'failed_exact_final_qc_id')::uuid;
  select * into m from public.momentcircuit_v4_rendered_media where id=q.rendered_media_id;
  select * into r from public.momentcircuit_v4_render_requests where id=m.render_request_id;
  select * into p from public.momentcircuit_v4_edit_plans where id=r.plan_id;
  select * into j from public.momentcircuit_v4_jobs where id=new.job_id;
  v_new_release:=new.evidence->>'target_render_release';
  if w.work_kind<>'clip' or new.from_state<>'REPAIR_REQUIRED' or new.to_state<>'RENDERING'
     or j.kind<>'repair_planner' or q.id is null or q.work_id is distinct from w.id
     or q.verdict<>'LOCAL_FAIL' or q.qc_verdict_id is distinct from w.latest_qc_id
     or q.artifact_id is distinct from w.current_artifact_id
     or m.id is null or m.artifact_id is distinct from q.artifact_id
     or r.id is null or p.id is null or p.revision<>1
     or p.edit_plan->>'captions_required'<>'true'
     or jsonb_typeof(p.edit_plan->'caption_cues') is distinct from 'array'
     or jsonb_array_length(p.edit_plan->'caption_cues')=0
     or q.evidence->'technical'->>'pass'<>'true'
     or q.evidence->'audio'->>'alignment_pass'<>'true'
     or q.evidence->'visual'->>'story_match'<>'true'
     or q.evidence->'visual'->>'caption_visual_quality'<>'false'
     or q.evidence->'visual'->'repair_plan'->>'action' is distinct from 'NONE'
     or jsonb_typeof(q.evidence->'frames') is distinct from 'array'
     or jsonb_array_length(q.evidence->'frames')<8
     or exists(select 1 from jsonb_array_elements(q.evidence->'frames') f
       where jsonb_typeof(f->'visible_text') is distinct from 'array'
          or jsonb_array_length(f->'visible_text')<>0)
     or length(trim(coalesce(v_new_release,'')))<8 or v_new_release=m.render_release
     or public.momentcircuit_v4_quality_circuit_open(w.platform,'renderer',v_new_release)
     or new.evidence->>'prior_render_release' is distinct from m.render_release
     or new.evidence->>'render_request_id' is distinct from r.id::text
     or new.evidence->>'request_sha256' is distinct from r.request_sha256
     or new.evidence->>'plan_sha256' is distinct from p.plan_sha256
     or new.evidence->>'segment_sha256' is distinct from p.segment_sha256
     or new.evidence->>'prior_artifact_id' is distinct from q.artifact_id::text
     or new.evidence->>'prior_media_sha256' is distinct from q.media_sha256 then
    raise exception 'SYSTEMIC_RERENDER_EXACT_EVIDENCE_REQUIRED'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_systemic_rerender_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_systemic_rerender_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'a52fef1a707e1c24305fd659f7fb1a7ff2b0537210dfd6a8b478feaca0a68e5a' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_systemic_rerender_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_systemic_rerender_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_visual_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_visual_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare a public.momentcircuit_v4_segment_assets%rowtype;
        c public.momentcircuit_v4_current_contract%rowtype;
        w public.momentcircuit_v4_work%rowtype;
        m public.momentcircuit_v4_moments%rowtype;
begin
  if new.event not in ('CANDIDATE_VERIFIED','MOMENT_REJECTED') then
    return new; end if;
  select * into w from public.momentcircuit_v4_work where id=new.work_id;
  if w.work_kind<>'clip' then raise exception 'VISUAL_CLIP_REQUIRED'; end if;
  select * into m from public.momentcircuit_v4_moments where id=w.candidate_moment_id;
  select * into a from public.momentcircuit_v4_segment_assets where work_id=new.work_id;
  select * into c from public.momentcircuit_v4_current_contract where work_id=new.work_id;

  if new.event='MOMENT_REJECTED' then
    if new.evidence->>'visual_verdict'<>'FAIL'
       or new.evidence->>'candidate_id' is distinct from w.candidate_moment_id::text
       or length(trim(coalesce(new.evidence->>'reason','')))<12
       or coalesce(new.evidence->>'failure_stage','') not in
          ('SEGMENT_STAGE','CAMPAIGN_SPEC','AI_REVIEW') then
      raise exception 'VISUAL_REJECTION_EVIDENCE_REQUIRED'; end if;
    if new.evidence->>'failure_stage'='AI_REVIEW'
       and (a.work_id is null
         or a.source_sha256 is distinct from new.evidence->>'segment_sha256'
         or length(trim(coalesce(new.evidence->>'visual_model','')))<3
         or not public.momentcircuit_v4_visual_observations_valid(
           new.evidence->'observations',m.start_seconds,m.end_seconds)) then
      raise exception 'VISUAL_REJECTION_MEDIA_EVIDENCE_REQUIRED'; end if;
    return new;
  end if;

  if a.work_id is null or a.staged_by_job_id is distinct from new.job_id
     or a.source_sha256 is distinct from new.evidence->>'segment_sha256'
     or a.source_sha256 is distinct from w.source_sha256
     or a.source_fingerprint is distinct from w.source_fingerprint
     or a.candidate_moment_id is distinct from w.candidate_moment_id then
    raise exception 'EXACT_STAGED_SEGMENT_REQUIRED'; end if;
  if c.work_id is null or c.source_sha256 is distinct from a.source_sha256
     or c.campaign_contract_id is distinct from w.campaign_contract_id
     or c.brief_version is distinct from w.brief_version
     or c.rights_version is distinct from w.rights_version
     or not c.rights_current or not c.publish_allowed
     or c.budget_state<>'ACCEPTING' or c.valid_until<=now()
     or a.duration_seconds<c.min_video_seconds then
    raise exception 'VISUAL_CONTRACT_OR_SPEC_CHANGED'; end if;
  if new.evidence->>'visual_verdict'<>'PASS'
     or length(trim(coalesce(new.evidence->>'story_claim','')))<8
     or length(trim(coalesce(new.evidence->>'payoff','')))<8
     or length(trim(coalesce(new.evidence->>'visual_model','')))<3
     or length(trim(coalesce(new.evidence->>'first_second_reason','')))<8
     or coalesce(new.evidence->>'content_class','') not in (
       'STREAMER_REACTION','ANIMATION_SCENE','PODCAST_CONVERSATION',
       'GAMING_CLIP','SPORTS_CLIP','CELEBRITY_INTERVIEW',
       'MUSIC_PERFORMANCE','CREATOR_STORY','OTHER')
     or length(trim(coalesce(new.evidence->>'content_class_evidence','')))<12
     or not public.momentcircuit_v4_visual_observations_valid(
       new.evidence->'observations',m.start_seconds,m.end_seconds) then
    raise exception 'VISUAL_EVIDENCE_INCOMPLETE'; end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_visual_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_visual_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1f7d79767d121e9ad3d3c9b188f00ebbd17905a55dbc680f7749e0672adcaa7e' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_visual_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_visual_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_work_identity()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_guard_work_identity()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.business_key is distinct from old.business_key
     or new.work_kind is distinct from old.work_kind
     or new.platform is distinct from old.platform
     or new.campaign_contract_id is distinct from old.campaign_contract_id
     or new.parent_source_work_id is distinct from old.parent_source_work_id
     or new.candidate_moment_id is distinct from old.candidate_moment_id
     or new.brief_version is distinct from old.brief_version
     or new.rights_version is distinct from old.rights_version
     or (old.source_fingerprint is not null
         and new.source_fingerprint is distinct from old.source_fingerprint)
     or (old.source_sha256 is not null
         and new.source_sha256 is distinct from old.source_sha256) then
    raise exception 'IMMUTABLE_WORK_IDENTITY';
  end if;
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_guard_work_identity()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_guard_work_identity()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'ffef9ac37b630970f380653eade4da6dddf3899c0cdc1ab51d0aef0abe83d754' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_guard_work_identity()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_guard_work_identity()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_materialize_clip_contract()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_materialize_clip_contract()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare src record; contract public.momentcircuit_campaign_contracts%rowtype;
        v_min numeric; v_max numeric;
begin
  if new.work_kind<>'clip' then return new; end if;
  select * into src from public.momentcircuit_v4_current_source_request(
    new.parent_source_work_id);
  if src.campaign_contract_id is distinct from new.campaign_contract_id
     or src.brief_hash is distinct from new.brief_version
     or src.rights_state||':'||src.provider_fingerprint is distinct from
        new.rights_version then
    raise exception 'CLIP_CURRENT_SOURCE_IDENTITY_MISMATCH'; end if;
  select * into contract from public.momentcircuit_campaign_contracts
    where id=src.campaign_contract_id;
  if jsonb_typeof(contract.requirements->'platforms') is distinct from 'array'
     or not coalesce(contract.requirements->'platforms' ? new.platform,false)
     or coalesce(contract.requirements->>'min_video_seconds','') !~
        '^[0-9]+(\.[0-9]+)?$' then
    raise exception 'CAMPAIGN_CLIP_SPEC_MISSING'; end if;
  v_min:=(contract.requirements->>'min_video_seconds')::numeric;
  if v_min<=0 then raise exception 'CAMPAIGN_CLIP_MINIMUM_INVALID'; end if;
  if contract.requirements ? 'max_video_seconds' then
    if coalesce(contract.requirements->>'max_video_seconds','') !~
       '^[0-9]+(\.[0-9]+)?$' then
      raise exception 'CAMPAIGN_CLIP_MAXIMUM_INVALID'; end if;
    v_max:=(contract.requirements->>'max_video_seconds')::numeric;
  end if;
  insert into public.momentcircuit_v4_current_contract
    (work_id,campaign_contract_id,source_sha256,brief_version,rights_version,
     rights_current,publish_allowed,budget_state,min_video_seconds,
     max_video_seconds,qc_policy_version,valid_until)
  values (new.id,contract.id,null,new.brief_version,new.rights_version,
    true,true,'ACCEPTING',v_min,v_max,'v4-qc-20260930',
    src.rights_valid_until);
  return new;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_materialize_clip_contract()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_materialize_clip_contract()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'c4d21d74246776849402f7a733ab9907cf221a3148d5a0a2724f7211f5b27843' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_materialize_clip_contract()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_materialize_clip_contract()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_reject_receipt_mutation()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_reject_receipt_mutation()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  raise exception 'SEALED_RECEIPT_IMMUTABLE';
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_reject_receipt_mutation()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_reject_receipt_mutation()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'7c0d4acf114aa95807655d4a89dc881ad871f6b5f6b563ec962ffe012112d77d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_reject_receipt_mutation()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_reject_receipt_mutation()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_require_transition_event()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_require_transition_event()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
begin
  if new.state is not distinct from old.state
     and new.state_version is not distinct from old.state_version then
    return null;
  end if;

  if new.state_version is distinct from old.state_version+1 then
    raise exception 'V4_STATE_VERSION_STEP_INVALID';
  end if;

  if not exists (
    select 1
    from public.momentcircuit_v4_events e
    where e.work_id=new.id
      and e.state_version=new.state_version
      and e.from_state=old.state
      and e.to_state=new.state
  ) then
    raise exception 'V4_STATE_EVENT_REQUIRED';
  end if;

  return null;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_require_transition_event()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_require_transition_event()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d0c9a05c9d09b0fa0d751c522fdb26c70ef848b0dc75ad604b45fbd985cbd8a7' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_require_transition_event()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_require_transition_event()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_visual_observations_valid(jsonb, numeric, numeric)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_visual_observations_valid(p_observations jsonb, p_start numeric, p_end numeric)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare v_item jsonb; v_at numeric; v_times numeric[]:=array[]::numeric[];
        v_open boolean:=false; v_payoff boolean:=false;
begin
  if jsonb_typeof(p_observations) is distinct from 'array'
     or jsonb_array_length(p_observations)<4
     or p_start is null or p_end is null or p_end<=p_start then
    return false;
  end if;
  for v_item in select value from jsonb_array_elements(p_observations) loop
    if jsonb_typeof(v_item) is distinct from 'object'
       or jsonb_typeof(v_item->'at_seconds') is distinct from 'number'
       or length(trim(coalesce(v_item->>'observation','')))<8 then
      return false; end if;
    v_at:=(v_item->>'at_seconds')::numeric;
    if v_at<p_start or v_at>p_end or v_at=any(v_times) then
      return false; end if;
    v_times:=array_append(v_times,v_at);
    v_open:=v_open or v_at<=p_start+2;
    v_payoff:=v_payoff or v_at>=p_end-2;
  end loop;
  return v_open and v_payoff;
end $function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_visual_observations_valid(jsonb, numeric, numeric)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_visual_observations_valid(jsonb, numeric, numeric)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'63d5579f681a8fa015096de4dbafb67a1cbd954f16584cb81b50389e818d13f2' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_visual_observations_valid(jsonb, numeric, numeric)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_visual_observations_valid(jsonb, numeric, numeric)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_work_order_candidate_gate(uuid, uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_work_order_candidate_gate(p_candidate_moment_id uuid, p_campaign_contract_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  cm record;
  v_brief boolean:=false;
  v_visual boolean:=false;
  v_gate jsonb:='{}'::jsonb;
  v_reasons text[]:=array[]::text[];
begin
  select * into cm
  from public.momentcircuit_candidate_moments
  where id=p_candidate_moment_id;

  if not found then
    return jsonb_build_object('allow',false,'reasons',jsonb_build_array('CANDIDATE_MISSING'));
  end if;

  if cm.campaign_contract_id is distinct from p_campaign_contract_id then
    v_reasons:=array_append(v_reasons,'CANDIDATE_CONTRACT_MISMATCH');
  end if;

  if cm.status not in ('verified','selected') then
    v_reasons:=array_append(v_reasons,'CANDIDATE_NOT_ACTIVE_'||coalesce(cm.status,'NULL'));
  end if;

  if upper(coalesce(cm.semantic_state,'')) not like 'VERIFIED%' then
    v_reasons:=array_append(v_reasons,'SEMANTIC_NOT_VERIFIED');
  end if;

  v_gate:=public.momentcircuit_moment_hard_gate(coalesce(cm.scores,'{}'::jsonb));
  if not coalesce((v_gate->>'pass')::boolean,false) then
    v_reasons:=array_append(v_reasons,'MOMENT_HARD_GATE_FAIL');
  end if;

  v_visual:=coalesce((cm.semantic_evidence->>'source_visual_story_match')::boolean,false);
  if not v_visual then
    v_reasons:=array_append(v_reasons,'SOURCE_VISUAL_STORY_MATCH_NOT_PASS');
  end if;

  v_brief:=public.momentcircuit_candidate_brief_content_compatible(cm.id,p_campaign_contract_id);
  if not v_brief then
    v_reasons:=array_append(v_reasons,'BRIEF_CONTENT_INCOMPATIBLE');
  end if;

  return jsonb_build_object(
    'allow',cardinality(v_reasons)=0,
    'reasons',to_jsonb(v_reasons),
    'candidate_status',cm.status,
    'semantic_state',cm.semantic_state,
    'hard_gate',v_gate,
    'source_visual_story_match',v_visual,
    'brief_content_compatible',v_brief
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_work_order_candidate_gate(uuid, uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_work_order_candidate_gate(uuid, uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'5956f129eba1cbf903837e48d2374fbac9828c490e9b81ace145f9dd72f095b3' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_work_order_candidate_gate(uuid, uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_work_order_candidate_gate(uuid, uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_work_order_editorial_v3_gate(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_work_order_editorial_v3_gate(p_work_order_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  wo record;
  v_candidate jsonb;
  reasons text[]:=array[]::text[];
begin
  select * into wo from public.momentcircuit_creative_work_orders where id=p_work_order_id;
  if not found then return jsonb_build_object('pass',false,'reasons',jsonb_build_array('WORK_ORDER_MISSING')); end if;

  v_candidate:=public.momentcircuit_editorial_v3_gate(wo.candidate_moment_id,wo.platform);
  if not coalesce((v_candidate->>'pass')::boolean,false) then reasons:=array_append(reasons,'CANDIDATE_EDITORIAL_V3_NOT_READY'); end if;
  if coalesce(wo.dependencies->>'editorial_intelligence_version','')<>'V3' then reasons:=array_append(reasons,'WORK_ORDER_EDITORIAL_V3_DEPENDENCY_MISSING'); end if;
  if coalesce(wo.payload->'quality_inputs'->>'editorial_intelligence_version','')<>'V3' then reasons:=array_append(reasons,'PREPARE_EDITORIAL_V3_NOT_PROVEN'); end if;
  if jsonb_typeof(wo.payload->'editorial_intelligence')<>'object' then reasons:=array_append(reasons,'EDITORIAL_PROFILE_MISSING_FROM_WORK_ORDER'); end if;
  if jsonb_typeof(wo.payload->'editorial_treatment_hint')<>'object' then reasons:=array_append(reasons,'EDITORIAL_TREATMENT_HINT_MISSING'); end if;

  return jsonb_build_object(
    'pass',cardinality(reasons)=0,
    'reasons',to_jsonb(reasons),
    'work_order_id',wo.id,
    'candidate_gate',v_candidate
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_work_order_editorial_v3_gate(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_work_order_editorial_v3_gate(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'51530f70d61eb4d691573247e1844828540869259edf7e5cca22719ad14fe5c3' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_work_order_editorial_v3_gate(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_work_order_editorial_v3_gate(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_worker_headers()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_worker_headers()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_secret text;
  v_bypass text;
  v_cookie text;
  v_headers jsonb;
begin
  select decrypted_secret into v_secret from vault.decrypted_secrets
  where name='momentcircuit_render_worker_secret' limit 1;
  if v_secret is null or v_secret='' then raise exception 'WORKER_SECRET_MISSING'; end if;
  select decrypted_secret into v_bypass from vault.decrypted_secrets
  where name='momentcircuit_vercel_automation_bypass' limit 1;
  select decrypted_secret into v_cookie from vault.decrypted_secrets
  where name='momentcircuit_vercel_worker_cookie' limit 1;
  v_headers:=jsonb_build_object('Content-Type','application/json','x-momentcircuit-render-secret',v_secret);
  if v_bypass is not null and v_bypass<>'' then
    v_headers:=v_headers||jsonb_build_object('x-vercel-protection-bypass',v_bypass);
  elsif v_cookie is not null and v_cookie<>'' then
    v_headers:=v_headers||jsonb_build_object('Cookie',v_cookie);
  end if;
  return v_headers;
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_worker_headers()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_worker_headers()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4954e808e4e4769878c650abcbf80cae61016037a77072a6219bbaebfd067c0c' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_worker_headers()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_worker_headers()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_youtube_ready_transport_decision(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_youtube_ready_transport_decision(p_ready_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE
 SET search_path TO ''
AS $function$
declare
  r record;
  v_paid_required boolean:=false;
  v_route_ready boolean:=false;
begin
  select ri.id,ri.platform,ri.status,ri.disclosure_route,ri.valid_until
    into r
  from public.momentcircuit_ready_inventory ri
  where ri.id=p_ready_id;

  if not found then
    return jsonb_build_object(
      'ready_inventory_id',p_ready_id,
      'allow_stage',false,
      'mode','READY_MISSING',
      'observed_at',now()
    );
  end if;

  if lower(coalesce(r.platform,''))<>'youtube' then
    return jsonb_build_object(
      'ready_inventory_id',p_ready_id,
      'platform',r.platform,
      'allow_stage',false,
      'mode','NOT_YOUTUBE',
      'observed_at',now()
    );
  end if;

  v_paid_required:=coalesce((r.disclosure_route->>'youtube_paid_promotion_required')::boolean,false);

  if not v_paid_required then
    return jsonb_build_object(
      'ready_inventory_id',p_ready_id,
      'platform','youtube',
      'paid_promotion_required',false,
      'allow_stage',true,
      'mode','ORDINARY_METRICOOL_SHORT',
      'required_sequence',jsonb_build_array(
        'METRICOOL_SCHEDULE',
        'PROVIDER_READBACK'
      ),
      'observed_at',now()
    );
  end if;

  v_route_ready:=public.momentcircuit_sponsored_disclosure_route_ready('youtube',coalesce(r.disclosure_route,'{}'::jsonb));

  return jsonb_build_object(
    'ready_inventory_id',p_ready_id,
    'platform','youtube',
    'paid_promotion_required',true,
    'allow_stage',v_route_ready,
    'mode',case when v_route_ready
      then 'SPONSORED_PRIVATE_DISCLOSURE_FLOW'
      else 'STAGEABLE_BLOCKED'
    end,
    'required_sequence',jsonb_build_array(
      'METRICOOL_PRIVATE_STAGE',
      'EXACT_YOUTUBE_VIDEO_ID',
      'SET_NATIVE_PAID_PRODUCT_PLACEMENT_TRUE',
      'READBACK_PAID_PRODUCT_PLACEMENT_TRUE',
      'SET_FUTURE_PUBLISH_AT',
      'READBACK_PRIVATE_PLUS_PUBLISH_AT_PLUS_PAID_PLACEMENT',
      'MARK_PROVIDER_ARMED'
    ),
    'public_release_before_verified_disclosure',false,
    'private_stage_counts_as_publication',false,
    'observed_at',now()
  );
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_youtube_ready_transport_decision(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_youtube_ready_transport_decision(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'313adbee7b0139687b9da204ad2835dfe94389a173e504b58430a60d5c0adb66' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_youtube_ready_transport_decision(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_youtube_ready_transport_decision(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_ai_qc_passes(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_ai_qc_passes(p_render_job_id uuid)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with j as (
  select result->'variants'->0->>'media_url' media_url, completed_at
  from public.momentcircuit_render_jobs
  where id=p_render_job_id
)
select coalesce((
  select q.status='PASS'
     and q.exact_final=true
     and q.visual_story_match=true
     and q.caption_visual_quality=true
     and q.professional_quality=true
     and coalesce((q.artifact_scan->>'pass')::boolean,false)=true
  from public.momentcircuit_ai_qc_reports q
  cross join j
  where q.render_job_id=p_render_job_id
    and nullif(j.media_url,'') is not null
    and q.exact_final_media_url=j.media_url
    and (j.completed_at is null or q.created_at>=j.completed_at)
  order by q.created_at desc,q.id desc
  limit 1
),false);
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_ai_qc_passes(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_ai_qc_passes(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'5c8d34af30ea6e27c24470ee590bea92fabf8aea0361b292148cfde956c409b8' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_ai_qc_passes(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_ai_qc_passes(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_burned_text_font_safe(text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_burned_text_font_safe(p text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select not exists (
  select 1
  from generate_series(1,char_length(coalesce(p,''))) g(i)
  where ascii(substr(p,g.i,1)) not in (10,13)
    and (ascii(substr(p,g.i,1)) < 32 or ascii(substr(p,g.i,1)) > 126)
)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_burned_text_font_safe(text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_burned_text_font_safe(text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'f9bc60a1ae51dc1ee87847357882ce66d4539172da241016e73848da6a19ba47' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_burned_text_font_safe(text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_burned_text_font_safe(text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_absolute_growth_gate(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_absolute_growth_gate(p_campaign_id text, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with latest as (
  select distinct on (po.publication_intent_id)
    po.publication_intent_id,
    po.observed_age_minutes,
    coalesce((po.metrics->>'views')::numeric,0) views,
    po.observed_at
  from public.momentcircuit_performance_observations po
  where po.campaign_id=p_campaign_id
    and po.platform=lower(p_platform)
    and po.observed_age_minutes between 120 and 1440
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), agg as (
  select
    count(*)::integer samples,
    percentile_cont(.5) within group(order by views) median_views,
    max(views) max_views,
    count(*) filter(where views>=500)::integer real_breakouts
  from latest
)
select jsonb_build_object(
  'campaign_id',p_campaign_id,
  'platform',lower(p_platform),
  'samples',samples,
  'median_views',round(coalesce(median_views,0)::numeric,2),
  'max_views',round(coalesce(max_views,0)::numeric,2),
  'real_breakouts',real_breakouts,
  'breakout_floor_views',500,
  'state',case
    when samples>=5 and coalesce(median_views,0)<100 and coalesce(max_views,0)<200
      then 'HARD_HOLD_ABSOLUTE_UNDERPERFORMANCE'
    when samples>=3 and coalesce(median_views,0)<100 and coalesce(max_views,0)<300
      then 'ROTATE_ONE_PROBE_ONLY'
    when samples>=3 and coalesce(median_views,0)<150 and coalesce(max_views,0)<500
      then 'WEAK_ABSOLUTE_SIGNAL'
    else 'ABSOLUTE_SIGNAL_ACCEPTABLE'
  end,
  'reason',case
    when samples>=5 and coalesce(median_views,0)<100 and coalesce(max_views,0)<200
      then 'Repeated mature posts remain below 100 median views and no post reached 200; stop allocating new capacity and rotate campaigns.'
    when samples>=3 and coalesce(median_views,0)<100 and coalesce(max_views,0)<300
      then 'Multiple mature posts remain below 100 median views with no 300-view result; allow at most one diagnostic probe while rotating.'
    when samples>=3 and coalesce(median_views,0)<150 and coalesce(max_views,0)<500
      then 'Absolute growth is still weak; do not classify as evergreen/burst solely from relative account performance.'
    else 'Absolute mature performance does not trigger a growth-floor restriction.'
  end
)
from agg
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_absolute_growth_gate(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_absolute_growth_gate(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'fdaa79d49676b3b226d51c9abb6fecdfc2c14cbc5c3b6a547aec54ef551d2edd' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_absolute_growth_gate(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_absolute_growth_gate(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_can_schedule(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_can_schedule(p_campaign_contract_id uuid, p_platform text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select coalesce((public.momentcircuit_campaign_mode_decision(p_campaign_contract_id,p_platform)->>'mode')
  in ('PROBE','BURST','ACCELERATE','EVERGREEN'),false)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_can_schedule(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_can_schedule(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'89dfa256cba54c5572329f03b68c19d179d79407c414afd98d8e055cf10d9a9a' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_can_schedule(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_can_schedule(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_learning_signal(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_learning_signal(p_campaign_id text, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with campaign_latest as (
  select distinct on (po.publication_intent_id)
    po.publication_intent_id,po.observed_age_minutes,
    coalesce((po.metrics->>'views')::numeric,0) views,po.metrics,po.observed_at
  from public.momentcircuit_performance_observations po
  where po.campaign_id=p_campaign_id and po.platform=lower(p_platform)
    and po.observed_age_minutes between 120 and 1440
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), platform_latest as (
  select distinct on (po.publication_intent_id)
    po.publication_intent_id,coalesce((po.metrics->>'views')::numeric,0) views,po.metrics,po.observed_at
  from public.momentcircuit_performance_observations po
  where po.platform=lower(p_platform) and po.observed_age_minutes between 120 and 1440
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), cagg as (
  select count(*)::int samples,
    count(*) filter(where views>0)::int nonzero,
    count(*) filter(where views=0 and not(metrics ? 'impressions') and not(metrics ? 'reach'))::int zero_unknown,
    count(*) filter(where views=0 and ((metrics ? 'impressions' and coalesce((metrics->>'impressions')::numeric,0)>0) or (metrics ? 'reach' and coalesce((metrics->>'reach')::numeric,0)>0)))::int zero_content,
    count(*) filter(where views=0 and ((metrics ? 'impressions' and coalesce((metrics->>'impressions')::numeric,0)=0) or (metrics ? 'reach' and coalesce((metrics->>'reach')::numeric,0)=0)))::int zero_distribution,
    percentile_cont(.5) within group(order by views) median_views,
    max(views) max_views,
    avg(case when views>0 then coalesce((metrics->>'shares')::numeric,0)/views else 0 end) avg_share_rate,
    avg(case when views>0 then (coalesce((metrics->>'likes')::numeric,0)+coalesce((metrics->>'comments')::numeric,0)+coalesce((metrics->>'shares')::numeric,0))/views else 0 end) avg_engagement_rate
  from campaign_latest
), pagg as (
  select count(*)::int samples, percentile_cont(.5) within group(order by views) median_views
  from platform_latest
), scored as (
  select cagg.*,pagg.samples platform_samples,coalesce(pagg.median_views,0) platform_median,
    case when cagg.samples>0
      then ln(1+coalesce(cagg.median_views,0))/nullif(ln(1+greatest(coalesce(pagg.median_views,0),1)),0)
      else 1 end raw_log_index,
    count(*) filter(where cl.views>=greatest(500,coalesce(pagg.median_views,0)*5))::int breakout_count
  from cagg cross join pagg left join campaign_latest cl on true
  group by cagg.samples,cagg.nonzero,cagg.zero_unknown,cagg.zero_content,cagg.zero_distribution,
    cagg.median_views,cagg.max_views,cagg.avg_share_rate,cagg.avg_engagement_rate,pagg.samples,pagg.median_views
), final as (
  select *,case when samples=0 then 1::numeric
    else (((samples::numeric)*(raw_log_index::numeric))+(2*1.0))/(samples+2.0) end shrunk_index
  from scored
)
select jsonb_build_object(
  'campaign_id',p_campaign_id,'platform',lower(p_platform),'age_window_minutes',jsonb_build_array(120,1440),
  'samples',samples,'nonzero_samples',nonzero,
  'zero_unknown_distribution',zero_unknown,'zero_content_confirmed',zero_content,'zero_distribution_confirmed',zero_distribution,
  'median_views',round(coalesce(median_views,0)::numeric,2),'max_views',round(coalesce(max_views,0)::numeric,2),
  'platform_samples',platform_samples,'platform_median_views',round(coalesce(platform_median,0)::numeric,2),
  'shrunk_view_index',round(coalesce(shrunk_index,1)::numeric,4),'breakout_count',breakout_count,
  'avg_share_rate',round(coalesce(avg_share_rate,0)::numeric,5),'avg_engagement_rate',round(coalesce(avg_engagement_rate,0)::numeric,5),
  'reach_signal_available',(zero_content+zero_distribution)>0,
  'metric_limitations',case when (zero_content+zero_distribution)=0
    then 'Current observations expose views/likes/comments/shares only; zero-view cause cannot be separated into no-distribution vs poor-content without reach/impressions.'
    else 'Reach/impressions available on at least one zero-view observation.' end,
  'decision',public.momentcircuit_learning_policy_decision(samples,zero_unknown,zero_content,zero_distribution,nonzero,breakout_count,shrunk_index)
) from final
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_learning_signal(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_learning_signal(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'91104a200319e7f4b5050a3fa462c2bbbf17a53e0803fdab46a517af70bbd042' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_learning_signal(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_learning_signal(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_view_forecast(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_view_forecast(p_campaign_id text, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with target as (
  select lower(coalesce(c.requirements->>'core_lane','')) core_lane
  from public.momentcircuit_campaign_contracts c
  where c.campaign_id=p_campaign_id
  order by c.observed_at desc,c.created_at desc limit 1
),
latest_obs as (
  select distinct on (po.publication_intent_id)
    po.publication_intent_id,po.campaign_id,lower(po.platform) platform,
    coalesce(nullif(po.metrics->>'views','')::numeric,0) views,po.observed_at
  from public.momentcircuit_performance_observations po
  where po.observed_age_minutes between 120 and 4320
    and lower(po.platform)=lower(p_platform)
  order by po.publication_intent_id,po.observed_at desc
),
enriched as (
  select o.*,coalesce((
    select lower(coalesce(c.requirements->>'core_lane',''))
    from public.momentcircuit_campaign_contracts c
    where c.campaign_id=o.campaign_id
    order by c.observed_at desc,c.created_at desc limit 1
  ),'') core_lane
  from latest_obs o
),
lane_count as (
  select count(*)::int n
  from enriched e,target t where t.core_lane<>'' and e.core_lane=t.core_lane
),
pool as (
  select e.views from enriched e,target t,lane_count lc
  where lc.n<5 or (t.core_lane<>'' and e.core_lane=t.core_lane)
),
agg as (
  select count(*)::int n,
    percentile_cont(.25) within group(order by views) p25,
    percentile_cont(.50) within group(order by views) p50,
    percentile_cont(.75) within group(order by views) p75,
    percentile_cont(.90) within group(order by views) p90,
    max(views) max_views
  from pool
),
learning as (
  select public.momentcircuit_campaign_learning_signal(
    p_campaign_id,lower(p_platform)) signal
),
calc as (
  select a.*,t.core_lane,lc.n lane_n,l.signal,
    greatest(.60::numeric,least(1.60::numeric,
      coalesce((l.signal->>'shrunk_view_index')::numeric,1))) multiplier
  from agg a cross join target t cross join lane_count lc cross join learning l
)
select jsonb_build_object(
  'campaign_id',p_campaign_id,'platform',lower(p_platform),
  'basis',case when lane_n>=5 and core_lane<>'' then 'PLATFORM_PLUS_CORE_LANE' else 'PLATFORM_FALLBACK' end,
  'core_lane',nullif(core_lane,''),'lane_samples_available',lane_n,
  'comparable_samples',n,
  'campaign_mature_samples',coalesce((signal->>'samples')::int,0),
  'empirical_multiplier',round(multiplier,4),
  'p25_views',round(coalesce(p25,0)::numeric*multiplier,2),
  'p50_views',round(coalesce(p50,0)::numeric*multiplier,2),
  'p75_views',round(coalesce(p75,0)::numeric*multiplier,2),
  'p90_views',round(coalesce(p90,0)::numeric*multiplier,2),
  'observed_max_views',round(coalesce(max_views,0)::numeric,2),
  'confidence',case
    when n>=20 and coalesce((signal->>'samples')::int,0)>=5 then 'HIGH'
    when n>=10 and coalesce((signal->>'samples')::int,0)>=2 then 'MEDIUM'
    when n>=5 then 'LOW' else 'VERY_LOW' end,
  'note','Category-specific quantiles require >=5 comparable posts. Sparse lanes fall back to platform distribution with bounded campaign shrinkage; exact moment quality is evaluated later.'
) from calc;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_view_forecast(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_view_forecast(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'f2ee0e99937696c31a0471b271795509f19daae58f5b4896425136415af9bc73' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_view_forecast(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_view_forecast(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_economic_value(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_economic_value(p_campaign_id text, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with market as (
  select s.*
  from public.momentcircuit_campaign_market_snapshots s
  where s.campaign_id=p_campaign_id
  order by s.observed_at desc limit 1
),
terms as (
  select
    case when coalesce(raw->>'uniform_cpm_rate_cents','') ~ '^[0-9]+([.][0-9]+)?$'
      then (raw->>'uniform_cpm_rate_cents')::numeric end cpm_cents,
    case when coalesce(raw->>'uniform_min_payout_cents','') ~ '^[0-9]+([.][0-9]+)?$'
      then (raw->>'uniform_min_payout_cents')::numeric end min_payout_cents,
    max_payout_cents::numeric max_payout_cents,
    observed_at,remaining_cents
  from market
),
forecast as (
  select public.momentcircuit_campaign_view_forecast(
    p_campaign_id,lower(p_platform)) f
),
modeled as (
  select t.*,f.f,
    public.momentcircuit_campaign_cash_model(
      t.cpm_cents,t.min_payout_cents,t.max_payout_cents,
      (f.f->>'p25_views')::numeric,(f.f->>'p50_views')::numeric,
      (f.f->>'p75_views')::numeric,(f.f->>'p90_views')::numeric,.80
    ) cash
  from terms t cross join forecast f
)
select cash||jsonb_build_object(
  'campaign_id',p_campaign_id,
  'platform',lower(p_platform),
  'forecast',f,
  'market_observed_at',observed_at,
  'remaining_budget_usd',round(coalesce(remaining_cents,0)::numeric/100,2),
  'confidence',f->>'confidence'
) from modeled;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_economic_value(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_economic_value(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'78bca601dff7326d355cbe5018b014eb7f750a514908b8e1767a1b755f729bed' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_economic_value(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_economic_value(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_intelligence_shortlist(integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_intelligence_shortlist(p_limit integer DEFAULT 12)
 RETURNS TABLE(market_candidate_id uuid, campaign_id text, campaign_name text, market_position integer, triage_state text, trend_state text, heat numeric, velocity numeric, saturation numeric, novelty numeric, audience_adjacent_fit numeric, runway_ratio numeric, market_freshness numeric, clip_inverse_saturation numeric, cpm_dollars numeric, intelligence_score numeric, current_signal_id uuid, current_signal_valid_until timestamp with time zone, selection_reason jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation
  from public.momentcircuit_pipeline_control
  where singleton=true
), base as (
  select
    mc.*,
    coalesce((mc.raw_market_evidence->>'budget_dollars')::numeric,0) budget_dollars,
    coalesce((mc.raw_market_evidence->>'spent_dollars')::numeric,0) spent_dollars,
    greatest(0,coalesce((mc.raw_market_evidence->>'clip_count')::numeric,0)) clip_count,
    greatest(0,coalesce((mc.raw_market_evidence->>'cpm_dollars')::numeric,0)) cpm_dollars,
    lower(coalesce(mc.raw_market_evidence->>'age_label','')) age_label
  from public.momentcircuit_market_candidates mc
  join ctl on ctl.generation=mc.generation
  where mc.valid_until>now()
    and mc.deep_read_required
    and mc.triage_state in ('PLAUSIBLE_CORE_LANE','UNKNOWN_NEEDS_BRIEF')
), enriched as (
  select
    b.*,
    ts.id signal_id,
    ts.heat,ts.velocity,ts.saturation,ts.novelty,ts.audience_adjacent_fit,
    ts.valid_until signal_valid_until,
    exists(
      select 1
      from public.momentcircuit_campaign_contracts cc
      where cc.generation=(select generation from ctl)
        and b.campaign_id is not null
        and cc.campaign_id=b.campaign_id
        and cc.valid_until>now()
    ) current_contract_exists,
    case
      when b.budget_dollars>0
        then greatest(0,least(1,(b.budget_dollars-b.spent_dollars)/b.budget_dollars))
      else 0.5
    end runway_ratio,
    case
      when b.age_label ~ '^[0-9]+d$' then greatest(0.15,1-(regexp_replace(b.age_label,'[^0-9]','','g')::numeric/30))
      when b.age_label ~ '^[0-9]+w$' then greatest(0.12,1-((regexp_replace(b.age_label,'[^0-9]','','g')::numeric*7)/75))
      when b.age_label ~ '^[0-9]+mo$' then greatest(0.08,1-(regexp_replace(b.age_label,'[^0-9]','','g')::numeric/8))
      else 0.5
    end market_freshness,
    greatest(0,least(1,1-(ln(1+b.clip_count)/ln(1001)))) clip_inverse
  from base b
  left join lateral (
    select s.*
    from public.momentcircuit_trend_signals s
    where s.generation=(select generation from ctl)
      and s.platform='cross_platform'
      and s.valid_until>now()
      and (
        (b.campaign_id is not null and s.campaign_id=b.campaign_id)
        or s.topic_key='market_candidate:'||b.id::text
      )
    order by s.observed_at desc
    limit 1
  ) ts on true
), scored as (
  select
    e.*,
    case
      when e.signal_id is null then null
      else round((
        0.14*coalesce(e.heat,0.5)
        +0.16*coalesce(e.velocity,0.5)
        +0.12*coalesce(e.novelty,0.5)
        +0.12*coalesce(e.audience_adjacent_fit,0.5)
        +0.08*(1-coalesce(e.saturation,0.5))
        +0.14*e.runway_ratio
        +0.08*e.market_freshness
        +0.06*e.clip_inverse
        +0.07*case when e.triage_state='PLAUSIBLE_CORE_LANE' then 1 else 0.55 end
        +0.03*least(1,e.cpm_dollars/3)
      )::numeric,4)
    end intelligence_score
  from enriched e
)
select
  id market_candidate_id,
  campaign_id,
  campaign_name,
  market_position,
  triage_state,
  case when signal_id is null then 'RESEARCH_REQUIRED' else 'CURRENT_EXTERNAL_SIGNAL' end trend_state,
  heat,velocity,saturation,novelty,audience_adjacent_fit,
  round(runway_ratio,4),
  round(market_freshness,4),
  round(clip_inverse::numeric,4),
  cpm_dollars,
  intelligence_score,
  signal_id,
  signal_valid_until,
  jsonb_build_object(
    'policy','campaign x demand x audience x freshness x saturation x runway; payout is 3% of pre-contract score',
    'trend_weight',0.62,
    'runway_weight',0.14,
    'market_freshness_weight',0.08,
    'clip_inverse_saturation_weight',0.06,
    'triage_fit_weight',0.07,
    'cpm_weight',0.03,
    'current_contract_exists',current_contract_exists,
    'research_required',signal_id is null
  ) selection_reason
from scored
where not current_contract_exists
  and (budget_dollars<=0 or (budget_dollars-spent_dollars)>=greatest(500::numeric,budget_dollars*0.12))
order by
  (signal_id is not null) desc,
  intelligence_score desc nulls last,
  market_position nulls last,
  campaign_name
limit greatest(1,least(coalesce(p_limit,12),30))
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_intelligence_shortlist(integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_intelligence_shortlist(integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'37a49cc2e765a3d0cd591418398a231a39f495be9e780759b4c410dde92e0629' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_intelligence_shortlist(integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_intelligence_shortlist(integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_market_trend_refresh_due(integer)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_market_trend_refresh_due(p_limit integer DEFAULT 12)
 RETURNS TABLE(market_candidate_id uuid, campaign_id text, campaign_name text, market_position integer, coarse_lane text, triage_state text, raw_market_evidence jsonb, topic_key text, due_reason text, current_signal_count integer, current_signal_valid_until timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation from public.momentcircuit_pipeline_control where singleton=true
), candidates as (
  select
    mc.id,
    mc.campaign_id,
    mc.campaign_name,
    mc.market_position,
    mc.coarse_lane,
    mc.triage_state,
    mc.raw_market_evidence,
    'market_candidate:'||mc.id::text topic_key
  from public.momentcircuit_market_candidates mc
  join ctl on ctl.generation=mc.generation
  where mc.valid_until>now()
    and mc.deep_read_required
    and mc.triage_state in ('PLAUSIBLE_CORE_LANE','UNKNOWN_NEEDS_BRIEF')
), signal as (
  select c.*,
    count(ts.id)::integer signal_count,
    max(ts.valid_until) newest_valid_until
  from candidates c
  left join public.momentcircuit_trend_signals ts
    on ts.generation=(select generation from ctl)
   and ts.platform='cross_platform'
   and ts.valid_until>now()
   and (
     (c.campaign_id is not null and ts.campaign_id=c.campaign_id)
     or ts.topic_key=c.topic_key
   )
  group by c.id,c.campaign_id,c.campaign_name,c.market_position,
           c.coarse_lane,c.triage_state,c.raw_market_evidence,c.topic_key
)
select
  id,campaign_id,campaign_name,market_position,coarse_lane,triage_state,
  raw_market_evidence,topic_key,
  case
    when signal_count=0 then 'NO_CURRENT_MARKET_TREND_SIGNAL'
    when newest_valid_until<=now()+interval '15 minutes' then 'MARKET_TREND_EXPIRING_SOON'
    else 'CURRENT'
  end,
  signal_count,
  newest_valid_until
from signal
where signal_count=0 or newest_valid_until<=now()+interval '15 minutes'
order by
  case when triage_state='PLAUSIBLE_CORE_LANE' then 0 else 1 end,
  market_position nulls last,
  coalesce((raw_market_evidence->>'clip_count')::integer,999999),
  campaign_name
limit greatest(1,least(coalesce(p_limit,12),20))
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_market_trend_refresh_due(integer)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_market_trend_refresh_due(integer)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'1c60039e92cdbd4224842cfc4ed5b00b97d047ba52594caf7e40329f6e7909d2' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_market_trend_refresh_due(integer)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_market_trend_refresh_due(integer)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_portfolio_health()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_portfolio_health()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation from public.momentcircuit_pipeline_control where singleton=true
), contracts as (
  select c.*,
    public.momentcircuit_source_adapter_contract_health(c.id) adapter_health
  from public.momentcircuit_campaign_contracts c
  join ctl on ctl.generation=c.generation
  where c.source_work_allowed
    and c.publish_allowed
    and c.valid_until>now()+interval '20 minutes'
    and public.momentcircuit_v4_brief_effective_until(c.id)>now()+interval '20 minutes'
), lanes as (
  select c.id,c.campaign_id,c.campaign_name,p.platform,c.adapter_health,
    public.momentcircuit_campaign_mode_decision(c.id,p.platform) mode_decision
  from contracts c
  cross join lateral jsonb_array_elements_text(coalesce(c.requirements->'platforms','[]'::jsonb)) p(platform)
  where p.platform in ('tiktok','youtube')
), eligible as (
  select *,
    coalesce((adapter_health->>'allow_current_source_use')::boolean,false) source_usable,
    coalesce(mode_decision->>'mode','HOLD') mode
  from lanes
), agg as (
  select platform,
    count(distinct campaign_id) filter(
      where source_usable and mode not in ('HOLD','EXHAUSTED','RETIRE')
    )::integer executable_clusters,
    coalesce(jsonb_agg(jsonb_build_object(
      'campaign_contract_id',id,'campaign_id',campaign_id,'campaign_name',campaign_name,
      'source_usable',source_usable,'mode',mode,'mode_decision',mode_decision,
      'adapter_state',adapter_health->>'adapter_state',
      'provider',adapter_health->>'provider'
    ) order by campaign_name) filter(
      where source_usable and mode not in ('HOLD','EXHAUSTED','RETIRE')
    ),'[]'::jsonb) executable,
    coalesce(jsonb_agg(jsonb_build_object(
      'campaign_contract_id',id,'campaign_id',campaign_id,'campaign_name',campaign_name,
      'source_usable',source_usable,'mode',mode,
      'reason',coalesce(mode_decision->>'reason',adapter_health->>'reason')
    ) order by campaign_name) filter(
      where not source_usable or mode in ('HOLD','EXHAUSTED','RETIRE')
    ),'[]'::jsonb) blocked
  from eligible
  group by platform
), shaped as (
  select p.platform,
    case when p.platform='tiktok' then 3 else 2 end target,
    coalesce(a.executable_clusters,0) executable_clusters,
    coalesce(a.executable,'[]'::jsonb) executable,
    coalesce(a.blocked,'[]'::jsonb) blocked
  from (values ('tiktok'::text),('youtube'::text)) p(platform)
  left join agg a on a.platform=p.platform
)
select jsonb_build_object(
  'policy','Maintain multiple independently executable campaign clusters so source convenience cannot dominate allocation.',
  'tiktok',(select jsonb_build_object(
    'target_clusters',target,'executable_clusters',executable_clusters,
    'deficit',greatest(0,target-executable_clusters),
    'healthy',executable_clusters>=target,'executable',executable,'blocked',blocked
  ) from shaped where platform='tiktok'),
  'youtube',(select jsonb_build_object(
    'target_clusters',target,'executable_clusters',executable_clusters,
    'deficit',greatest(0,target-executable_clusters),
    'healthy',executable_clusters>=target,'executable',executable,'blocked',blocked
  ) from shaped where platform='youtube'),
  'rotation_required',exists(
    select 1 from shaped where executable_clusters<target
  ),
  'current_cross_platform_trend_signals',(
    select count(*) from public.momentcircuit_trend_signals
    where generation=(select generation from ctl)
      and platform='cross_platform' and valid_until>now()
  ),
  'market_trend_due_count',(
    select count(*) from public.momentcircuit_market_trend_refresh_due(20)
  ),
  'observed_at',now()
)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_portfolio_health()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_portfolio_health()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'5e14f4889d35e00e1a63797c55581b8954734d5597347915353d36431f6856ff' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_portfolio_health()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_portfolio_health()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_rotation_integrity_health()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_rotation_integrity_health()
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation from public.momentcircuit_pipeline_control where singleton=true
), bad as (
  select ha.*
  from public.momentcircuit_horizon_actions ha
  where ha.generation=(select generation from ctl)
    and ha.action_type='DEEP_READ_CAMPAIGN_CANDIDATE'
    and ha.state='DONE'
    and (
      ha.campaign_contract_id is null
      or coalesce(ha.payload->>'outcome','') not in ('EXECUTABLE','BLOCKED','SKIP')
      or not exists (
        select 1
        from public.momentcircuit_campaign_contracts cc
        where cc.id=ha.campaign_contract_id
          and cc.generation=ha.generation
          and cc.valid_until>now()
      )
    )
)
select jsonb_build_object(
  'generation',(select generation from ctl),
  'invalid_done_count',(select count(*) from bad),
  'invalid_done_actions',coalesce((
    select jsonb_agg(jsonb_build_object(
      'action_id',id,
      'campaign_name',payload->>'campaign_name',
      'outcome',payload->>'outcome',
      'campaign_contract_id',campaign_contract_id,
      'updated_at',updated_at
    ) order by updated_at desc)
    from bad
  ),'[]'::jsonb),
  'observed_at',now()
)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_rotation_integrity_health()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_rotation_integrity_health()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d58efa6e1243b558485fe2fcbc0fadb995cc48f20e53815bdd230b4e671b18c2' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_rotation_integrity_health()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_rotation_integrity_health()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_campaign_trend_signal(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_campaign_trend_signal(p_campaign_contract_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation from public.momentcircuit_pipeline_control where singleton=true
), cc as (
  select c.* from public.momentcircuit_campaign_contracts c,ctl
  where c.id=p_campaign_contract_id and c.generation=ctl.generation
), sig as (
  select ts.* from public.momentcircuit_trend_signals ts
  join ctl on ctl.generation=ts.generation join cc on cc.campaign_id=ts.campaign_id
  where ts.valid_until>now() and ts.platform in (lower(p_platform),'cross_platform')
), a as (
  select count(*)::int samples,max(heat) heat,max(velocity) velocity,avg(saturation) saturation,
         max(novelty) novelty,max(audience_adjacent_fit) adjacency from sig
), scored as (
  select *,case when samples=0 then 0.50::numeric else
    (coalesce(velocity,.5)*.35+coalesce(heat,.5)*.20+coalesce(novelty,.5)*.15+
     coalesce(adjacency,.5)*.15+(1-coalesce(saturation,.5))*.15)::numeric end raw_score
  from a
)
select jsonb_build_object(
  'samples',samples,'platform',lower(p_platform),'campaign_contract_id',p_campaign_contract_id,
  'heat',round(coalesce(heat,.5)::numeric,4),'velocity',round(coalesce(velocity,.5)::numeric,4),
  'saturation',round(coalesce(saturation,.5)::numeric,4),'novelty',round(coalesce(novelty,.5)::numeric,4),
  'audience_adjacent_fit',round(coalesce(adjacency,.5)::numeric,4),'trend_index',round(raw_score::numeric,4),
  'adjustment',case when samples=0 then 0::numeric else round(least(.08,greatest(-.04,(raw_score-.5)*.16))::numeric,4) end,
  'state',case when samples=0 then 'NO_CURRENT_SIGNAL_NEUTRAL' else 'CURRENT_SIGNAL' end
) from scored
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_campaign_trend_signal(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_campaign_trend_signal(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'db941fa3791a9437a8f51fa423f4b2e11cc881e8c42a3c7c45daa4ecd0adabb1' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_campaign_trend_signal(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_campaign_trend_signal(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_creative_failure_count(text, text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_creative_failure_count(p_campaign_id text, p_story_family text, p_platform text)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with reports as (
  select
    aq.render_job_id,
    aq.status,
    upper(coalesce(aq.failure_scope,'')) as failure_scope,
    coalesce(wo.payload->'render_segment','{}'::jsonb) as expected_seg,
    coalesce(rj.payload->'variants'->0->'segments'->0,'{}'::jsonb) as actual_seg,
    coalesce((rj.payload->>'quality_circuit_canary')::boolean,false) as quality_canary
  from public.momentcircuit_ai_qc_reports aq
  join public.momentcircuit_creative_work_orders wo on wo.id=aq.work_order_id
  join public.momentcircuit_candidate_moments cm on cm.id=wo.candidate_moment_id
  join public.momentcircuit_campaign_contracts cc on cc.id=wo.campaign_contract_id
  join public.momentcircuit_render_jobs rj on rj.id=aq.render_job_id
  where cc.campaign_id=p_campaign_id
    and cm.story_family=p_story_family
    and wo.platform=p_platform
),
failures as (
  select * from reports
  where status ilike 'FAIL%' and not quality_canary
),
classified as (
  select *,
    (
      coalesce(expected_seg->>'caption_mode','')='PHRASE_CUES_ONLY'
      and (
        jsonb_array_length(coalesce(expected_seg->'caption_cues','[]'::jsonb))>0
        or lower(coalesce(expected_seg->>'require_word_captions','false'))='true'
      )
      and (
        coalesce(actual_seg->>'caption_mode','')<>'PHRASE_CUES_ONLY'
        or jsonb_array_length(coalesce(actual_seg->'caption_cues','[]'::jsonb))=0
      )
    )
    or (
      nullif(trim(coalesce(expected_seg->>'hook_text','')),'') is not null
      and nullif(trim(coalesce(actual_seg->>'hook_text','')),'') is null
    ) as overlay_contract_mismatch,
    exists(
      select 1 from reports q2
      where q2.render_job_id=failures.render_job_id
        and q2.status ilike 'FAIL%'
        and q2.failure_scope in ('INFRASTRUCTURE','GENERATION_SYSTEMIC')
    ) as systemic_same_final
  from failures
)
select count(distinct render_job_id)::integer
from classified
where failure_scope='CREATIVE_LOCAL'
  and not overlay_contract_mismatch
  and not systemic_same_final
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_creative_failure_count(text, text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_creative_failure_count(text, text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'eb4aec2173dabe84dbe631370f5efc517ead245947872f53cd95646de504c1ef' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_creative_failure_count(text, text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_creative_failure_count(text, text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_early_campaign_signal(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_early_campaign_signal(p_campaign_id text, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with campaign_latest as (
  select distinct on (po.publication_intent_id) po.publication_intent_id,
    coalesce((po.metrics->>'views')::numeric,0) views
  from public.momentcircuit_performance_observations po
  where po.campaign_id=p_campaign_id and po.platform=lower(p_platform) and po.observed_age_minutes between 15 and 119
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), platform_latest as (
  select distinct on (po.publication_intent_id) po.publication_intent_id,
    coalesce((po.metrics->>'views')::numeric,0) views
  from public.momentcircuit_performance_observations po
  where po.platform=lower(p_platform) and po.observed_age_minutes between 15 and 119
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), a as (
  select (select count(*)::int from campaign_latest) samples,
    (select count(*)::int from campaign_latest where views>0) nonzero_samples,
    (select percentile_cont(.5) within group(order by views) from campaign_latest) campaign_median,
    (select count(*)::int from platform_latest) platform_samples,
    (select percentile_cont(.5) within group(order by views) from platform_latest) platform_median
)
select jsonb_build_object(
  'campaign_id',p_campaign_id,'platform',lower(p_platform),'age_window_minutes',jsonb_build_array(15,119),
  'samples',samples,'nonzero_samples',nonzero_samples,
  'campaign_median_views',round(coalesce(campaign_median,0)::numeric,2),
  'platform_samples',platform_samples,'platform_median_views',round(coalesce(platform_median,0)::numeric,2),
  'adjustment',case when platform_samples<3 or samples<1 or nonzero_samples=0 then 0::numeric
    when coalesce(campaign_median,0)>=greatest(10,coalesce(platform_median,0)*2) then .04::numeric
    when coalesce(campaign_median,0)>=greatest(5,coalesce(platform_median,0)*1.5) then .02::numeric else 0::numeric end,
  'policy','EARLY_POSITIVE_ONLY_UNKNOWN_ZERO_NEUTRAL'
) from a
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_early_campaign_signal(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_early_campaign_signal(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'8301c51daaa23ac8fb196462186b43990f11c7f624545df2028ae9d7b4896a2a' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_early_campaign_signal(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_early_campaign_signal(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_editorial_hit_score(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_editorial_hit_score(p jsonb)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
with v as (
  select
    least(1,greatest(0,coalesce((p->>'intrinsic')::numeric,(p->>'intrinsic_moment_strength')::numeric,0))) intrinsic,
    least(1,greatest(0,coalesce((p->>'first_second')::numeric,(p->>'first_second_stop_power')::numeric,0))) first_second,
    least(1,greatest(0,coalesce((p->>'trend_fit')::numeric,(p->>'current_topic_source_demand')::numeric,(p->>'trend_velocity')::numeric,0.55))) trend_fit,
    least(1,greatest(0,coalesce((p->>'audience_fit')::numeric,(p->>'follower_coherence')::numeric,0.50))) audience_fit,
    least(1,greatest(0,coalesce((p->>'payoff')::numeric,(p->>'payoff_strength')::numeric,(p->>'semantic_payoff')::numeric,0))) payoff,
    least(1,greatest(0,coalesce((p->>'social_reason')::numeric,(p->>'social_share_comment_reason')::numeric,0.50))) social_reason,
    least(1,greatest(0,coalesce((p->>'novelty')::numeric,(p->>'spectacle_novelty')::numeric,(p->>'creative_whitespace')::numeric,0.50))) novelty,
    least(1,greatest(0,coalesce((p->>'visual_legibility')::numeric,0.50))) visual_legibility
)
select round(least(1,greatest(0,
  intrinsic*.25+first_second*.20+trend_fit*.15+audience_fit*.15+
  payoff*.10+social_reason*.05+novelty*.05+visual_legibility*.05
))::numeric,4) from v
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_editorial_hit_score(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_editorial_hit_score(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d59eedd665aede6430af5a059eb613d5f73612121992901f43f00c0100214a52' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_editorial_hit_score(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_editorial_hit_score(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_editorial_thesis_signal(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_editorial_thesis_signal(p_platform text, p_thesis text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with platform_latest as (
  select distinct on (po.publication_intent_id) po.publication_intent_id,
    coalesce((po.metrics->>'views')::numeric,0) views,po.treatment
  from public.momentcircuit_performance_observations po
  where po.platform=lower(p_platform) and po.observed_age_minutes between 120 and 1440
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), thesis_rows as (
  select * from platform_latest pl
  where lower(coalesce(pl.treatment->>'editorial_thesis',''))=lower(trim(coalesce(p_thesis,'')))
    and trim(coalesce(p_thesis,''))<>''
), a as (
  select (select count(*)::int from thesis_rows) samples,
    (select percentile_cont(.5) within group(order by views) from thesis_rows) thesis_median,
    (select count(*)::int from platform_latest) platform_samples,
    (select percentile_cont(.5) within group(order by views) from platform_latest) platform_median
), s as (
  select *,case when samples=0 then 1::numeric else
    (ln(1+coalesce(thesis_median,0))/nullif(ln(1+greatest(coalesce(platform_median,0),1)),0))::numeric end raw_index
  from a
), f as (
  select *,case when samples=0 then 1::numeric else ((samples::numeric*raw_index)+(3*1.0))/(samples+3.0) end shrunk_index from s
)
select jsonb_build_object(
  'thesis',trim(coalesce(p_thesis,'')),'platform',lower(p_platform),'samples',samples,'platform_samples',platform_samples,
  'thesis_median_views',round(coalesce(thesis_median,0)::numeric,2),
  'platform_median_views',round(coalesce(platform_median,0)::numeric,2),
  'shrunk_view_index',round(shrunk_index::numeric,4),
  'adjustment',case when samples<2 or platform_samples<4 then 0::numeric
    else round(least(.05,greatest(-.05,(shrunk_index-1)*.08))::numeric,4) end
) from f
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_editorial_thesis_signal(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_editorial_thesis_signal(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'6216c65a3cf464d3e350bc9b3bd857714599da9ffaa9cfb1ef396393b0530371' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_editorial_thesis_signal(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_editorial_thesis_signal(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_editorial_trait_signal(text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_editorial_trait_signal(p_platform text, p_trait text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with platform_latest as (
  select distinct on (po.publication_intent_id) po.publication_intent_id,
    coalesce((po.metrics->>'views')::numeric,0) views,po.treatment
  from public.momentcircuit_performance_observations po
  where po.platform=lower(p_platform) and po.observed_age_minutes between 120 and 1440
  order by po.publication_intent_id,po.observed_age_minutes desc,po.observed_at desc
), trait_rows as (
  select * from platform_latest pl where jsonb_typeof(pl.treatment->'audience_traits')='array'
    and exists(select 1 from jsonb_array_elements_text(pl.treatment->'audience_traits') t(v) where lower(t.v)=lower(p_trait))
), a as (
  select (select count(*)::int from trait_rows) samples,
    (select percentile_cont(.5) within group(order by views) from trait_rows) trait_median,
    (select count(*)::int from platform_latest) platform_samples,
    (select percentile_cont(.5) within group(order by views) from platform_latest) platform_median
), s as (
  select *,case when samples=0 then 1::numeric else
    (ln(1+coalesce(trait_median,0))/nullif(ln(1+greatest(coalesce(platform_median,0),1)),0))::numeric end raw_index
  from a
), f as (
  select *,case when samples=0 then 1::numeric else ((samples::numeric*raw_index)+(3*1.0))/(samples+3.0) end shrunk_index from s
)
select jsonb_build_object(
  'trait',lower(p_trait),'platform',lower(p_platform),'samples',samples,'platform_samples',platform_samples,
  'trait_median_views',round(coalesce(trait_median,0)::numeric,2),
  'platform_median_views',round(coalesce(platform_median,0)::numeric,2),
  'shrunk_view_index',round(shrunk_index::numeric,4),
  'adjustment',case when samples<2 or platform_samples<4 then 0::numeric
    else round(least(.05,greatest(-.05,(shrunk_index-1)*.08))::numeric,4) end
) from f
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_editorial_trait_signal(text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_editorial_trait_signal(text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'f922fc16c14e40a4a427ae80561500b9edd45c3715f3fb3337199a719127e881' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_editorial_trait_signal(text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_editorial_trait_signal(text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_forensic_frame_pass(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_forensic_frame_pass(p_render_job_id uuid, p_platform text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with j as (
  select result->'variants'->0->>'media_url' media_url, completed_at
  from public.momentcircuit_render_jobs
  where id=p_render_job_id
)
select coalesce((
  select r.artifact_free is true
     and r.sampled_frame_count>=8
     and r.artifact_classes_checked @> '["timestamps","ASS_SSA_markup","serialized_cue_rows","JSON_timing_keys","subtitle_overflow","unexpected_overlay_text"]'::jsonb
  from public.momentcircuit_forensic_frame_reviews r
  cross join j
  where r.render_job_id=p_render_job_id
    and r.platform=p_platform
    and nullif(j.media_url,'') is not null
    and r.evidence->>'exact_final_media_url'=j.media_url
    and (j.completed_at is null or r.reviewed_at>=j.completed_at)
  order by r.reviewed_at desc,r.artifact_free asc nulls first,r.id desc
  limit 1
),false);
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_forensic_frame_pass(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_forensic_frame_pass(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'afba4b13059af45c74a161ba2bc35441e1d02168e3a8cc5ac96161d6f724ac91' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_forensic_frame_pass(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_forensic_frame_pass(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_ideal_moment_score(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_ideal_moment_score(p jsonb)
 RETURNS numeric
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
with v as (
  select
    coalesce((p->>'intrinsic')::numeric,(p->>'intrinsic_moment_strength')::numeric,0) intrinsic,
    coalesce((p->>'first_second')::numeric,(p->>'first_second_stop_power')::numeric,0) first_second,
    coalesce((p->>'payoff')::numeric,(p->>'payoff_strength')::numeric,(p->>'semantic_payoff')::numeric,0) payoff,
    coalesce((p->>'cold_clarity')::numeric,(p->>'cold_viewer_clarity')::numeric,0) cold_clarity,
    coalesce(
      (p->>'recognizability_or_premise')::numeric,
      (coalesce((p->>'intrinsic')::numeric,(p->>'intrinsic_moment_strength')::numeric,0)
       +coalesce((p->>'cold_clarity')::numeric,(p->>'cold_viewer_clarity')::numeric,0))/2
    ) recognizability,
    coalesce((p->>'social_reason')::numeric,(p->>'social_share_comment_reason')::numeric,0) social_reason,
    coalesce((p->>'visual_legibility')::numeric,0) visual_legibility,
    coalesce((p->>'freshness')::numeric,(p->>'freshness_urgency')::numeric,0.85) freshness,
    coalesce((p->>'follower_coherence')::numeric,0) follower_coherence
)
select round((
  intrinsic*.17+
  first_second*.15+
  payoff*.15+
  cold_clarity*.12+
  recognizability*.10+
  social_reason*.10+
  visual_legibility*.08+
  freshness*.07+
  follower_coherence*.06
)::numeric,4)
from v
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_ideal_moment_score(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_ideal_moment_score(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'0409ae9a555170778cfeba802680c33e85edaf77f6db2ddaa335fcf4c325eea9' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_ideal_moment_score(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_ideal_moment_score(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_moment_bank_health(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_moment_bank_health(p_campaign_contract_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with g as (
  select generation from public.momentcircuit_pipeline_control where singleton=true
), x as (
  select
    count(*) filter(where cm.status in ('verified','selected') and upper(coalesce(cm.semantic_state,'')) like 'VERIFIED%') verified_candidates,
    count(*) filter(where m.selection_state='SELECTED' and cm.status in ('verified','selected') and upper(coalesce(cm.semantic_state,'')) like 'VERIFIED%') selected_count,
    count(distinct m.story_fingerprint) filter(where m.selection_state='SELECTED') distinct_selected_stories,
    count(*) filter(where m.selection_state='SELECTED')-
      count(distinct m.story_fingerprint) filter(where m.selection_state='SELECTED') duplicate_selected_stories,
    round(avg(m.ideal_score) filter(where m.selection_state='SELECTED'),3) selected_avg
  from public.momentcircuit_moment_bank_reviews m
  join public.momentcircuit_candidate_moments cm on cm.id=m.candidate_moment_id
  join g on g.generation=m.generation
  where m.campaign_contract_id=p_campaign_contract_id and m.platform=p_platform
)
select jsonb_build_object(
  'verified_candidate_count',verified_candidates,
  'selected_count',selected_count,
  'distinct_selected_story_families',distinct_selected_stories,
  'duplicate_selected_story_families',duplicate_selected_stories,
  'selected_avg_score',selected_avg,
  'probe',jsonb_build_object('verified_target_min',6,'selected_target_min',3,'story_target_min',3,
    'ready',verified_candidates>=6 and selected_count>=3 and distinct_selected_stories>=3 and duplicate_selected_stories=0),
  'burst',jsonb_build_object('verified_target_min',12,'selected_target_min',8,'story_target_min',6,
    'ready',verified_candidates>=12 and selected_count>=8 and distinct_selected_stories>=6 and duplicate_selected_stories=0),
  'preferred',jsonb_build_object('verified_candidates','12-20','strong_selected','8-12','candidate_discovery','20-50_when_source_depth_supports_it')
) from x
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_moment_bank_health(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_moment_bank_health(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'6e4c78a3721b3d45e49f2f27552a5bb81839a8a03cf73dc7b58fc1ffbab226b5' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_moment_bank_health(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_moment_bank_health(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_moment_hard_gate(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_moment_hard_gate(p jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
with v as (
  select
    coalesce((p->>'intrinsic')::numeric,(p->>'intrinsic_moment_strength')::numeric,0) intrinsic,
    coalesce((p->>'cold_clarity')::numeric,(p->>'cold_viewer_clarity')::numeric,0) cold_clarity,
    coalesce((p->>'first_second')::numeric,(p->>'first_second_stop_power')::numeric,0) first_second,
    coalesce((p->>'payoff')::numeric,(p->>'payoff_strength')::numeric,(p->>'semantic_payoff')::numeric,0) payoff,
    coalesce((p->>'follower_coherence')::numeric,0) follower_coherence,
    coalesce((p->>'evidence')::numeric,(p->>'evidence_confidence')::numeric,0) evidence,
    coalesce((p->>'visual_legibility')::numeric,0) visual_legibility
)
select jsonb_build_object(
 'pass',
 intrinsic>=.78 and cold_clarity>=.80 and first_second>=.76 and payoff>=.80
 and follower_coherence>=.82 and evidence>=.95 and visual_legibility>=.82,
 'score',public.momentcircuit_ideal_moment_score(p),
 'normalized_inputs',jsonb_build_object(
   'intrinsic',intrinsic,'cold_clarity',cold_clarity,'first_second',first_second,'payoff',payoff,
   'follower_coherence',follower_coherence,'evidence',evidence,'visual_legibility',visual_legibility
 ),
 'failures',(
   select coalesce(jsonb_agg(x),'[]'::jsonb)
   from (values
     (case when intrinsic<.78 then 'INTRINSIC' end),
     (case when cold_clarity<.80 then 'COLD_CLARITY' end),
     (case when first_second<.76 then 'FIRST_SECOND' end),
     (case when payoff<.80 then 'PAYOFF' end),
     (case when follower_coherence<.82 then 'FOLLOWER_COHERENCE' end),
     (case when evidence<.95 then 'EVIDENCE' end),
     (case when visual_legibility<.82 then 'VISUAL_LEGIBILITY' end)
   ) t(x) where x is not null
 )
)
from v
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_moment_hard_gate(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_moment_hard_gate(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'8514870b3f65b778fa320267d2ec677daaf592fc7edd6e9ab275a5cd1e6df569' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_moment_hard_gate(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_moment_hard_gate(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_overlay_text_is_clean(text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_overlay_text_is_clean(p text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select case
  when coalesce(p,'')='' then true
  when not public.momentcircuit_burned_text_font_safe(p) then false
  when p ~* '(Dialogue:|Style:|Script Info|\[Script Info\]|Format:|-->\s|,Cap,,|\\N|\{\\an[0-9]+\}|\{\\pos\(|\{\\move\(|"start"\s*:|"end"\s*:|start\s*=|end\s*=)' then false
  when p ~* '(^|[^0-9])[0-9]{1,2}:[0-9]{2}:[0-9]{2}[\.,][0-9]{1,3}([^0-9]|$)' then false
  when p ~* '(^|[^0-9])[0-9]{1,2}:[0-9]{2}[\.,][0-9]{1,3}([^0-9]|$)' then false
  when p ~* '(^|\s)[0-9]+\.[0-9]{2,3}\s*[-–—>]\s*[0-9]+\.[0-9]{2,3}($|\s)' then false
  else true
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_overlay_text_is_clean(text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_overlay_text_is_clean(text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'8c15f8532f02d76a77b1ab6afd4810636693c930a0f1f764e9442303ae46a4c6' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_overlay_text_is_clean(text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_overlay_text_is_clean(text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_platform_supply_health()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_platform_supply_health()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
with targets(platform,daily_min,daily_max,cluster_min,cluster_preferred,ready_min,horizon_hours,horizon_posts) as (
  values
    ('tiktok'::text,24,30,3,4,4,3,6),
    ('instagram'::text,10,15,2,3,4,3,3),
    ('youtube'::text,10,15,2,3,3,3,3)
), capabilities as (
  select t.platform,
         max(pc.transport_state) filter(where pc.sponsorship_class='ordinary') ordinary_transport_state,
         max(pc.provider) filter(where pc.sponsorship_class='ordinary') ordinary_provider,
         max(pc.transport_state) filter(where pc.sponsorship_class='sponsored') sponsored_transport_state,
         max(pc.provider) filter(where pc.sponsorship_class='sponsored') sponsored_provider,
         max(pc.owner_action) filter(where pc.sponsorship_class='sponsored') sponsored_owner_action
  from targets t
  left join public.momentcircuit_platform_capabilities pc on pc.platform=t.platform
  group by t.platform
), valid_contracts as (
  select cc.id,cc.campaign_id,cc.campaign_name,cc.requirements
  from public.momentcircuit_campaign_contracts cc
  where cc.generation=(select generation from public.momentcircuit_pipeline_control where singleton=true)
    and cc.publish_allowed=true
    and cc.source_work_allowed=true
    and cc.requirements<>'{}'::jsonb
    and cc.valid_until>now()
    and cc.decision not in ('SKIP_MAIN','SKIP_MAIN_OFF_PILLAR','SATELLITE_ONLY','BUDGET_EXHAUSTED')
    and coalesce((public.momentcircuit_campaign_budget_health(cc.campaign_id,now()+interval '3 hours')->>'allow')::boolean,false)
), cluster_counts as (
  select t.platform,
         count(distinct vc.campaign_id) filter(
           where exists(
             select 1 from jsonb_array_elements_text(coalesce(vc.requirements->'platforms','[]'::jsonb)) p(v)
             where lower(p.v)=t.platform
           )
         ) authorized_clusters
  from targets t left join valid_contracts vc on true
  group by t.platform
), ready_counts as (
  select t.platform,
         count(ri.id) filter(
           where ri.status='ready'
             and coalesce((public.momentcircuit_ready_schedulability(ri.id,now()+interval '3 hours')->>'allow')::boolean,false)
         ) qualified_ready_count
  from targets t
  left join public.momentcircuit_ready_inventory ri on ri.platform=t.platform
  group by t.platform
), provider_future as (
  select t.platform,
         count(pi.id) filter(
           where pi.status='armed'
             and pi.scheduled_at>now()
             and pi.scheduled_at<=now()+make_interval(hours=>t.horizon_hours)
             and pr.id is not null
             and public.momentcircuit_readback_is_armed(to_jsonb(pr),pi.scheduled_at,now())
         ) provider_confirmed_future_posts
  from targets t
  left join public.momentcircuit_publication_intents pi on pi.platform=t.platform
  left join lateral (
    select rb.*
    from public.momentcircuit_provider_readbacks rb
    where rb.provider=pi.provider and rb.provider_uuid=pi.provider_uuid and rb.platform=pi.platform
    order by rb.observed_at desc limit 1
  ) pr on true
  group by t.platform
), rows as (
  select t.*,c.ordinary_transport_state,c.ordinary_provider,c.sponsored_transport_state,
         c.sponsored_provider,c.sponsored_owner_action,
         coalesce(cc.authorized_clusters,0)::int authorized_clusters,
         coalesce(rc.qualified_ready_count,0)::int ready_count,
         coalesce(pf.provider_confirmed_future_posts,0)::int future_provider_posts,
         greatest(0,t.cluster_min-coalesce(cc.authorized_clusters,0))::int cluster_deficit,
         greatest(0,t.ready_min-coalesce(rc.qualified_ready_count,0))::int ready_deficit,
         greatest(0,t.horizon_posts-coalesce(pf.provider_confirmed_future_posts,0))::int horizon_deficit
  from targets t
  left join capabilities c using(platform)
  left join cluster_counts cc using(platform)
  left join ready_counts rc using(platform)
  left join provider_future pf using(platform)
)
select jsonb_build_object(
  'observed_at',now(),
  'platforms',(
    select jsonb_agg(jsonb_build_object(
      'platform',platform,
      'daily_target',jsonb_build_array(daily_min,daily_max),
      'ordinary_transport_state',ordinary_transport_state,
      'ordinary_provider',ordinary_provider,
      'sponsored_transport_state',sponsored_transport_state,
      'sponsored_provider',sponsored_provider,
      'sponsored_owner_action',sponsored_owner_action,
      'authorized_clusters',authorized_clusters,
      'cluster_target_min',cluster_min,
      'cluster_target_preferred',cluster_preferred,
      'cluster_deficit',cluster_deficit,
      'ready_count',ready_count,
      'ready_target_min',ready_min,
      'ready_deficit',ready_deficit,
      'future_provider_posts',future_provider_posts,
      'horizon_posts_target',horizon_posts,
      'horizon_deficit',horizon_deficit,
      'provider_truth_required',true,
      'state',case
        when ordinary_transport_state is distinct from 'READY' then 'TRANSPORT_BLOCKED'
        when cluster_deficit>0 then 'DISCOVERY_DEFICIT'
        when ready_deficit>0 then 'PRODUCTION_DEFICIT'
        when horizon_deficit>0 then 'SCHEDULING_DEFICIT'
        else 'HEALTHY'
      end
    ) order by (cluster_deficit*10+ready_deficit*2+horizon_deficit) desc,platform)
    from rows
  ),
  'scan_priority',(
    select coalesce(jsonb_agg(platform order by (cluster_deficit*10+ready_deficit*2+horizon_deficit) desc,platform),'[]'::jsonb)
    from rows where cluster_deficit>0 or ready_deficit>0 or horizon_deficit>0
  ),
  'all_publishable_platforms_healthy',(
    select coalesce(bool_and(
      ordinary_transport_state='READY'
      and cluster_deficit=0 and ready_deficit=0 and horizon_deficit=0
    ),false) from rows
  ),
  'rules','Supply health counts only current budget-viable clusters, schedulable READY artifacts, and fresh provider-confirmed future posts.'
);
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_platform_supply_health()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_platform_supply_health()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'e3552b80adc93447d2d727aefa715bf9782d03fc645352d66ea168c5309c95cb' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_platform_supply_health()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_platform_supply_health()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_quality_lane_open(text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_quality_lane_open(p_platform text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select exists(
    select 1 from public.momentcircuit_quality_circuit_breakers b
    where b.platform=p_platform and b.state='OPEN'
      and b.failure_scope in ('INFRASTRUCTURE','GENERATION_SYSTEMIC')
  )
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_quality_lane_open(text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_quality_lane_open(text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'2c9bb58708d5206df1aa76aa46aab1759f252003e2e7f6ca42e289f316685309' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_quality_lane_open(text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_quality_lane_open(text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_render_requires_overlay(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_render_requires_overlay(p_payload jsonb)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select
  coalesce(nullif(trim(p_payload->'variants'->0->'segments'->0->>'hook_text'),''),'') <> ''
  or coalesce(nullif(trim(p_payload->'variants'->0->'segments'->0->>'required_text'),''),'') <> ''
  or coalesce(nullif(trim(p_payload->'variants'->0->'segments'->0->>'disclosure'),''),'') <> ''
  or jsonb_array_length(coalesce(p_payload->'variants'->0->'segments'->0->'caption_words','[]'::jsonb)) > 0
  or jsonb_array_length(coalesce(p_payload->'variants'->0->'segments'->0->'caption_cues','[]'::jsonb)) > 0
  or coalesce((p_payload->'variants'->0->'segments'->0->>'require_word_captions')::boolean,false)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_render_requires_overlay(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_render_requires_overlay(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'d8cef92a93d8f4eba8eed7f8bd1f535a887effd90380c01b92a725de5bbcadb3' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_render_requires_overlay(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_render_requires_overlay(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_render_safe_caption_cues(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_render_safe_caption_cues(p_cues jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
with rows as (
  select
    ord,
    (x->>'start')::numeric as start_s,
    (x->>'end')::numeric as end_s,
    x->>'text' as txt,
    lead((x->>'start')::numeric) over(order by ord) as next_start
  from jsonb_array_elements(coalesce(p_cues,'[]'::jsonb)) with ordinality a(x,ord)
),
fixed as (
  select
    ord,
    start_s,
    case
      when next_start is not null and next_start <= end_s + 0.10
        then greatest(start_s + 0.08, least(end_s, next_start - 0.04))
      else end_s
    end as end_s,
    txt
  from rows
)
select coalesce(
  jsonb_agg(
    jsonb_build_object('start',round(start_s,3),'end',round(end_s,3),'text',txt)
    order by ord
  ),
  '[]'::jsonb
)
from fixed
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_render_safe_caption_cues(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_render_safe_caption_cues(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'352fe6c2313ac8a797a330803ba26d3a8b3d32ee661c124f138d45ba5041fabe' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_render_safe_caption_cues(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_render_safe_caption_cues(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_render_segment_for_dispatch(jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_render_segment_for_dispatch(p_segment jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select case
  when jsonb_typeof(coalesce(p_segment->'caption_cues','[]'::jsonb))='array'
       and jsonb_array_length(coalesce(p_segment->'caption_cues','[]'::jsonb))>0
  then jsonb_set(
    coalesce(p_segment,'{}'::jsonb),
    '{caption_cues}',
    public.momentcircuit_render_safe_caption_cues(
      coalesce(p_segment->'caption_cues','[]'::jsonb)
    ),
    true
  )
  else coalesce(p_segment,'{}'::jsonb)
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_render_segment_for_dispatch(jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_render_segment_for_dispatch(jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4c1884b83adc5d13c611b5071ef80d732c96c4e9d4b0b1374cf848a24544d5c0' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_render_segment_for_dispatch(jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_render_segment_for_dispatch(jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_render_segment_for_source(jsonb, jsonb)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_render_segment_for_source(p_segment jsonb, p_source_metadata jsonb)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
with base as (
  select public.momentcircuit_render_segment_for_dispatch(coalesce(p_segment,'{}'::jsonb)) as seg
),
policy as (
  select
    seg,
    coalesce((p_source_metadata->>'official_pre_subtitled')::boolean,false) as pre_subtitled
  from base
),
caption_safe as (
  select case
    when pre_subtitled then
      jsonb_set(
        jsonb_set(
          seg,
          '{captions_required}',
          'false'::jsonb,
          true
        ),
        '{caption_cues}',
        '[]'::jsonb,
        true
      )
    else seg
  end as seg,
  pre_subtitled
  from policy
)
select case
  when pre_subtitled then
    jsonb_set(
      seg,
      '{presentation_mode}',
      to_jsonb(
        case
          when seg ? 'headline' then 'HEADLINE_CARD_OPENING'::text
          else 'NATIVE_SOURCE_ONLY'::text
        end
      ),
      true
    )
  else seg
end
from caption_safe
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_render_segment_for_source(jsonb, jsonb)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_render_segment_for_source(jsonb, jsonb)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'68660299692100ab3d636626b2184d7e7b82222d3f2803ea97ab48248cb2963d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_render_segment_for_source(jsonb, jsonb)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_render_segment_for_source(jsonb, jsonb)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_render_worker_endpoint()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_render_worker_endpoint()
 RETURNS text
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with d as (
  select payload
  from public.momentcircuit_runtime_receipts
  where key='renderer_deploy_latest'
    and coalesce(payload->>'state','')='READY'
  limit 1
), t as (
  select payload
  from public.momentcircuit_runtime_receipts
  where key='renderer_transport_latest'
    and coalesce(payload->>'state','')='READY'
  limit 1
)
select case
  when d.payload is null or t.payload is null then null
  when nullif(t.payload->>'deployment_id','') is distinct from nullif(d.payload->>'deployment_id','') then null
  when nullif(t.payload->>'expected_sha','') is distinct from nullif(d.payload->>'live_sha','') then null
  when coalesce((t.payload->>'vercel_resolution_verified')::boolean,false) is not true then null
  when coalesce((t.payload->>'release_readback_verified')::boolean,false) is not true then null
  when nullif(trim(t.payload->>'transport_url'),'') is null then null
  else regexp_replace(trim(t.payload->>'transport_url'),'/+$','')
end
from d cross join t
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_render_worker_endpoint()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_render_worker_endpoint()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'cb5aa8e9148fde6e311e38d8e8066a2caf32c379bf84c5ee0ea9f8a28b49e87a' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_render_worker_endpoint()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_render_worker_endpoint()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_renderer_base_url()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_renderer_base_url()
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select 'https://halyard-isaac-mineos-projects.vercel.app'::text
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_renderer_base_url()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_renderer_base_url()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'0133192d450a0f0baea38723ef68cfaa58c7bce68431b0b255c4d9c3f1a4499d' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_renderer_base_url()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_renderer_base_url()');

  IF pg_catalog.to_regprocedure('public.momentcircuit_sanitize_burned_text(text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_sanitize_burned_text(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
select nullif(
  trim(
    regexp_replace(
      regexp_replace(coalesce(p,''),'[^ -~]','','g'),
      '[[:space:]]+',' ','g'
    )
  ),
  ''
)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_sanitize_burned_text(text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_sanitize_burned_text(text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'3af9fec1cb6f373e42fa3ceec60162e3a9ccaca30bd9f54317594bfc68a061e1' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_sanitize_burned_text(text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_sanitize_burned_text(text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_source_hit_density(uuid, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_source_hit_density(p_campaign_contract_id uuid, p_platform text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation from public.momentcircuit_pipeline_control where singleton=true
), rows as (
  select cm.story_family,
    coalesce((public.momentcircuit_moment_hard_gate(cm.scores)->>'pass')::boolean,false)
      and coalesce((cm.semantic_evidence->>'source_visual_story_match')::boolean,false) pass
  from public.momentcircuit_candidate_moments cm join ctl on ctl.generation=cm.generation
  where cm.campaign_contract_id=p_campaign_contract_id
    and cm.status in ('verified','selected') and upper(coalesce(cm.semantic_state,'')) like 'VERIFIED%'
), a as (
  select count(distinct story_family)::int verified_distinct,
         count(distinct story_family) filter(where pass)::int passing_distinct from rows
)
select jsonb_build_object(
  'campaign_contract_id',p_campaign_contract_id,'platform',lower(p_platform),
  'verified_distinct',verified_distinct,'passing_distinct',passing_distinct,
  'hit_density',case when verified_distinct=0 then null else round(passing_distinct::numeric/verified_distinct,4) end,
  'depth_class',case when verified_distinct<3 then 'INSUFFICIENT_EVIDENCE' when passing_distinct>=5 then 'DEEP'
                     when passing_distinct>=3 then 'HEALTHY' when passing_distinct>=1 then 'THIN' else 'EMPTY' end,
  'adjustment',case when verified_distinct<3 then 0::numeric when passing_distinct>=5 then .04::numeric
                    when passing_distinct>=3 then .025::numeric when passing_distinct=0 then -.03::numeric else 0::numeric end
) from a
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_source_hit_density(uuid, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_source_hit_density(uuid, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'2c68bd4d8e61355563f9311e3f4811399d5fbc9b46cdd0ae3ba824979f9364f9' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_source_hit_density(uuid, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_source_hit_density(uuid, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_story_platform_consumed(uuid, text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_story_platform_consumed(p_campaign_contract_id uuid, p_story_family text, p_platform text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select exists(
  select 1
  from public.momentcircuit_campaign_contracts cc
  join public.momentcircuit_publication_intents pi
    on pi.campaign_id=cc.campaign_id
  where cc.id=p_campaign_contract_id
    and pi.platform=lower(p_platform)
    and pi.story_family=p_story_family
    and pi.status in (
      'armed','published_pending_url','published',
      'submission_queued','submitted'
    )
)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_story_platform_consumed(uuid, text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_story_platform_consumed(uuid, text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'ec2f153dfaeb4c0a476469c61bcacd3e077c3015b5463b814af2f77c5fa5ee27' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_story_platform_consumed(uuid, text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_story_platform_consumed(uuid, text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_trend_refresh_due(text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_trend_refresh_due(p_platform text DEFAULT NULL::text)
 RETURNS TABLE(campaign_contract_id uuid, campaign_id text, campaign_name text, platform text, due_reason text, signal_count integer, newest_observed_at timestamp with time zone, newest_valid_until timestamp with time zone, live_priority_score numeric, source_hit_density jsonb)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with ctl as (
  select generation
  from public.momentcircuit_pipeline_control
  where singleton=true
), contracts as (
  select
    cc.id campaign_contract_id,
    cc.campaign_id,
    cc.campaign_name,
    p.platform
  from public.momentcircuit_campaign_contracts cc
  join ctl on ctl.generation=cc.generation
  cross join lateral jsonb_array_elements_text(
    case when jsonb_typeof(cc.requirements->'platforms')='array'
      then cc.requirements->'platforms'
      else '[]'::jsonb
    end
  ) p(platform)
  where cc.publish_allowed=true
    and cc.source_work_allowed=true
    and cc.valid_until>now()
    and lower(p.platform) in ('tiktok','youtube','instagram')
    and (p_platform is null or lower(p.platform)=lower(p_platform))
), eligible as (
  select c.*,
    public.momentcircuit_live_campaign_priority(c.campaign_contract_id,c.platform) priority
  from contracts c
), signal as (
  select
    e.campaign_contract_id,
    e.campaign_id,
    e.campaign_name,
    e.platform,
    e.priority,
    count(ts.id)::int signal_count,
    max(ts.observed_at) newest_observed_at,
    max(ts.valid_until) newest_valid_until
  from eligible e
  left join public.momentcircuit_trend_signals ts
    on ts.generation=(select generation from ctl)
   and ts.campaign_id=e.campaign_id
   and ts.platform in (e.platform,'cross_platform')
   and ts.valid_until>now()
  where coalesce((e.priority->>'allow')::boolean,false)
  group by e.campaign_contract_id,e.campaign_id,e.campaign_name,e.platform,e.priority
)
select
  s.campaign_contract_id,
  s.campaign_id,
  s.campaign_name,
  s.platform,
  case
    when s.signal_count=0 then 'NO_CURRENT_SIGNAL'
    when s.newest_valid_until<=now()+interval '10 minutes' then 'SIGNAL_EXPIRING_SOON'
    else 'CURRENT'
  end due_reason,
  s.signal_count,
  s.newest_observed_at,
  s.newest_valid_until,
  coalesce((s.priority->>'live_priority_score')::numeric,0) live_priority_score,
  public.momentcircuit_source_hit_density(s.campaign_contract_id,s.platform) source_hit_density
from signal s
where s.signal_count=0
   or s.newest_valid_until<=now()+interval '10 minutes'
order by
  case when s.signal_count=0 then 0 else 1 end,
  coalesce((s.priority->>'live_priority_score')::numeric,0) desc,
  s.platform,
  s.campaign_name
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_trend_refresh_due(text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_trend_refresh_due(text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'3644764e49111d2fd220f945d230a0f68009068aaaeec683450f34c67f43224b' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_trend_refresh_due(text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_trend_refresh_due(text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_true_creative_repair_count(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_true_creative_repair_count(p_work_order_id uuid)
 RETURNS integer
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select count(distinct q.render_job_id)::integer
from public.momentcircuit_ai_repair_queue rq
join public.momentcircuit_ai_qc_reports q on q.id=rq.failed_qc_report_id
where rq.work_order_id=p_work_order_id
  and upper(coalesce(rq.failure_scope,''))='CREATIVE_LOCAL'
  and not coalesce((
    select (rj.payload->>'quality_circuit_canary')::boolean
    from public.momentcircuit_render_jobs rj where rj.id=q.render_job_id
  ),false)
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_true_creative_repair_count(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_true_creative_repair_count(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'c336c1f62dc55511ae28de0230910360eb142257bfe1b09e94330cc338aaf275' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_true_creative_repair_count(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_true_creative_repair_count(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_duplicate_editorial_plan(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_duplicate_editorial_plan(p_work_id uuid)
 RETURNS uuid
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select p.work_id
  from public.momentcircuit_v4_work w
  join public.momentcircuit_v4_segment_assets a on a.work_id=w.id
  join public.momentcircuit_v4_edit_plans p
    on p.platform=w.platform and p.segment_sha256=a.source_sha256
       and p.revision=1 and p.work_id<>w.id
  where w.id=p_work_id and w.work_kind='clip'
  order by p.created_at,p.id limit 1;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_duplicate_editorial_plan(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_duplicate_editorial_plan(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'4a8120280dffe90f3466c310a454bdfa267dbce284c4602974c0a9dab9516066' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_duplicate_editorial_plan(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_duplicate_editorial_plan(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_quality_circuit_open(text, text, text)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_quality_circuit_open(p_platform text, p_lane text, p_release text)
 RETURNS boolean
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select exists(select 1 from public.momentcircuit_v4_quality_circuits
    where platform=p_platform and lane=p_lane
      and worker_release=p_release and status='OPEN');
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_quality_circuit_open(text, text, text)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_quality_circuit_open(text, text, text)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'501dd0639d32f53c88b8335a1d7037a4857081ae7043957ca0c750d23d5ea902' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_quality_circuit_open(text, text, text)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_quality_circuit_open(text, text, text)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_v4_render_duration_headroom(numeric, numeric, numeric)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_v4_render_duration_headroom(p_plan_duration numeric, p_segment_duration numeric, p_min_duration numeric)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO ''
AS $function$
  select p_plan_duration is not null and p_segment_duration is not null
    and p_min_duration is not null
    and p_plan_duration >= p_min_duration + 0.100
    and p_segment_duration >= p_min_duration + 0.100;
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_v4_render_duration_headroom(numeric, numeric, numeric)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_v4_render_duration_headroom(numeric, numeric, numeric)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'af1a20dc6e75d4f6c405e45751a09c3f0768fd1048e72b012d228a5a12b12164' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_v4_render_duration_headroom(numeric, numeric, numeric)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_v4_render_duration_headroom(numeric, numeric, numeric)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_work_order_campaign_spec_gate(uuid, uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_work_order_campaign_spec_gate(p_work_order_id uuid, p_render_job_id uuid DEFAULT NULL::uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
with x as (
  select
    wo.id work_order_id,
    wo.platform,
    coalesce(nullif(cc.requirements->>'min_video_seconds','')::numeric,0) min_video_seconds,
    coalesce(
      nullif(rj.result->'variants'->0->>'duration_seconds','')::numeric,
      nullif(wo.payload->'render_segment'->>'duration','')::numeric,
      nullif(wo.payload->'edit_plan'->>'duration','')::numeric
    ) actual_video_seconds
  from public.momentcircuit_creative_work_orders wo
  join public.momentcircuit_campaign_contracts cc on cc.id=wo.campaign_contract_id
  left join public.momentcircuit_render_jobs rj
    on rj.id=coalesce(
      p_render_job_id,
      (
        select rj2.id
        from public.momentcircuit_render_jobs rj2
        where rj2.work_order_id=wo.id
        order by rj2.created_at desc
        limit 1
      )
    )
  where wo.id=p_work_order_id
)
select case
  when not exists(select 1 from x)
    then jsonb_build_object('pass',false,'reasons',jsonb_build_array('WORK_ORDER_MISSING'))
  else (
    select jsonb_build_object(
      'pass',
        case
          when min_video_seconds<=0 then true
          when actual_video_seconds is null then false
          else actual_video_seconds+0.02>=min_video_seconds
        end,
      'reasons',
        case
          when min_video_seconds<=0 then '[]'::jsonb
          when actual_video_seconds is null then jsonb_build_array('VIDEO_DURATION_EVIDENCE_MISSING')
          when actual_video_seconds+0.02<min_video_seconds then jsonb_build_array('VIDEO_BELOW_CAMPAIGN_MIN_SECONDS')
          else '[]'::jsonb
        end,
      'work_order_id',work_order_id,
      'render_job_id',p_render_job_id,
      'platform',platform,
      'min_video_seconds',min_video_seconds,
      'actual_video_seconds',actual_video_seconds,
      'observed_at',now()
    )
    from x
  )
end
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_work_order_campaign_spec_gate(uuid, uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_work_order_campaign_spec_gate(uuid, uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'fa90eb5ac87a41e8e319f06dd300c412a537d6678521132f6c899db0bdc62d37' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_work_order_campaign_spec_gate(uuid, uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_work_order_campaign_spec_gate(uuid, uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_work_order_publish_quality(uuid)') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_work_order_publish_quality(p_work_order_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
with wo as (
 select id,status from public.momentcircuit_creative_work_orders where id=p_work_order_id
), v as (
 select status,evidence,critique,reviewed_at from public.momentcircuit_validation_results
 where work_order_id=p_work_order_id order by reviewed_at desc limit 1
), q as (
 select status,metrics,treatment,reasons,created_at from public.momentcircuit_creative_quality_audits
 where work_order_id=p_work_order_id and stage='POST_RENDER' order by created_at desc limit 1
)
select jsonb_build_object(
 'work_order_id',p_work_order_id,
 'work_order_status',(select status from wo),
 'critic_status',(select status from v),
 'critic_mode',(select coalesce(evidence->>'critic_mode',critique->>'critic_mode','EXACT_FINAL') from v),
 'quality_status',(select status from q),
 'forensic_frame_review_pass',coalesce((select (metrics->>'forensic_frame_review_pass')::boolean from q),false),
 'raw_caption_artifact_free',coalesce((select (metrics->>'raw_caption_artifact_free')::boolean from q),false),
 'timestamp_artifact_free',coalesce((select (metrics->>'timestamp_artifact_free')::boolean from q),false),
 'text_bounds_pass',coalesce((select (metrics->>'text_bounds_pass')::boolean from q),false),
 'publish_quality_pass',
   coalesce((select status in ('PASS_FIRST_RENDER','PASS_AFTER_REPAIR') from v),false)
   and coalesce((select status='PASS' from q),false)
   and coalesce((select coalesce(evidence->>'critic_mode',critique->>'critic_mode','EXACT_FINAL') not in ('DETERMINISTIC_TRANSFORM_FALLBACK','SOURCE_ONLY_FALLBACK') from v),false)
   and coalesce((select (metrics->>'forensic_frame_review_pass')::boolean from q),false)
   and coalesce((select (metrics->>'raw_caption_artifact_free')::boolean from q),false)
   and coalesce((select (metrics->>'timestamp_artifact_free')::boolean from q),false)
   and coalesce((select (metrics->>'text_bounds_pass')::boolean from q),false)
 )
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_work_order_publish_quality(uuid)');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_work_order_publish_quality(uuid)');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'311dbaee051db8b85f7b54c71199881bd4a08df904164508558cb164207f7158' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_work_order_publish_quality(uuid)';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_work_order_publish_quality(uuid)');

  IF pg_catalog.to_regprocedure('public.momentcircuit_youtube_disclosure_capability_proven()') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE OR REPLACE FUNCTION public.momentcircuit_youtube_disclosure_capability_proven()
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
select exists(
  select 1
  from public.momentcircuit_publication_intents pi
  join lateral (
    select rb.*
    from public.momentcircuit_provider_readbacks rb
    where rb.provider_uuid=pi.provider_uuid
      and rb.platform='youtube'
    order by rb.observed_at desc
    limit 1
  ) rb on true
  join public.momentcircuit_provider_identities ident
    on ident.provider='youtube'
   and ident.account_key='momentcircuit0'
   and ident.status='CONNECTED'
   and ident.external_id=coalesce(pi.provider_payload->>'youtube_channel_id',rb.raw#>>'{youtube_readback,channel_id}')
  where pi.platform='youtube'
    and nullif(pi.provider_payload->>'youtube_video_id','') is not null
    and coalesce((pi.provider_payload->>'youtube_paid_promotion_verified')::boolean,false)
    and coalesce((pi.provider_payload->>'youtube_disclosure_verified_before_publication')::boolean,false)
    and coalesce((pi.provider_payload->>'youtube_publish_at_verified')::boolean,false)
    and nullif(pi.provider_payload->>'youtube_prepublication_identity_marker','') is not null
    and coalesce((rb.raw#>>'{youtube_readback,has_paid_product_placement}')::boolean,false)
    and rb.raw#>>'{youtube_readback,channel_id}' = ident.external_id
    and nullif(rb.raw#>>'{youtube_readback,video_id}','') is not null
);
$function$;
$halyard_recovered_ddl$;
    new_functions := pg_catalog.array_append(new_functions, 'public.momentcircuit_youtube_disclosure_capability_proven()');
  ELSE
    SELECT pg_catalog.pg_get_functiondef(p.oid),p.prosrc INTO existing_definition,existing_body
      FROM pg_catalog.pg_proc p WHERE p.oid=pg_catalog.to_regprocedure('public.momentcircuit_youtube_disclosure_capability_proven()');
    IF pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(existing_definition,'UTF8')),'hex')<>'2579a47d3dfcb65d831acf8970d37c0d2579bc6e4aa0a765f5ea60d2c2690ed1' THEN

      RAISE EXCEPTION 'Unrecognized recovered MC function; preserved for review: public.momentcircuit_youtube_disclosure_capability_proven()';

    END IF;
  END IF;
  target_functions := pg_catalog.array_append(target_functions, 'public.momentcircuit_youtube_disclosure_capability_proven()');

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_qc_reports" ADD CONSTRAINT "momentcircuit_ai_qc_reports_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_qc_reports_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_repair_queue" ADD CONSTRAINT "momentcircuit_ai_repair_queue_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_repair_queue_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and conname='momentcircuit_campaign_contracts_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_contracts" ADD CONSTRAINT "momentcircuit_campaign_contracts_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and conname='momentcircuit_campaign_contracts_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_contracts_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_exclusions') and conname='momentcircuit_campaign_exclusions_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_exclusions" ADD CONSTRAINT "momentcircuit_campaign_exclusions_pkey" PRIMARY KEY (campaign_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_exclusions') and conname='momentcircuit_campaign_exclusions_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (campaign_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_exclusions_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_market_snapshots') and conname='momentcircuit_campaign_market_snapshots_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_market_snapshots" ADD CONSTRAINT "momentcircuit_campaign_market_snapshots_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_market_snapshots') and conname='momentcircuit_campaign_market_snapshots_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_market_snapshots_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankings_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_rankings" ADD CONSTRAINT "momentcircuit_campaign_rankings_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankings_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_rankings_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_candidate_moments" ADD CONSTRAINT "momentcircuit_candidate_moments_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_candidate_moments_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and conname='momentcircuit_caption_packages_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_caption_packages" ADD CONSTRAINT "momentcircuit_caption_packages_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and conname='momentcircuit_caption_packages_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_caption_packages_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_quality_audits" ADD CONSTRAINT "momentcircuit_creative_quality_audits_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_quality_audits_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_work_orders" ADD CONSTRAINT "momentcircuit_creative_work_orders_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_work_orders_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame_reviews_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_forensic_frame_reviews" ADD CONSTRAINT "momentcircuit_forensic_frame_reviews_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame_reviews_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_forensic_frame_reviews_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_horizon_actions" ADD CONSTRAINT "momentcircuit_horizon_actions_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_horizon_actions_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates') and conname='momentcircuit_market_candidates_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_market_candidates" ADD CONSTRAINT "momentcircuit_market_candidates_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates') and conname='momentcircuit_market_candidates_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_market_candidates_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_moment_bank_reviews" ADD CONSTRAINT "momentcircuit_moment_bank_reviews_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_moment_bank_reviews_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_money_guard_state') and conname='momentcircuit_money_guard_state_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_money_guard_state" ADD CONSTRAINT "momentcircuit_money_guard_state_pkey" PRIMARY KEY (singleton);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_money_guard_state') and conname='momentcircuit_money_guard_state_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (singleton)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_money_guard_state_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_observations_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_performance_observations" ADD CONSTRAINT "momentcircuit_performance_observations_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_observations_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_performance_observations_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_pipeline_control') and conname='momentcircuit_pipeline_control_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_pipeline_control" ADD CONSTRAINT "momentcircuit_pipeline_control_pkey" PRIMARY KEY (singleton);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_pipeline_control') and conname='momentcircuit_pipeline_control_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (singleton)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_pipeline_control_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_platform_capabilities') and conname='momentcircuit_platform_capabilities_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_platform_capabilities" ADD CONSTRAINT "momentcircuit_platform_capabilities_pkey" PRIMARY KEY (platform, sponsorship_class);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_platform_capabilities') and conname='momentcircuit_platform_capabilities_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (platform, sponsorship_class)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_platform_capabilities_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_prepare_dispatches') and conname='momentcircuit_prepare_dispatches_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_prepare_dispatches" ADD CONSTRAINT "momentcircuit_prepare_dispatches_pkey" PRIMARY KEY (work_order_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_prepare_dispatches') and conname='momentcircuit_prepare_dispatches_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (work_order_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_prepare_dispatches_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_identities') and conname='momentcircuit_provider_identities_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_provider_identities" ADD CONSTRAINT "momentcircuit_provider_identities_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_identities') and conname='momentcircuit_provider_identities_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_provider_identities_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_readbacks') and conname='momentcircuit_provider_readbacks_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_provider_readbacks" ADD CONSTRAINT "momentcircuit_provider_readbacks_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_readbacks') and conname='momentcircuit_provider_readbacks_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_provider_readbacks_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_intents_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_publication_intents" ADD CONSTRAINT "momentcircuit_publication_intents_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_intents_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_publication_intents_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_quality_circuit_breakers') and conname='momentcircuit_quality_circuit_breakers_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_quality_circuit_breakers" ADD CONSTRAINT "momentcircuit_quality_circuit_breakers_pkey" PRIMARY KEY (platform, failure_scope);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_quality_circuit_breakers') and conname='momentcircuit_quality_circuit_breakers_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (platform, failure_scope)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_quality_circuit_breakers_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ready_inventory" ADD CONSTRAINT "momentcircuit_ready_inventory_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ready_inventory_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" ADD CONSTRAINT "momentcircuit_render_jobs_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_render_jobs_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_runtime_receipts') and conname='momentcircuit_runtime_receipts_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_runtime_receipts" ADD CONSTRAINT "momentcircuit_runtime_receipts_pkey" PRIMARY KEY (key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_runtime_receipts') and conname='momentcircuit_runtime_receipts_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_runtime_receipts_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_manifests') and conname='momentcircuit_source_manifests_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_source_manifests" ADD CONSTRAINT "momentcircuit_source_manifests_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_manifests') and conname='momentcircuit_source_manifests_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_source_manifests_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') and conname='momentcircuit_source_provider_adapters_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_source_provider_adapters" ADD CONSTRAINT "momentcircuit_source_provider_adapters_pkey" PRIMARY KEY (provider_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') and conname='momentcircuit_source_provider_adapters_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (provider_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_source_provider_adapters_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_submission_jobs" ADD CONSTRAINT "momentcircuit_submission_jobs_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_submission_jobs_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_pkey" PRIMARY KEY (campaign_contract_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (campaign_contract_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ADD CONSTRAINT "momentcircuit_v4_current_contract_pkey" PRIMARY KEY (work_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (work_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_current_contract_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ADD CONSTRAINT "momentcircuit_v4_events_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_events_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "momentcircuit_v4_jobs_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_jobs_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ADD CONSTRAINT "momentcircuit_v4_qc_verdicts_pkey" PRIMARY KEY (seq);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (seq)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_qc_verdicts_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_pkey" PRIMARY KEY (work_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (work_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_pkey" PRIMARY KEY (source_work_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (source_work_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_pkey" PRIMARY KEY (source_work_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (source_work_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='momentcircuit_v4_source_requests_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_requests" ADD CONSTRAINT "momentcircuit_v4_source_requests_pkey" PRIMARY KEY (source_work_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='momentcircuit_v4_source_requests_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (source_work_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_requests_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_pkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_validation_results" ADD CONSTRAINT "momentcircuit_validation_results_pkey" PRIMARY KEY (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_pkey' and pg_catalog.pg_get_constraintdef(oid,true)='PRIMARY KEY (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_validation_results_pkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst__generation_campaign_contract__key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst__generation_campaign_contract__key" UNIQUE (generation, campaign_contract_id, platform);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst__generation_campaign_contract__key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (generation, campaign_contract_id, platform)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst__generation_campaign_contract__key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankin_generation_campaign_contract__key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_rankings" ADD CONSTRAINT "momentcircuit_campaign_rankin_generation_campaign_contract__key" UNIQUE (generation, campaign_contract_id, ranking_stage, platform, story_family);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankin_generation_campaign_contract__key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (generation, campaign_contract_id, ranking_stage, platform, story_family)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_rankin_generation_campaign_contract__key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_momen_source_manifest_id_story_fami_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_candidate_moments" ADD CONSTRAINT "momentcircuit_candidate_momen_source_manifest_id_story_fami_key" UNIQUE (source_manifest_id, story_family, start_seconds, end_seconds);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_momen_source_manifest_id_story_fami_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (source_manifest_id, story_family, start_seconds, end_seconds)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_candidate_momen_source_manifest_id_story_fami_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and conname='momentcircuit_caption_package_generation_candidate_moment_i_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_caption_packages" ADD CONSTRAINT "momentcircuit_caption_package_generation_candidate_moment_i_key" UNIQUE (generation, candidate_moment_id, platform);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and conname='momentcircuit_caption_package_generation_candidate_moment_i_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (generation, candidate_moment_id, platform)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_caption_package_generation_candidate_moment_i_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_o_candidate_moment_id_platform__key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_work_orders" ADD CONSTRAINT "momentcircuit_creative_work_o_candidate_moment_id_platform__key" UNIQUE (candidate_moment_id, platform, version);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_o_candidate_moment_id_platform__key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (candidate_moment_id, platform, version)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_work_o_candidate_moment_id_platform__key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame__generation_render_job_id_plat_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_forensic_frame_reviews" ADD CONSTRAINT "momentcircuit_forensic_frame__generation_render_job_id_plat_key" UNIQUE (generation, render_job_id, platform);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame__generation_render_job_id_plat_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (generation, render_job_id, platform)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_forensic_frame__generation_render_job_id_plat_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_action_key_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_horizon_actions" ADD CONSTRAINT "momentcircuit_horizon_actions_action_key_key" UNIQUE (action_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_action_key_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (action_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_horizon_actions_action_key_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates') and conname='momentcircuit_market_candidates_generation_campaign_name_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_market_candidates" ADD CONSTRAINT "momentcircuit_market_candidates_generation_campaign_name_key" UNIQUE (generation, campaign_name);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates') and conname='momentcircuit_market_candidates_generation_campaign_name_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (generation, campaign_name)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_market_candidates_generation_campaign_name_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_rev_generation_candidate_moment_i_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_moment_bank_reviews" ADD CONSTRAINT "momentcircuit_moment_bank_rev_generation_candidate_moment_i_key" UNIQUE (generation, candidate_moment_id, platform);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_rev_generation_candidate_moment_i_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (generation, candidate_moment_id, platform)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_moment_bank_rev_generation_candidate_moment_i_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_obs_publication_intent_id_observe_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_performance_observations" ADD CONSTRAINT "momentcircuit_performance_obs_publication_intent_id_observe_key" UNIQUE (publication_intent_id, observed_age_minutes);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_obs_publication_intent_id_observe_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (publication_intent_id, observed_age_minutes)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_performance_obs_publication_intent_id_observe_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_identities') and conname='momentcircuit_provider_identities_provider_account_key_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_provider_identities" ADD CONSTRAINT "momentcircuit_provider_identities_provider_account_key_key" UNIQUE (provider, account_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_identities') and conname='momentcircuit_provider_identities_provider_account_key_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (provider, account_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_provider_identities_provider_account_key_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_readbacks') and conname='momentcircuit_provider_readba_provider_provider_uuid_platfo_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_provider_readbacks" ADD CONSTRAINT "momentcircuit_provider_readba_provider_provider_uuid_platfo_key" UNIQUE (provider, provider_uuid, platform);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_provider_readbacks') and conname='momentcircuit_provider_readba_provider_provider_uuid_platfo_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (provider, provider_uuid, platform)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_provider_readba_provider_provider_uuid_platfo_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_int_provider_provider_uuid_platfo_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_publication_intents" ADD CONSTRAINT "momentcircuit_publication_int_provider_provider_uuid_platfo_key" UNIQUE (provider, provider_uuid, platform);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_int_provider_provider_uuid_platfo_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (provider, provider_uuid, platform)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_publication_int_provider_provider_uuid_platfo_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_github_delivery_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" ADD CONSTRAINT "momentcircuit_render_jobs_github_delivery_id_key" UNIQUE (github_delivery_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_github_delivery_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (github_delivery_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_render_jobs_github_delivery_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_github_issue_number_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" ADD CONSTRAINT "momentcircuit_render_jobs_github_issue_number_key" UNIQUE (github_issue_number);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_github_issue_number_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (github_issue_number)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_render_jobs_github_issue_number_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_manifests') and conname='momentcircuit_source_manifest_campaign_contract_id_source_k_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_source_manifests" ADD CONSTRAINT "momentcircuit_source_manifest_campaign_contract_id_source_k_key" UNIQUE (campaign_contract_id, source_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_manifests') and conname='momentcircuit_source_manifest_campaign_contract_id_source_k_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (campaign_contract_id, source_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_source_manifest_campaign_contract_id_source_k_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_campaign_id_platform_public_u_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_submission_jobs" ADD CONSTRAINT "momentcircuit_submission_jobs_campaign_id_platform_public_u_key" UNIQUE (campaign_id, platform, public_url);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_campaign_id_platform_public_u_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (campaign_id, platform, public_url)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_submission_jobs_campaign_id_platform_public_u_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_work_id_media_sha256_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_work_id_media_sha256_key" UNIQUE (work_id, media_sha256);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_work_id_media_sha256_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (work_id, media_sha256)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_work_id_media_sha256_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_registered_by_job_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_registered_by_job_id_key" UNIQUE (registered_by_job_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_registered_by_job_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (registered_by_job_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_registered_by_job_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_work_id_revision_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_work_id_revision_key" UNIQUE (work_id, revision);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_work_id_revision_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (work_id, revision)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_work_id_revision_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_job_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ADD CONSTRAINT "momentcircuit_v4_events_job_id_key" UNIQUE (job_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_job_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (job_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_events_job_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_work_id_state_version_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ADD CONSTRAINT "momentcircuit_v4_events_work_id_state_version_key" UNIQUE (work_id, state_version);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_work_id_state_version_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (work_id, state_version)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_events_work_id_state_version_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_job_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_qc_job_id_key" UNIQUE (qc_job_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_job_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (qc_job_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_qc_job_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_verdict_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_qc_verdict_id_key" UNIQUE (qc_verdict_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_verdict_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (qc_verdict_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_qc_verdict_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_idempotency_key_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "momentcircuit_v4_jobs_idempotency_key_key" UNIQUE (idempotency_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_idempotency_key_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (idempotency_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_jobs_idempotency_key_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_callback_key_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ADD CONSTRAINT "momentcircuit_v4_qc_verdicts_callback_key_key" UNIQUE (callback_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_callback_key_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (callback_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_qc_verdicts_callback_key_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ADD CONSTRAINT "momentcircuit_v4_qc_verdicts_id_key" UNIQUE (id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_qc_verdicts_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circu_platform_lane_worker_release_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circu_platform_lane_worker_release_key" UNIQUE (platform, lane, worker_release);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circu_platform_lane_worker_release_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (platform, lane, worker_release)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circu_platform_lane_worker_release_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_qc_verdict_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_qc_verdict_id_key" UNIQUE (qc_verdict_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_qc_verdict_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (qc_verdict_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_qc_verdict_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_ready_job_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_ready_job_id_key" UNIQUE (ready_job_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_ready_job_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (ready_job_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_ready_job_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='mc_v4_render_request_work_plan') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "mc_v4_render_request_work_plan" UNIQUE (work_id, plan_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='mc_v4_render_request_work_plan' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (work_id, plan_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_render_request_work_plan';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_prepared_by_job_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_prepared_by_job_id_key" UNIQUE (prepared_by_job_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_prepared_by_job_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (prepared_by_job_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_prepared_by_job_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_artifact_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_artifact_id_key" UNIQUE (artifact_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_artifact_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (artifact_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_artifact_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_rendered_by_job_id_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_rendered_by_job_id_key" UNIQUE (rendered_by_job_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_rendered_by_job_id_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (rendered_by_job_id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_rendered_by_job_id_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_storage_path_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_storage_path_key" UNIQUE (storage_path);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_storage_path_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (storage_path)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_storage_path_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_storage_bucket_storage_path_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_storage_bucket_storage_path_key" UNIQUE (storage_bucket, storage_path);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_storage_bucket_storage_path_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (storage_bucket, storage_path)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_storage_bucket_storage_path_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='mc_v4_source_request_authorization_identity') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_requests" ADD CONSTRAINT "mc_v4_source_request_authorization_identity" UNIQUE (legacy_manifest_id, brief_hash, expected_provider_fingerprint, authorization_observed_at);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='mc_v4_source_request_authorization_identity' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (legacy_manifest_id, brief_hash, expected_provider_fingerprint, authorization_observed_at)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_source_request_authorization_identity';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_business_key_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_business_key_key" UNIQUE (business_key);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_business_key_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (business_key)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_business_key_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_resu_render_job_id_variant_revisio_key') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_validation_results" ADD CONSTRAINT "momentcircuit_validation_resu_render_job_id_variant_revisio_key" UNIQUE (render_job_id, variant, revision);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_resu_render_job_id_variant_revisio_key' and pg_catalog.pg_get_constraintdef(oid,true)='UNIQUE (render_job_id, variant, revision)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_validation_resu_render_job_id_variant_revisio_key';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_failure_scope_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_qc_reports" ADD CONSTRAINT "momentcircuit_ai_qc_reports_failure_scope_check" CHECK (failure_scope = ANY (ARRAY['INFRASTRUCTURE'::text, 'GENERATION_SYSTEMIC'::text, 'SOURCE_IDENTITY'::text, 'COMPLIANCE'::text, 'CREATIVE_LOCAL'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_failure_scope_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (failure_scope = ANY (ARRAY[''INFRASTRUCTURE''::text, ''GENERATION_SYSTEMIC''::text, ''SOURCE_IDENTITY''::text, ''COMPLIANCE''::text, ''CREATIVE_LOCAL''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_qc_reports_failure_scope_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_qc_reports" ADD CONSTRAINT "momentcircuit_ai_qc_reports_status_check" CHECK (status = ANY (ARRAY['PASS'::text, 'FAIL'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''PASS''::text, ''FAIL''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_qc_reports_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_failure_scope_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_repair_queue" ADD CONSTRAINT "momentcircuit_ai_repair_queue_failure_scope_check" CHECK (failure_scope = ANY (ARRAY['INFRASTRUCTURE'::text, 'GENERATION_SYSTEMIC'::text, 'SOURCE_IDENTITY'::text, 'COMPLIANCE'::text, 'CREATIVE_LOCAL'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_failure_scope_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (failure_scope = ANY (ARRAY[''INFRASTRUCTURE''::text, ''GENERATION_SYSTEMIC''::text, ''SOURCE_IDENTITY''::text, ''COMPLIANCE''::text, ''CREATIVE_LOCAL''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_repair_queue_failure_scope_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_repair_queue" ADD CONSTRAINT "momentcircuit_ai_repair_queue_state_check" CHECK (state = ANY (ARRAY['QUEUED'::text, 'RENDERING'::text, 'REWATCH_REQUIRED'::text, 'RESOLVED'::text, 'REPLACE_MOMENT'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (state = ANY (ARRAY[''QUEUED''::text, ''RENDERING''::text, ''REWATCH_REQUIRED''::text, ''RESOLVED''::text, ''REPLACE_MOMENT''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_repair_queue_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst__min_distinct_story_families_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst__min_distinct_story_families_check" CHECK (min_distinct_story_families >= 1);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst__min_distinct_story_families_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (min_distinct_story_families >= 1)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst__min_distinct_story_families_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_check" CHECK (spacing_max_minutes >= spacing_min_minutes);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (spacing_max_minutes >= spacing_min_minutes)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_max_daily_share_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_max_daily_share_check" CHECK (max_daily_share >= 0::numeric AND max_daily_share <= 1::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_max_daily_share_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (max_daily_share >= 0::numeric AND max_daily_share <= 1::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_max_daily_share_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_phase_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_phase_check" CHECK (phase = ANY (ARRAY['DISCOVER'::text, 'BUILD_BANK'::text, 'PROBE'::text, 'BURST'::text, 'ACCELERATE'::text, 'EVERGREEN'::text, 'HOLD'::text, 'EXHAUSTED'::text, 'RETIRE'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_phase_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (phase = ANY (ARRAY[''DISCOVER''::text, ''BUILD_BANK''::text, ''PROBE''::text, ''BURST''::text, ''ACCELERATE''::text, ''EVERGREEN''::text, ''HOLD''::text, ''EXHAUSTED''::text, ''RETIRE''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_phase_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_platform_check" CHECK (platform = ANY (ARRAY['tiktok'::text, 'instagram'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''instagram''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_spacing_min_minutes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_spacing_min_minutes_check" CHECK (spacing_min_minutes >= 1);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_spacing_min_minutes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (spacing_min_minutes >= 1)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_spacing_min_minutes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_target_clips_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_target_clips_check" CHECK (target_clips >= 0);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_target_clips_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (target_clips >= 0)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_target_clips_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_exclusions') and conname='momentcircuit_campaign_exclusions_exclusion_type_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_exclusions" ADD CONSTRAINT "momentcircuit_campaign_exclusions_exclusion_type_check" CHECK (exclusion_type = ANY (ARRAY['SKIP_MAIN_OFF_PILLAR'::text, 'SATELLITE_ONLY'::text, 'SKIP_MAIN'::text, 'DEDICATED_ACCOUNT_MISMATCH'::text, 'ACCOUNT_IDENTITY_MISMATCH'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_exclusions') and conname='momentcircuit_campaign_exclusions_exclusion_type_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (exclusion_type = ANY (ARRAY[''SKIP_MAIN_OFF_PILLAR''::text, ''SATELLITE_ONLY''::text, ''SKIP_MAIN''::text, ''DEDICATED_ACCOUNT_MISMATCH''::text, ''ACCOUNT_IDENTITY_MISMATCH''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_exclusions_exclusion_type_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankings_ranking_stage_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_rankings" ADD CONSTRAINT "momentcircuit_campaign_rankings_ranking_stage_check" CHECK (ranking_stage = ANY (ARRAY['CAMPAIGN_OPPORTUNITY'::text, 'MOMENT_PLATFORM'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankings_ranking_stage_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (ranking_stage = ANY (ARRAY[''CAMPAIGN_OPPORTUNITY''::text, ''MOMENT_PLATFORM''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_rankings_ranking_stage_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_candidate_moments" ADD CONSTRAINT "momentcircuit_candidate_moments_status_check" CHECK (status = ANY (ARRAY['provisional'::text, 'verified'::text, 'selected'::text, 'rejected'::text, 'superseded'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''provisional''::text, ''verified''::text, ''selected''::text, ''rejected''::text, ''superseded''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_candidate_moments_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_stage_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_quality_audits" ADD CONSTRAINT "momentcircuit_creative_quality_audits_stage_check" CHECK (stage = ANY (ARRAY['PRE_RENDER'::text, 'POST_RENDER'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_stage_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (stage = ANY (ARRAY[''PRE_RENDER''::text, ''POST_RENDER''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_quality_audits_stage_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_quality_audits" ADD CONSTRAINT "momentcircuit_creative_quality_audits_status_check" CHECK (status = ANY (ARRAY['PASS'::text, 'FAIL'::text, 'REPAIR'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''PASS''::text, ''FAIL''::text, ''REPAIR''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_quality_audits_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_work_orders" ADD CONSTRAINT "momentcircuit_creative_work_orders_platform_check" CHECK (platform = ANY (ARRAY['tiktok'::text, 'instagram'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''instagram''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_work_orders_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_work_orders" ADD CONSTRAINT "momentcircuit_creative_work_orders_status_check" CHECK (status = ANY (ARRAY['draft'::text, 'ready_to_render'::text, 'rendering'::text, 'rendered'::text, 'critic_pass'::text, 'critic_fail'::text, 'repair_required'::text, 'ready'::text, 'superseded'::text, 'cancelled'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''draft''::text, ''ready_to_render''::text, ''rendering''::text, ''rendered''::text, ''critic_pass''::text, ''critic_fail''::text, ''repair_required''::text, ''ready''::text, ''superseded''::text, ''cancelled''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_work_orders_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates') and conname='momentcircuit_market_candidates_triage_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_market_candidates" ADD CONSTRAINT "momentcircuit_market_candidates_triage_state_check" CHECK (triage_state = ANY (ARRAY['PLAUSIBLE_CORE_LANE'::text, 'UNKNOWN_NEEDS_BRIEF'::text, 'CLEAR_OFF_LANE'::text, 'REGULATED_EXCLUDED'::text, 'ACCOUNT_MISMATCH_OBVIOUS'::text, 'BUDGET_EXHAUSTED'::text, 'DUPLICATE_OR_CLOSED'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates') and conname='momentcircuit_market_candidates_triage_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (triage_state = ANY (ARRAY[''PLAUSIBLE_CORE_LANE''::text, ''UNKNOWN_NEEDS_BRIEF''::text, ''CLEAR_OFF_LANE''::text, ''REGULATED_EXCLUDED''::text, ''ACCOUNT_MISMATCH_OBVIOUS''::text, ''BUDGET_EXHAUSTED''::text, ''DUPLICATE_OR_CLOSED''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_market_candidates_triage_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_selection_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_moment_bank_reviews" ADD CONSTRAINT "momentcircuit_moment_bank_reviews_selection_state_check" CHECK (selection_state = ANY (ARRAY['CANDIDATE'::text, 'SELECTED'::text, 'REJECTED'::text, 'RESERVE'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_selection_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (selection_state = ANY (ARRAY[''CANDIDATE''::text, ''SELECTED''::text, ''REJECTED''::text, ''RESERVE''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_moment_bank_reviews_selection_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_money_guard_state') and conname='momentcircuit_money_guard_state_singleton_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_money_guard_state" ADD CONSTRAINT "momentcircuit_money_guard_state_singleton_check" CHECK (singleton = true);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_money_guard_state') and conname='momentcircuit_money_guard_state_singleton_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (singleton = true)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_money_guard_state_singleton_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_money_guard_state') and conname='momentcircuit_money_guard_state_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_money_guard_state" ADD CONSTRAINT "momentcircuit_money_guard_state_state_check" CHECK (state = ANY (ARRAY['GREEN'::text, 'YELLOW'::text, 'CRITICAL'::text, 'RED'::text, 'EMERGENCY'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_money_guard_state') and conname='momentcircuit_money_guard_state_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (state = ANY (ARRAY[''GREEN''::text, ''YELLOW''::text, ''CRITICAL''::text, ''RED''::text, ''EMERGENCY''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_money_guard_state_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_observatio_observed_age_minutes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_performance_observations" ADD CONSTRAINT "momentcircuit_performance_observatio_observed_age_minutes_check" CHECK (observed_age_minutes >= 0);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_observatio_observed_age_minutes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (observed_age_minutes >= 0)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_performance_observatio_observed_age_minutes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_pipeline_control') and conname='momentcircuit_pipeline_control_singleton_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_pipeline_control" ADD CONSTRAINT "momentcircuit_pipeline_control_singleton_check" CHECK (singleton);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_pipeline_control') and conname='momentcircuit_pipeline_control_singleton_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (singleton)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_pipeline_control_singleton_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_platform_capabilities') and conname='momentcircuit_platform_capabilities_transport_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_platform_capabilities" ADD CONSTRAINT "momentcircuit_platform_capabilities_transport_state_check" CHECK (transport_state = ANY (ARRAY['READY'::text, 'STAGEABLE_BLOCKED'::text, 'UNAVAILABLE'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_platform_capabilities') and conname='momentcircuit_platform_capabilities_transport_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (transport_state = ANY (ARRAY[''READY''::text, ''STAGEABLE_BLOCKED''::text, ''UNAVAILABLE''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_platform_capabilities_transport_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_int_submission_deadline_minutes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_publication_intents" ADD CONSTRAINT "momentcircuit_publication_int_submission_deadline_minutes_check" CHECK (submission_deadline_minutes >= 1 AND submission_deadline_minutes <= 1440);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_int_submission_deadline_minutes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (submission_deadline_minutes >= 1 AND submission_deadline_minutes <= 1440)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_publication_int_submission_deadline_minutes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_intents_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_publication_intents" ADD CONSTRAINT "momentcircuit_publication_intents_platform_check" CHECK (platform = ANY (ARRAY['tiktok'::text, 'instagram'::text, 'youtube'::text, 'facebook'::text, 'x'::text, 'twitter'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_intents_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''instagram''::text, ''youtube''::text, ''facebook''::text, ''x''::text, ''twitter''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_publication_intents_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_intents_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_publication_intents" ADD CONSTRAINT "momentcircuit_publication_intents_status_check" CHECK (status = ANY (ARRAY['armed'::text, 'published_pending_url'::text, 'published'::text, 'submission_queued'::text, 'submitted'::text, 'failed'::text, 'cancelled'::text, 'expired'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and conname='momentcircuit_publication_intents_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''armed''::text, ''published_pending_url''::text, ''published''::text, ''submission_queued''::text, ''submitted''::text, ''failed''::text, ''cancelled''::text, ''expired''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_publication_intents_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_quality_circuit_breakers') and conname='momentcircuit_quality_circuit_breakers_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_quality_circuit_breakers" ADD CONSTRAINT "momentcircuit_quality_circuit_breakers_state_check" CHECK (state = ANY (ARRAY['OPEN'::text, 'CLOSED'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_quality_circuit_breakers') and conname='momentcircuit_quality_circuit_breakers_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (state = ANY (ARRAY[''OPEN''::text, ''CLOSED''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_quality_circuit_breakers_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ready_inventory" ADD CONSTRAINT "momentcircuit_ready_inventory_platform_check" CHECK (platform = ANY (ARRAY['tiktok'::text, 'instagram'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''instagram''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ready_inventory_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ready_inventory" ADD CONSTRAINT "momentcircuit_ready_inventory_status_check" CHECK (status = ANY (ARRAY['ready'::text, 'armed'::text, 'published'::text, 'invalidated'::text, 'cancelled'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''ready''::text, ''armed''::text, ''published''::text, ''invalidated''::text, ''cancelled''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ready_inventory_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" ADD CONSTRAINT "momentcircuit_render_jobs_status_check" CHECK (status = ANY (ARRAY['queued'::text, 'rendering'::text, 'ready'::text, 'failed'::text, 'cancelled'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''queued''::text, ''rendering''::text, ''ready''::text, ''failed''::text, ''cancelled''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_render_jobs_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') and conname='momentcircuit_source_provider_adapters_caps_object') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_source_provider_adapters" ADD CONSTRAINT "momentcircuit_source_provider_adapters_caps_object" CHECK (jsonb_typeof(capabilities) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') and conname='momentcircuit_source_provider_adapters_caps_object' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(capabilities) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_source_provider_adapters_caps_object';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') and conname='momentcircuit_source_provider_adapters_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_source_provider_adapters" ADD CONSTRAINT "momentcircuit_source_provider_adapters_state_check" CHECK (state = ANY (ARRAY['READY_AUTONOMOUS'::text, 'MANIFEST_BRIDGE_ONLY'::text, 'OWNER_AUTH_REQUIRED'::text, 'UNSUPPORTED'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_provider_adapters') and conname='momentcircuit_source_provider_adapters_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (state = ANY (ARRAY[''READY_AUTONOMOUS''::text, ''MANIFEST_BRIDGE_ONLY''::text, ''OWNER_AUTH_REQUIRED''::text, ''UNSUPPORTED''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_source_provider_adapters_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_submission_jobs" ADD CONSTRAINT "momentcircuit_submission_jobs_status_check" CHECK (status = ANY (ARRAY['queued'::text, 'submitting'::text, 'submitted'::text, 'failed'::text, 'expired'::text, 'cancelled'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''queued''::text, ''submitting''::text, ''submitted''::text, ''failed''::text, ''expired''::text, ''cancelled''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_submission_jobs_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_submission_deadline_minutes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_submission_jobs" ADD CONSTRAINT "momentcircuit_submission_jobs_submission_deadline_minutes_check" CHECK (submission_deadline_minutes >= 1 AND submission_deadline_minutes <= 1440);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and conname='momentcircuit_submission_jobs_submission_deadline_minutes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (submission_deadline_minutes >= 1 AND submission_deadline_minutes <= 1440)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_submission_jobs_submission_deadline_minutes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_adjacent_chk') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_adjacent_chk" CHECK (audience_adjacent_fit >= 0::numeric AND audience_adjacent_fit <= 1::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_adjacent_chk' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (audience_adjacent_fit >= 0::numeric AND audience_adjacent_fit <= 1::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_adjacent_chk';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_heat_chk') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_heat_chk" CHECK (heat >= 0::numeric AND heat <= 1::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_heat_chk' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (heat >= 0::numeric AND heat <= 1::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_heat_chk';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_novelty_chk') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_novelty_chk" CHECK (novelty >= 0::numeric AND novelty <= 1::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_novelty_chk' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (novelty >= 0::numeric AND novelty <= 1::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_novelty_chk';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_platform_chk') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_platform_chk" CHECK (platform = ANY (ARRAY['tiktok'::text, 'youtube'::text, 'instagram'::text, 'cross_platform'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_platform_chk' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''youtube''::text, ''instagram''::text, ''cross_platform''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_platform_chk';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_saturation_chk') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_saturation_chk" CHECK (saturation >= 0::numeric AND saturation <= 1::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_saturation_chk' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (saturation >= 0::numeric AND saturation <= 1::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_saturation_chk';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_velocity_chk') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ADD CONSTRAINT "momentcircuit_trend_signals_velocity_chk" CHECK (velocity >= 0::numeric AND velocity <= 1::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals') and conname='momentcircuit_trend_signals_velocity_chk' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (velocity >= 0::numeric AND velocity <= 1::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_trend_signals_velocity_chk';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='mc_v4_source_window_positive') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "mc_v4_source_window_positive" CHECK (source_window_end > source_window_start);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='mc_v4_source_window_positive' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_window_end > source_window_start)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_source_window_positive';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_duration_seconds_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_duration_seconds_check" CHECK (duration_seconds > 0::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_duration_seconds_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (duration_seconds > 0::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_duration_seconds_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_media_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_media_sha256_check" CHECK (media_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_media_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (media_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_media_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_source_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_source_sha256_check" CHECK (source_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_source_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_source_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_source_window_start_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_source_window_start_check" CHECK (source_window_start >= 0::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_source_window_start_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_window_start >= 0::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_source_window_start_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='mc_v4_brief_lease_shape') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "mc_v4_brief_lease_shape" CHECK (lease_owner IS NULL AND lease_until IS NULL OR lease_owner IS NOT NULL AND lease_until IS NOT NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='mc_v4_brief_lease_shape' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (lease_owner IS NULL AND lease_until IS NULL OR lease_owner IS NOT NULL AND lease_until IS NOT NULL)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_brief_lease_shape';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_baseline_attestation_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_baseline_attestation_check" CHECK (length(TRIM(BOTH FROM baseline_attestation)) >= 12);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_baseline_attestation_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM baseline_attestation)) >= 12)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_baseline_attestation_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_baseline_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_baseline_sha256_check" CHECK (baseline_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_baseline_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (baseline_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_baseline_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_baseline_size_bytes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_baseline_size_bytes_check" CHECK (baseline_size_bytes >= 100 AND baseline_size_bytes <= 1000000);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_baseline_size_bytes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (baseline_size_bytes >= 100 AND baseline_size_bytes <= 1000000)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_baseline_size_bytes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_document_id_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_document_id_check" CHECK (document_id ~ '^[A-Za-z0-9_-]{20,120}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_document_id_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (document_id ~ ''^[A-Za-z0-9_-]{20,120}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_document_id_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_last_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_last_sha256_check" CHECK (last_sha256 IS NULL OR last_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_last_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (last_sha256 IS NULL OR last_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_last_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_last_size_bytes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_last_size_bytes_check" CHECK (last_size_bytes IS NULL OR last_size_bytes >= 100 AND last_size_bytes <= 1000000);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_last_size_bytes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (last_size_bytes IS NULL OR last_size_bytes >= 100 AND last_size_bytes <= 1000000)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_last_size_bytes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_status_check" CHECK (status = ANY (ARRAY['CURRENT'::text, 'CHANGED'::text, 'UNAVAILABLE'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''CURRENT''::text, ''CHANGED''::text, ''UNAVAILABLE''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_budget_state_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ADD CONSTRAINT "momentcircuit_v4_current_contract_budget_state_check" CHECK (budget_state = ANY (ARRAY['ACCEPTING'::text, 'HOLD'::text, 'EXHAUSTED'::text, 'UNKNOWN'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_budget_state_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (budget_state = ANY (ARRAY[''ACCEPTING''::text, ''HOLD''::text, ''EXHAUSTED''::text, ''UNKNOWN''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_current_contract_budget_state_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ADD CONSTRAINT "momentcircuit_v4_current_contract_check" CHECK (max_video_seconds IS NULL OR max_video_seconds >= min_video_seconds);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (max_video_seconds IS NULL OR max_video_seconds >= min_video_seconds)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_current_contract_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_min_video_seconds_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ADD CONSTRAINT "momentcircuit_v4_current_contract_min_video_seconds_check" CHECK (min_video_seconds > 0::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_min_video_seconds_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (min_video_seconds > 0::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_current_contract_min_video_seconds_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_source_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ADD CONSTRAINT "momentcircuit_v4_current_contract_source_sha256_check" CHECK (source_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_source_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_current_contract_source_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='mc_v4_plan_platform') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "mc_v4_plan_platform" CHECK (platform = ANY (ARRAY['tiktok'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='mc_v4_plan_platform' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_plan_platform';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_content_class_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_content_class_check" CHECK (content_class = ANY (ARRAY['STREAMER_REACTION'::text, 'ANIMATION_SCENE'::text, 'PODCAST_CONVERSATION'::text, 'GAMING_CLIP'::text, 'SPORTS_CLIP'::text, 'CELEBRITY_INTERVIEW'::text, 'MUSIC_PERFORMANCE'::text, 'CREATOR_STORY'::text, 'OTHER'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_content_class_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (content_class = ANY (ARRAY[''STREAMER_REACTION''::text, ''ANIMATION_SCENE''::text, ''PODCAST_CONVERSATION''::text, ''GAMING_CLIP''::text, ''SPORTS_CLIP''::text, ''CELEBRITY_INTERVIEW''::text, ''MUSIC_PERFORMANCE''::text, ''CREATOR_STORY''::text, ''OTHER''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_content_class_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_edit_plan_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_edit_plan_check" CHECK (jsonb_typeof(edit_plan) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_edit_plan_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(edit_plan) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_edit_plan_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_plan_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_plan_sha256_check" CHECK (plan_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_plan_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (plan_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_plan_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_planner_model_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_planner_model_check" CHECK (length(TRIM(BOTH FROM planner_model)) >= 3);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_planner_model_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM planner_model)) >= 3)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_planner_model_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_planner_release_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_planner_release_check" CHECK (length(TRIM(BOTH FROM planner_release)) >= 3);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_planner_release_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM planner_release)) >= 3)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_planner_release_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_post_caption_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_post_caption_check" CHECK (length(TRIM(BOTH FROM post_caption)) >= 8 AND length(TRIM(BOTH FROM post_caption)) <= 2200);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_post_caption_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM post_caption)) >= 8 AND length(TRIM(BOTH FROM post_caption)) <= 2200)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_post_caption_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_revision_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_revision_check" CHECK (revision >= 1 AND revision <= 2);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_revision_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (revision >= 1 AND revision <= 2)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_revision_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_segment_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_segment_sha256_check" CHECK (segment_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_segment_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (segment_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_segment_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='mc_v4_evidence_object') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ADD CONSTRAINT "mc_v4_evidence_object" CHECK (jsonb_typeof(evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='mc_v4_evidence_object' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_evidence_object';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='mc_v4_qc_release_evidence') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "mc_v4_qc_release_evidence" CHECK (length(TRIM(BOTH FROM COALESCE(evidence ->> 'qc_worker_release'::text, ''::text))) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='mc_v4_qc_release_evidence' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM COALESCE(evidence ->> ''qc_worker_release''::text, ''''::text))) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_qc_release_evidence';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_analysis_id_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_analysis_id_check" CHECK (length(TRIM(BOTH FROM analysis_id)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_analysis_id_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM analysis_id)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_analysis_id_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_critic_model_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_critic_model_check" CHECK (length(TRIM(BOTH FROM critic_model)) >= 3);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_critic_model_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM critic_model)) >= 3)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_critic_model_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_evidence_check" CHECK (jsonb_typeof(evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_media_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_media_sha256_check" CHECK (media_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_media_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (media_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_media_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_verdict_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_verdict_check" CHECK (verdict = ANY (ARRAY['PASS'::text, 'LOCAL_FAIL'::text, 'MOMENT_BAD'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_verdict_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (verdict = ANY (ARRAY[''PASS''::text, ''LOCAL_FAIL''::text, ''MOMENT_BAD''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_verdict_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='mc_v4_lease_shape') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "mc_v4_lease_shape" CHECK (status = 'LEASED'::text AND lease_owner IS NOT NULL AND lease_until IS NOT NULL OR status <> 'LEASED'::text AND lease_owner IS NULL AND lease_until IS NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='mc_v4_lease_shape' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ''LEASED''::text AND lease_owner IS NOT NULL AND lease_until IS NOT NULL OR status <> ''LEASED''::text AND lease_owner IS NULL AND lease_until IS NULL)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_lease_shape';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_attempt_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "momentcircuit_v4_jobs_attempt_check" CHECK (attempt >= 0);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_attempt_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (attempt >= 0)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_jobs_attempt_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_max_attempts_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "momentcircuit_v4_jobs_max_attempts_check" CHECK (max_attempts >= 1 AND max_attempts <= 10);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_max_attempts_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (max_attempts >= 1 AND max_attempts <= 10)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_jobs_max_attempts_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "momentcircuit_v4_jobs_status_check" CHECK (status = ANY (ARRAY['QUEUED'::text, 'LEASED'::text, 'RETRY'::text, 'DONE'::text, 'DEAD'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''QUEUED''::text, ''LEASED''::text, ''RETRY''::text, ''DONE''::text, ''DEAD''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_jobs_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='mc_v4_moment_window') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "mc_v4_moment_window" CHECK (end_seconds > start_seconds AND (end_seconds - start_seconds) <= 180::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='mc_v4_moment_window' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (end_seconds > start_seconds AND (end_seconds - start_seconds) <= 180::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_moment_window';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_proposed_story_claim_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_proposed_story_claim_check" CHECK (length(TRIM(BOTH FROM proposed_story_claim)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_proposed_story_claim_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM proposed_story_claim)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_proposed_story_claim_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_start_seconds_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_start_seconds_check" CHECK (start_seconds >= 0::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_start_seconds_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (start_seconds >= 0::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_start_seconds_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_story_family_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_story_family_check" CHECK (length(TRIM(BOTH FROM story_family)) >= 3);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_story_family_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM story_family)) >= 3)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_story_family_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_transcript_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_transcript_evidence_check" CHECK (jsonb_typeof(transcript_evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_transcript_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(transcript_evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_transcript_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ADD CONSTRAINT "momentcircuit_v4_qc_verdicts_evidence_check" CHECK (jsonb_typeof(evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_qc_verdicts_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_verdict_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ADD CONSTRAINT "momentcircuit_v4_qc_verdicts_verdict_check" CHECK (verdict = ANY (ARRAY['PASS'::text, 'FAIL'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_verdict_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (verdict = ANY (ARRAY[''PASS''::text, ''FAIL''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_qc_verdicts_verdict_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_check" CHECK (status = 'OPEN'::text AND closed_at IS NULL AND recovery_artifact_id IS NULL OR status = 'CLOSED'::text AND closed_at IS NOT NULL AND recovery_artifact_id IS NOT NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ''OPEN''::text AND closed_at IS NULL AND recovery_artifact_id IS NULL OR status = ''CLOSED''::text AND closed_at IS NOT NULL AND recovery_artifact_id IS NOT NULL)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_evidence_check" CHECK (jsonb_typeof(evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_failure_scope_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_failure_scope_check" CHECK (failure_scope = ANY (ARRAY['INFRASTRUCTURE'::text, 'GENERATION_SYSTEMIC'::text, 'RENDER_SYSTEMIC'::text, 'QC_SYSTEMIC'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_failure_scope_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (failure_scope = ANY (ARRAY[''INFRASTRUCTURE''::text, ''GENERATION_SYSTEMIC''::text, ''RENDER_SYSTEMIC''::text, ''QC_SYSTEMIC''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_failure_scope_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_lane_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_lane_check" CHECK (lane = ANY (ARRAY['renderer'::text, 'qc'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_lane_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (lane = ANY (ARRAY[''renderer''::text, ''qc''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_lane_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_platform_check" CHECK (platform = ANY (ARRAY['tiktok'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_reason_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_reason_check" CHECK (length(TRIM(BOTH FROM reason)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_reason_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM reason)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_reason_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_status_check" CHECK (status = ANY (ARRAY['OPEN'::text, 'CLOSED'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''OPEN''::text, ''CLOSED''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_worker_release_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_worker_release_check" CHECK (length(TRIM(BOTH FROM worker_release)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_worker_release_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM worker_release)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_worker_release_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_media_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_media_sha256_check" CHECK (media_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_media_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (media_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_media_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_platform_check" CHECK (platform = ANY (ARRAY['tiktok'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''tiktok''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_post_caption_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_post_caption_check" CHECK (length(TRIM(BOTH FROM post_caption)) >= 8 AND length(TRIM(BOTH FROM post_caption)) <= 2200);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_post_caption_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM post_caption)) >= 8 AND length(TRIM(BOTH FROM post_caption)) <= 2200)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_post_caption_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_storage_bucket_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_storage_bucket_check" CHECK (storage_bucket = 'momentcircuit-private'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_storage_bucket_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_bucket = ''momentcircuit-private''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_storage_bucket_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_plan_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_plan_sha256_check" CHECK (plan_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_plan_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (plan_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_plan_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_render_request_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_render_request_check" CHECK (jsonb_typeof(render_request) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_render_request_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(render_request) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_render_request_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_request_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_request_sha256_check" CHECK (request_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_request_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (request_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_request_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_segment_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_segment_sha256_check" CHECK (segment_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_segment_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (segment_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_segment_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_duration_seconds_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_duration_seconds_check" CHECK (duration_seconds >= 1::numeric AND duration_seconds <= 180::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_duration_seconds_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (duration_seconds >= 1::numeric AND duration_seconds <= 180::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_duration_seconds_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_height_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_height_check" CHECK (height = 1920);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_height_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (height = 1920)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_height_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_media_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_media_sha256_check" CHECK (media_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_media_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (media_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_media_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_render_release_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_render_release_check" CHECK (length(TRIM(BOTH FROM render_release)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_render_release_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM render_release)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_render_release_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_request_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_request_sha256_check" CHECK (request_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_request_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (request_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_request_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_size_bytes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_size_bytes_check" CHECK (size_bytes >= 1000 AND size_bytes <= 300000000);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_size_bytes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (size_bytes >= 1000 AND size_bytes <= 300000000)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_size_bytes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_storage_bucket_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_storage_bucket_check" CHECK (storage_bucket = 'momentcircuit-private'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_storage_bucket_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_bucket = ''momentcircuit-private''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_storage_bucket_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_storage_path_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_storage_path_check" CHECK (storage_path ~ '^momentcircuit/renders/[0-9a-f-]{36}/[0-9a-f]{64}\.mp4$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_storage_path_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_path ~ ''^momentcircuit/renders/[0-9a-f-]{36}/[0-9a-f]{64}\.mp4$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_storage_path_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_technical_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_technical_evidence_check" CHECK (jsonb_typeof(technical_evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_technical_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(technical_evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_technical_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_video_codec_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_video_codec_check" CHECK (video_codec = 'h264'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_video_codec_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (video_codec = ''h264''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_video_codec_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_width_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_width_check" CHECK (width = 1080);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_width_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (width = 1080)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_width_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='mc_v4_private_content_addressed_segment') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "mc_v4_private_content_addressed_segment" CHECK (storage_bucket = 'momentcircuit-private'::text AND "right"(storage_path, 69) = (('/'::text || source_sha256) || '.mp4'::text));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='mc_v4_private_content_addressed_segment' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_bucket = ''momentcircuit-private''::text AND "right"(storage_path, 69) = ((''/''::text || source_sha256) || ''.mp4''::text))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_private_content_addressed_segment';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='mc_v4_segment_storage') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "mc_v4_segment_storage" CHECK (storage_bucket ~ '^[a-z0-9-]+$'::text AND length(storage_path) >= 8 AND length(storage_path) <= 500);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='mc_v4_segment_storage' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_bucket ~ ''^[a-z0-9-]+$''::text AND length(storage_path) >= 8 AND length(storage_path) <= 500)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_segment_storage';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='mc_v4_segment_window') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "mc_v4_segment_window" CHECK (source_window_end > source_window_start);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='mc_v4_segment_window' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_window_end > source_window_start)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_segment_window';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_duration_seconds_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_duration_seconds_check" CHECK (duration_seconds > 0::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_duration_seconds_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (duration_seconds > 0::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_duration_seconds_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_size_bytes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_size_bytes_check" CHECK (size_bytes >= 1000);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_size_bytes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (size_bytes >= 1000)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_size_bytes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_source_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_source_sha256_check" CHECK (source_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_source_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_source_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_source_window_start_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_source_window_start_check" CHECK (source_window_start >= 0::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_source_window_start_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_window_start >= 0::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_source_window_start_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='mc_v4_private_content_addressed_source') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "mc_v4_private_content_addressed_source" CHECK (storage_bucket = 'momentcircuit-private'::text AND ("right"(storage_path, 69) = (('/'::text || full_source_sha256) || '.mp4'::text) OR "right"(storage_path, 69) = (('/'::text || full_source_sha256) || '.mov'::text)));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='mc_v4_private_content_addressed_source' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_bucket = ''momentcircuit-private''::text AND ("right"(storage_path, 69) = ((''/''::text || full_source_sha256) || ''.mp4''::text) OR "right"(storage_path, 69) = ((''/''::text || full_source_sha256) || ''.mov''::text)))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_private_content_addressed_source';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_content_type_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_content_type_check" CHECK (content_type = ANY (ARRAY['video/mp4'::text, 'video/quicktime'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_content_type_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (content_type = ANY (ARRAY[''video/mp4''::text, ''video/quicktime''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_content_type_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_full_source_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_full_source_sha256_check" CHECK (full_source_sha256 IS NULL OR full_source_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_full_source_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (full_source_sha256 IS NULL OR full_source_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_full_source_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_rights_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_rights_evidence_check" CHECK (jsonb_typeof(rights_evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_rights_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(rights_evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_rights_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_size_bytes_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_size_bytes_check" CHECK (size_bytes >= 1000);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_size_bytes_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (size_bytes >= 1000)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_size_bytes_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_source_fingerprint_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_source_fingerprint_check" CHECK (length(TRIM(BOTH FROM source_fingerprint)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_source_fingerprint_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM source_fingerprint)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_source_fingerprint_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_storage_bucket_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_storage_bucket_check" CHECK (storage_bucket ~ '^[a-z0-9-]+$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_storage_bucket_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_bucket ~ ''^[a-z0-9-]+$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_storage_bucket_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_storage_path_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_storage_path_check" CHECK (storage_path ~ '^momentcircuit/sources/[A-Za-z0-9_./-]+$'::text AND storage_path !~ '(^|/)\.\.(/|$)'::text AND length(storage_path) <= 500);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_storage_path_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (storage_path ~ ''^momentcircuit/sources/[A-Za-z0-9_./-]+$''::text AND storage_path !~ ''(^|/)\.\.(/|$)''::text AND length(storage_path) <= 500)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_storage_path_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_duration_seconds_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_duration_seconds_check" CHECK (duration_seconds >= 1::numeric AND duration_seconds <= 21600::numeric);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_duration_seconds_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (duration_seconds >= 1::numeric AND duration_seconds <= 21600::numeric)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_duration_seconds_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_evidence_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_evidence_check" CHECK (jsonb_typeof(evidence) = 'object'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_evidence_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (jsonb_typeof(evidence) = ''object''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_evidence_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_height_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_height_check" CHECK (height >= 1 AND height <= 16384);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_height_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (height >= 1 AND height <= 16384)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_height_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_source_sha256_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_source_sha256_check" CHECK (source_sha256 ~ '^[0-9a-f]{64}$'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_source_sha256_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (source_sha256 ~ ''^[0-9a-f]{64}$''::text)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_source_sha256_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_video_codec_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_video_codec_check" CHECK (length(TRIM(BOTH FROM video_codec)) >= 2);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_video_codec_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM video_codec)) >= 2)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_video_codec_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_width_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_width_check" CHECK (width >= 1 AND width <= 16384);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_width_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (width >= 1 AND width <= 16384)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_width_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='mc_v4_source_request_provenance') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_requests" ADD CONSTRAINT "mc_v4_source_request_provenance" CHECK (length(TRIM(BOTH FROM source_key)) >= 3 AND length(TRIM(BOTH FROM expected_provider_fingerprint)) >= 8 AND length(TRIM(BOTH FROM brief_snapshot_id)) >= 3 AND length(TRIM(BOTH FROM brief_hash)) >= 8);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='mc_v4_source_request_provenance' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (length(TRIM(BOTH FROM source_key)) >= 3 AND length(TRIM(BOTH FROM expected_provider_fingerprint)) >= 8 AND length(TRIM(BOTH FROM brief_snapshot_id)) >= 3 AND length(TRIM(BOTH FROM brief_hash)) >= 8)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_source_request_provenance';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='mc_v4_sha_shape') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "mc_v4_sha_shape" CHECK ((source_sha256 IS NULL OR source_sha256 ~ '^[0-9a-f]{64}$'::text) AND (media_sha256 IS NULL OR media_sha256 ~ '^[0-9a-f]{64}$'::text));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='mc_v4_sha_shape' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK ((source_sha256 IS NULL OR source_sha256 ~ ''^[0-9a-f]{64}$''::text) AND (media_sha256 IS NULL OR media_sha256 ~ ''^[0-9a-f]{64}$''::text))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_sha_shape';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='mc_v4_work_kind_shape') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "mc_v4_work_kind_shape" CHECK (work_kind = 'source'::text AND platform = 'shared'::text AND parent_source_work_id IS NULL AND (state = ANY (ARRAY['CAMPAIGN_SELECTED'::text, 'SOURCE_READY'::text, 'MOMENTS_DISCOVERED'::text, 'RETIRED'::text])) AND (state = 'CAMPAIGN_SELECTED'::text OR source_fingerprint IS NOT NULL) OR work_kind = 'clip'::text AND (platform = ANY (ARRAY['tiktok'::text, 'youtube'::text])) AND parent_source_work_id IS NOT NULL AND candidate_moment_id IS NOT NULL AND source_fingerprint IS NOT NULL AND brief_version IS NOT NULL AND rights_version IS NOT NULL AND (state <> ALL (ARRAY['CAMPAIGN_SELECTED'::text, 'SOURCE_READY'::text])) AND ((state = ANY (ARRAY['MOMENTS_DISCOVERED'::text, 'RETIRED'::text])) OR source_sha256 IS NOT NULL));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='mc_v4_work_kind_shape' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (work_kind = ''source''::text AND platform = ''shared''::text AND parent_source_work_id IS NULL AND (state = ANY (ARRAY[''CAMPAIGN_SELECTED''::text, ''SOURCE_READY''::text, ''MOMENTS_DISCOVERED''::text, ''RETIRED''::text])) AND (state = ''CAMPAIGN_SELECTED''::text OR source_fingerprint IS NOT NULL) OR work_kind = ''clip''::text AND (platform = ANY (ARRAY[''tiktok''::text, ''youtube''::text])) AND parent_source_work_id IS NOT NULL AND candidate_moment_id IS NOT NULL AND source_fingerprint IS NOT NULL AND brief_version IS NOT NULL AND rights_version IS NOT NULL AND (state <> ALL (ARRAY[''CAMPAIGN_SELECTED''::text, ''SOURCE_READY''::text])) AND ((state = ANY (ARRAY[''MOMENTS_DISCOVERED''::text, ''RETIRED''::text])) OR source_sha256 IS NOT NULL))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_work_kind_shape';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='mc_v4_work_state') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "mc_v4_work_state" CHECK (state = ANY (ARRAY['CAMPAIGN_SELECTED'::text, 'SOURCE_READY'::text, 'MOMENTS_DISCOVERED'::text, 'CANDIDATE_VERIFIED'::text, 'EDITORIAL_READY'::text, 'PREPARED'::text, 'RENDERING'::text, 'RENDERED'::text, 'QC'::text, 'QC_PASSED'::text, 'REPAIR_REQUIRED'::text, 'READY'::text, 'ARMING'::text, 'PROVIDER_PENDING'::text, 'PROVIDER_UNKNOWN'::text, 'PROVIDER_HOLD'::text, 'ARMED'::text, 'PUBLISHED'::text, 'ANALYTICS'::text, 'RETIRED'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='mc_v4_work_state' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (state = ANY (ARRAY[''CAMPAIGN_SELECTED''::text, ''SOURCE_READY''::text, ''MOMENTS_DISCOVERED''::text, ''CANDIDATE_VERIFIED''::text, ''EDITORIAL_READY''::text, ''PREPARED''::text, ''RENDERING''::text, ''RENDERED''::text, ''QC''::text, ''QC_PASSED''::text, ''REPAIR_REQUIRED''::text, ''READY''::text, ''ARMING''::text, ''PROVIDER_PENDING''::text, ''PROVIDER_UNKNOWN''::text, ''PROVIDER_HOLD''::text, ''ARMED''::text, ''PUBLISHED''::text, ''ANALYTICS''::text, ''RETIRED''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: mc_v4_work_state';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_platform_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_platform_check" CHECK (platform = ANY (ARRAY['shared'::text, 'tiktok'::text, 'youtube'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_platform_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (platform = ANY (ARRAY[''shared''::text, ''tiktok''::text, ''youtube''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_platform_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_state_version_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_state_version_check" CHECK (state_version >= 0);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_state_version_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (state_version >= 0)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_state_version_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_work_kind_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_work_kind_check" CHECK (work_kind = ANY (ARRAY['source'::text, 'clip'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_work_kind_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (work_kind = ANY (ARRAY[''source''::text, ''clip''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_work_kind_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_status_check') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_validation_results" ADD CONSTRAINT "momentcircuit_validation_results_status_check" CHECK (status = ANY (ARRAY['PASS_FIRST_RENDER'::text, 'PASS_AFTER_REPAIR'::text, 'FAIL'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_status_check' and pg_catalog.pg_get_constraintdef(oid,true)='CHECK (status = ANY (ARRAY[''PASS_FIRST_RENDER''::text, ''PASS_AFTER_REPAIR''::text, ''FAIL''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_validation_results_status_check';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_render_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_qc_reports" ADD CONSTRAINT "momentcircuit_ai_qc_reports_render_job_id_fkey" FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_render_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_qc_reports_render_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_qc_reports" ADD CONSTRAINT "momentcircuit_ai_qc_reports_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_qc_reports') and conname='momentcircuit_ai_qc_reports_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_qc_reports_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_failed_qc_report_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_repair_queue" ADD CONSTRAINT "momentcircuit_ai_repair_queue_failed_qc_report_id_fkey" FOREIGN KEY (failed_qc_report_id) REFERENCES momentcircuit_ai_qc_reports(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_failed_qc_report_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (failed_qc_report_id) REFERENCES momentcircuit_ai_qc_reports(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_repair_queue_failed_qc_report_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_repair_queue" ADD CONSTRAINT "momentcircuit_ai_repair_queue_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and conname='momentcircuit_ai_repair_queue_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ai_repair_queue_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_burst_plans" ADD CONSTRAINT "momentcircuit_campaign_burst_plans_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans') and conname='momentcircuit_campaign_burst_plans_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_burst_plans_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankings_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_campaign_rankings" ADD CONSTRAINT "momentcircuit_campaign_rankings_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and conname='momentcircuit_campaign_rankings_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_campaign_rankings_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_candidate_moments" ADD CONSTRAINT "momentcircuit_candidate_moments_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_candidate_moments_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_source_manifest_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_candidate_moments" ADD CONSTRAINT "momentcircuit_candidate_moments_source_manifest_id_fkey" FOREIGN KEY (source_manifest_id) REFERENCES momentcircuit_source_manifests(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and conname='momentcircuit_candidate_moments_source_manifest_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (source_manifest_id) REFERENCES momentcircuit_source_manifests(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_candidate_moments_source_manifest_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and conname='momentcircuit_caption_packages_candidate_moment_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_caption_packages" ADD CONSTRAINT "momentcircuit_caption_packages_candidate_moment_id_fkey" FOREIGN KEY (candidate_moment_id) REFERENCES momentcircuit_candidate_moments(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and conname='momentcircuit_caption_packages_candidate_moment_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (candidate_moment_id) REFERENCES momentcircuit_candidate_moments(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_caption_packages_candidate_moment_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_render_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_quality_audits" ADD CONSTRAINT "momentcircuit_creative_quality_audits_render_job_id_fkey" FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id) ON DELETE SET NULL;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_render_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id) ON DELETE SET NULL') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_quality_audits_render_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_quality_audits" ADD CONSTRAINT "momentcircuit_creative_quality_audits_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_quality_audits') and conname='momentcircuit_creative_quality_audits_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_quality_audits_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_work_orders" ADD CONSTRAINT "momentcircuit_creative_work_orders_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_work_orders_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_candidate_moment_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_work_orders" ADD CONSTRAINT "momentcircuit_creative_work_orders_candidate_moment_id_fkey" FOREIGN KEY (candidate_moment_id) REFERENCES momentcircuit_candidate_moments(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and conname='momentcircuit_creative_work_orders_candidate_moment_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (candidate_moment_id) REFERENCES momentcircuit_candidate_moments(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_creative_work_orders_candidate_moment_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame_reviews_render_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_forensic_frame_reviews" ADD CONSTRAINT "momentcircuit_forensic_frame_reviews_render_job_id_fkey" FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame_reviews_render_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_forensic_frame_reviews_render_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame_reviews_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_forensic_frame_reviews" ADD CONSTRAINT "momentcircuit_forensic_frame_reviews_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_forensic_frame_reviews') and conname='momentcircuit_forensic_frame_reviews_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_forensic_frame_reviews_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_horizon_actions" ADD CONSTRAINT "momentcircuit_horizon_actions_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_horizon_actions_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_ready_inventory_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_horizon_actions" ADD CONSTRAINT "momentcircuit_horizon_actions_ready_inventory_id_fkey" FOREIGN KEY (ready_inventory_id) REFERENCES momentcircuit_ready_inventory(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_ready_inventory_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (ready_inventory_id) REFERENCES momentcircuit_ready_inventory(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_horizon_actions_ready_inventory_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_v4_ready_asset_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_horizon_actions" ADD CONSTRAINT "momentcircuit_horizon_actions_v4_ready_asset_id_fkey" FOREIGN KEY (v4_ready_asset_id) REFERENCES momentcircuit_v4_ready_assets(id) ON DELETE SET NULL;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and conname='momentcircuit_horizon_actions_v4_ready_asset_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (v4_ready_asset_id) REFERENCES momentcircuit_v4_ready_assets(id) ON DELETE SET NULL') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_horizon_actions_v4_ready_asset_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_moment_bank_reviews" ADD CONSTRAINT "momentcircuit_moment_bank_reviews_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_moment_bank_reviews_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_candidate_moment_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_moment_bank_reviews" ADD CONSTRAINT "momentcircuit_moment_bank_reviews_candidate_moment_id_fkey" FOREIGN KEY (candidate_moment_id) REFERENCES momentcircuit_candidate_moments(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_moment_bank_reviews') and conname='momentcircuit_moment_bank_reviews_candidate_moment_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (candidate_moment_id) REFERENCES momentcircuit_candidate_moments(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_moment_bank_reviews_candidate_moment_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_observatio_publication_intent_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_performance_observations" ADD CONSTRAINT "momentcircuit_performance_observatio_publication_intent_id_fkey" FOREIGN KEY (publication_intent_id) REFERENCES momentcircuit_publication_intents(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_performance_observations') and conname='momentcircuit_performance_observatio_publication_intent_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (publication_intent_id) REFERENCES momentcircuit_publication_intents(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_performance_observatio_publication_intent_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_prepare_dispatches') and conname='momentcircuit_prepare_dispatches_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_prepare_dispatches" ADD CONSTRAINT "momentcircuit_prepare_dispatches_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_prepare_dispatches') and conname='momentcircuit_prepare_dispatches_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_prepare_dispatches_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_render_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ready_inventory" ADD CONSTRAINT "momentcircuit_ready_inventory_render_job_id_fkey" FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_render_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ready_inventory_render_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_validation_result_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ready_inventory" ADD CONSTRAINT "momentcircuit_ready_inventory_validation_result_id_fkey" FOREIGN KEY (validation_result_id) REFERENCES momentcircuit_validation_results(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_validation_result_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (validation_result_id) REFERENCES momentcircuit_validation_results(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ready_inventory_validation_result_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ready_inventory" ADD CONSTRAINT "momentcircuit_ready_inventory_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and conname='momentcircuit_ready_inventory_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_ready_inventory_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" ADD CONSTRAINT "momentcircuit_render_jobs_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and conname='momentcircuit_render_jobs_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_render_jobs_work_order_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_manifests') and conname='momentcircuit_source_manifests_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_source_manifests" ADD CONSTRAINT "momentcircuit_source_manifests_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE;
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_source_manifests') and conname='momentcircuit_source_manifests_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id) ON DELETE CASCADE') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_source_manifests_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ADD CONSTRAINT "momentcircuit_v4_artifacts_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and conname='momentcircuit_v4_artifacts_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_artifacts_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_campaign_contract_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ADD CONSTRAINT "momentcircuit_v4_brief_observations_campaign_contract_id_fkey" FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_brief_observations') and conname='momentcircuit_v4_brief_observations_campaign_contract_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (campaign_contract_id) REFERENCES momentcircuit_campaign_contracts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_brief_observations_campaign_contract_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ADD CONSTRAINT "momentcircuit_v4_current_contract_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_current_contract') and conname='momentcircuit_v4_current_contract_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_current_contract_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_registered_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_registered_by_job_id_fkey" FOREIGN KEY (registered_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_registered_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (registered_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_registered_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ADD CONSTRAINT "momentcircuit_v4_edit_plans_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and conname='momentcircuit_v4_edit_plans_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_edit_plans_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ADD CONSTRAINT "momentcircuit_v4_events_job_id_fkey" FOREIGN KEY (job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_events_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ADD CONSTRAINT "momentcircuit_v4_events_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and conname='momentcircuit_v4_events_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_events_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_artifact_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_artifact_id_fkey" FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_artifact_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_artifact_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_qc_job_id_fkey" FOREIGN KEY (qc_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (qc_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_qc_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_verdict_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_qc_verdict_id_fkey" FOREIGN KEY (qc_verdict_id) REFERENCES momentcircuit_v4_qc_verdicts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_qc_verdict_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (qc_verdict_id) REFERENCES momentcircuit_v4_qc_verdicts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_qc_verdict_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_rendered_media_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_rendered_media_id_fkey" FOREIGN KEY (rendered_media_id) REFERENCES momentcircuit_v4_rendered_media(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_rendered_media_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (rendered_media_id) REFERENCES momentcircuit_v4_rendered_media(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_rendered_media_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ADD CONSTRAINT "momentcircuit_v4_exact_final_qc_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and conname='momentcircuit_v4_exact_final_qc_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_exact_final_qc_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ADD CONSTRAINT "momentcircuit_v4_jobs_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_jobs') and conname='momentcircuit_v4_jobs_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_jobs_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_discovered_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_discovered_by_job_id_fkey" FOREIGN KEY (discovered_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_discovered_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (discovered_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_discovered_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_source_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ADD CONSTRAINT "momentcircuit_v4_moments_source_work_id_fkey" FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and conname='momentcircuit_v4_moments_source_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_moments_source_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_artifact_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ADD CONSTRAINT "momentcircuit_v4_qc_verdicts_artifact_id_fkey" FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_qc_verdicts') and conname='momentcircuit_v4_qc_verdicts_artifact_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_qc_verdicts_artifact_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_recovery_artifact_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ADD CONSTRAINT "momentcircuit_v4_quality_circuits_recovery_artifact_id_fkey" FOREIGN KEY (recovery_artifact_id) REFERENCES momentcircuit_v4_artifacts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_quality_circuits') and conname='momentcircuit_v4_quality_circuits_recovery_artifact_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (recovery_artifact_id) REFERENCES momentcircuit_v4_artifacts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_quality_circuits_recovery_artifact_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_artifact_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_artifact_id_fkey" FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_artifact_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_artifact_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_edit_plan_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_edit_plan_id_fkey" FOREIGN KEY (edit_plan_id) REFERENCES momentcircuit_v4_edit_plans(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_edit_plan_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (edit_plan_id) REFERENCES momentcircuit_v4_edit_plans(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_edit_plan_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_qc_verdict_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_qc_verdict_id_fkey" FOREIGN KEY (qc_verdict_id) REFERENCES momentcircuit_v4_qc_verdicts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_qc_verdict_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (qc_verdict_id) REFERENCES momentcircuit_v4_qc_verdicts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_qc_verdict_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_ready_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_ready_job_id_fkey" FOREIGN KEY (ready_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_ready_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (ready_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_ready_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_rendered_media_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_rendered_media_id_fkey" FOREIGN KEY (rendered_media_id) REFERENCES momentcircuit_v4_rendered_media(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_rendered_media_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (rendered_media_id) REFERENCES momentcircuit_v4_rendered_media(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_rendered_media_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ADD CONSTRAINT "momentcircuit_v4_ready_assets_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and conname='momentcircuit_v4_ready_assets_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_ready_assets_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_plan_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_plan_id_fkey" FOREIGN KEY (plan_id) REFERENCES momentcircuit_v4_edit_plans(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_plan_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (plan_id) REFERENCES momentcircuit_v4_edit_plans(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_plan_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_prepared_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_prepared_by_job_id_fkey" FOREIGN KEY (prepared_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_prepared_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (prepared_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_prepared_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ADD CONSTRAINT "momentcircuit_v4_render_requests_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and conname='momentcircuit_v4_render_requests_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_render_requests_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_artifact_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_artifact_id_fkey" FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_artifact_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (artifact_id) REFERENCES momentcircuit_v4_artifacts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_artifact_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_render_request_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_render_request_id_fkey" FOREIGN KEY (render_request_id) REFERENCES momentcircuit_v4_render_requests(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_render_request_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (render_request_id) REFERENCES momentcircuit_v4_render_requests(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_render_request_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_rendered_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_rendered_by_job_id_fkey" FOREIGN KEY (rendered_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_rendered_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (rendered_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_rendered_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ADD CONSTRAINT "momentcircuit_v4_rendered_media_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and conname='momentcircuit_v4_rendered_media_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_rendered_media_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_staged_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_staged_by_job_id_fkey" FOREIGN KEY (staged_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_staged_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (staged_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_staged_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ADD CONSTRAINT "momentcircuit_v4_segment_assets_work_id_fkey" FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and conname='momentcircuit_v4_segment_assets_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_segment_assets_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_registered_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_registered_by_job_id_fkey" FOREIGN KEY (registered_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_registered_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (registered_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_registered_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_source_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ADD CONSTRAINT "momentcircuit_v4_source_assets_source_work_id_fkey" FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and conname='momentcircuit_v4_source_assets_source_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_assets_source_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_probed_by_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_probed_by_job_id_fkey" FOREIGN KEY (probed_by_job_id) REFERENCES momentcircuit_v4_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_probed_by_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (probed_by_job_id) REFERENCES momentcircuit_v4_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_probed_by_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_source_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ADD CONSTRAINT "momentcircuit_v4_source_probes_source_work_id_fkey" FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_probes') and conname='momentcircuit_v4_source_probes_source_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_probes_source_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='momentcircuit_v4_source_requests_source_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_requests" ADD CONSTRAINT "momentcircuit_v4_source_requests_source_work_id_fkey" FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_requests') and conname='momentcircuit_v4_source_requests_source_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (source_work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_source_requests_source_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_current_artifact_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_current_artifact_id_fkey" FOREIGN KEY (current_artifact_id) REFERENCES momentcircuit_v4_artifacts(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_current_artifact_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (current_artifact_id) REFERENCES momentcircuit_v4_artifacts(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_current_artifact_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_parent_source_work_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ADD CONSTRAINT "momentcircuit_v4_work_parent_source_work_id_fkey" FOREIGN KEY (parent_source_work_id) REFERENCES momentcircuit_v4_work(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and conname='momentcircuit_v4_work_parent_source_work_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (parent_source_work_id) REFERENCES momentcircuit_v4_work(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_v4_work_parent_source_work_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_render_job_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_validation_results" ADD CONSTRAINT "momentcircuit_validation_results_render_job_id_fkey" FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_render_job_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (render_job_id) REFERENCES momentcircuit_render_jobs(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_validation_results_render_job_id_fkey';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_work_order_id_fkey') THEN
    EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_validation_results" ADD CONSTRAINT "momentcircuit_validation_results_work_order_id_fkey" FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_constraint where conrelid=pg_catalog.to_regclass('public.momentcircuit_validation_results') and conname='momentcircuit_validation_results_work_order_id_fkey' and pg_catalog.pg_get_constraintdef(oid,true)='FOREIGN KEY (work_order_id) REFERENCES momentcircuit_creative_work_orders(id)') THEN
    RAISE EXCEPTION 'Recovered MC constraint differs: momentcircuit_validation_results_work_order_id_fkey';
  END IF;

  IF pg_catalog.to_regclass('public.mc_ai_qc_exact_artifact_unique') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE UNIQUE INDEX mc_ai_qc_exact_artifact_unique ON public.momentcircuit_ai_qc_reports USING btree (render_job_id, exact_final_media_url) WHERE ((exact_final = true) AND (exact_final_media_url IS NOT NULL));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_ai_qc_exact_artifact_unique') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE UNIQUE INDEX mc_ai_qc_exact_artifact_unique ON public.momentcircuit_ai_qc_reports USING btree (render_job_id, exact_final_media_url) WHERE ((exact_final = true) AND (exact_final_media_url IS NOT NULL))') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_ai_qc_exact_artifact_unique';
  END IF;

  IF pg_catalog.to_regclass('public.mc_ai_qc_render_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_ai_qc_render_idx ON public.momentcircuit_ai_qc_reports USING btree (render_job_id, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_ai_qc_render_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_ai_qc_render_idx ON public.momentcircuit_ai_qc_reports USING btree (render_job_id, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_ai_qc_render_idx';
  END IF;

  IF pg_catalog.to_regclass('public.mc_ai_repair_work_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_ai_repair_work_idx ON public.momentcircuit_ai_repair_queue USING btree (work_order_id, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_ai_repair_work_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_ai_repair_work_idx ON public.momentcircuit_ai_repair_queue USING btree (work_order_id, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_ai_repair_work_idx';
  END IF;

  IF pg_catalog.to_regclass('public.mc_creative_quality_work_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_creative_quality_work_idx ON public.momentcircuit_creative_quality_audits USING btree (work_order_id, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_creative_quality_work_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_creative_quality_work_idx ON public.momentcircuit_creative_quality_audits USING btree (work_order_id, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_creative_quality_work_idx';
  END IF;

  IF pg_catalog.to_regclass('public.mc_moment_bank_campaign_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_moment_bank_campaign_idx ON public.momentcircuit_moment_bank_reviews USING btree (generation, campaign_contract_id, platform, selection_state, ideal_score DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_moment_bank_campaign_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_moment_bank_campaign_idx ON public.momentcircuit_moment_bank_reviews USING btree (generation, campaign_contract_id, platform, selection_state, ideal_score DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_moment_bank_campaign_idx';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_clip_identity') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE UNIQUE INDEX mc_v4_clip_identity ON public.momentcircuit_v4_work USING btree (candidate_moment_id, platform, brief_version) WHERE (work_kind = 'clip'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_clip_identity') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE UNIQUE INDEX mc_v4_clip_identity ON public.momentcircuit_v4_work USING btree (candidate_moment_id, platform, brief_version) WHERE (work_kind = ''clip''::text)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_clip_identity';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_edit_plans_work') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_edit_plans_work ON public.momentcircuit_v4_edit_plans USING btree (work_id, revision DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_edit_plans_work') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_edit_plans_work ON public.momentcircuit_v4_edit_plans USING btree (work_id, revision DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_edit_plans_work';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_exact_final_media') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_exact_final_media ON public.momentcircuit_v4_exact_final_qc USING btree (artifact_id, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_exact_final_media') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_exact_final_media ON public.momentcircuit_v4_exact_final_qc USING btree (artifact_id, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_exact_final_media';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_first_plan_exact_segment') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE UNIQUE INDEX mc_v4_first_plan_exact_segment ON public.momentcircuit_v4_edit_plans USING btree (platform, segment_sha256) WHERE (revision = 1);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_first_plan_exact_segment') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE UNIQUE INDEX mc_v4_first_plan_exact_segment ON public.momentcircuit_v4_edit_plans USING btree (platform, segment_sha256) WHERE (revision = 1)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_first_plan_exact_segment';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_jobs_claim') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_jobs_claim ON public.momentcircuit_v4_jobs USING btree (kind, not_before, created_at) WHERE (status = ANY (ARRAY['QUEUED'::text, 'RETRY'::text, 'LEASED'::text]));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_jobs_claim') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_jobs_claim ON public.momentcircuit_v4_jobs USING btree (kind, not_before, created_at) WHERE (status = ANY (ARRAY[''QUEUED''::text, ''RETRY''::text, ''LEASED''::text]))') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_jobs_claim';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_jobs_work') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_jobs_work ON public.momentcircuit_v4_jobs USING btree (work_id, created_at);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_jobs_work') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_jobs_work ON public.momentcircuit_v4_jobs USING btree (work_id, created_at)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_jobs_work';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_moments_source') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_moments_source ON public.momentcircuit_v4_moments USING btree (source_work_id);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_moments_source') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_moments_source ON public.momentcircuit_v4_moments USING btree (source_work_id)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_moments_source';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_qc_latest') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_qc_latest ON public.momentcircuit_v4_qc_verdicts USING btree (artifact_id, seq DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_qc_latest') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_qc_latest ON public.momentcircuit_v4_qc_verdicts USING btree (artifact_id, seq DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_qc_latest';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_ready_work') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_ready_work ON public.momentcircuit_v4_ready_assets USING btree (work_id, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_ready_work') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_ready_work ON public.momentcircuit_v4_ready_assets USING btree (work_id, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_ready_work';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_render_media_request_history') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_render_media_request_history ON public.momentcircuit_v4_rendered_media USING btree (render_request_id, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_render_media_request_history') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_render_media_request_history ON public.momentcircuit_v4_rendered_media USING btree (render_request_id, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_render_media_request_history';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_segment_object') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE UNIQUE INDEX mc_v4_segment_object ON public.momentcircuit_v4_segment_assets USING btree (storage_bucket, storage_path);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_segment_object') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE UNIQUE INDEX mc_v4_segment_object ON public.momentcircuit_v4_segment_assets USING btree (storage_bucket, storage_path)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_segment_object';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_work_current_artifact') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_work_current_artifact ON public.momentcircuit_v4_work USING btree (current_artifact_id) WHERE (current_artifact_id IS NOT NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_work_current_artifact') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_work_current_artifact ON public.momentcircuit_v4_work USING btree (current_artifact_id) WHERE (current_artifact_id IS NOT NULL)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_work_current_artifact';
  END IF;

  IF pg_catalog.to_regclass('public.mc_v4_work_parent_source') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX mc_v4_work_parent_source ON public.momentcircuit_v4_work USING btree (parent_source_work_id) WHERE (parent_source_work_id IS NOT NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.mc_v4_work_parent_source') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX mc_v4_work_parent_source ON public.momentcircuit_v4_work USING btree (parent_source_work_id) WHERE (parent_source_work_id IS NOT NULL)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: mc_v4_work_parent_source';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans_active_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_campaign_burst_plans_active_idx ON public.momentcircuit_campaign_burst_plans USING btree (generation, platform, phase, updated_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_burst_plans_active_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_campaign_burst_plans_active_idx ON public.momentcircuit_campaign_burst_plans USING btree (generation, platform, phase, updated_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_campaign_burst_plans_active_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_contracts_campaign_brief_generation_uidx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE UNIQUE INDEX momentcircuit_campaign_contracts_campaign_brief_generation_uidx ON public.momentcircuit_campaign_contracts USING btree (campaign_id, brief_hash, generation);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts_campaign_brief_generation_uidx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE UNIQUE INDEX momentcircuit_campaign_contracts_campaign_brief_generation_uidx ON public.momentcircuit_campaign_contracts USING btree (campaign_id, brief_hash, generation)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_campaign_contracts_campaign_brief_generation_uidx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_market_snapshots_latest_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_campaign_market_snapshots_latest_idx ON public.momentcircuit_campaign_market_snapshots USING btree (campaign_id, observed_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_market_snapshots_latest_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_campaign_market_snapshots_latest_idx ON public.momentcircuit_campaign_market_snapshots USING btree (campaign_id, observed_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_campaign_market_snapshots_latest_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_campaign_rankings_stage_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_campaign_rankings_stage_idx ON public.momentcircuit_campaign_rankings USING btree (generation, ranking_stage, rank_order);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings_stage_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_campaign_rankings_stage_idx ON public.momentcircuit_campaign_rankings USING btree (generation, ranking_stage, rank_order)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_campaign_rankings_stage_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_horizon_actions_pending_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_horizon_actions_pending_idx ON public.momentcircuit_horizon_actions USING btree (generation, platform, state, slot_at) WHERE (state = 'PENDING'::text);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions_pending_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_horizon_actions_pending_idx ON public.momentcircuit_horizon_actions USING btree (generation, platform, state, slot_at) WHERE (state = ''PENDING''::text)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_horizon_actions_pending_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_horizon_actions_v4_ready_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_horizon_actions_v4_ready_idx ON public.momentcircuit_horizon_actions USING btree (generation, platform, state, slot_at, v4_ready_asset_id) WHERE (v4_ready_asset_id IS NOT NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions_v4_ready_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_horizon_actions_v4_ready_idx ON public.momentcircuit_horizon_actions USING btree (generation, platform, state, slot_at, v4_ready_asset_id) WHERE (v4_ready_asset_id IS NOT NULL)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_horizon_actions_v4_ready_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_market_candidates_generation_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_market_candidates_generation_idx ON public.momentcircuit_market_candidates USING btree (generation, deep_read_required, triage_state);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_market_candidates_generation_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_market_candidates_generation_idx ON public.momentcircuit_market_candidates USING btree (generation, deep_read_required, triage_state)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_market_candidates_generation_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_provider_readbacks_fresh_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_provider_readbacks_fresh_idx ON public.momentcircuit_provider_readbacks USING btree (platform, scheduled_at, observed_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_provider_readbacks_fresh_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_provider_readbacks_fresh_idx ON public.momentcircuit_provider_readbacks USING btree (platform, scheduled_at, observed_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_provider_readbacks_fresh_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_publication_intents_due_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_publication_intents_due_idx ON public.momentcircuit_publication_intents USING btree (status, scheduled_at);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents_due_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_publication_intents_due_idx ON public.momentcircuit_publication_intents USING btree (status, scheduled_at)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_publication_intents_due_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_publication_intents_public_url_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_publication_intents_public_url_idx ON public.momentcircuit_publication_intents USING btree (public_url) WHERE (public_url IS NOT NULL);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents_public_url_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_publication_intents_public_url_idx ON public.momentcircuit_publication_intents USING btree (public_url) WHERE (public_url IS NOT NULL)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_publication_intents_public_url_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_ready_inventory_status_platform_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_ready_inventory_status_platform_idx ON public.momentcircuit_ready_inventory USING btree (status, platform, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory_status_platform_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_ready_inventory_status_platform_idx ON public.momentcircuit_ready_inventory USING btree (status, platform, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_ready_inventory_status_platform_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_render_jobs_status_created_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_render_jobs_status_created_idx ON public.momentcircuit_render_jobs USING btree (status, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs_status_created_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_render_jobs_status_created_idx ON public.momentcircuit_render_jobs USING btree (status, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_render_jobs_status_created_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_submission_jobs_status_created_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_submission_jobs_status_created_idx ON public.momentcircuit_submission_jobs USING btree (status, created_at DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs_status_created_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_submission_jobs_status_created_idx ON public.momentcircuit_submission_jobs USING btree (status, created_at DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_submission_jobs_status_created_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_trend_signals_current_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_trend_signals_current_idx ON public.momentcircuit_trend_signals USING btree (generation, platform, campaign_id, valid_until DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals_current_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_trend_signals_current_idx ON public.momentcircuit_trend_signals USING btree (generation, platform, campaign_id, valid_until DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_trend_signals_current_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_trend_signals_topic_idx') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE INDEX momentcircuit_trend_signals_topic_idx ON public.momentcircuit_trend_signals USING btree (platform, topic_key, valid_until DESC);
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_trend_signals_topic_idx') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE INDEX momentcircuit_trend_signals_topic_idx ON public.momentcircuit_trend_signals USING btree (platform, topic_key, valid_until DESC)') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_trend_signals_topic_idx';
  END IF;

  IF pg_catalog.to_regclass('public.momentcircuit_v4_active_slot_owner_uniq') IS NULL THEN
    EXECUTE $halyard_recovered_ddl$
CREATE UNIQUE INDEX momentcircuit_v4_active_slot_owner_uniq ON public.momentcircuit_horizon_actions USING btree (generation, platform, slot_at) WHERE ((action_type = 'ARM_V4_READY'::text) AND (state = ANY (ARRAY['IN_PROGRESS'::text, 'DONE'::text])));
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_index where indexrelid=pg_catalog.to_regclass('public.momentcircuit_v4_active_slot_owner_uniq') and indisvalid and indisready and pg_catalog.pg_get_indexdef(indexrelid)='CREATE UNIQUE INDEX momentcircuit_v4_active_slot_owner_uniq ON public.momentcircuit_horizon_actions USING btree (generation, platform, slot_at) WHERE ((action_type = ''ARM_V4_READY''::text) AND (state = ANY (ARRAY[''IN_PROGRESS''::text, ''DONE''::text])))') THEN
    RAISE EXCEPTION 'Recovered MC index differs or is invalid: momentcircuit_v4_active_slot_owner_uniq';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and tgname='trg_momentcircuit_auto_invalidate_exhausted_ready') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_auto_invalidate_exhausted_ready AFTER INSERT OR UPDATE OF failure_scope, state ON momentcircuit_ai_repair_queue FOR EACH ROW EXECUTE FUNCTION momentcircuit_auto_invalidate_exhausted_ready();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ai_repair_queue') and tgname='trg_momentcircuit_auto_invalidate_exhausted_ready' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_auto_invalidate_exhausted_ready AFTER INSERT OR UPDATE OF failure_scope, state ON momentcircuit_ai_repair_queue FOR EACH ROW EXECUTE FUNCTION momentcircuit_auto_invalidate_exhausted_ready()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_auto_invalidate_exhausted_ready';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and tgname='momentcircuit_campaign_contract_write_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_campaign_contract_write_guard BEFORE INSERT OR UPDATE ON momentcircuit_campaign_contracts FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_campaign_contract_write();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and tgname='momentcircuit_campaign_contract_write_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_campaign_contract_write_guard BEFORE INSERT OR UPDATE ON momentcircuit_campaign_contracts FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_campaign_contract_write()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_campaign_contract_write_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and tgname='momentcircuit_capture_exclusion_from_contract') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_capture_exclusion_from_contract AFTER INSERT OR UPDATE ON momentcircuit_campaign_contracts FOR EACH ROW EXECUTE FUNCTION momentcircuit_capture_campaign_exclusion();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and tgname='momentcircuit_capture_exclusion_from_contract' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_capture_exclusion_from_contract AFTER INSERT OR UPDATE ON momentcircuit_campaign_contracts FOR EACH ROW EXECUTE FUNCTION momentcircuit_capture_campaign_exclusion()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_capture_exclusion_from_contract';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and tgname='momentcircuit_guard_exclusion_contract') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_guard_exclusion_contract BEFORE INSERT OR UPDATE ON momentcircuit_campaign_contracts FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_campaign_exclusion();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_contracts') and tgname='momentcircuit_guard_exclusion_contract' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_guard_exclusion_contract BEFORE INSERT OR UPDATE ON momentcircuit_campaign_contracts FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_campaign_exclusion()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_guard_exclusion_contract';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and tgname='momentcircuit_capture_exclusion_from_ranking') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_capture_exclusion_from_ranking AFTER INSERT OR UPDATE ON momentcircuit_campaign_rankings FOR EACH ROW EXECUTE FUNCTION momentcircuit_capture_campaign_exclusion();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and tgname='momentcircuit_capture_exclusion_from_ranking' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_capture_exclusion_from_ranking AFTER INSERT OR UPDATE ON momentcircuit_campaign_rankings FOR EACH ROW EXECUTE FUNCTION momentcircuit_capture_campaign_exclusion()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_capture_exclusion_from_ranking';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and tgname='momentcircuit_guard_exclusion_ranking') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_guard_exclusion_ranking BEFORE INSERT OR UPDATE ON momentcircuit_campaign_rankings FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_campaign_exclusion();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_campaign_rankings') and tgname='momentcircuit_guard_exclusion_ranking' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_guard_exclusion_ranking BEFORE INSERT OR UPDATE ON momentcircuit_campaign_rankings FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_campaign_exclusion()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_guard_exclusion_ranking';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and tgname='momentcircuit_guard_verified_source_layout_trg') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_guard_verified_source_layout_trg BEFORE UPDATE ON momentcircuit_candidate_moments FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_verified_source_layout();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_candidate_moments') and tgname='momentcircuit_guard_verified_source_layout_trg' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_guard_verified_source_layout_trg BEFORE UPDATE ON momentcircuit_candidate_moments FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_verified_source_layout()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_guard_verified_source_layout_trg';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and tgname='mc_ai_caption_package_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_ai_caption_package_guard BEFORE INSERT OR UPDATE ON momentcircuit_caption_packages FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_ai_caption_package();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_caption_packages') and tgname='mc_ai_caption_package_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_ai_caption_package_guard BEFORE INSERT OR UPDATE ON momentcircuit_caption_packages FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_ai_caption_package()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_ai_caption_package_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='aaa_momentcircuit_prepare_v4_text') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER aaa_momentcircuit_prepare_v4_text BEFORE INSERT OR UPDATE OF status, payload ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_prepare_v4_work_order_text();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='aaa_momentcircuit_prepare_v4_text' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER aaa_momentcircuit_prepare_v4_text BEFORE INSERT OR UPDATE OF status, payload ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_prepare_v4_work_order_text()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: aaa_momentcircuit_prepare_v4_text';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='mc_caption_artifact_token_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_caption_artifact_token_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_caption_artifact_tokens();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='mc_caption_artifact_token_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_caption_artifact_token_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_caption_artifact_tokens()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_caption_artifact_token_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='mc_caption_payload_before_render') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_caption_payload_before_render BEFORE INSERT OR UPDATE OF status ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_caption_payload_before_render();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='mc_caption_payload_before_render' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_caption_payload_before_render BEFORE INSERT OR UPDATE OF status ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_caption_payload_before_render()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_caption_payload_before_render';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='mc_source_story_match_work_order_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_source_story_match_work_order_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_source_story_match();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='mc_source_story_match_work_order_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_source_story_match_work_order_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_source_story_match()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_source_story_match_work_order_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='momentcircuit_reset_prepare_dispatch_on_plan_invalidation_trg') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_reset_prepare_dispatch_on_plan_invalidation_trg AFTER UPDATE ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_reset_prepare_dispatch_on_plan_invalidation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='momentcircuit_reset_prepare_dispatch_on_plan_invalidation_trg' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_reset_prepare_dispatch_on_plan_invalidation_trg AFTER UPDATE ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_reset_prepare_dispatch_on_plan_invalidation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_reset_prepare_dispatch_on_plan_invalidation_trg';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='momentcircuit_work_order_brief_content_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_work_order_brief_content_guard BEFORE INSERT OR UPDATE OF status, candidate_moment_id, campaign_contract_id ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_work_order_brief_content();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='momentcircuit_work_order_brief_content_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_work_order_brief_content_guard BEFORE INSERT OR UPDATE OF status, candidate_moment_id, campaign_contract_id ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_work_order_brief_content()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_work_order_brief_content_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='trg_momentcircuit_active_work_candidate_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_active_work_candidate_guard BEFORE INSERT OR UPDATE OF status, candidate_moment_id, campaign_contract_id ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_active_work_order_candidate();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_creative_work_orders') and tgname='trg_momentcircuit_active_work_candidate_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_active_work_candidate_guard BEFORE INSERT OR UPDATE OF status, candidate_moment_id, campaign_contract_id ON momentcircuit_creative_work_orders FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_active_work_order_candidate()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_active_work_candidate_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and tgname='mc_horizon_action_idempotency') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_horizon_action_idempotency BEFORE INSERT ON momentcircuit_horizon_actions FOR EACH ROW EXECUTE FUNCTION momentcircuit_horizon_action_idempotency();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and tgname='mc_horizon_action_idempotency' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_horizon_action_idempotency BEFORE INSERT ON momentcircuit_horizon_actions FOR EACH ROW EXECUTE FUNCTION momentcircuit_horizon_action_idempotency()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_horizon_action_idempotency';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and tgname='trg_momentcircuit_trend_action_completion') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_trend_action_completion BEFORE UPDATE OF state, payload ON momentcircuit_horizon_actions FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_trend_action_completion();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and tgname='trg_momentcircuit_trend_action_completion' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_trend_action_completion BEFORE UPDATE OF state, payload ON momentcircuit_horizon_actions FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_trend_action_completion()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_trend_action_completion';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and tgname='trg_momentcircuit_youtube_arm_contract') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_youtube_arm_contract BEFORE INSERT OR UPDATE OF payload, action_type, ready_inventory_id, platform ON momentcircuit_horizon_actions FOR EACH ROW EXECUTE FUNCTION momentcircuit_enforce_youtube_arm_contract();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_horizon_actions') and tgname='trg_momentcircuit_youtube_arm_contract' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_youtube_arm_contract BEFORE INSERT OR UPDATE OF payload, action_type, ready_inventory_id, platform ON momentcircuit_horizon_actions FOR EACH ROW EXECUTE FUNCTION momentcircuit_enforce_youtube_arm_contract()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_youtube_arm_contract';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and tgname='momentcircuit_publication_intent_enqueue') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_publication_intent_enqueue BEFORE INSERT OR UPDATE OF public_url, published_at, status ON momentcircuit_publication_intents FOR EACH ROW EXECUTE FUNCTION momentcircuit_enqueue_submission_from_intent();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and tgname='momentcircuit_publication_intent_enqueue' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_publication_intent_enqueue BEFORE INSERT OR UPDATE OF public_url, published_at, status ON momentcircuit_publication_intents FOR EACH ROW EXECUTE FUNCTION momentcircuit_enqueue_submission_from_intent()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_publication_intent_enqueue';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and tgname='trg_momentcircuit_link_ready_reservation_from_intent') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_link_ready_reservation_from_intent AFTER INSERT OR UPDATE OF provider_uuid, scheduled_at, status, provider_payload ON momentcircuit_publication_intents FOR EACH ROW EXECUTE FUNCTION momentcircuit_link_ready_reservation_from_intent();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_publication_intents') and tgname='trg_momentcircuit_link_ready_reservation_from_intent' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_link_ready_reservation_from_intent AFTER INSERT OR UPDATE OF provider_uuid, scheduled_at, status, provider_payload ON momentcircuit_publication_intents FOR EACH ROW EXECUTE FUNCTION momentcircuit_link_ready_reservation_from_intent()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_link_ready_reservation_from_intent';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_ai_qc_ready_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_ai_qc_ready_guard BEFORE INSERT OR UPDATE OF status, render_job_id ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_ai_qc_before_ready();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_ai_qc_ready_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_ai_qc_ready_guard BEFORE INSERT OR UPDATE OF status, render_job_id ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_ai_qc_before_ready()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_ai_qc_ready_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_caption_package_ready_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_caption_package_ready_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_caption_package_required_before_ready();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_caption_package_ready_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_caption_package_ready_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_caption_package_required_before_ready()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_caption_package_ready_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_forensic_frame_ready_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_forensic_frame_ready_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_forensic_frame_required_before_ready();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_forensic_frame_ready_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_forensic_frame_ready_guard BEFORE INSERT OR UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_forensic_frame_required_before_ready()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_forensic_frame_ready_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_profile_requirements_arm_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER mc_profile_requirements_arm_guard BEFORE UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_profile_requirements_before_arm();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='mc_profile_requirements_arm_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER mc_profile_requirements_arm_guard BEFORE UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_profile_requirements_before_arm()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: mc_profile_requirements_arm_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='momentcircuit_ready_inventory_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_ready_inventory_guard BEFORE INSERT OR UPDATE OF status, provider_uuid, scheduled_at, valid_until ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_ready_inventory();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='momentcircuit_ready_inventory_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_ready_inventory_guard BEFORE INSERT OR UPDATE OF status, provider_uuid, scheduled_at, valid_until ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_ready_inventory()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_ready_inventory_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='trg_momentcircuit_guard_schedule_safety_before_arm') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_guard_schedule_safety_before_arm BEFORE UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_schedule_safety_before_arm();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_ready_inventory') and tgname='trg_momentcircuit_guard_schedule_safety_before_arm' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_guard_schedule_safety_before_arm BEFORE UPDATE OF status ON momentcircuit_ready_inventory FOR EACH ROW EXECUTE FUNCTION momentcircuit_guard_schedule_safety_before_arm()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_guard_schedule_safety_before_arm';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='momentcircuit_ai_qc_on_render_ready_insert') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_ai_qc_on_render_ready_insert AFTER INSERT ON momentcircuit_render_jobs FOR EACH ROW WHEN (new.status = 'ready'::text) EXECUTE FUNCTION invoke_momentcircuit_ai_qc();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='momentcircuit_ai_qc_on_render_ready_insert' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_ai_qc_on_render_ready_insert AFTER INSERT ON momentcircuit_render_jobs FOR EACH ROW WHEN (new.status = ''ready''::text) EXECUTE FUNCTION invoke_momentcircuit_ai_qc()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_ai_qc_on_render_ready_insert';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='momentcircuit_ai_qc_on_render_ready_update') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_ai_qc_on_render_ready_update AFTER UPDATE OF status ON momentcircuit_render_jobs FOR EACH ROW WHEN (new.status = 'ready'::text AND old.status IS DISTINCT FROM new.status) EXECUTE FUNCTION invoke_momentcircuit_ai_qc();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='momentcircuit_ai_qc_on_render_ready_update' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_ai_qc_on_render_ready_update AFTER UPDATE OF status ON momentcircuit_render_jobs FOR EACH ROW WHEN (new.status = ''ready''::text AND old.status IS DISTINCT FROM new.status) EXECUTE FUNCTION invoke_momentcircuit_ai_qc()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_ai_qc_on_render_ready_update';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='momentcircuit_render_on_queued_insert') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_render_on_queued_insert AFTER INSERT ON momentcircuit_render_jobs FOR EACH ROW WHEN (new.status = 'queued'::text) EXECUTE FUNCTION invoke_momentcircuit_render_job();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='momentcircuit_render_on_queued_insert' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_render_on_queued_insert AFTER INSERT ON momentcircuit_render_jobs FOR EACH ROW WHEN (new.status = ''queued''::text) EXECUTE FUNCTION invoke_momentcircuit_render_job()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_render_on_queued_insert';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='trg_momentcircuit_render_source_caption_policy_v2') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER trg_momentcircuit_render_source_caption_policy_v2 BEFORE INSERT OR UPDATE OF payload ON momentcircuit_render_jobs FOR EACH ROW EXECUTE FUNCTION momentcircuit_enforce_source_caption_policy_on_render_v2();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and tgname='trg_momentcircuit_render_source_caption_policy_v2' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER trg_momentcircuit_render_source_caption_policy_v2 BEFORE INSERT OR UPDATE OF payload ON momentcircuit_render_jobs FOR EACH ROW EXECUTE FUNCTION momentcircuit_enforce_source_caption_policy_on_render_v2()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: trg_momentcircuit_render_source_caption_policy_v2';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and tgname='momentcircuit_submission_job_insert') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_submission_job_insert AFTER INSERT ON momentcircuit_submission_jobs FOR EACH ROW WHEN (new.status = 'queued'::text) EXECUTE FUNCTION invoke_momentcircuit_submission_job();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and tgname='momentcircuit_submission_job_insert' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_submission_job_insert AFTER INSERT ON momentcircuit_submission_jobs FOR EACH ROW WHEN (new.status = ''queued''::text) EXECUTE FUNCTION invoke_momentcircuit_submission_job()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_submission_job_insert';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and tgname='momentcircuit_submission_job_retry') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_submission_job_retry AFTER UPDATE OF status ON momentcircuit_submission_jobs FOR EACH ROW WHEN (new.status = 'queued'::text AND old.status IS DISTINCT FROM new.status) EXECUTE FUNCTION invoke_momentcircuit_submission_job();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and tgname='momentcircuit_submission_job_retry' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_submission_job_retry AFTER UPDATE OF status ON momentcircuit_submission_jobs FOR EACH ROW WHEN (new.status = ''queued''::text AND old.status IS DISTINCT FROM new.status) EXECUTE FUNCTION invoke_momentcircuit_submission_job()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_submission_job_retry';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and tgname='momentcircuit_v4_artifact_source_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_artifact_source_guard BEFORE INSERT ON momentcircuit_v4_artifacts FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_artifact_source();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and tgname='momentcircuit_v4_artifact_source_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_artifact_source_guard BEFORE INSERT ON momentcircuit_v4_artifacts FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_artifact_source()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_artifact_source_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and tgname='momentcircuit_v4_live_artifact_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_live_artifact_guard BEFORE INSERT ON momentcircuit_v4_artifacts FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_live_asset();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_artifacts') and tgname='momentcircuit_v4_live_artifact_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_live_artifact_guard BEFORE INSERT ON momentcircuit_v4_artifacts FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_live_asset()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_live_artifact_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and tgname='momentcircuit_v4_edit_plan_immutable') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_edit_plan_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_edit_plans FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_edit_plans') and tgname='momentcircuit_v4_edit_plan_immutable' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_edit_plan_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_edit_plans FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_edit_plan_immutable';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_editorial_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_editorial_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_editorial_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_editorial_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_editorial_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_editorial_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_editorial_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_empty_mining_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_empty_mining_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_empty_mining();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_empty_mining_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_empty_mining_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_empty_mining()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_empty_mining_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_exact_qc_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_exact_qc_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_exact_qc_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_exact_qc_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_exact_qc_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_exact_qc_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_exact_qc_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_failed_render_spec_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_failed_render_spec_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_failed_render_spec();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_failed_render_spec_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_failed_render_spec_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_failed_render_spec()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_failed_render_spec_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_live_clip_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_live_clip_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_live_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_live_clip_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_live_clip_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_live_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_live_clip_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_prepared_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_prepared_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_prepared_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_prepared_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_prepared_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_prepared_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_prepared_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_qc_start_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_qc_start_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_qc_start_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_qc_start_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_qc_start_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_qc_start_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_qc_start_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_ready_confirmation_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_ready_confirmation_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_ready_confirmation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_ready_confirmation_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_ready_confirmation_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_ready_confirmation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_ready_confirmation_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_ready_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_ready_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_ready_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_ready_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_ready_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_ready_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_ready_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_ready_event_quality_circuit') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_ready_event_quality_circuit BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_quality_circuit_ready();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_ready_event_quality_circuit' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_ready_event_quality_circuit BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_quality_circuit_ready()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_ready_event_quality_circuit';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_render_duration_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_render_duration_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_render_duration();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_render_duration_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_render_duration_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_render_duration()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_render_duration_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_render_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_render_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_render_events();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_render_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_render_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_render_events()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_render_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_repair_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_repair_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_repair_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_repair_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_repair_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_repair_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_repair_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_repair_no_change_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_repair_no_change_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_repair_no_change();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_repair_no_change_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_repair_no_change_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_repair_no_change()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_repair_no_change_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_source_ready_current_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_source_ready_current_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_source_intake_current();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_source_ready_current_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_source_ready_current_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_source_intake_current()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_source_ready_current_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_source_ready_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_source_ready_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_source_ready_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_source_ready_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_source_ready_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_source_ready_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_source_ready_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_systemic_rerender_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_systemic_rerender_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_systemic_rerender_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_systemic_rerender_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_systemic_rerender_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_systemic_rerender_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_systemic_rerender_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_visual_event_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_visual_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_visual_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_events') and tgname='momentcircuit_v4_visual_event_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_visual_event_guard BEFORE INSERT ON momentcircuit_v4_events FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_visual_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_visual_event_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and tgname='momentcircuit_v4_exact_final_qc_immutable') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_exact_final_qc_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_exact_final_qc FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_exact_final_qc') and tgname='momentcircuit_v4_exact_final_qc_immutable' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_exact_final_qc_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_exact_final_qc FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_exact_final_qc_immutable';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and tgname='momentcircuit_v4_mined_window_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_mined_window_guard BEFORE INSERT ON momentcircuit_v4_moments FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_mined_window();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_moments') and tgname='momentcircuit_v4_mined_window_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_mined_window_guard BEFORE INSERT ON momentcircuit_v4_moments FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_mined_window()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_mined_window_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and tgname='momentcircuit_v4_ready_asset_immutable') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_ready_asset_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_ready_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and tgname='momentcircuit_v4_ready_asset_immutable' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_ready_asset_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_ready_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_ready_asset_immutable';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and tgname='momentcircuit_v4_ready_asset_quality_circuit') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_ready_asset_quality_circuit BEFORE INSERT ON momentcircuit_v4_ready_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_quality_circuit_ready();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_ready_assets') and tgname='momentcircuit_v4_ready_asset_quality_circuit' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_ready_asset_quality_circuit BEFORE INSERT ON momentcircuit_v4_ready_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_quality_circuit_ready()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_ready_asset_quality_circuit';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and tgname='momentcircuit_v4_render_request_immutable') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_render_request_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_render_requests FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_render_requests') and tgname='momentcircuit_v4_render_request_immutable' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_render_request_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_render_requests FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_render_request_immutable';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and tgname='momentcircuit_v4_rendered_media_immutable') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_rendered_media_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_rendered_media FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_rendered_media') and tgname='momentcircuit_v4_rendered_media_immutable' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_rendered_media_immutable BEFORE DELETE OR UPDATE ON momentcircuit_v4_rendered_media FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_reject_receipt_mutation()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_rendered_media_immutable';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and tgname='momentcircuit_v4_live_segment_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_live_segment_guard BEFORE INSERT ON momentcircuit_v4_segment_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_live_asset();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and tgname='momentcircuit_v4_live_segment_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_live_segment_guard BEFORE INSERT ON momentcircuit_v4_segment_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_live_asset()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_live_segment_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and tgname='momentcircuit_v4_segment_source_asset_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_segment_source_asset_guard BEFORE INSERT ON momentcircuit_v4_segment_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_segment_source_asset();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_segment_assets') and tgname='momentcircuit_v4_segment_source_asset_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_segment_source_asset_guard BEFORE INSERT ON momentcircuit_v4_segment_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_segment_source_asset()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_segment_source_asset_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and tgname='momentcircuit_v4_source_asset_current_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_source_asset_current_guard BEFORE INSERT ON momentcircuit_v4_source_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_source_intake_current();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_source_assets') and tgname='momentcircuit_v4_source_asset_current_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_source_asset_current_guard BEFORE INSERT ON momentcircuit_v4_source_assets FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_source_intake_current()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_source_asset_current_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_clip_contract_handoff') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_clip_contract_handoff AFTER INSERT ON momentcircuit_v4_work FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_materialize_clip_contract();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_clip_contract_handoff' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_clip_contract_handoff AFTER INSERT ON momentcircuit_v4_work FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_materialize_clip_contract()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_clip_contract_handoff';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_clip_moment_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_clip_moment_guard BEFORE INSERT ON momentcircuit_v4_work FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_moment();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_clip_moment_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_clip_moment_guard BEFORE INSERT ON momentcircuit_v4_work FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_clip_moment()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_clip_moment_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_transition_event_required') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE CONSTRAINT TRIGGER momentcircuit_v4_transition_event_required AFTER UPDATE ON momentcircuit_v4_work DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (old.state IS DISTINCT FROM new.state OR old.state_version IS DISTINCT FROM new.state_version) EXECUTE FUNCTION momentcircuit_v4_require_transition_event();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_transition_event_required' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE CONSTRAINT TRIGGER momentcircuit_v4_transition_event_required AFTER UPDATE ON momentcircuit_v4_work DEFERRABLE INITIALLY DEFERRED FOR EACH ROW WHEN (old.state IS DISTINCT FROM new.state OR old.state_version IS DISTINCT FROM new.state_version) EXECUTE FUNCTION momentcircuit_v4_require_transition_event()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_transition_event_required';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_work_identity_guard') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE TRIGGER momentcircuit_v4_work_identity_guard BEFORE UPDATE ON momentcircuit_v4_work FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_work_identity();
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_trigger where tgrelid=pg_catalog.to_regclass('public.momentcircuit_v4_work') and tgname='momentcircuit_v4_work_identity_guard' and tgenabled='O' and pg_catalog.pg_get_triggerdef(oid,true)='CREATE TRIGGER momentcircuit_v4_work_identity_guard BEFORE UPDATE ON momentcircuit_v4_work FOR EACH ROW EXECUTE FUNCTION momentcircuit_v4_guard_work_identity()') THEN
    RAISE EXCEPTION 'Recovered MC trigger differs or is disabled: momentcircuit_v4_work_identity_guard';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_policy where polrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and polname='admin_all') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE POLICY "admin_all" ON public."momentcircuit_render_jobs" FOR ALL TO PUBLIC USING (is_admin()) WITH CHECK (is_admin());
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_policy where polrelid=pg_catalog.to_regclass('public.momentcircuit_render_jobs') and polname='admin_all' and polcmd='*' and polpermissive and polroles=array[0]::oid[] and pg_catalog.pg_get_expr(polqual,polrelid)='is_admin()' and pg_catalog.pg_get_expr(polwithcheck,polrelid)='is_admin()') THEN
    RAISE EXCEPTION 'Recovered MC policy differs: momentcircuit_render_jobs.admin_all';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_policy where polrelid=pg_catalog.to_regclass('public.momentcircuit_runtime_receipts') and polname='admin_all') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE POLICY "admin_all" ON public."momentcircuit_runtime_receipts" FOR ALL TO PUBLIC USING (is_admin()) WITH CHECK (is_admin());
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_policy where polrelid=pg_catalog.to_regclass('public.momentcircuit_runtime_receipts') and polname='admin_all' and polcmd='*' and polpermissive and polroles=array[0]::oid[] and pg_catalog.pg_get_expr(polqual,polrelid)='is_admin()' and pg_catalog.pg_get_expr(polwithcheck,polrelid)='is_admin()') THEN
    RAISE EXCEPTION 'Recovered MC policy differs: momentcircuit_runtime_receipts.admin_all';
  END IF;

  IF not exists(select 1 from pg_catalog.pg_policy where polrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and polname='admin_all') THEN
    EXECUTE $halyard_recovered_ddl$
CREATE POLICY "admin_all" ON public."momentcircuit_submission_jobs" FOR ALL TO PUBLIC USING (is_admin()) WITH CHECK (is_admin());
$halyard_recovered_ddl$;
  ELSIF NOT exists(select 1 from pg_catalog.pg_policy where polrelid=pg_catalog.to_regclass('public.momentcircuit_submission_jobs') and polname='admin_all' and polcmd='*' and polpermissive and polroles=array[0]::oid[] and pg_catalog.pg_get_expr(polqual,polrelid)='is_admin()' and pg_catalog.pg_get_expr(polwithcheck,polrelid)='is_admin()') THEN
    RAISE EXCEPTION 'Recovered MC policy differs: momentcircuit_submission_jobs.admin_all';
  END IF;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_qc_reports" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_ai_repair_queue" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_caption_packages" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_creative_quality_audits" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_forensic_frame_reviews" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_horizon_actions" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_moment_bank_reviews" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_performance_observations" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_prepare_dispatches" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_provider_identities" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_quality_circuit_breakers" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_render_jobs" FORCE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_runtime_receipts" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_runtime_receipts" FORCE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_submission_jobs" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_submission_jobs" FORCE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_trend_signals" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_artifacts" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_brief_observations" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_current_contract" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_edit_plans" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_events" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_exact_final_qc" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_jobs" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_moments" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_qc_verdicts" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_quality_circuits" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_ready_assets" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_render_requests" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_rendered_media" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_segment_assets" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_assets" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_probes" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_source_requests" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  EXECUTE $halyard_recovered_ddl$
ALTER TABLE public."momentcircuit_v4_work" ENABLE ROW LEVEL SECURITY;
$halyard_recovered_ddl$;

  FOREACH target IN ARRAY new_functions LOOP
    FOR acl IN SELECT a.grantee FROM pg_catalog.pg_proc p,
      LATERAL pg_catalog.aclexplode(COALESCE(p.proacl, pg_catalog.acldefault('f',p.proowner))) a
      WHERE p.oid=pg_catalog.to_regprocedure(target) AND a.grantee<>p.proowner
    LOOP
      EXECUTE 'REVOKE ALL ON FUNCTION ' || target || ' FROM ' ||
        CASE WHEN acl.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.quote_ident(pg_catalog.pg_get_userbyid(acl.grantee)) END;
    END LOOP;
  END LOOP;
  FOREACH target IN ARRAY new_tables LOOP
    FOR acl IN SELECT a.grantee FROM pg_catalog.pg_class c,
      LATERAL pg_catalog.aclexplode(COALESCE(c.relacl, pg_catalog.acldefault('r',c.relowner))) a
      WHERE c.oid=pg_catalog.to_regclass('public.'||target) AND a.grantee<>c.relowner
    LOOP
      EXECUTE pg_catalog.format('REVOKE ALL ON TABLE public.%I FROM %s', target,
        CASE WHEN acl.grantee=0 THEN 'PUBLIC' ELSE pg_catalog.quote_ident(pg_catalog.pg_get_userbyid(acl.grantee)) END);
    END LOOP;
  END LOOP;

  -- Preserve existing definitions/custom grants, but enforce captured private
  -- API access instead of inheriting PUBLIC function EXECUTE defaults.
  FOREACH target IN ARRAY target_functions LOOP
    EXECUTE 'REVOKE ALL ON FUNCTION ' || target || ' FROM PUBLIC';
    FOREACH api_role IN ARRAY ARRAY['anon','authenticated'] LOOP
      IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname=api_role) THEN
        EXECUTE pg_catalog.format('REVOKE ALL ON FUNCTION %s FROM %I',target,api_role);
      END IF;
    END LOOP;
  END LOOP;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.invoke_momentcircuit_render_job() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.invoke_momentcircuit_submission_job() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_enqueue_submission_from_intent() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_campaign_contract_write() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_ready_inventory() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_budget_health(text, timestamp with time zone) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_consecutive_campaign_posts(text, timestamp with time zone, text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_batch_allocation_decision(text, integer, integer, numeric, boolean, boolean) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_capture_campaign_exclusion() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_campaign_exclusion() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_platform_supply_health() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_platform_campaign_value(jsonb, numeric) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_platform_bonus_from_health(jsonb, jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_work_order_brief_content() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_work_order_publish_quality(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_ideal_moment_score(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_moment_hard_gate(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_moment_bank_health(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_caption_package_required_before_ready() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_profile_requirements_before_arm() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_render_requires_overlay(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_source_story_match() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_overlay_text_is_clean(text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_caption_artifact_tokens() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_forensic_frame_pass(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_forensic_frame_required_before_ready() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_caption_cues_are_structurally_safe(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_ai_qc_passes(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_ai_qc_before_ready() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_ai_caption_package() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_burned_text_font_safe(text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_renderer_base_url() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.invoke_momentcircuit_ai_qc() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_sanitize_burned_text(text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_split_caption_text(text, integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_normalize_caption_cues(jsonb, integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_prepare_v4_work_order_text() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_render_worker_endpoint() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_worker_headers() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_caption_payload_before_render() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_readback_is_armed(jsonb, timestamp with time zone, timestamp with time zone) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_render_safe_caption_cues(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_render_segment_for_dispatch(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_horizon_action_idempotency() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_creative_failure_count(text, text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_quality_lane_open(text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_mode_decision(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_can_schedule(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_sponsored_disclosure_route_ready(text, jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_enforce_youtube_arm_contract() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_ready_schedule_safety(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_true_creative_repair_count(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_schedule_safety_before_arm() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_link_ready_reservation_from_intent() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_invalidate_exhausted_ready_for_work_order(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_auto_invalidate_exhausted_ready() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_youtube_ready_transport_decision(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_youtube_disclosure_capability_proven() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_ready_schedulability(uuid, timestamp with time zone) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_verified_source_layout() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_live_campaign_priority(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_learning_policy_decision(integer, integer, integer, integer, integer, integer, numeric) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_learning_signal(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_candidate_brief_content_compatible(uuid, uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_work_order_candidate_gate(uuid, uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_active_work_order_candidate() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_editorial_hit_score(jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_trend_signal(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_source_hit_density(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_editorial_trait_signal(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_editorial_thesis_signal(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_early_campaign_signal(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_editorial_candidate_value(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_editorial_treatment_decision(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_editorial_v3_gate(uuid, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_work_order_editorial_v3_gate(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_reset_prepare_dispatch_on_plan_invalidation() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_work_order_campaign_spec_gate(uuid, uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_render_segment_for_source(jsonb, jsonb) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_artifact_validity_static(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_ready_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_work_identity() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_enforce_source_caption_policy_on_render_v2() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_clip_moment() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_visual_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_artifact_source() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_source_ready_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_segment_source_asset() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_current_source_request(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_source_intake_current() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_mined_window() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_materialize_clip_contract() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_assert_clip_live(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_clip_live_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_clip_live_asset() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_artifact_validity(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_empty_mining() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_visual_observations_valid(jsonb, numeric, numeric) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_editorial_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_reject_receipt_mutation() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_prepared_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_duplicate_editorial_plan(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_render_events() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_brief_effective_until(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_qc_start_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_exact_qc_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_ready_confirmation() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_quality_circuit_open(text, text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_quality_circuit_ready() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_repair_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_repair_no_change() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_render_duration_headroom(numeric, numeric, numeric) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_render_duration() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_failed_render_spec() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_guard_systemic_rerender_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_v4_require_transition_event() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_source_adapter_contract_health(uuid) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_absolute_growth_gate(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_trend_refresh_due(text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_enqueue_trend_refresh_actions() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_market_trend_refresh_due(integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_enqueue_market_trend_refresh_actions(integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_portfolio_health() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_portfolio_pressure_tick() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_guard_trend_action_completion() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_intelligence_shortlist(integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_enqueue_campaign_rotation_actions(integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_story_platform_consumed(uuid, text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_reconcile_campaign_rotation_actions() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_trend_cloud_reconcile_tick(integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_rotation_integrity_health() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_deep_read_cloud_reconcile_tick(integer) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_reconcile_platform_trend_actions() TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_floor_attainability(numeric, numeric, numeric, numeric, numeric) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_cash_model(numeric, numeric, numeric, numeric, numeric, numeric, numeric, numeric) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_view_forecast(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_campaign_economic_value(text, text) TO service_role';
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT EXECUTE ON FUNCTION public.momentcircuit_live_campaign_growth_priority(uuid, text) TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ai_qc_reports" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ai_qc_reports" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ai_qc_reports" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_ai_qc_reports" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ai_repair_queue" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ai_repair_queue" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ai_repair_queue" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_ai_repair_queue" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_burst_plans" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_burst_plans" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_burst_plans" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_campaign_burst_plans" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_contracts" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_contracts" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_contracts" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_campaign_contracts" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_exclusions" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_exclusions" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_exclusions" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_campaign_exclusions" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_market_snapshots" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_market_snapshots" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_market_snapshots" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_campaign_market_snapshots" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_rankings" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_rankings" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_campaign_rankings" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_campaign_rankings" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_candidate_moments" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_candidate_moments" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_candidate_moments" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_candidate_moments" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_caption_packages" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_caption_packages" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_caption_packages" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_caption_packages" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_creative_quality_audits" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_creative_quality_audits" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_creative_quality_audits" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_creative_quality_audits" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_creative_work_orders" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_creative_work_orders" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_creative_work_orders" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_creative_work_orders" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_forensic_frame_reviews" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_forensic_frame_reviews" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_forensic_frame_reviews" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_forensic_frame_reviews" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_horizon_actions" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_horizon_actions" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_horizon_actions" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_horizon_actions" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_market_candidates" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_market_candidates" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_market_candidates" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_market_candidates" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_moment_bank_reviews" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_moment_bank_reviews" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_moment_bank_reviews" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_moment_bank_reviews" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_money_guard_state" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_money_guard_state" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_money_guard_state" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_money_guard_state" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_performance_observations" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_performance_observations" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_performance_observations" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_performance_observations" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_pipeline_control" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_pipeline_control" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_pipeline_control" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_pipeline_control" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_platform_capabilities" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_platform_capabilities" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_platform_capabilities" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_platform_capabilities" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_prepare_dispatches" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_prepare_dispatches" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_prepare_dispatches" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_prepare_dispatches" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_provider_identities" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_provider_identities" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_provider_identities" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_provider_identities" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_provider_readbacks" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_provider_readbacks" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_provider_readbacks" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_provider_readbacks" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_publication_intents" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_publication_intents" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_publication_intents" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_publication_intents" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_quality_circuit_breakers" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_quality_circuit_breakers" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_quality_circuit_breakers" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_quality_circuit_breakers" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ready_inventory" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ready_inventory" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_ready_inventory" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_ready_inventory" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_render_jobs" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_render_jobs" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_render_jobs" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_render_jobs" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_runtime_receipts" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_runtime_receipts" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_runtime_receipts" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_runtime_receipts" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_source_manifests" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_source_manifests" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_source_manifests" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_source_manifests" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_source_provider_adapters" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_source_provider_adapters" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_source_provider_adapters" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_source_provider_adapters" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_submission_jobs" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_submission_jobs" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_submission_jobs" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_submission_jobs" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_trend_signals" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_trend_signals" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_trend_signals" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_trend_signals" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_artifacts" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_artifacts" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_artifacts" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_artifacts" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_brief_observations" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_brief_observations" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_brief_observations" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_brief_observations" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_current_contract" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_current_contract" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_current_contract" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_current_contract" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_edit_plans" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_edit_plans" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_edit_plans" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_edit_plans" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_events" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_events" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_events" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_events" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_exact_final_qc" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_exact_final_qc" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_exact_final_qc" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_exact_final_qc" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_jobs" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_jobs" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_jobs" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_jobs" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_moments" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_moments" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_moments" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_moments" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_qc_verdicts" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_qc_verdicts" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_qc_verdicts" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_qc_verdicts" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_quality_circuits" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_quality_circuits" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_quality_circuits" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_quality_circuits" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_ready_assets" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_ready_assets" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_ready_assets" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_ready_assets" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_render_requests" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_render_requests" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_render_requests" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_render_requests" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_rendered_media" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_rendered_media" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_rendered_media" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_rendered_media" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_segment_assets" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_segment_assets" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_segment_assets" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_segment_assets" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_assets" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_assets" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_assets" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_source_assets" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_probes" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_probes" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_probes" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_source_probes" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_requests" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_requests" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_source_requests" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_source_requests" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_work" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_work" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_v4_work" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_v4_work" TO service_role';
  END IF;

  EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_validation_results" FROM PUBLIC;
$halyard_recovered_ddl$;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='anon') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_validation_results" FROM "anon";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='authenticated') THEN
    EXECUTE $halyard_recovered_ddl$
REVOKE ALL ON TABLE public."momentcircuit_validation_results" FROM "authenticated";
$halyard_recovered_ddl$;
  END IF;

  IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
    EXECUTE 'GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE public."momentcircuit_validation_results" TO service_role';
  END IF;

  IF 'momentcircuit_v4_qc_verdicts' = ANY(new_tables) THEN
    EXECUTE 'REVOKE ALL ON SEQUENCE public.momentcircuit_v4_qc_verdicts_seq_seq FROM PUBLIC';
    IF EXISTS(SELECT 1 FROM pg_catalog.pg_roles WHERE rolname='service_role') THEN
      EXECUTE 'GRANT SELECT, UPDATE, USAGE ON SEQUENCE public.momentcircuit_v4_qc_verdicts_seq_seq TO service_role';
    END IF;
  END IF;
END
$halyard_mc_foundation$;
