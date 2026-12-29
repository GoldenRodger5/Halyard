# Drawing, voices, timing, sound

**Revision 6:** production default is again the original bold cartoon; follow these original drawing principles plus the active Revision 6 gate in [social-first-pivot.md](social-first-pivot.md). Build full-body blocking, prop contact, anticipations and listener acting before close-ups; do not substitute face-only animation for movement. Verify canonical voice by listening; temporary cast is review-only.

Everything here was learned on the first 21 films. Paths are from `packages/marketing`.

## Read these before you draw

- `flat/pip/breakfast.js`, the newest approved film. Whatever you need has probably been drawn: a fridge, a phone, a stove, a dinner table, a gift, a chart. Search the folder before drawing a prop.
- `flat/pip/props.js`: the regulars and shared shapes. `flat/pip/xmas.js`: the big hand, the spoon, the sleeping family, the Christmas guests.
- `flat/pip/forty.js`, made from this skill alone: a guest who isn't a jar (handles, an open top, something inside), a calendar, a cut-open pot, tubs in a fridge.
- `python3 $PIP who NAME` says which file draws somebody. A guest from another film's file has to be copied into yours.

## A scene

```js
['ask', () => L(3) - 0.16, function ask(t, q, s) { ... }]     // t film time, q 0 to 1 through the scene, s when it started
```

| You want | You write |
| --- | --- |
| When | `L(3)` line 3 starts, `over(3)` it ends, `part(3)(0.6)` 60% through it. Never a fixed second: voices move |
| A camera | `camera(1.2, 540, 850, () => {...})`: zoom, and the point in the middle. 1.0 for two people, 1.2 for a face. A larger x moves things left |
| A wall | `LOOK.set('gold', t)`. A new color each scene: pip, gold, green, plum, red, pink, sack, navy, stove, mint, night, hush. `rays()` after it for a shout |
| Somebody | `actor('milk', t, [[time, pose], [time, change], ...])`. A change lands in five frames and stays |
| Two people | `place(260, 1290, 0.86, () => actor(...))` and `place(820, 1290, 0.86, ...)`, with `lx: 0.7` and `lx: -0.7` so they look at each other |
| A sign | `note(['two', 'lines'], t, when, x, y)`, or `box` with `say('words', x, y, size, color, 'Caveat')` |
| Something held | `actor(..., { held: (b, left, right) => ladle(...right, 0.12, 0.85, 170) })` |
| The big hand holding | `cook(x, y, angle, size, 'fist', { hold: inFist(x, y, angle, size, 1, () => {...}) })` |

| Pose | What it does |
| --- | --- |
| `lid` | 0 wide open, 0.45 unimpressed, 1 shut |
| `ba`, `bh` | brows: `ba` above zero is sad, below is angry. `bh` lifts them |
| `lx`, `ly` | where they look, -1 to 1. Up is positive |
| `lh`, `rh` | hands as [across, up]. Resting ±1.25, 0.3. In the air ±0.9, 0.85. Below ±1.0 across they cross the body |
| `lg`, `rg` | `open`, `point`, `fist`, `hip` |
| `sq` | a hit: 0.12 on a shouted line |
| `mw`, `loud` | a wider, bigger mouth: 1.35 to shout |
| `smile`, `rot`, `bend`, `x`, `y` | as they sound |

Start poses from `PIP` (an egg on legs), `FRONT` (somebody without legs), `HIP` (hands on hips).

**Rhythm:** one scene a line, about 30 in all, none much over 4 seconds. A close-up for a shout, two people for an argument, a slow push for the sad line. Change the pose when the thought changes, not on every word. The listener reacts too.

**Traps**

- A prop waiting off screen shows once the camera is wide. Start it further out.
- Total zoom (yours × 0.86) under about 0.72 shows the edge of the wall.
- Hands resting over the eyes between lines: move them down.
- A character's label is cut off if it's wider than the body at that height.
- `xmas.js` already has `round`, `bowTie`, `gift`, `count`. Give yours other names.
- `LIGHTS` (Christmas) comes down after January 6. `DAY = (t) => ...` makes the window daytime.
- Something that comes out of a box is clipped to the opening.
- Shut lids on a red body look like holes. Give the eyelids a darker shade of the body, with a line under them.
- `LOOK.set('sack', t)` paints a yellow board on the counter. Use another wall if nothing is standing on it.
- A hand behind somebody else's body reads as a third hand. Move it out, or down.
- Sal always wears his party hat: `partyHat` in `eggnog.js`. Copy the line with him.

## Words and time

`lines.json`, one entry a line: `who`, `say`, `heat` (0.4 calm, 0.6 talk, 1.05 shouting), `wpm` (120 sad, 150 dry, 195 panic), `db` (+3 shout, -2 aside), `gap` (silence before it: 0.05 interrupts, 0.3 is a turn, 0.6 is a held beat).

A flat film has the same three numbers everywhere. Put a quiet line beside every shout. The film adds a little air to every gap by itself (`calm=True`), so don't add it twice. The same air means a `gap` of 0.05 won't really cut anybody off, and the check says there are no interruptions. That is fine for this show.

## TikTok's safe area

Measured on the owner's iPhone, December 24, 2026, in the film's own 1080x1920 pixels. The app crops 56 off each side; the search bar covers the top 225; the buttons cover everything right of 908 from y 1015 down; the name and caption cover everything under 1560.

- Words, signs and anything the joke needs: x 90 to 890 (to 990 above y 1000), y 250 to 1480.
- `rig.js` does most of it: `SAFE` draws every shot at 0.94 and 92 lower, and the bold cartoon's `words()` keeps captions in the box, on two lines when long. Don't undo that in a scene.
- A sign near the top still needs a look: its top edge at or below y 175 in the scene's own numbers.
- The anime and photo looks still draw their captions wide. Give them the same `words()` limits before posting one.

## Voices

- `make.py` records what's missing. To redo some: delete the wavs, change `heat` or `wpm` or the words (the same words come out the same), run it again. Two recorders at once at most: 5 GB each.
- It fails on one-word lines ("What?"), so give it three words. "Cook" can come out rude, "Staph" as "Steph" (record "staff"). It sometimes adds "um" at the front: record again.
- Read the "heard" column word by word, then `OUT/packet/heard.txt` for the finished film. Under 0.92 right needs another take, and so does **anything that could be heard as swearing**, whatever it scored: "start a family" and "forty what" both did. Change the words if a second take does it again.
- A short last line often starts with a stray noise or loses its first word. Record six takes, keep them all, and cut to the words the checker timed.
- To change only the last line of a finished film, draw from the last keyframe on, encode that with the same x264 settings and join it with `-c copy`. The rest stays as the owner approved it. After joining, look for a click: the AAC encoder leaves one now and then.
- Never speed up, slow down much or shift the pitch of a finished voice.

**A new voice.** Add the id to `scene3d/voices/cast.json`: a Kokoro voice, a pitch near 1.0, and `"tired"` or `"smooth"` if they are never worked up. Pick one that no regular has, far in pitch from whoever they argue with. Then `$P scene3d/voices/make_refs.py ~/.halyard-models/kokoro-v1.0.onnx ~/.halyard-models/voices-v1.0.bin ID`, and put the first two entries in `scene3d/shows/pip.json` too.

## Song

One finished recording a film, real sounds only where the thing is seen, nothing made in code, **no plucked strings** (guitar, harp, pizzicato). `pip.py status` lists the free ones; `$P $PIP song ID` brings one in. In `toon_NAME.py` the song plays under the talk and stops dead for a joke, a sad line and the fact. For a song that isn't on the shelf, read its licence page first (CC0 only), then add it to `scene3d/music/shelf.json`.

## Sound effects

The owner asked where they had gone: they were there, too quiet or under a voice. So:

- Put each one in a gap, where its action is seen. `real.at(t, 'splash', db, skip=0.4, until=on[8] - 0.05)`: `skip` starts later in the recording, `until` fades it out before the next line.
- Then `cd scene3d && .venv/bin/python effects.py toon_NAME`. Aim for -7 to 0 dB against the voices. If it prints UNDER, move it.
- Four to nine in a film. The recordings are in `scene3d/real/fx`. `phone-buzz` needs `skip=0.40`; `fridge-door` needs `skip=1.15` and slams at 4.4 s; the loud part of `gasp` is 0.35 s in.
- A new one is a CC0 recording of the real thing, with its page written in `real/sources.json`. Nothing made in code.

## Checks

`make.py` ends with a list. FAIL is fixed. WARN gets a reason: slow pace, one long shot and few interruptions are normal for the calm cut the owner chose. Words right, about -14 LUFS, peak under -1 dB, no black frames, under 25 MB.
