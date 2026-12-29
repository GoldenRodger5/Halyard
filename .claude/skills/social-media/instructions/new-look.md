---
id: new-look
when: `look` is in plain words, or `new_look` is true, or nothing in the catalog fits
---
# Inventing a look

The catalog is a shelf, not a fence. Any material somebody can describe can become a look.

**Start from the nearest thing that works, and change what makes it different.** A look built from nothing has cost $14 to invent, mostly in rebuilding faces, hands and lips that already work. Go in this order, and stop at the first that gives the right material:

- **A finish on the cartoon**, minutes: a file beside `flat/pip/cartoon.js` that changes the line, colours, room and surface. The bodies, acting, lips and every existing scene work in it at once. `flat/pip/riso.js` is one in twenty lines; the tools are in `finish.js`, and `flat/pip/CARD.md` ("A new look") says how. See it on a finished scene in seconds: `make.py example example OUT --look NAME --voices DIR --stills 0.9,3.6,5.6`. Print, chalk, pencil, blueprint, neon, newspaper, old film, wood cut, night vision, felt pen.
- **Another drawn engine**, when the shapes themselves differ: the `drawn` rows in the table below.
- **Blender**, only when real depth and light are the point. Start from the nearest file, one still at 360 wide and few samples, and settle light and material there. No animation until that still is right.

**A picture before a film.** Three rounds of stills, then show the owner the best one (`job.py ask`) and wait, unless they asked for the whole film at once. Moving pictures in a look nobody has chosen are the expensive mistake.

0. **Find out how the real ones are made.** The nearest row in `looks/others.md`. If it has no row, one web search and the best page or two by people who made such films, not lists of tips. Note four things with their links in the plan: how it is lit, what stands behind the subject, how it moves, what people get wrong.
1. **Say it as materials.** "Sad robot in old Japan" becomes: rusted tin, wet paper screens, lantern light, brush-ink rain. Two or three materials, no adjectives about quality.
2. **Say how it moves**, because that is what makes it a look: swaps, sags, bounces, smears, jerks, drips.
3. **If a finish is not enough, pick the method by what must be true of it:**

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
