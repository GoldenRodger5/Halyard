# Rant to a Plant: how to finish an episode

State on December 29, 2026, 6:45 PM ET. `git log` on `claude/project-thread-ke20nd` (PR 218 into `staging`) says what came after.

| Goes out | Film (`NAME`) | New voices, timing, stills checked | Drawn on the Mac | Left |
|---|---|---|---|---|
| Dec 30 | `the_plant_is_half_mine` | yes | yes, `halyard-draw/out/` | fetch, add sound, look, swap the queued posts before 5:30 PM ET (by-hand TikTok file by 3 PM) |
| Dec 31 | `he_brought_his_ex` | yes | yes, `halyard-draw/out/` | fetch, add sound, look, cover, pass on by 4 PM ET |
| Jan 1 | `the_wall_went_quiet` | yes | no | draw, then the same, by 3 PM ET (TikTok by hand) |
| Jan 2 | `sent_it_to_my_boss` | yes | no | the same, by 4 PM ET |
| Jan 3 | `ex_moved_in_upstairs` | yes | no | the same, by 3 PM ET (TikTok by hand) |
| Jan 4 | the elevator film | branch `claude/project-thread-fkyev3` | there | the owner has to like it before it is queued |
| Jan 5 | `the_walls_are_not_thin` | yes | no | the same, by 3 PM ET (TikTok by hand) |

The finished sound of each film (`mix.wav`) is in `/mnt/project-files/app-posts/rant-to-a-plant/sound/NAME/` (Dec 30's is `half/`).

Make nothing for after January 5 until the first numbers are in. The owner said yes to the pictures and scripts, and asked for smoother,
slightly faster, less robotic speech before anything is queued. A film is ready to draw only when `toycast/NAME.timing.json` exists.

## One episode, step by step

From `packages/marketing/toycast`, after `../scene3d/setup.sh --human`:

1. Record, about a minute a line, one film at a time: `cd ../scene3d; .venv-human/bin/python perform.py ../toycast/NAME VOICE --takes 3`.
   Every row should say `words` 0.95 or more. Record a line again with `--only N`; its whole breath is recorded.
2. `.venv-human/bin/python ../toycast/hear.py VOICE; .venv/bin/python ../toycast/sound.py NAME VOICE OUT` gives `OUT/T.json` and `OUT/mix.wav`.
3. Copy `OUT/T.json` to `toycast/NAME.timing.json`, commit and push.
4. Draw on the owner's Mac, never in the cloud (his rule): `docs/DRAW_ON_THE_MAC.md`, with this branch and `NAME`. About seven minutes a film.
   It takes its turn by itself. The film lands in `/Volumes/T9/Developer/halyard-draw/out/NAME.mp4`, without sound.
5. Join: `ffmpeg -i SILENT.mp4 -i mix.wav -c:v libx264 -crf 20 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart FILM.mp4`
6. Look: `look_over.py FILM.mp4`. Words inside x 90 to 890 and y 250 to 1480, nothing over a mouth, hands closed round what they hold.
7. Cover, captions and `posts.json` go in `/mnt/project-files/app-posts/rant-to-a-plant/NN-name/`; `scripts/` there has `cover.py`, `posts.py`, `texts.json`.
8. The thread "Post daily on every social account" is the only one that changes the Blotato queue: give it the folder.
   Slots: Instagram 6 PM ET, YouTube 8 PM ET daily; TikTok about 9 PM ET by Blotato on Dec 31, Jan 2 and 4, by the owner's hand on Dec 30, Jan 1, 3 and 5.
