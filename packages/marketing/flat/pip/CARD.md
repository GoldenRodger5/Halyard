# The drawn-film tools on one page

Read this instead of the source. `cartoon.js`, `rig.js`, `props.js`, `kit.py`, `sound.py`, `perform.py` and the older films are about 77,000 tokens together, and everything read early in a film is paid for again on every later step. If something is not here, `grep` for that one name.

A film is three files. Copy the example, which draws and passes its checks, and replace what is in it:

```
cd packages/marketing
cp flat/pip/example.js flat/pip/NAME.js
cp scene3d/example.py scene3d/NAME.py                  then change 'example' inside it to 'NAME'
cp scene3d/example.lines.json scene3d/NAME.lines.json
P=scene3d/.venv/bin/python
$P flat/pip/make.py NAME NAME OUT --draft --stills 0.4,1.2,3   before recording: pictures (OUT/stills.jpg)
$P flat/pip/make.py NAME NAME OUT --draft                      before recording: a silent film
$P flat/pip/make.py NAME NAME OUT --stills 0.4,1.2,3           records the lines once, then pictures
$P flat/pip/make.py NAME NAME OUT --show SHOW                  the film, every check, OUT/packet for the reviewer
```

`--voices DIR` uses finished recordings, `--look anime` or `photo` another style. Films for an app that must stay private are made in a copy of `packages/marketing` outside the repository (link `.venv` and `.venv-acting`, don't copy them).

**Keep output short.** Setup and recording go to a log, in the background, first thing: `scene3d/setup.sh --drawn --acting > /tmp/setup.log 2>&1`. A 429 from Hugging Face means wait a few minutes and run it again. make.py prints how loud every line lands, so never print an `ebur128` meter: it writes ten lines a second. Look at one sheet of stills, not single frames.

## Words: `NAME.lines.json`

One entry a line: `who` (a name in `voices/cast.json`), `say` (stars lean on a *word*), `heat` 0.3 calm to 1.1 shouting, `wpm` 120 slow to 230 fast, `db` louder or softer than the rest (a shout +4, an aside -4), `semis` the whole line up or down, `then: true` said in one breath with the next line of the same speaker.

A new voice: add `"name": ["am_puck", 1.1]` to `cast.json` (a Kokoro voice, a pitch, and `"tired"` or `"smooth"` if that is who they are), then
`$P scene3d/voices/make_refs.py ~/.halyard-models/kokoro-v1.0.onnx ~/.halyard-models/voices-v1.0.bin name`.
Again, only some lines, best of four: from `scene3d`, `.venv-acting/bin/python perform.py NAME OUT/voice --only 3,7 --takes 4 2> /tmp/acting.log`.

## Time: `NAME.py`

`AT` and `SHOTS` are rough story times. `Cut` moves them to fit the voices: `gaps` has one silence per line (under 0.15 an argument, 0.3 a turn, over 0.6 a held beat, below zero talks over the last), and `beats={story time: gap}` pins a cut. After `cut.apply` every time is film time. `UNDERSTAND` is what a stranger must be able to say back, `FACTS` a source file or `'none'`, `TRACK` a tune in `scene3d/real/music`.

`cues(real)` places sounds: `real.at(cut.story(t), 'name', db, pan)` and `real.music(cut.story(a), cut.story(b), db)`. Names are the files in `scene3d/real/fx` and `real/music` (`ls` them). Real recordings only, nothing made in code. Music plays under fights and stops for the quiet line.

## Pictures: `NAME.js`

The canvas is 1080 x 1920. Naming `props.js` in a comment loads it. `roll([[name, start, draw(t, q)], ...])`: `t` is film time, `q` runs 0 to 1 through the shot. `S = T.shots` has each start, `L(n)` is when line n begins, `over(n)` when it ends, `part(n)(0.5)` halfway through it. Hang every pose off a line, never off a number.

**`LOOK.set(wall, t, q)`** draws the room. Walls: onion pip sack chop love cold dark night dawn green red gold plum navy pink stove mint ice. Without shelf and window: sack love dark cold plum pink stove ice. A new one is `WALL.name = [main, shade, deep]`. Change wall with every place, so a cut is felt.

**`camera(zoom, x, y, draw, shake, t)`** puts (x, y) a little above the middle. 0.9 holds two people, 1.35 one, 1.6 a face. Creep with `1 + 0.05 * q`. `shake` 9 to 14 only for the one or two big hits.

**`actor(who, t, [[0, {start}], [L(1), {changes}], ...], opt)`** draws a body, face, lips and hands. Each pose holds, then snaps to the next in three frames. Lips and small nods follow the voice by themselves. It returns the body `b`. What a pose can hold:

| | |
|---|---|
| `x` `y` | where the feet stand (about 1190), `rot` tilt, `bend`, `sq` -0.3 squashed to 0.36 stretched, `wide` |
| `lx` `ly` | where the eyes look, -1 to 1 (right and up are positive) |
| `lid` 0 to 1 | half shut is smug or tired; `lidB` closes one more |
| `ba` | brows: below 0 angry, above 0 sad. `bh` raised, `br` one raised |
| `smile` -1 to 1.4, `mw` mouth width, `loud` | how wide shouting opens |
| `lh` `rh` | hands as [across, up] on the body: [-1.2, 0.2] at the hip, [1.5, 0.8] pointing out, [1.6, 1.0] thrown up |
| `lg` `rg` | `open` `point` `fist` `hip` |
| `tear` 0 to 1, `shake`, `floor`, `seated`, `armsBack` | tears, trembling, ground height for feet, no legs, arms behind |
| `grab: { r: [x, y] }`, `held(b, left, right)` | a hand on a spot in the scene; draws a prop under the fingers |

**A new character** is `KIND.name = { w, h, prof, eye, er, gap, mouth, feet, lash }`: half width, height, `prof(v)` the width at each height (v 0 at the bottom, 1 at the top), eye height, eye size, half the distance between eyes, mouth height, legs, lashes. And `SKIN.name = [colour, shade, light]`. `LOOK.inside.name = (b) => ...` paints on it (labels, stripes), `LOOK.over.name` dresses it. Place things with `pin(b, across, up, draw)`, and a band around it with `wrap(b, v0, v1, colour)`. Ready made: pip bruno onion sack milk nog bourbon sal pearl blue speck dot, but those belong to Pip's series.

**Shapes**: `box(x, y, w, h, r, colour, lineWidth)`, `oval(x, y, a, b)` and `poly(points, colour)` with `G.fill()` and `line(width, colour)`, `trace(points)` a smooth outline, `say(text, x, y, size, colour, font, edge)` with `Lilita` or `Caveat`, `place(x, y, scale, draw)`. **Effects**: `rays(x, y, t, colourA, colourB)`, `confetti(t, start)`, `drops(x, y, q, colour)`, `note([rows], t, from)` a pinned note, `snow(t)`, `LOOK.burst(x, y, q)`. **Sums**: `clamp mix(a, b, k) ease(t, a, b) snap(q) spring(q, size) rnd(n)`. Outline is `INK`, `LINE` thick. A picture file: `LOOK.load = async () => { img.src = ...; await img.decode(); }`.

People are not in the kit. Draw them with the same `LOOK.eye`, `LOOK.brow`, `LOOK.mouth`, `LOOK.hand` and `mouthOf(t, who)`, so they belong to the same world.

## A new look

A look file beside this one names `cartoon.js` and `finish.js` in a comment, and they load first. It changes only what makes it different; every scene then works with `--look NAME`. Copy `riso.js` (print, twenty lines) or read `chalk.js` (a blackboard, redrawn all the time) for a bigger one. What it can set: `INK`, `LINE`, `SKIN`, `WALL`, `LOOK.rate` (24 smooth, 12 or 8 in steps), and any part of `LOOK` (`set` the room, `body`, `eye`, `brow`, `mouth`, `limb`, `hand`, `words`). Keep the old part with `const drawn = { ...LOOK }` and call `drawn.set.call(LOOK, name, t, q)`. Hooks: `before(t)` under everything, `after(t)` over the picture and under the captions, `ready()` once when all files are in.

`finish.js`: `grain(t, alpha, rate, coarse)`, `dots(colour, step, size, alpha)`, `hatch(colour, step, width, alpha)`, `edge(colour, alpha)`, `duotone(dark, light)`, `boil(t, px, rate)` a hand-drawn tremble, `misprint(dx, dy, alpha)`, `cover(fill, blend, alpha)`, `tile(name, size, draw)` for your own pattern, `repaint(([r, g, b]) => [r, g, b])` every colour at once.

The character has to stay the brightest, clearest thing in the frame, and the eyes have to stay white.

## What goes wrong

- A hand or prop lands on a neighbour's face. Leave 500 between two bodies, and look at a still from every pose, not every shot.
- Captions sit at height 1470 and draw themselves. Keep faces and jokes above 1350, and nothing that matters in the right 130 or the top 200.
- The body is a plain shape until it has the one thing that says what it is: a handle, a label, a string.
- One pose for a whole line looks dead. Two or three, on the words that turn.
- A silent film hides bad timing. Trust the cut only after the voices are in.

How it should feel is not here: `.claude/skills/animated-series/reference-the-onion.md`, and `SKILL.md` beside it.
