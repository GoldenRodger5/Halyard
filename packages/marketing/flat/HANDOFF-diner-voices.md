# Handoff: new voices for The diner, December 29, 2026

Isaac likes both films. One fix is open: the speech cuts out and is a little robotic. He approved going ahead.
Dates stay. A changed film must reach whoever runs the Blotato queue by noon ET the day before it posts.

| Episode | Script | Posts (TikTok noon, YouTube 6 PM, Instagram 7 PM ET) | Voices |
|---|---|---|---|
| 1 eggs | egg_order | December 29 and 30 | leave as it is |
| 2 steak | steak_order | January 2 | to record again, first |
| 3 swaps | swap_cake | January 5 | to record again |

If nothing is swapped, the queued files still post. They are the versions Isaac liked, with the old voices.

## Steps, in `packages/marketing`
1. `scene3d/setup.sh --human` (about 5 GB). Read "The human voices" in `toycast/README.md`.
2. Five voices from a description, never a real person: `denise_human`, `ray_human` (the cook), `teddy_human`, `craig_human`,
   `linda_human`, each a `.wav` and a `.txt` in `scene3d/voices`. Keep the old `denise.wav` and the rest for episode 1.
   Put the new names in `who` in both `lines.json` files, and check the film still knows who is speaking.
3. In `scene3d`: `.venv-human/bin/python perform.py ../flat/steak_order VOICES --takes 3`, then `.venv-human/bin/python ../toycast/hear.py VOICES`.
4. In `flat`: `../scene3d/.venv/bin/python diner.sound.py steak_order VOICES OUT /mnt/project-files/tools/music/sunglasses.mp3`.
   This writes the new timing. The pictures follow it, so the film must be drawn again.
5. In `packages/marketing`: `pnpm -s mk app-page "<path to flat/film.html>?stick&diner+steak_order&steak_order.timing.js" --out DIR --sound OUT/mix.wav`. See `the-diner.md`.
6. Check: no near-silent hole inside a line, every scripted word heard, captions on time, -14 LUFS, stills looked at.
7. Replace the files in `/mnt/project-files/app-posts/recipefix-diner/02-steak` and `03-swaps`, then have the queued media
   swapped in Blotato in place, with the AI label on. The thread "Post daily on every social account" does that.

Branch `claude/project-thread-qgykv0`, PR 217 into `staging`. Not merged; merging waits for Isaac.
