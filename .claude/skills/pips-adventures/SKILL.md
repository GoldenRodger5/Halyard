---
name: pips-adventures
description: Plan, write, draw, voice, check and package an episode of Pip's Adventures, the daily cartoon about an egg who wants to be the chef, and keep its story straight. Use for "the next Pip", any change to a Pip film, a question about what happened in an earlier one, its cast, running jokes, seasons or captions.
---

# Pip's Adventures

An egg wants to be the chef in a kitchen where eggs get eaten. The current production direction is the original bold 2D cartoon and established cast, with adult workplace/relationship stories, expressive physical acting and one useful, verified food fix. Historical dimensional pilots below are optional research, not a reset of the selected look. Isaac reviews exact full cuts before queueing; no new spending or publication is implied.

## December 27 — approved performance, natural writing and actual continuity

**Latest owner correction / stopping checkpoint:** the simple egg-count and quantity-calculator treatments are superseded review roughs. Isaac found that product story too slight. Resume with one compelling episode in which Pip uses the real RecipeFix workflow to adapt an entire recipe, for example four servings to seven with gluten-free and higher-protein requirements. Show the original recipe, the actual combined request, changed ingredients and instructions, and how that result resolves a believable character problem. Do not fabricate an app result, nutrition number, physical cooked result or a feature not demonstrated; find qualifying existing source evidence before recording new proof. No new paid inference is authorized. Keep the approved cast/motion, but do not finish more derivatives of the superseded stories. An independent reviewer must assess whether the opening, progression and payoff are interesting enough to keep watching, not merely whether the arithmetic is correct. Ask Isaac to review the actual new rough before expanding a batch. Production stopped at his weekly-limit request; read `docs/CODEX_STOPPING_HANDOFF_2026-12-27.md` on resume.

Isaac approved the current three motion/voice proofs and asked that the full episodes earn their comedy and drama through believable adult issues and the existing characters. That approval covers those selected performances, not every voice, new full-film bytes or publication. Keep the approved actors, references and visual method; review new full mixes for delivery and identity continuity.

- Start with what each character wants from the other, what is inconvenient or vulnerable, and a concrete kitchen job. Let a plain reply, an interruption, a held look or a small action carry a beat. Cut a line that exists only to land a clever joke; avoid slogan exchanges, forced puns and a punchline after every setup.
- Keep Pip's chef ambition legible through work, competence, risk and consequences. Onion is the ex, Bruno the anxious loyal carton friend, and Flour the overlooked coworker who wants to be asked how he is. Do not replace them with generic joke-delivery roles or spend later-season emotional payoffs early.
- Make the sourced food fix change what somebody does and how the conflict ends. Show it happening. A fact card appended to a teaser does not establish that a full story or character arc was demonstrated.
- Read `series.json`, the accepted examples and the actual queued media before writing. Distinguish intended canon, a full local episode, a shorter queued teaser and actual publication state. Filename numbers and old ledger statuses are not proof of episode identity or what the audience has seen. Avoid reusing the same premise, fact, catchphrase or payoff; a deliberate format comparison must be labelled and remain unassigned until approved.
- Record exact proof approvals and media hashes privately. New full cuts, companions and revised placements still need their own review. Preserve already-approved appointments and all published history.

Studio tooling: read [the studio contract](studio/studio_contract.md) and [creative tool audit](studio/creative_tool_audit.md). Their export, independent and human-review gates remain; the exact December 27 proof approval above supersedes older pending-cast notes only for those approved actors.

| File here | What it's for |
| --- | --- |
| `series.json` | The only record of the series: every episode, the cast, seasons, plan, running jokes, open story threads, the owner's rules. Change facts about the series here and nowhere else |
| `pip.py` | Reads it and starts, checks and packs episodes. Run it with no arguments for the list |
| `starter/` | A small film that already works. `pip.py new` copies it |
| `making.md` | How to draw, voice, time and score. Open it when you reach step 4 |
| `example-breakfast.md` | One approved episode taken apart, line by line. Read it before you write |

The owner is Isaac. **Breakfast** ("this was great") and **The Onion** ("perfect cartoon and story") are the bar. Copy how they work, not their jokes.

## Studio production contract — Revisions 8–10

Read [studio/revision10_review.md](studio/revision10_review.md) and [studio/qwen_cast_benchmark.md](studio/qwen_cast_benchmark.md). Version A preferred by Isaac; full cast lock and human voice continuity still pending. Partial-audio cut is review-only: do not post, do not bypass blocked voice generation. Qwen comparison is independent neutral audition and waits for authorized Mac online.

**Revision 9 voice lock:** Read [studio/voice_and_script_revision9.md](studio/voice_and_script_revision9.md). Owner rejected v8 due to Avocado's changing voice. Before full animation, run same-scene level-matched actor comparisons, have Isaac listen, record the approved model/reference/preset and settings, compare the same actor across casual, defensive and vulnerable lines, and HOLD publication if identity drift remains. Script specificity and character behavior matter more than cheap joke density; one food fix drives the plot. Retain original art and no paid spend.



Read [studio/README.md](studio/README.md), [studio/character_cards.json](studio/character_cards.json) and [studio/writers_room_prompts.md](studio/writers_room_prompts.md) before writing. Copy `studio/episode_template.json` for each new episode; record the writers room, fact source, voice audition, beat and shot blocking, independent export critique, and hold/approval statuses. Run `python3 studio/check_episode.py <episode manifest>` (structural check only). Adult narrative episodes target 45–65 seconds only if each beat changes the story; shorter gags can be complete in 25–40 seconds. This supersedes old timing targets. Canon remains `series.json`; cast cards are intended age/read/personality, not retroactive canon or permanent voices before owner audition. Retention and share/follow metrics at equal post age go in `studio/metrics_template.csv`. No auto-publish or paid spend; owner explicitly approves each exact cut.

## The order of work

Films are in `packages/marketing`: pictures in `flat/pip/`, words and sound in `scene3d/`. Run commands from `packages/marketing`, with `PIP=../../.claude/skills/pips-adventures/pip.py` and `P=scene3d/.venv/bin/python`.

**1. Catch up.** `python3 $PIP status`, then `python3 $PIP story DAY` for the last three. You now know how the last one ended, what's owed to viewers (LATE means it should have been paid), who is changing, which jokes are resting, and what's planned next. A plan is an idea, not an order: improve it.

**2. Answer the questions, before any line.** `python3 $PIP new 22 forty "Dinner for Forty" --guest pot` starts the files. Then fill in the new record in `series.json`:

- What does Pip want? What goes wrong? What turns it?
- What is the one actionable cooking fact or fix, and why is it true? Open the source now and quote it in `facts/pip-NAME.md`. It must spark or resolve the twist in every new RecipeFix episode; show it.
- Where does it leave Pip: nearer to being the chef, or further away?
- What sad or vain thing does the guest want? The guest carries the middle.
- Identify the food/social double meanings already true of this situation. Do not add artificial joke lines merely to fill the prompt; the meanings belong to the conflict and behavior.
- Whose story moves, besides Pip's? At most one step for one of them, from `arcs` in `series.json`. Many episodes move nobody.
- What does it end on? That is tomorrow's first line.
- Does the plan make sense in its own calendar? (The dinner is ten days away, so why cook tonight?)

Then say in one sentence why a stranger would send it to a friend. If you can't, change the story, not the jokes.

**3. Write the shortest complete story (roughly 10–18 short lines for the 25–45 second pilot)** in `toon_NAME.lines.json`. Rules below. Read them aloud. Write to the conflict and payoff, not a line count or minute target. Then run `python3 $PIP check NAME`: only the drawing, the song and the leftovers of the starter film may still be on its list.

**4. Design the look and shots, then draw/render it silent.** No music required. The dimensional pilot may use a separate local renderer; retain the production checks and disclose any unsupported checks. Existing drawn workflow is available for archival episodes. `python3 $PIP status` lists the free songs, `$P $PIP song ID` brings one in. Voices are slow and pictures are quick, so get the pictures right before recording. `check NAME` is clean at the end of this step.

```
$P flat/pip/make.py NAME toon_NAME OUT --draft --stills 1,4,8,12,16,20,24,30     one picture a scene, on one sheet
$P flat/pip/make.py NAME toon_NAME OUT --draft                                    the whole film, no sound
```

Look at every still at full size at least once. Expect three rounds. **Go through the picture rules below with the sheet open**, one at a time.

**5. Record** (free, on this machine: 1 to 3 minutes a line without a graphics card, so run it three or four lines at a time or in the background): `make.py` without `--draft` records whatever is missing into `OUT/voice`. **Read every line it heard, not only the scores**: a rude word can score well. Redo the wrong ones: `making.md`, "Voices". Keep the folder of recordings, because one line can then be changed alone.

**6. Make it and check it.** `$P flat/pip/make.py NAME toon_NAME OUT`. Fix every FAIL. Then look at `OUT/packet/sheet-*.jpg` as three people: a stranger with the sound off, a cook, and Isaac. Write down one complaint from each and fix it. If you can start a separate run that hasn't seen your work, give it the packet folder and nothing else.

**7. Pack it.** `python3 $PIP pack NAME OUT/film.mp4 FOLDER --cover SECONDS` after writing `facts/pip-NAME.caption.txt`. The cover is the moment that asks a question with no sound.

**8. Write down what happened.** If somebody took a step, make sure `arcs` says so with the day, and that their `next` step still follows. Update the record in `series.json`: how it really ends, its double meanings and jokes, and `status`. Add new characters to `cast`, days to `running_jokes`, and anything left open to `threads`. Then make the guide page again (last section).

**Isaac watches every film before it is posted or queued. Never post, queue or spend anything without his yes.** Say plainly that nobody has listened to it, only a speech checker.


### Owner feedback — Dec 26, revision 2
Isaac rejected the weak lines/banter, flat and weird vocal delivery, odd speed, generic set and the assumption 3D is automatically better. **Story and performance must be solved first.** Before any new animation: write natural, specific adult-social conflict and escalation; read each line for subtext, interruption, silence, eye contact, emotional status change and payoff. Record cast with distinct voices and scene-specific emphasis, pace, pitch and pauses; avoid uniform line loudness and cadence. Keep separate stems and actual word timings, use audio to drive facial and body acting, and inspect/audition the exact mixed film. If a listener cannot audition, mark voice quality unverified rather than ready. 

Historical Revision 2 experiment (superseded by Revision 6): compare **the same exact story, voices, duration and dialogue timing in 2D and 3D**, then use Isaac's feedback and real retention/shares to choose. 2D must have an authored spatial kitchen and expressive character animation; 3D must have convincing material depth, coherent set, lighting, facial acting and a clean render. No purple void, jittery five-frame-per-second cut or noisy sample-starved clay proof. Use Halyard's existing rigs, cinematic coverage and props. Do not copy any reference's design, dialogue or soundtrack. Full mobile readability and reactions are required in either format. Keep the queue untouched until the owner explicitly approves one cut.


### Historical owner feedback — Dec 26, revision 3 (superseded on fact and picture direction): abandon the old Pip anchor
Isaac says the v2 cuts still feel visually and narratively off, the voices sound wrong (one feminine role sounded male to him), and we are anchoring too much on the old cartoon. The new brief is **adult social drama with real food characters**, not old mascots with adult captions. Review the script before recording or animation: an independent script doctor must identify the recognizable conflict, social stakes, vulnerability, reveal, reaction, payoff, and why a viewer would share, then a second script review should flag any forced setup-to-punchline dialogue. At that time: no fact quota (superseded by revision 4), food pun quota, fixed 30s length, excessive bounce/cuts, obligatory headband, white gloves, enormous eyes, or children's cartoon expressions. A food fact is allowed only when it belongs naturally inside the scene; practical education clips may be a distinct format. Preserve historical published story records; visual redesign and current character performances are provisional until Isaac approves.

**Cast and art direction**: cast genuinely distinct adult voices including confirmed feminine interpretation for Pearl; audition candidates, direct emotional handoffs and pauses, record separate roles; do not approve from voice descriptions, pitch measurements or captions alone. If playback isn't available, provide a voice rehearsal and say human listening remains required. Build modern food-scale cinematic spaces with tactile material microtexture, smaller integrated eyes and mouths, practical props and restrained adult body language. Show a generated design/style frame before committing to production look, then use a real animation test; don't confuse concept art with the achieved render. Do not copy any reference character, soundtrack or script. Tight closeups and held reaction moments, physical action as the payoff, readable mobile captions. No claim of viral outcomes. Do not spend or post without approval.

Historical rejected revision 3 review pilot: *The Worst Dinner Date*. A phone payment request from Garlic after Pip made dinner, Pearl catches the unfairness, Garlic asks for pasta leftovers for his girlfriend, dead air, he says she doesn't know they are basically broken up, then still asks for the pasta. Pip takes it back because he used the good Parmesan. No compulsory educational tangent in that rejected treatment; Revision 4 restores the cooking fact. Previous Day 7 Garlic pilot treatments are superseded for review purposes, not silently published or queued.

### Owner feedback — Dec 26, revision 4: RecipeFix is the point
Isaac rejected v3 as boring, visually weak, and disconnected from RecipeFix. **The format is funny relatable adult food drama with exactly one verified actionable cooking fact or recipe fix per episode.** This supersedes v3's optional food fact. The food problem must spark or resolve the human/social conflict, not become a generic lesson. Show the fix happening in a real kitchen, then a funny behavior/reaction payoff; the fact cannot be an unrelated voiceover. Pip is the competent friend/cook who handles the chaos; standalone episodes need not require season lore. Aim for 18–30s while testing faster banter. First frame physical mistake/argument; rapid escalation; visual food transformation; punchline in action, hard cut or brief reaction; relevant caption with RecipeFix as the source of more fixes, occasional gentle brand mention not a forced in-video ad. Track shares/retention and profile/app-link actions, not views alone.

**Picture quality:** stop rebuilding the same clay/plastic Blender rigs after repeated rejection. Art-direct two genuinely distinct directions, compare close-up face anatomy, food textures, realistic light/shadows, lens and production design against the public talking-food clips (not their characters/scripts); choose a brighter, tactile, food-photographic cinematic look if approved. No generic dark kitchen, tiny faces, repetitive medium framing, mascot costume or flat lighting. Generate original styleframes, then a **4–6s real motion proof** with emotionally motivated dialogue and physical food action. Concept frames/animatics are not proof of animation. Halyard is the production/review workflow; Product UI Director (MobileUIDesign) contributes art-direction, reference-lock, motion and independent before/after critique, not an AI video renderer. Only after the motion proof and voice audition win Isaac's approval, build the rest of the episode with matching continuity. Do not automatically spend or publish; quote each model test and get specific approval first.

## Writing rules

- **The first image and first line are the whole problem**, said by somebody alarmed. No hello, no title. A stranger knows by second three who wants what.
- **Most lines are under seven words.** Everybody wants something. The reply is shorter than the set-up and changes its meaning.
- **One real cooking fix in every new episode.** Make it inseparable from the story; visibly demonstrate it through character action or a material payoff rather than stopping the drama to lecture. Source and verify the claim.
- **The dream is made legible where relevant, not recited every episode**: "I could be the chef." / "Honey. You're the egg."
- **One quiet, true moment** in the middle of the noise: "Everyone I meet tries to eat me." / "Yeah. Me too."
- **It costs something.** Pip can lose, be wrong or be embarrassed. Never killed, and always a narrow escape.
- **Double meanings** are the owner's favorite joke: dating, aging, jobs, roommates. For adults and late teens, never crude, and nothing that could be read as a joke about race, in words, colors or costume.
- **Endings.** Pip's next problem may walk in, or the story resolves with a payoff; Pip answers it with a line only this story could end on. "Absolutely not." is kept for when it fits very well (the owner, December 24): a plain yes-or-no offer that Pip really would refuse, such as Garlic's "You up?" or ketchup on steak, and never twice in five episodes. Otherwise use something from this film: its fact ("Checkout was two hours ago." after the two-hour rule), an earlier joke ("I'll keep the ribbon."), a bad lie ("Cousin? What cousin?"), or hope with a crack in it ("As the chef! Right?"). Two to seven words, dry or panicked, and not the shape of a line used lately: no run of "Not without...". Give the last scene its own pose too, not always the half-shut stare.
- Name eggs and germs. Other foods go by their food. Pip is never he or she. "Honey" is only Milk's. The narrator doesn't exist.

## The others grow too

The owner wants this to run for seasons, with side characters who change as well. `arcs` in `series.json` has where each one is going and every step so far; `pip.py who bruno` prints one.

- Pip leads every episode. A side character's step is the turn or the last quiet moment, never a second plot.
- A step sticks. Bruno opened the door on day 9, so he can still panic, but now he does things while panicking.
- Somebody who has never seen Pip must still get the whole joke. Somebody who has seen them all gets a second one.
- Best is when the food fact makes the step happen: Garlic lets go because the sauce needs him.
- Leave the slow things unsaid. Pearl and Bruno never talk about it in season one.

## Picture rules

These are the owner's own notes, in the order he gave them. Each one has come back at least once.

1. Two hands each. Whatever is held goes through `held`, `grab` or `inFist`, never a hand drawn on top.
2. Every body, hand and prop is inside the frame with room to spare, and above the caption.
3. What's being talked about is big, in front and up for about two seconds. Three or four things in a picture is plenty.
4. A food that could be taken for something else wears its name.
5. Props behave like the real thing: spoon round end down, things come out of boxes from inside the box.
6. Hands stay off eyes and words.
7. The family is never seen whole: a white glove and red sleeve, or backs of heads.
8. Shakes are for one big hit and gone in a third of a second.
9. A fact is shown, not only said: a note, a measuring cup, bars of the same height.

## The page people read

One page, made from `series.json`: `python3 $PIP page FOLDER --covers READY --cast PORTRAITS` (Pillow needed). `READY` is the folder of packed episodes and `PORTRAITS` holds one transparent picture per character id; `portrait.mjs` makes a new one. On Claude, publish `FOLDER` over the existing guide page (keep it inside the home folder, not `/tmp`, which is refused). Elsewhere, open `index.html`.

## A new machine

`scene3d/setup.sh --drawn --acting` gets everything a Pip film needs (Python 3.13 and 3.11, ffmpeg, Node with Playwright). Leave out `--acting` if you won't record. Then prove it before drawing anything: `make.py breakfast toon_breakfast OUT --draft --stills 5,20,40` should look like Breakfast.
