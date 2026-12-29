---
id: acting
when: anything on screen has a face, in any look
---
# Acting and light

What separates a character from a thing that moves. Worked out on six styles on December 29, 2026; linked rules come from the page named, the rest was learned here by looking.

## A body has an order

1. **Eyes, then head, then back, then hands, then hair.** Each a few hundredths later than the one before. Everything arriving together is what makes a film look like a slide show.
2. **A small move the wrong way first** (about a tenth of a second), past the mark, back. Heavy things go past less and take longer.
3. **A turning head dips.** The nose draws an arc, never a straight line.
4. **Hands trail their wrists**, and fingers mean something: closed on a tool, spread in shock, loose at rest. Never the same mitten all film.

## A face

- **Eyes jump.** One or two pictures from place to place, never a glide ([Animation Mentor](https://www.animationmentor.com/blog/tutorial-animate-blinks-eye-movement/)). Small jumps every half second keep somebody who is only listening alive.
- **A blink has a reason**: a fast turn, a change of thought. About two pictures shut, one closed, four open ([Bloop](https://www.bloopanimation.com/blinking-animation/)). No blink for a shock or a stare: `calm: 0`.
- **Lids go with the eyes**, and a real smile lifts the lower lid.
- **Mouths follow loudness, not letters.** Open one picture early, keep m, b and p shut long enough to see ([Pluralsight](https://www.pluralsight.com/blog/film-games/proven-tips-animating-believable-lip-sync)). Width comes from the sound too: narrow for oo, wide for ee.
- **Loud words push the head.** One nod on the word that matters, not one a syllable.
- **Give each face one uneven thing**: a cocked brow, a smile on one side.
- **After the strange line, hold.** One face, half a second longer than feels right.

## Light tells the story too

- **One lamp you could point at**: a fridge, a window, a neon sign, the object the story is about. Ask what turns on, or off, when the story turns. In `folded_story.js` the ninth lamp is the joke and the light at once.
- **Key from the side**, never from the camera. The other side of the face is darker and of another colour: warm against cool.
- **Shadows are sharp where things touch and soft further away.** Feet with no dark line under them float.
- **Skin is not plastic.** The edge of a shadow on skin or onion is a little red, because light goes in. Cloth has stitches, a wall has grain.
- **A true dark and a true bright** in every picture, and nothing important burnt out.
- **The place answers.** Coins bounce, a washer shakes, a lamp flickers, breath shows in the cold. One answer a shot.

## Then look

A strip of eight pictures a second for every shot with a face, and one picture at full size. On the strip: do the eyes lead? At full size: white specks at edges, a hand through a table, a caption on a mouth, two berries that make a face on a muffin. For the 3D people the acting pass (`toycast/act.js`) and for stick figures `poseAt` do most of the first two lists by themselves. `toycast/look_over.py FILM` finds specks, burnt or crushed pictures and moments where nothing moves.
