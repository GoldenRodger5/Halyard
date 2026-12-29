---
id: texture
when: anything modelled or drawn with materials: 3D, stop motion, felt, clay, paper; before the long render, and again when somebody says it looks bad and cannot say why
---
# Surfaces that hold up when they fill the frame

Look at five pictures at full size, not on the sheet: the closest view of every material, one from the middle distance, one of the ground, one of the sky, and the first picture of each shot. For each surface ask these.

1. **Is it the right thing at every distance?** The same cotton was wire near the lens and clay far away. A surface needs its own detail near, middle and far.
2. **Hair, wool and fluff: thinner than a pixel, and many.** If you can count the fibres it is wire. Ten times as many at a tenth of the width reads as soft. Comb neighbours the same way. Beside the lens they must be finer again, so near heaps get their own set. A torn-off wisp is only fibres, thick in the middle and nothing at the edge: a small lump with fuzz on it looks like popcorn or a shell.
3. **Soft things let light in.** Grey hollows in white cotton mean too few bounces or too little fill, not a wrong colour. But light through everything gives every lump a bright rim, and the whole becomes a net. Stop where the big shapes still read.
4. **Heaps are domes.** Big and high in the middle, small and low at the edge, two sizes of lump on top. Same height all over makes a box; three or more sizes make a cauliflower.
5. **A photograph keeps its proportions.** Bark pulled twice as long as it is wide is a plank. Measure the tile against the object, both ways.
6. **Near things need real relief**, cut into the shape by the photo's height picture. Bump alone goes flat at the outline and in soft focus.
7. **Follow every surface to its end.** The bare edge of the ground, the empty patch behind the last tree, the hole in a scan. Leave no direction the camera turns to without something in it.
8. **Clean cut-outs.** A scanned leaf brings a pale rim and small tears: close the holes, grow the inside colour outwards, take a few pixels off the edge (`packages/marketing/scene3d/clean_leaf.py`).
9. **The helping lamp lights only who it is for.** A lamp carried beside the camera bleaches clouds and burns a white spot on a near wing. Link it to the characters, and keep it well away from the nearest part. When something passes over the lens, slide the lamp in under it, or the screen goes black.
10. **Focus belongs to the scale, softness to the material.** If a surface is mush, close the lens before you add detail.
11. **Look at a strip from every shot while it draws**, about every twentieth picture. Three faults in the dragon's last round showed only there: a black belly, threads by the lens, and shells where cotton should have torn.
