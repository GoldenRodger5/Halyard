# The bold cartoon, in three dimensions

`flat/pip` draws Pip on paper. This draws the same Pip as a solid thing with the same flat color, hard shadow and fat ink line, so the camera can run in front of him, go around him and stop time. First film: `loop.js`, "The Pan", 16.9 seconds, one shot, last picture = first picture.

Made after reading @woodxbt's "Motion Design Studio" guide (X, December 21, 2026). Taken from it: one clock for picture and sound, `pose(t)` that needs nothing but the time, springs with numbers, eyes before body, one big moment, a loop planned from its ending, stills before motion, a separate check. Not taken: its seven agents, its glossy 3D look, and music made in code (the owner wants recordings).

| File | Holds |
|---|---|
| `engine.js` | Paint, ink, shadow, blur, springs, camera glides |
| `cast.js` | Pip, the Onion, any egg (`creature`), the Pan. Faces are the drawn ones wrapped on a body |
| `loop.js` | The film: where everybody is, acting, kitchen, camera, words |
| `acting.js`, `doll.js` | Any drawn film's performance, stood up in 3D (below) |
| `onion.js` | The Onion, all 70 seconds, from `flat/pip/onion.js` |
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

## A drawn film in depth

`acting.js` runs a film from `flat/pip` on a canvas that draws nothing and writes down every actor and prop it asks for. `doll.js` puts those poses on solid characters. So the jokes, timing and voices stay exactly those of the drawn film, and a change to its acting changes this one too. What has to be written by hand for each film: the props, the few scenes that are not people on a counter, and the camera (`CAM`, `SPOT`).

```
python ../flat/pip/timing.py star_01 VOICES T.json
node shoot.mjs OUT --film onion --timing T.json --fps 60 --sub 4 --part 0/4    # four at once, about an hour for 70 seconds
```

The sound is the drawn film's own, copied across. Scenes stand side by side on one long counter and change on a plain cut. The first version whipped the camera between them and circled everybody; the owner found it too fast. Now the camera drifts at most a few degrees a second (`DRIFT`) and really travels only three times: into the onion, back out of it, and off the phone into bed. Keep it that way: a big move is only big when the rest is calm. Lettering hangs close to the camera (`HZ`): further away, the ink of the counter eats into it.

Frame for the phone, not for the picture: people, hands and tears stay left of the button column (the right tenth, from the middle down) and above the bottom fifth. `ROOM` holds each shot's distance and shift; look at four moments of every shot before the final drawing.
