---
name: app-strategist
description: Write and run an audience plan for one app: who it is for, what to post on each platform, the calendar, the captions, and what the results say to do next. Use when asked to market or grow an app, plan its social posts, or decide what to make next. Needs a brand kit from the app-brand skill.
---

# App strategist

A plan that would work for another app is not a plan. Start from the app's kit and its mechanic. If there is no kit, use `app-brand` first.

**December 27 — product value and production ownership:** apply `docs/PRODUCT_LED_VERTICAL_QA.md` to the existing brand strategy/rubric. Generic food or ingredient trivia with an unrelated endcard does not qualify as a product demo. Record the visible action/result, first useful action and exact footage gap; reuse the owning lead's assets instead of opening another production or publishing lane. New direction does not approve new placements or changes beyond an exact owner-approved edit. Keep native-photo stories, narrated real-UI demos and short interactive videos distinct in the experiment record.

## 1. Find out how apps like this grew

Search for three small apps of the same kind and how each found its first real audience. Open the pages. Keep the link for every number. Then look at what this kind of app posts now, and note what they all do the same.

For what is working this week, read the trend report (`trend-scout`), and make a new one when it is over ten days old.

Write down, one sentence each:

- Who already does something like this every day, and what do they use instead?
- What will they not be able to resist answering?
- What can this app say that no rival can?

## 2. Write the plan

`strategy.json` follows `AppStrategy` in `packages/marketing/src/appkit/strategy.ts`.

- **Channels:** each has a different job. Fewer channels kept up beat many abandoned. Leave one out rather than give it leftovers.
- **Pillars:** three to five kinds of post, at least three different things given (play, trivia, history, education, entertainment, proof). Shares add up to 100.
- **Pieces:** a hook, the kit features it shows, and words written again for each platform. Finished pieces are `ready`. Planned ones are not.
- **Tests:** one question at a time, between two pieces that differ in one trait.
- **By hand:** creators, swaps with neighbouring apps, communities, replies. For a new app this often matters more than the posts.
- **Beliefs:** a link, or the word `guess`.

`pnpm mk app-strategy <strategy.json> --out <dir> --weeks 4` checks it and writes `calendar.json` and `plan.md`. Slots marked **to make** are the next work, in order. If a check fails, change the plan, not the check.

Plans for apps stay out of this repository, because it is public.

## 3. Read the results

Write what each platform shows into `results.json` (`Result` in the same file). Leave out what you did not look at; never write 0 for it. Then add `--results results.json`. It says double, keep, stop or too early for each kind of post and moves the calendar. Read the comments as well: the best reply is usually the next post.

## 4. Criticise it as other people

1. A stranger with the sound off: is there something to do in the first two seconds?
2. A fan of this kind of app: is anything wrong, or already done better?
3. The person who has to keep it up: can they, for a month?
4. The founder: would they be proud to have their name on every post?
5. A sceptic: which claim has no evidence, and does the plan admit it?

Nothing is posted from here. The owner approves the accounts and the posts.

## Source-linked experiment pilot

For the bounded two-slide experiment workflow and honest observation exchange, read `docs/SOCIAL_EXPERIMENT_WORKFLOW.md`. Use current dated primary audience questions and distinguish a niche reference's structure from verified outcomes. Keep product copy and kits private. Existing `app-post` renders original native-photo JPEG candidates with a separate useful answer and unobstructive product connection; its `experiment-review.json` records actual ordered media hashes and review holds, never publication authority. Preserve existing signed four-stage review, human review and exact owner consent. Use `app-results` to report source-pinned per-brand/window reach, engagement, acquisition, activation and retention with separate missing/unavailable/stale/measured-zero coverage. Scheduled slots are operations, not acquisition. No global view cutoff, guessed cohorts or queue changes.
