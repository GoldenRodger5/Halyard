---
id: new-look
when: `look` is in plain words, or `new_look` is true, or nothing in the catalog fits
---
# Inventing a look

The catalog is a shelf, not a fence. Any material somebody can describe can become a look.

0. **Find out how the real ones are made.** The nearest row in `looks/others.md`, then a web search and two or three pages by people who made such films, not lists of tips. Note four things with their links in the plan: how it is lit, what stands behind the subject, how it moves, what people get wrong.
1. **Say it as materials.** "Sad robot in old Japan" becomes: rusted tin, wet paper screens, lantern light, brush-ink rain. Two or three materials, no adjectives about quality.
2. **Say how it moves**, because that is what makes it a look: swaps, sags, bounces, smears, jerks, drips.
3. **Pick the method by what must be true of it:**

| It needs | Method | Start from |
|---|---|---|
| light from behind: shadow puppets, stained glass, lanterns, paper theatre at night | `drawn` | `flat/shadow.js` |
| flat shapes, line, print, collage, type, chalk, pixels, embroidery seen flat | `drawn` | `flat/paper.js`, `ink.js`, `doodle.js`, `new_film.py` |
| depth, soft light, cloth, clay, wood, wire, wax, ice, food, landscapes | `blender` | `miniature.py`, `felt.py`, `kit.py`, `new_show.py` |
| one page, map, screen, fire, weather, type that behaves | `html` | `mk app-page` |
| one picture | `still` | `mk app-post` |

4. **Write the card** in the catalog's shape (`job.py look-card` prints an empty one): made_of, light, colour, line, movement, camera, sound, never, limits. `feels_like` and `good_for` use only the words under `words` in `catalog.json`. Save it as `look.json` in the job folder.
5. **Two test pictures**, in `pictures/look-1.jpg` and `look-2.jpg`: the subject close, and the subject small in its world. Plus four seconds of movement when that takes under ten minutes.
6. **Judge them:** would you know the material with the sound off and the words gone? Is it different from every sample in the catalog? Does a face, if there is one, show a thought?
7. If `stop_after` is `look`: `job.py ask` with the pictures, and three honest choices (keep it, a named change, start again).
8. `quality` is `new` until the owner has approved a finished film in it. Then it is `proven`, and it may join the catalog, if nothing private is in it, together with its own page `looks/<id>.md` in the shape of the others and with its links. `job.py check` refuses a look without a page.

**Say what it cannot do.** Free tools here do not give: a real person's likeness, photographic live action, crowds with acting faces, realistic water and fire up close, or the finish of a studio with a hundred sculptors. Offer the nearest thing that does work, and in `paid` name the tool and price that would get closer.
