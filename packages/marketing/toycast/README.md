# Toy cast

People, boxes and food that act, drawn with three.js. About a second a picture on four plain cores, so a minute of film is ready in half an hour instead of a night. Every picture depends on the time alone.

| File | What it is |
|---|---|
| `stage.js` | clock helpers, `finish('vinyl' or 'facet')`, shapes, light (`world`), camera (`shoot`), captions, `tell` (a list of shots becomes a film), `rough` (made-up times before there are voices) |
| `people.js` | `person(look)` and its `.pose({...})`: eyes, lids, brows, mouth, hands; hair; `onion()`, `tomato()` |
| `blocks.js` | `blockPerson(look)`, and `helper()`, the box that knows |
| `thin_walls.js` | a whole film in the vinyl finish: 23 shots, two voices |
| `folded_story.js`, `block_duo.js`, `talking_food.js` | six silent seconds each, to start from |
| `look.js` | the cast in every finish, to judge a new face |

Look first, after `pnpm install`:

```
node shoot.mjs OUT --film block_duo --at 0.8,2.6 --scale 0.4
```

A film with voices (`perform.py` needs `../scene3d/setup.sh --acting`; new people get a line in `scene3d/voices/cast.json` and `make_refs.py`):

```
cd ../scene3d; .venv-acting/bin/python perform.py ../toycast/NAME VOICE --takes 3
cd ../toycast; ../scene3d/.venv-acting/bin/python hear.py VOICE             when each word is said, so captions land
../scene3d/.venv/bin/python sound.py NAME VOICE OUT        every start time (T.json) and the sound (mix.wav)
node shoot.mjs FRAMES --film NAME --timing OUT/T.json --part 0/4          and 1/4, 2/4, 3/4 beside it
ffmpeg -framerate 24 -i FRAMES/%05d.jpg -i OUT/mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest NAME.mp4
```

Learned by looking:

- An upright picture is narrow. Two people need the camera at 8, one person head to foot at 6, a face at 4, with a 30 degree lens.
- Heads are huge, so hands reach only the chin. Gestures go beside the face, not over it.
- Things in a hand must be kept upright (`still` in `thin_walls.js`), or they turn with the wrist.
- Captions sit on the chest, around y 1285 to 1400, never on a mouth.
- Nothing on a wall behind a head at the same height: it reads as a hat.
- Folded people look best without blush or a coloured nose, with nearly black eyes and heavy lids.
