# Pip's Adventures Mini Studio

**Studio v2 (2026-12-26):** [Executable production ledger and workflow](studio_contract.md), [34-repo creative tool audit](creative_tool_audit.md). The local neutral Qwen benchmark is technically complete; actual casting and exact export human review still required. For new drafts, use studio.py in addition to existing canon and checks; the older sections below are historical context. No queued posts, production voices, or canonical arcs change automatically.
## Showrunner mandate
Create an original adult food-character sitcom that earns repeat viewers and naturally associates RecipeFix with practical kitchen fixes. Do not trade character identity for the flavor of another creator. Series canon and episodes remain in Halyard's series.json. This is a production manual and draft gate, not automatic permission to publish.
## Revision 10 cast review
Isaac prefers Version A, but the full cast is not approved. See [revision10_review.md](revision10_review.md) and [qwen_cast_benchmark.md](qwen_cast_benchmark.md) for offline Mac benchmark and pending full voice gate. Do not use another engine to bypass a blocked take. The full revised visual story has an explicit partial-audio status, not permission to post.

## Revision 9 voice and script protocol
Read [voice_and_script_revision9.md](voice_and_script_revision9.md); it supersedes the old provisional casting workflow. Owner-rejected voices are not canonical. Every new or changed cast actor must have a human approved scene and identity-continuity test across emotional extremes before the final mix. Record cast_lock and identity_review; release holds on either missing. Do not spend paid credits or post without approval.
## Writers' room
1. Scout audience: record premise, hook, escalation, payoff and reason to share from public reference/own performance; never copy a script, character or audio. Review three distinct original premises. Choose the one a stranger would send a friend: recognizable conflict, actual stakes, one true food fix, visual consequence.
2. Story editor: consult series.json for canon, one guest desire + one recurring arc step (or explicitly no change). Write a premise sentence and six to eight *changing* beats. Choose length from story; 45–65s narrative test, 25–40s fast gag only when complete. No padding. Include quiet beat, mistake/reversal and earned button.
3. Dialogue room: draft, read as voices, cut greetings/explanations, give each character a private want and distinctive syntax. Independent script doctor critiques adult plausibility, escalation, comedy, stakes, food truth, ending. Revise before audio.
4. Research: one primary or extension source for each actionable fact, document accurate scope and caveat. Show the result, never treat ripening as instant or use color alone as proof.
5. Casting director: audition catalog candidates against role cards; distinguish age, gender, timbre, cadence and emotional range. Cast from user-approved takes; no permanent voice save without permission. Pip has no narrative gender/pronouns even when using a youthful masculine read. Capture role, voice reference, direction per line, actual start/end. Listen to same passage, shortlist and approve jointly in scene; store rejection/acceptance with evidence. If playback unavailable, report that and treat as audition/hold.
6. Director: block prop interactions and entrances/exits. For every beat: shot goal, speaker intention, silent listener, eyeline, body posture, practical action, camera reason, continuity. Rig/body first, face and voice second. Hold strong reactions rather than constant motion. Earn any cuts. Keep stable palette and canonical design; first frame understandable silent, captions readable on mobile.
7. Animation and sound: use final dialogue/actual cue timing. Stage a silent proof, inspect all key images, fix grips/foot contact, physical timing, listener reactions and camera crops. Use two layers for bag occlusion; no hands duplicate, no teleporting characters. Mix clean separate dialogue, intentional foley in gaps, no distracting bed. Target approximately -16 to -14 LUFS, true peak <= -1 dBTP. 
8. Independent export QC: review exact encoded MP4 sparse and dense sequences, story without sound, captions/UI safe area, prop/fact, voice handoffs and intelligibility, motion defects, continuity and peak/duration/decode. Approval is not based on a single still or waveform. Capture identified defects, corrected export hash, final hold reasons. 
9. Owner review: one episode at a time. Gate on Isaac listening and seeing the exact film before replacing anything scheduled. No automatic publication, no new paid credits. 
10. Analytics: 24h/72h same-age metric snapshots; 2s/6s retention where available, mean watch seconds and ratio to duration, completion, shares/comments/saves/follows per 1000 views, profile visits, link taps/installs when attributable. Track genre, hook, time and duration; compare to own median and distinguish small samples. Collect comments for genuine ideas. Hypothesize one change per next episode. No guarantee of viral views, no hashtag spam, purchased views or duplicate reposts.
## Roles / handoffs and quality
Showrunner owns canon and decision; story producer records premises; writer proposes dialogue; independent script doctor rejects flat story; research checks action; casting/director locks voice and performance; animation/prop artist renders; editor mixes; independent reviewer cannot auto-approve its own work; owner signs exact content before scheduler. Separate evidence, not ten agents every episode. 
## Files
- character_cards.json: cast targets only; existing series.json remains authority for actual arcs.
- episode_manifest.json: sample instance, exact creative decisions, reviewed statuses, and metrics placeholders; copy for each episode.
- check_episode.py: verifies structural gate only, not comedic quality. Refuses publish eligibility unless human playback, independent review and owner approval are explicit. No publishing tool is invoked.
- flat/ and audio/: portable renderer source + mixed timing for first studio pilot.

## R14 two-a-day planning

See [two-per-day studio](revision14_two_per_day.md), [creative lab setup](creative_lab_setup.md), and run `python3 batch_slate.py PRIVATE_SLATE.json --canon ../series.json` only on a private slate. No publisher side effects.
