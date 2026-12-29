---
id: review
when: every animated film, after the first full pass and before the owner sees it; and again with every note the owner gives
---
# Review and make better

A first pass is a draft. Three people look at it, each with their own questions, and write what they see with the second it happens. Full-size stills, not only the sheet.

**The animator.** Does the big part drive the small ones (a wing beat lifts the body, then the hips, then the tail)? Is there weight: quick down, slow up, a give in whoever sits on it? Do cloth, hair, ears and leaves arrive late? Does anybody react to what happens? What moves without a cause?

**The lighting artist.** Where is the one strong light? Do things throw shadows on each other and on the ground? Is there a true dark and a true bright, and air between near and far? Does thin stuff glow from behind? Does any surface look like bare plastic when it fills the frame?

**The viewer.** What would I say about this to a friend? Whose face do I look at, and does it feel anything? Is it strong, funny or sweet, or only correct? Where do I stop watching?

Then:

1. **Name the three weakest things**, worst first, in plain words. Not ten.
2. **Fix each at its root.** A dull skin is not cured by a brighter lamp. When the third small repair does not help, build that part again.
3. **Redo one shot of a few seconds** and put it beside the old one: `job.py beside OLD NEW OUT.mp4`, same seconds, same size. If somebody cannot tell in five seconds which is better, it is not better.
4. The owner sees that comparison before a long render. The whole film follows after a yes.
5. The new film is a new version: `parent` is the old folder, `changes` says what changed, `review.json` keeps the critique.

`review.json`: `{"looked_at": "v1", "by": ["animator", "light", "viewer"], "notes": [{"who": "viewer", "at": 4.2, "says": "...", "weight": 1, "fixed": "what was done, or why not"}], "beside": "out/beside.mp4"}`. A note from the owner goes in the same list with `"who": "owner"`, in their own words and always with weight 1. What they typed in `changes` is copied there line by line by `job.py brief`, so begin with that command. `check` refuses a result while one of theirs has no `fixed`. The comparison goes in `out/`, under 48 MB.

What we learned doing it (the leaf dragon, December 2026):

- A tube with scales on it is not an animal. Give every muscle its own lump, melt them together, then lay the skin over (`packages/marketing/scene3d/sculpt.py`). Muscles swell when they pull.
- Real things beat painted ones: scanned leaves and photographed bark (Poly Haven and ambientCG, CC0) made more difference than any setting.
- A knitted jumper is made of stitches. Hundreds of small true pieces read as handmade, noise on a ball does not.
- Look at full size before the long render, one picture for each material: `texture.md` has the questions. The dragon's clouds were clay, then wire, then cotton, and each time the small sheet looked fine.
- When the owner names one thing ("the clouds look bad"), look at its neighbours with the same eyes. The same round found plank-smooth trunks, a bare patch of forest and a pale line on a wing.
- The last picture is the one people keep. Turn the subject so its best side meets the light, and hold it.
- Few features on a face, moved a lot. Bead eyes, brows and a mouth beat modelled lips and eyelids.
- Take the haze down before you think it is right, or it washes out.
