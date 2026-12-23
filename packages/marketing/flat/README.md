# Flat and clay styles

Pip's bold cartoon has its own folder, `pip/`, and its own command, `pip/make.py`: see the `animated-series` skill.

The short way: `new_film.py NAME --look doodle --voices ... --music ...` writes a film that already runs, and `make.py NAME OUT` does everything between the words and the finished film (`--stills 0.5,2` to look first). The rest of this page is what they do for you.

Each film is five small files with one name, here `broken_letters_ink`:

| File | What it holds |
|---|---|
| `NAME.lines.json` | who says what, how worked up, how loud, and the silence before it |
| `NAME.film.json` | the show it belongs to, its facts file, and what a stranger must understand |
| `NAME.timing.js` | made by `timing.py` from the recordings, never typed |
| `NAME.js` | the pictures (paper and ink). Clay is `scene3d/NAME.py` |
| `NAME.score.py` | its own band, `play(s)`. The first films have a function in `score.py` instead |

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

Clay and felt are drawn by Blender instead: `render.py NAME FRAMES --width 540 --samples 10`, then `join.py FRAMES sound.wav out.mp4`. Felt adds `--patches NAME.timing.js --rich 1.15`, which sews the words on.

`paper.js` cuts, lays and lights paper. `ink.js` is a brush, rubber limbs, washes and old film. `doodle.js` is a wobbly line, eyes that stare, and fat words. `stage.js` is the clock, easing, lips and words they all share. `post.js` and `post.html` are for still posts (`mk app-post`, the `post-studio` skill). None of them knows anything about a story.
