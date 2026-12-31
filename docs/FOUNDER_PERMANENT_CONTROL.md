# Permanent Founder authority — default-disabled release

PR230 was released under an explicit narrow owner exception with the control disabled. Deployment is not activation: the global publishing stop, observe mode, absent owner authority and existing animation cutoff remain intact. Any later separately approved initial30-day four-account X-text pilot is limited to one new approved portfolio experiment per rolling24h. The schema's broader validation ceiling below does not enlarge that owner scope. Exact release/readback evidence is summarized in STATUS.md and retained in the private project closeout.

This follow-up is separate from the qualified phase4 release. It adds no publisher, job kind, timer, credential, migration, production activation or authority to change appointments. The existing sync job plans eligible work; only existing submit_publishing may send it.

## Owner disposition and safety

Global observe continues holding ordinary waiting/recovery work. A specifically enabled Founder authority can permit only exact Founder queue placements under observe. Global recover, an unknown mode, missing settings or settings.publishing_enabled=false ALWAYS blocks Founder. A scoped authority cannot override the global publishing kill switch. Existing non-Founder behavior is unchanged.

Existing global-stop dispositions must be reviewed from the private owner handoff. Do not turn them on, reinterpret them or activate an exception by inference. Owner must resolve any policy stop first, including possible effects on legacy publishing. No production activation is authorized by preparing this candidate.

The permanent lane does not read FOUNDER_PUBLISH_STOP_AT as its authority. That legacy batch boundary and the Jan5 animation automation cutoff remain untouched. New Founder eligibility instead requires a separately documented, expiring owner lease. A per-request calendar.stopAt is the reviewed execution horizon and cannot extend beyond that lease. Permanent means recurring, separately authorized operation—not an infinite or default-on lease. Maximum lease is31 days; the proposed initial lease is30 days, renewed only through an explicit owner record.

## Existing private owner audit record

Use existing audit_log, action founder_execution_control, entity_type publishing_control, actor human. No new table or fake publication is needed. The newest record is authoritative; malformed, nonhuman, future-dated, tied latest timestamps, revoked or expired records fail closed, never fall back to an older enable. The executor request accepts no control fields and cannot install authority. Status exposes eligibility/hold and scope counts, not private account mappings.

Enabled record detail contains exactly:

- schema:1, state:enabled, authorityId and an actual ownerApprovalRef (for example an exact HQ approval receipt reference).
- authorizedAt and expiresAt as explicit ISO instants, no future approval, maximum31-day lease.
- maxPer24h, integer1–5. This is an additional distinct-packet attempt cap across Founder brands, not a replacement for upstream portfolio approval or platform rolling caps.
- accounts: exact existing source brand, platform, providerAccountId and explicit formats. Only the existing four brands/platform-format combinations are supported. No platform-only fallback, duplicate account mapping, unhealthy/inactive account or broad wildcard.

A private review proposal must contain the actual verified bindings; this public repository contains no real account IDs. Pending approval fields must remain null/invalid until Isaac supplies the exact disposition. An inert record is {"schema":1,"state":"disabled"}. Emergency records may use disabled, blocked, recover or stopped; none allows a send.

After exact authorization, the existing trusted operator uses one transaction: lock publishing_control FOR UPDATE, lock settings FOR SHARE, verify the global publishing stop is genuinely cleared and mode remains observe, then append exactly one reviewed human audit record with created_at=clock_timestamp(). Do not modify mode, settings, provider configuration, animation cutoff or schedules in this transaction. Use the same lock order for renewal/revocation. This record operation requires no worker restart once qualified code is deployed. It is not exposed through the executor API or an automation self-approval tool.

## Immutable admission and dispatch

Intake requires valid authority and exact account scope before consuming an upstream claim. Existing fresh full calendar/provider/account checks, upstream immutable approved packet, approval expiry, destination tuple, lead, spacing and reservation checks remain. Claimed jobs and intake events bind the authority digest; a different scope/lease cannot silently grandfather pending work. Old unbound waiting Founder candidates require owner reconciliation.

Final submit holds the existing control lock and a shared global-settings lock. It rechecks the live authority, decrypts and matches the stored packet, verifies immutable copy/account/slot, exact format scope, global stop, healthy account, fresh complete provider snapshot/capacity, rolling portfolio/platform caps and current protected reservations. Visuals still require independent exact native-Grok/final-byte/full-playback/rights/caption proof. Claim-before-send and ambiguous-result reconciliation remain unchanged. Founder recovery cannot select a new slot. Ordinary queues never become eligible under observe.

Planning filters eligibility without removing other placements from the reservation/limit calendar. A current complete sync snapshot may support planning; the publisher independently requires the completed fresh readback before sending. No direct Blotato fallback, synthetic production post, provider write during QA or change to existing appointments.

## Qualification and activation gates

1. Use the isolated candidate and preserve creative owners' files, feedback and receipts. Keep existing stable dependencies/cache. RecipeFix retains priority; use one shared guarded heavy job and dedicated scratch Postgres.
2. Targeted real-DB tests cover explicit observe permission, absent/disabled/malformed/expired/revoked authority, global stop/recover, ordinary queue isolation, account/brand/format scope, cap, spoofed provenance, stale calendar, ambiguous send, visual hold/approval and retirement of the legacy batch fence. Pure authority tests include Jan7 eligibility after Jan5.
3. Run the mandatory unchanged pnpm verify once on the final candidate; retain real failures/skips. No production DB, billable keys/network allowance or lowered storage gate.
4. Candidate source may be proposed for review; production capability, mode, operator authority record, automation instruction activation and worker release/restart remain held for exact owner disposition. Verify actual provider source/readback only after an authorized qualified release; do not reuse phase4 receipt as proof of this follow-up.
5. After a legitimately authorized activation, update ONLY the existing hourly Founder instruction to require founderLane.enabled=true and all exact packet/calendar/media gates. Do not treat global observe alone as permission or rejection; the explicit owner lane determines this narrow exception. Preserve its cadence, creative instructions, booked/reserved slate and Jan5 animation stop.

Existing source-timestamped24h/72h/day7 collection and the existing Founder weekly audience+signed-paid-outcome review remain their owners' paths. No new reporting scheduler or claimed paying customer is created by this control. Missing, stale, suppressed, unavailable and zero remain distinct; execution/handoff/views never prove a paid outcome.
