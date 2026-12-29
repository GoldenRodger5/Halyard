# A 3D toy-cast film, on one page

Read this and `example_talk.js` (1.5 KB, to copy), not `stage.js`, `people.js` or `thin_walls.js`: those are 35,000 tokens, and everything read early is paid for on every later step. Missing something? `grep` for that one name.

A film is `NAME.lines.json` (the words) and `NAME.js` (rooms and shots). Work here, in `packages/marketing/toycast`:

```
P=../scene3d/.venv/bin/python
setsid nohup $P make.py NAME OUT --voices > OUT/voices.txt 2>&1 &     first thing: 6 to 10 min, 4 cores, no need to watch
$P make.py NAME OUT --stills            one picture of every shot, with made-up times until the voices are done
$P make.py NAME OUT --stills 4.2,9.6    a few moments, larger
setsid nohup $P make.py NAME OUT --all > OUT/film.txt 2>&1 &          waits for the voices, draws, mixes, checks, makes OUT/packet
$P make.py NAME OUT --voices --film       after any change to the lines or the film: only what changed is recorded and drawn
```

Whole films are drawn on Isaac's Mac, about ten times faster: `make.py NAME OUT --send`, then `docs/DRAW_ON_THE_MAC.md`, then `--back FILE`. The caller does the Mac part if you have no tool for it.

Shots hang on words (`at(3, 4)`), so pictures judged on made-up times still fit when the voices arrive. Drawing takes about 20 min for a minute of film.

## Words

`{"who", "say", "show", "heat", "wpm", "gap", "db", "through": "wall" or "speaker", "room": "fridge-hum", "fx": [{"name", "word", "plus", "db"}]}`. `show` is the caption when it differs (quotes: “Run.”). heat 0.5 told, 0.8 worked up; wpm 120 a dry answer, 160 to 190 telling; gap is the silence before. Voices: `narr_human` tells, `dolores_human` is 84; a new one is made with `human.py`, see "The human voices" in README.md. Everybody in a film must be a `_human` voice, or nobody. `tail` on the last line is how long the film goes on after it (2.4). A line of one word records badly: give it a second one, or join it to the next. Sounds are the file names in `../scene3d/real/fx`.

120 to 135 words make 45 to 55 seconds. How to tell it: `.claude/skills/social-media/instructions/told.md`.

## Rooms

`room(S, { hour, wall, floor, wide: 6, tall: 4.4, back: -1.1, sides, cast, light })`. hour: `night`, `evening`, `day`, `grey` (an office), `neon`. wall and floor: `['spots', a, b, c]`, `['stripes', a, b]`, `['tiles', a, b]`, `['checks', a, b]`, `['boards', a, b]`, `['plain', a]`. sides: true closes a narrow place (an elevator: wide 2.2). Give each place its own hour and colours. `R.s` is the scene, `R.her` a person, `R.bulb` the lamp (`R.bulb.intensity`).

Furniture `(R, x, z, {...})`: `table {w,d,h,color}`, `counter {w,h,color,top}`, `sofa {w,color}`, `chair {color,seat}`, `bed {w,color}`, `door {color,panel,name}` (turn it: `rotation.y = -1.8 * k`), `lampOn {h,power}`. On a wall `(R, x, y, z, {...})`: `pane {w,h,view}` (a window), `frame {w,h,art}` (words, `\n` for lines, or `(ctx, w, h) => {}`). `plant()` is the pot (`p.userData.sway(t)` in a shot). In a hand: `hold(R, 'her', 'r', phone())`, also `mug`, `book(color, title)`, `bag`, `handset`, or a group of your own with `{ way, r, up }` (easy.js); the hand shuts round it. `carry(R, 'her', soupPot())` puts her plant in both arms (red soup pot since Dec 30; `plant()` is the old clay one), `{ at: [0, 0.50, 0.42] }` in the pose moves it. `cake(t, x, y, z)`, `cone` (a party hat), `banner(R, y, z, 'TEXT')`, `dial(h, m)` (a clock face for a frame).
Your own things: `box(w,h,d,mat,x,y,z,parent,round)`, `ball(r,mat,x,y,z,parent,sx,sy,sz)`, `rod(r1,r2,h,mat,x,y,z,parent)`, `pill(r,l,mat,...)`, `lathe([[r,h]...],mat,...)`, `card(w,h,(ctx,w,h)=>{},x,y,z,parent,{glow:1})`, `sign(bg,ink,'TEXT')` for a card, `group(x,y,z,parent)`, `vinyl(color, rough, {metalness})`. A lamp: `new THREE.PointLight(color, power, reach, 1.6)`.
Pictures that fill the screen: `page(S, [[text, color, size]...])` a notebook, `chat(S, 'Mom', [['text', 'me']...])` a phone; `R.N.show(k)` leaves the first k rows, camera `(S, R, q) => S.shoot(R.s, [0, 1, mix(4.6, 4.2, ease(q, 0, 2.4))], [0, 0.78, 0], 30)`.
Rant to a Plant: `home` (`her` near x -1, `dol` near x 0.8, `R.pot`, `R.pic`), cameras `onWall(knock)` and `bothFlats`, `AT_WALL` with `glassed(R)`.

## People

`HER`, `DOL`, `KEV`, `MAN`, `OLDER`, `FRIEND`, `FAIR`: spread one and change `skin hair top trousers shoes brow iris lid lip blush glasses freckles lashes earring age browThick`, and `wear: (body) => {}` for a tie or an apron. Hair: `messyBun(c)`, `rollers(c, plastic)`, `shortHair(c, quiff)`, `bob(c)`, `curls(c)`. A person is 2.1 m to the top of the hair, eyes at 1.67, chin at 1.1, hands reach 0.5 m. Two people stand 1.2 to 1.4 apart.

## Shots

`[start, 'room', camera, { her: mood, talks: 'kev' }, (q, t, R) => {}]`: q is seconds into the shot, t film time. Who is not named is not there. One picture for each phrase, about 1.7 s; the picture shows what the words leave out.

- **start**: `at(line, word)`, `end(line)`, minus 0.05 so the cut leads the word.
- **camera**: `[size, 'her kev', { side: -1..1, up, dx, dy, push: 0.08, over: 3, lens: 30 }]`, size `tight`, `face`, `half`, `body`; two names fit both. push below 0 goes away. Or `(S, R, q, t) => S.shoot(R.s, from, to, lens)`. Never the same size and side twice in a row.
- **mood**: a list, later things win: `['smug', { x: 0.6, z: 0.3, turn: -0.4 }, at(1, 3), 'shock', (q, t) => ({ yaw: 0.4 * go(q - 0.3) })]`. A number is the film time from which the rest counts. Moods: `tells listens smug shock stare angry sad sweet laugh doubt plead shrug points whispers guilty hugs`. They are where a pose starts: add what this moment needs, or every film has the same sixteen faces.
- **numbers**: `lookX lookY shut squint brow frown cock open smile side wide` face; `yaw pitch roll` head; `turn lean bow bob x y z` body; `hl hr` where a hand is ([x, y, z] from the feet, x to the side, z to the front), `fl fr` closed 1 to spread -1, `sl sr` its turn. turn above 0 faces the right of the picture. Weight, blinks, eyes that lead and hair that lags come by themselves (`act.js`): say where to be, not how to get there, with `go(q - 0.3)`, never `pop`. `calm: 0` for a stare or a shock.
- **mouths**: `voices: { dolores: 'dol' }` moves the right mouth by itself. `talks: 'kev'` or `['kev', line, word]` lets somebody mouth what the narrator quotes, from that word on.
- Held things and pots stay below the chin and beside the face. Captions lie at two thirds of the height: no mouth, sign or hand there. Words stay inside x 90 to 890, y 250 to 1480 of 1080 by 1920.
- Two hands on a pot cannot also gesture: she talks with her face. Hide the thing (`pot.visible = false`) and the hands are free.
- Two close faces in a row need another angle, another light or something in front, or they look like one shot.
- A hidden thing stays hidden: what a shot changes in a room (a door, a lamp), every shot in that room sets.

## Look, then keep

Judge the sheet: does every picture make sense without the words, is somebody's face the brightest thing, is any size repeated, is something growing out of a head, does the strange line get a second of silence and one face? Two rounds of stills are usually enough. Then `instructions/acting.md` for a strip where a move matters: `--stills 4.0,4.12,4.25`.
