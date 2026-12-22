# Flat and clay styles

Each film is five small files with one name, here `broken_letters_ink`:

| File | What it holds |
|---|---|
| `NAME.lines.json` | who says what, how worked up, how loud, and the silence before it |
| `NAME.film.json` | the show it belongs to, its facts file, and what a stranger must understand |
| `NAME.timing.js` | made by `timing.py` from the recordings, never typed |
| `NAME.js` | the pictures (paper and ink). Clay is `scene3d/NAME.py` |
| a function in `score.py` | its own band |

```
cd packages/marketing/scene3d
.venv-acting/bin/python perform.py ../flat/NAME VOICE                   the voices act it
cd ../flat; P=../scene3d/.venv/bin/python
$P timing.py NAME VOICE                                                 every start time
$P score.py NAME VOICE sound.wav
pnpm mk app-page "film.html?ink&NAME&NAME.timing.js" --out OUT --stills 0.5,2,4    look first
pnpm mk app-page "film.html?ink&NAME&NAME.timing.js" --out OUT --sound sound.wav   about half a minute
$P ../scene3d/check_film.py NAME VOICE --film OUT/film.mp4 --packet OUT/packet
```

Clay is drawn by Blender instead: `render.py NAME FRAMES --width 540 --samples 10`, then `join.py FRAMES sound.wav out.mp4`.

`paper.js` cuts, lays and lights paper. `ink.js` is a brush, rubber limbs, washes and old film. `stage.js` is the clock, easing, lips and words both share. Neither knows anything about Q or U.
