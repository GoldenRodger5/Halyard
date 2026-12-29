# Miniature world

**Where it comes from.** Puppet film on built sets, at its richest in the work of Laika (Coraline, Kubo) and in the model shots of old adventure films. Sets come apart in pieces so the animator can reach in; cloth, bark and hair are chosen because they look right small.

**What makes it look great**

- Everything is a real thing used as something else: cotton is cloud, a leaf is a wing, pine bark is skin.
- Nothing is too big for the scale. Weave, grain and leaves must look small.
- Hundreds of small true pieces: stitches, plates, leaves.

**Light.** One hard low sun, usually behind, so thin things glow through. A second weak light of another colour from the open side. Carry a small lamp beside the camera when trees or wings would leave a face black.

**Backgrounds.** The world is half the look. Build it in depth: something dark and blurred against the lens, the stage, two or three paler rows behind, then a painted sky with a glow where the sun is. Air thickens with distance and takes the sun's colour, but keep it thinner than feels right. Clouds: pulled cotton in domes, big lumps in the middle and small ones at the rim, under about 130,000 fibres far thinner than a pixel, combed so that neighbours run the same way (`cloud` and `lint` in `leaf_dragon.py`). Few thick fibres are wire, none is clay, light through every lump is a net. Lit low from behind with a good warm fill from the front. Mountains: plaster and a real rock photograph, snow only at the top, half drowned in air. Ground: thousands of small things with a few large ones near the lens. Weather in front is larger and faster, behind smaller and slower.

**Movement.** The big part drives the small. Wings: quick strong stroke down, body rises; softer way up with the wing half folded; tips, tail and hair arrive late. Change the beat with the effort. The camera is a real one: heavy, few moves, close to the ground or the subject.

**Materials.** Scanned leaves and bark, knitted wool from real stitches, matte paint, a little dust. Muscles under skin, not a tube with scales.

**What gives it away as badly made**

- Haze that washes the colour out.
- Bark stretched into planks, ground that ends, an empty patch of sky between trees.
- The same noise on wood, wool and rock.
- Smooth blobs for clouds, cones for mountains.
- Everything sharp from the lens to the horizon.
- A creature that flies without its body feeling the wings.

**With our tools.** Start from `leaf_dragon.py` (its `sky`, `cloud` and forest are made to be reused), `sculpt.py`, `leaf_animal.py`, `knit_rider.py`, `miniature.py`. About 50 s a picture in the wood and 80 s above the clouds, at 720 wide and 16 samples here.

**Read more.** [Laika's water and rain](https://www.creativebloq.com/art/animation/laika-reveals-the-secrets-of-how-it-depicts-water-in-stop-motion-animation) · [Behind Laika's sets](https://gizmodo.com/from-coraline-to-boxtrolls-how-laika-has-revolutionize-1639297786) · [Why shallow focus reads as small](https://en.wikipedia.org/wiki/Miniature_faking) · [How birds fly, for animators](https://www.animationmentor.com/blog/tutorial-how-to-animate-birds-in-flight/) · [DreamWorks on dragon wing beats](https://research.dreamworks.com/wp-content/uploads/2019/10/talk_multiplexing_stage2.pdf)
