# Halyard forward migration review — December 4

No live DDL or activation is authorized by this document. Recomputed all 103 local SQL file hashes against the preserved December3 read-only 580-row hosted version/name receipt: 89 match by name or version; 14 are unmatched. A name/version match is **not semantic DDL equivalence**. Exact matching rows/file hashes and receipt hash are at `/Volumes/T9/Developer/Builds/halyard-repeatability-20261204/migration-forward-review.json`. No new hosted status is inferred from that historical receipt.

| Unmatched local file | Actual purpose / safe disposition |
|---|---|
| `0082_schema_version.sql` | Shared schema marker. Compare current marker semantics; do not lower a newer hosted marker or invent historical application. |
| `0083_async_provider_delivery.sql` | Adds delivery reconciliation to job kinds. Older constraint replacement must not remove newer accepted kinds. |
| `0084_external_visual_generation.sql` | Adds external visual production to job kinds. Reconcile the final current constraint as one forward change; do not replay intermediate older lists. |
| `0085_creative_package_v2.sql` | Extends existing concepts/briefs/variants and provider lineage. Compare actual columns, types, constraints, indices, triggers, ACLs and RLS against current catalogue before a minimal delta. |
| `0086_production_provider_calibrations.sql` | Product/capability-specific calibration and RLS. Existing records/boundaries must survive; a configured provider is not approval. |
| `0087_package_artifact_lock.sql` | One product artifact per concept. Check existing duplicates and dependencies read-only before any unique-index change. |
| `0088_reserved.sql` | Intentional `select1` numbering placeholder, not missing functionality. No historical replay or fake application date. |
| `0089_reserved.sql` | Intentional numbering placeholder; same treatment as0088. |
| `0091_momentcircuit_render_webhook.sql` | Replaces privileged render webhook function/triggers. Operational side effects require separate owner-reviewed webhook/runtime/secret compatibility. |
| `0094_momentcircuit_render_webhook_vercel_bypass.sql` | Later webhook/bypass behavior. Compare final intended function and trigger semantics; never blindly replay 0091 then 0094 on live queues. |
| `0096_momentcircuit_private_queue_rls.sql` | FORCE RLS for private render/submission queues and marker. Verify actual owner/service-role behavior and legitimate worker access before tightening. |
| `0097_autonomous_editorial_cycle.sql` | Watch-term ownership, job kinds and editorial-controller structures. Preserve operator-owned terms, disabled publication and existing jobs; source presence is not controller activation. |
| `20261003000000_momentcircuit_foundation_recovered.sql` | Recovered genuine 50-table/138-function prerequisite closure, authored as a recovery and clearly marked PREPARED. Local replay order is not proof that this migration ran historically. Existing object/owner/ACL/constraint/function drift must stop rather than overwrite; do not backdate hosted history or replay all recovered DDL. |
| `20261202220319_h0_schema_marker_and_spend_rls.sql` | Forward marker/private spend RLS and narrowly matched legacy function/credential-setter repair. Preserve budgets, require actual privileged-role prerequisites and stop on unrecognized definitions. |

The safe sequence remains: obtain a fresh **read-only schema/role/history** comparison with exact candidate source hashes; resolve the fourteen entries by actual catalogue semantics and deployment dependencies; prepare a new forward-only minimal migration in the existing migration system; prove it on the genuine isolated local foundation and a representative authorized staging snapshot; independently review owner/service/anon/auth behavior and queue/webhook effects; obtain the existing production migration authorization; apply only that exact approved delta; verify hosted marker, role boundaries and legitimate queue continuity. Preserve the source/read-only receipts and exact execution result.

Do not run the local migration folder or an unrestricted `db push` against hosted history. Earlier0093/0095/global spend operations already have recorded timestamp equivalents 20260928032811/20260928044957/20261002162027 and later spend-cap changes; replay could change live operational policy. No cron, Vault, secret, provider, webhook, controller, publication or spending activation is implied. No SQL mutation, automatic branch deletion or rollback that destroys accepted work was performed in this pass.

Local genuine whole-suite qualification and hosted activation remain separate. A local all-green result does not resolve unknown hosted catalogue drift, rights/real account configuration, public asset serving, human audiovisual acceptance or owner publication approval.
