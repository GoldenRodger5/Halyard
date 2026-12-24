"""A1 "The Note": deterministic fixes to the accepted keyframes (no model call).

  python3 -I a1_frames.py <A1 dir> <out dir>

- Ffbb119ef: the open fridge in shots 05-06 is stocked from the layout's own stocked frame (k6): items are cut
  from k6 by colour distance to its interior wall, scaled, set on the visible shelves and clipped to the visible
  opening so the door still occludes them. No cake container is used (the slice is the last cake).
- 05 (k3): the stray second strand of twine (it ends on a shelf, tied to nothing) and its two motion streaks are
  removed by inpainting; the twine Pip holds is untouched.
- Cut-in (02): the slice alone, cropped from the attempt-3 frame left of Pip's mitten, never Pip inside the fridge.
- 9:16 boards: art 1080x1620 plus a 300 px blurred mirrored floor (the boards' own layout), without labels.
Writes PNGs and a JSON log of every operation.
"""
import json, os, sys
import numpy as np
import cv2
from PIL import Image, ImageFilter

A1, OUT = sys.argv[1], sys.argv[2]
K = os.path.join(A1, 'keyframes')
os.makedirs(OUT, exist_ok=True)
log = {}
load = lambda f: np.asarray(Image.open(os.path.join(K, f)).convert('RGB')).copy()


def cutout(src, box, wall):
    x0, y0, x1, y1 = box
    c = src[y0:y1, x0:x1].astype(int)
    # the wall behind each item: the median of the crop's border, not one global guess
    border = np.concatenate([c[:3].reshape(-1, 3), c[-3:].reshape(-1, 3), c[:, :3].reshape(-1, 3), c[:, -3:].reshape(-1, 3)])
    wall = np.median(border, axis=0)
    dist = np.abs(c - wall).sum(axis=2)
    m = (dist > 70).astype('uint8')
    m[-4:] = 0; m[:, :2] = 0; m[:, -2:] = 0
    m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
    m = cv2.morphologyEx(m, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, lab, st, _ = cv2.connectedComponentsWithStats(m)
    if n > 1:
        big = 1 + int(np.argmax(st[1:, cv2.CC_STAT_AREA])); m = (lab == big).astype('uint8')
    m = cv2.erode(m, np.ones((3, 3), np.uint8)); m = cv2.GaussianBlur(m.astype(float), (5, 5), 0)
    return np.dstack([src[y0:y1, x0:x1], (m * 255).astype('uint8')])


def paste(dst, rgba, x, y, scale, clip):
    im = Image.fromarray(rgba, 'RGBA')
    im = im.resize((max(1, int(im.width * scale)), max(1, int(im.height * scale))), Image.LANCZOS)
    layer = Image.new('RGBA', (dst.shape[1], dst.shape[0]), (0, 0, 0, 0)); layer.paste(im, (int(x), int(y)))
    L = np.asarray(layer).astype(float)
    a = L[..., 3:4] / 255 * clip[..., None]
    return (dst * (1 - a) + L[..., :3] * a).astype('uint8')


def poly_mask(shape, pts, feather=2):
    m = np.zeros(shape[:2], np.uint8); cv2.fillPoly(m, [np.array(pts, np.int32)], 1)
    return cv2.GaussianBlur(m.astype(float), (2 * feather + 1, 2 * feather + 1), 0)


k6 = load('a1-k6-silhouette-wide.png')
WALL = (190, 226, 232)
ITEMS = {  # boxes in k6 pixels (stocked layout frame)
    'strawberries': (362, 582, 528, 655), 'cheese_dome': (665, 560, 768, 652), 'jar': (824, 772, 872, 842),
    'milk': (868, 726, 918, 845), 'grapes': (628, 942, 758, 1050), 'greens': (345, 1090, 555, 1195), 'fruit': (590, 1100, 770, 1195),
}
cut = {k: cutout(k6, b, WALL) for k, b in ITEMS.items()}

# ---- k3: attempt 2 try (shot 05, the I2V start frame) ----
k3 = load('a1-k3-attempt-twine.png')
lum = k3.astype(int).sum(axis=2) / 3
strand_zone = poly_mask(k3.shape, [[195, 535], [240, 520], [340, 575], [430, 640], [510, 695], [505, 735], [465, 740], [395, 700], [290, 630], [205, 590]], 0) > 0.5
streaks = poly_mask(k3.shape, [[150, 520], [215, 512], [215, 560], [150, 560]], 0) > 0.5
streaks |= poly_mask(k3.shape, [[330, 600], [410, 625], [410, 650], [330, 630]], 0) > 0.5
rope = (lum > 110) & strand_zone
light_streak = (lum > 120) & streaks
hole = cv2.dilate(((rope | light_streak) * 255).astype('uint8'), np.ones((11, 11), np.uint8))
k3 = cv2.inpaint(np.ascontiguousarray(k3[..., ::-1]), hole, 9, cv2.INPAINT_NS)[..., ::-1].copy()
# over the fridge's left frame the strand crossed a vertical edge and a shelf: repeat the structure from one
# shelf pitch (93 px) above instead of blurring it
ys, xs = np.nonzero(hole > 0)
sel = xs >= 438
k3[ys[sel], xs[sel]] = k3[ys[sel] - 93, xs[sel]]
# visible opening of the main compartment, left of the swinging door's edge
open3 = poly_mask(k3.shape, [[462, 470], [640, 462], [588, 1100], [452, 1035]], 1)
for name, x, y, s in [('strawberries', 470, 538, 0.62), ('cheese_dome', 560, 528, 0.6), ('jar', 480, 618, 0.85), ('milk', 515, 596, 0.85),
                      ('grapes', 470, 770, 0.68), ('greens', 462, 935, 0.6), ('fruit', 545, 940, 0.55)]:
    k3 = paste(k3, cut[name], x, y, s, open3)
log['k3'] = dict(removed='stray twine strand + 2 streaks (inpaint Telea r6)', stocked=list(ITEMS), opening=[[462, 470], [640, 462], [588, 1100], [452, 1035]])
Image.fromarray(k3).save(os.path.join(OUT, 'k3-try-stocked.png'))

# ---- k3b: attempt 2 fail (shot 06 end state; local animation target) ----
k3b = load('a1-k3b-door-smack.png')
open3b = poly_mask(k3b.shape, [[288, 470], [545, 470], [545, 1035], [288, 1040]], 1)
for name, x, y, s in [('strawberries', 300, 545, 0.7), ('cheese_dome', 440, 535, 0.65), ('jar', 320, 625, 0.9), ('milk', 360, 600, 0.9),
                      ('grapes', 420, 765, 0.7), ('greens', 300, 940, 0.55), ('fruit', 420, 945, 0.55)]:
    k3b = paste(k3b, cut[name], x, y, s, open3b)
log['k3b'] = dict(stocked=True, opening=[[288, 470], [545, 470], [545, 1035], [288, 1040]])
Image.fromarray(k3b).save(os.path.join(OUT, 'k3b-fail-stocked.png'))


# ---- 02 cut-in v3: the slice alone (F Ffbb119ef): Pip's mitten and body edge removed from the attempt-3 frame ----
k4 = load('a1-k4-attempt-inside.png')
x0, y0, cw, ch = 546, 736, 342, 608
r, g, b = [k4[..., i].astype(int) for i in range(3)]
lum = (r + g + b) / 3
pipish = ((r > 200) & (g > 170) & (b < 200) & (r - b > 35)) | (lum < 70) | ((r > 180) & (g > 80) & (g < 180) & (b < 120))  # cream body/mitten, ink, orange band tail
zone = np.zeros(lum.shape, bool); zone[690:925, 470:575] = True  # only above the slice: the slice itself is never touched
plate = poly_mask(k4.shape, [[440, 990], [560, 960], [700, 985], [720, 1050], [440, 1060]], 0) > 0.5
slice_ = poly_mask(k4.shape, [[512, 945], [680, 870], [690, 960], [520, 965]], 0) > 0.5
hole = (pipish & zone & ~slice_)
hole = cv2.dilate(hole.astype('uint8') * 255, np.ones((7, 7), np.uint8))
fixed = cv2.inpaint(np.ascontiguousarray(k4[..., ::-1]), hole, 8, cv2.INPAINT_TELEA)[..., ::-1].copy()
crop = Image.fromarray(fixed[y0:y0 + ch, x0:x0 + cw]).resize((1080, 1920), Image.LANCZOS)
crop.save(os.path.join(OUT, 'cutin-slice-alone-1080.png'))
log['cutin'] = dict(source='a1-k4-attempt-inside.png', crop=[x0, y0, cw, ch], removed='the sliver of Pip body edge at x 546-575 above the slice (inpaint Telea r8); framed right of his mitten')
json.dump(log, open(os.path.join(OUT, 'a1-frames-log.json'), 'w'), indent=1)
