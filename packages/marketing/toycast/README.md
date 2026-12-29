# Toy cast

People, boxes and food that act, drawn with three.js. About a picture a second on four plain cores, so a minute of film is drawn in twenty odd minutes. `make.py` draws in short runs side by side, so a machine that runs out of memory loses one run and not the film, and it draws only the pictures that a change touched. Every picture depends on the time alone.

| File | What it is |
|---|---|
| `stage.js` | clock helpers, `finish('vinyl' or 'facet')`, shapes, light (`world`), camera (`shoot`), what surfaces are made of (`made`), captions, `tell` (a list of shots becomes a film), `rough` (made-up times before there are voices) |
| `act.js` | the acting pass every `.pose()` goes through: order, overshoot, arcs, blinks, wandering eyes, nods on loud words, hair that arrives late |
| `people.js` | `person(look)` and its `.pose({...})`: eyes, lids, brows, mouth, hands; hair; `onion()`, `tomato()` |
| `blocks.js` | `blockPerson(look)`, and `helper()`, the box that knows |
| `thin_walls.js` | a whole film in the vinyl finish: 23 shots, two voices |
| `next_door.js` | what every Rant to a Plant episode shares: the two flats, the wall, notebook pages, phones, the clock |
| `draw.sh`, `timing/` | draw finished films on the Mac (`bash draw.sh $PWD WORK_DIR NAME...`), from the recorded timing kept in `timing/` |
| `the_plant_is_half_mine.js`, `he_brought_his_ex.js`, `the_wall_went_quiet.js`, `sent_it_to_my_boss.js`, `ex_moved_in_upstairs.js`, `the_walls_are_not_thin.js` | the episodes after it, each with its words in `NAME.lines.json` |
| `grips.js` | every way to hold something, to look at after touching a hand |
| `folded_story.js`, `block_duo.js`, `talking_food.js` | six silent seconds each, to start from |
| `look_over.py` | finds specks, burnt or crushed pictures and dead moments in a finished film |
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
node shoot.mjs FRAMES --film NAME --timing OUT/T.json --samples 8 --fine 0.7 --part 0/4          and 1/4, 2/4, 3/4 beside it
ffmpeg -framerate 24 -i FRAMES/%05d.jpg -i OUT/mix.wav -c:v libx264 -crf 17 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest NAME.mp4
```

**The human voices (since December 29, 2026).** Isaac heard the old ones as robotic and cutting out. New films use
`../scene3d/setup.sh --human` and `.venv-human/bin/python perform.py` in place of `.venv-acting`; the rest is the same.
- Hers is `narr_human`, Dolores is `dolores_human`. A new person: `.venv-human/bin/python human.py WHO "who, how old, how they talk, their mood" "about 35 words in the mood of the film"`
  makes three; keep the liveliest as `voices/WHO.wav` with exactly those words in `voices/WHO.txt`. No line in `cast.json` is needed.
  A flat ten seconds gives a flat film. The part before the `_` is the name the film's `lips` knows.
- Lines that follow each other are said in one breath. Never fill a pause or stretch a voice to hit a time: use `gap`, or let the picture wait.
- Give every line a `room`, and `sound.py` keeps that room going under all of them.
- `hear.py` still needs `.venv-acting` or `.venv-human`; `sound.py` runs in `.venv`.


## Calling it, without reading the source

```js
const S = stage(canvas, scale);                                  // once for each film
const s = S.world({ key: '#ffd9a6', keyAt: [-3, 3.5, 4.4], keyPower: 3.3, lamp: 0.45, sky: 0.8, back: '#17132b' });
const her = person({ skin: '#e3a27a', hair: messyBun('#7a3b22'), top: '#3f8f68', lashes: 1 }); s.add(her.root);
return tell({ S, canvas, scale, T, lines, shots: [
  [0, (q, t) => {                                                // q: seconds into the shot, t: film time
    her.pose({ open: lips(lines, 'her', t), yaw: 0.4 * go(q - 0.3), lookX: 0.8, brow: 0.6, hr: [0.4, 1.2, 0.3], fr: -0.6 });
    S.shoot(s, [0, 1.6, mix(4.3, 4.0, ease(q, 0, 2))], [0, 1.35, 0], 30);   // from, at, lens
  }] ] });
```

- **A pose says where to be, not how to get there.** Switch a number at a moment (`q > 0.6 ? 0.9 : 0.2`) or use `go(q - 0.3)`, which dips the other way first. Never `pop` in a pose: it would overshoot twice. `pop` is for things and labels.
- **A shot is played many times for one picture**, so it may only set things from `q` and `t`. Never add up (`x += 1`), and set everything a shot before may have changed.
- `lookX lookY shut squint brow frown cock open smile side wide` are the face, `yaw pitch roll` the head, `turn lean bow bob` the body, `hl hr` where the hands are, `fl fr` how closed (1 a fist, -1 spread), `sl sr` how turned.
- `calm: 0` stops blinks and wandering eyes, for a shock or a stare. `crisp: 1` lets hands follow exactly, for a clap on a recorded beat. `raw: 1` skips the acting pass.
- `lamp` is how wide the key is (0 hard sun, 0.9 a big window), `sky` the light from everywhere else. A lamp in the story is a `PointLight` that you move and turn up.
- `S.lens` is how fast things go soft away from what the camera looks at; `S.shutter` how much fast things smear.
- `--samples 4 --scale 0.3` to look, `--samples 8 --fine 0.7` to keep. Where something jumps or falls fast, delete those pictures and draw them again with `--samples 28`: eight ghosts of one face is a fault, a smear is not.

Learned by looking:

- An upright picture is narrow. Two people need the camera at 8, one person head to foot at 6, a face at 4, with a 30 degree lens.
- Heads are huge, so hands reach only the chin. Gestures go beside the face, not over it.
- Things in a hand go through `take` or `carry`, see "Hands and camera".
- Captions sit on the chest, around y 1285 to 1400, never on a mouth.
- Nothing on a wall behind a head at the same height: it reads as a hat.
- Folded people look best without blush or a coloured nose, with nearly black eyes and heavy lids.
- White specks on an edge come from gloss at a grazing angle. Only the soft part of skin wraps round the edge, and samples are squeezed before they are added.
- A mechanical blink every 2.8 seconds and a sine wave for a head are seen at once as a machine. Both are gone.
- Darts across a cut are fine; a pose that starts in the middle of a move is better than one that starts still.

**Start with `CARD.md`.** `easy.js` holds ready rooms, moods and a camera, `make.py` does voices, pictures, sound and checks in one command. This page is for what they do not cover.

## Hands and camera

Never hang a thing on `hold.l` or `hold.r` by hand. `take` and `carry` in `people.js` shut the hand round it, in every pose:

```
const book = dol.take('l', notebook('Next door'), 'edge', BOOK);          // edge, phone, side, under, wall: see WAYS in people.js
const pot = her.carry(plant({ saucer: false }), { r: 0.158, up: 0.15 });  // both arms; `at: [0, 0.52, 0.44]` in a pose moves it
kev.pose({ turn: -1.5, pull: { world: [0, 0.7, 0], r: 0.158, up: 0.15 } });  // two hands on something that stands elsewhere
book.visible = false;                                                     // and the hand is free again
```

`hl` and `hr` still say where the hand is; `tipl` and `tipr` tilt hand and thing together; `high: 1` lets a book cover the mouth. After touching a hand: `node shoot.mjs OUT --film grips --at 0,1,2,3,4,5,6,7,8,9,10,11,12,13,14`.

`shoot` never lets a face fill the picture: a camera nearer than about 4.3 to a head is moved back along its own line. `{ close: true }` switches that off, for a thing and never for a face.
