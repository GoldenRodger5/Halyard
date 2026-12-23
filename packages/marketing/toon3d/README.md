# The bold cartoon, in three dimensions

`flat/pip` draws Pip on paper. This draws the same Pip as a solid thing with the same flat color, hard shadow and fat ink line, so the camera can run in front of him, go around him and stop time. First film: `loop.js`, "The Pan", 16.9 seconds, one shot, last picture = first picture.

Made after reading @woodxbt's "Motion Design Studio" guide (X, December 21, 2026). Taken from it: one clock for picture and sound, `pose(t)` that needs nothing but the time, springs with numbers, eyes before body, one big moment, a loop planned from its ending, stills before motion, a separate check. Not taken: its seven agents, its glossy 3D look, and music made in code (the owner wants recordings).

| File | Holds |
|---|---|
| `engine.js` | Paint, ink, shadow, blur, springs, camera glides |
| `cast.js` | Pip, the Onion, any egg (`creature`), the Pan. Faces are the drawn ones wrapped on a body |
| `loop.js` | The film: where everybody is, acting, kitchen, camera, words |
| `sound.py` | Voices, one CC0 song, recordings, on a circle so there is no join |

```
npm i --prefix THREE three@0.170 esbuild      # once, anywhere outside the repo; link esbuild into toon3d/node_modules
export NODE_PATH=$(npm root -g) THREE_MODULES=THREE/node_modules
python ../scene3d/perform.py toon3d_loop VOICES                # the lines, and the lips
node shoot.mjs OUT --at 0.5,8.7 --scale 0.4                    # stills: a quarter second each
node shoot.mjs OUT --fps 30 --scale 0.25                       # the whole film, rough: a minute
node shoot.mjs OUT --fps 60 --sub 4 --part 0/4                 # final, four of these at once: 15 minutes on 4 cores, no GPU
python sound.py VOICES mix.wav
```

What cost time:

- Anything that hides the kitchen when time stops has to hide the objects too. Painting over them leaves holes in whoever stands behind.
- Eyes on the Pan sit on the rim, not in the lid, or their backs show in its mouth as nostrils.
- `--sub 8` at 30 pictures a second smears the lettering. 60 a second with 4 is crisp.
- A caption ends when its picture does. Check the pictures either side of every big hit.
- Big letters stand behind him as the camera sees it, not in one fixed spot, or half the word is off the picture while the camera comes round.
