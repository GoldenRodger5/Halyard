"""Deterministic Pip identity touch-ups (VECTOR_CORRECTION_SPEC.md), no model call.

band  : move the headband (with brows, eyes and the knot) DOWN so band top/H lands on the target
        (originals: 0.488-0.489). Inside the egg the column is remapped piecewise: the cap above the
        band is stretched, the band+brows+eyes strip is translated, the cheeks/mouth below are
        compressed, so the egg outline, its width and its line weight never change. The knot and tails
        outside the egg move by the same delta; the area they uncover is inpainted.
ground: re-ground a sheet on flat #F3EDE3 (spec section 3).
measure: same method as _work/measure_pip.py, used for acceptance.

  python3 -I pip_touchup.py band IN OUT seedx,seedy [--angle DEG] [--target 0.489] [--feature-frac F]
  python3 -I pip_touchup.py ground IN OUT
"""
import json, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw


def body_mask(a, sx, sy):
    r, g, b = a[..., 0].astype(int), a[..., 1].astype(int), a[..., 2].astype(int)
    lum = (r + g + b) / 3
    orange = (r > 190) & (g > 90) & (g < 175) & (b < 110)
    light = (lum > 150) & (r >= g - 5) & (r - b > 8)
    m = Image.fromarray(((light | orange) * 255).astype('uint8'), 'L').copy()
    ImageDraw.floodfill(m, (sx, sy), 128)
    comp = np.asarray(m) == 128
    inv = Image.fromarray(np.where(comp, 255, 0).astype('uint8'), 'L').copy()
    ImageDraw.floodfill(inv, (0, 0), 50)
    return np.asarray(inv) != 50, orange


def geometry(a, sx, sy):
    comp, orange = body_mask(a, sx, sy)
    ys, xs = np.nonzero(comp)
    top, bot = int(ys.min()), int(ys.max())
    cx = int(np.median(xs[ys == (top + bot) // 2]))
    ob = np.nonzero(orange[:, cx])[0]
    ob = ob[(ob > top) & (ob < bot)]
    # the band is the first orange run in the centre column (a knot below it is not the band)
    runs = np.split(ob, np.nonzero(np.diff(ob) > max(4, int(0.03 * (bot - top))))[0] + 1)
    band = runs[0]
    return comp, orange, top, bot, cx, int(band.min()), int(band.max())


def measure(a, sx, sy):
    comp, orange, top, bot, cx, bt, bb = geometry(a, sx, sy)
    col = a[:, cx].astype(int)
    dark = lambda p: p.sum() / 3 < 95 and p[1] - p[0] < 12
    w = 0; y = top - 1
    while y > 0 and dark(col[y]): w += 1; y -= 1
    H = (bot - top + 1) + 2 * w; T = top - w
    return dict(outer_height=int(H), outline_px=int(w), band_top_frac=round((bt - T) / H, 3), band_bottom_frac=round((bb - T) / H, 3))


def feature_bottom(a, comp, bb, bot, H):
    """Last row of the brows/eyes block under the band (dark or white-of-eye pixels well inside the egg)."""
    lum = a.astype(int).sum(axis=2) / 3
    inner = cv2.erode(comp.astype('uint8'), np.ones((9, 9), np.uint8), iterations=2).astype(bool)
    feat = inner & ((lum < 90) | (lum > 238))
    rows = [y for y in range(bb + 1, min(bot, bb + int(0.25 * H))) if feat[y].sum() >= 2]
    if not rows: return bb
    block = [rows[0]]
    for y in rows[1:]:
        if y - block[-1] > max(3, int(0.012 * H)): break
        block.append(y)
    return block[-1] + int(0.012 * H)


def shift_band(a, sx, sy, target=0.489, feature_frac=None):
    comp, orange, top, bot, cx, bt, bb = geometry(a, sx, sy)
    m = measure(a, sx, sy)
    H, w = m['outer_height'], m['outline_px']
    T = top - w
    d = int(round(target * H - (bt - T)))
    if d <= 0: return a.copy(), dict(delta=0, before=m)
    fe = bt + int(feature_frac * H) if feature_frac else feature_bottom(a, comp, bb, bot, H)
    out = a.copy()
    # interior column remap: [top, bt) stretched to [top, bt+d); [bt, fe] translated by d; (fe, bot] compressed to (fe+d, bot]
    ys, xs = np.nonzero(comp)
    for x in range(xs.min(), xs.max() + 1):
        colm = comp[:, x]
        if not colm.any(): continue
        for y in range(top, bot + 1):
            if not colm[y]: continue
            if y < bt + d: src = top + (y - top) * (bt - top) / max(1, bt + d - top)
            elif y <= fe + d: src = y - d
            else: src = fe + (y - fe - d) * (bot - fe) / max(1, bot - fe - d)
            sy0 = int(round(src))
            row = comp[sy0]
            sx0 = x
            if not row[sx0]:  # clamp to the interior span of the source row
                span = np.nonzero(row)[0]
                if not len(span): continue
                sx0 = int(np.clip(x, span.min() + 1, span.max() - 1))
            out[y, x] = a[sy0, sx0]
    # knot and tails: orange outside the egg near the band rows, plus their ink, moved by d
    outside = ~cv2.dilate(comp.astype('uint8'), np.ones((3, 3), np.uint8)).astype(bool)
    near = np.zeros_like(comp); near[max(0, bt - int(0.2 * H)):min(a.shape[0], bb + int(0.25 * H))] = True
    knot_core = orange & outside & near
    knot = np.zeros_like(comp)
    if knot_core.sum() > 20:
        n, lab = cv2.connectedComponents(knot_core.astype('uint8'))
        sizes = [(lab == i).sum() for i in range(1, n)]
        # only the knot/tails: a sizeable orange blob whose centre lies beyond the egg's edge on its row
        keep = []
        for i, s in enumerate(sizes):
            if s < (0.04 * H) ** 2: continue
            yy, xx = np.nonzero(lab == i + 1)
            cy, cxx = int(yy.mean()), int(xx.mean())
            span = np.nonzero(comp[cy])[0]
            if not len(span) or cxx > span.max() + w or cxx < span.min() - w: keep.append(i + 1)
        core = np.isin(lab, keep)
        knot = cv2.dilate(core.astype('uint8'), np.ones((2 * w + 3, 2 * w + 3), np.uint8)).astype(bool) & outside if keep else np.zeros_like(comp)
        knot &= ~((a.astype(int).sum(axis=2) / 3 > 200) & ~orange)  # not the light background
        ky, kx = np.nonzero(knot)
        vacated = knot.copy()
        moved = np.zeros_like(knot)
        moved[ky + d, kx] = True
        vacated &= ~moved
        hole = (vacated | (cv2.dilate(vacated.astype('uint8'), np.ones((3, 3), np.uint8)).astype(bool) & outside)).astype('uint8') * 255
        out = cv2.inpaint(np.ascontiguousarray(out[..., ::-1]), hole, 5, cv2.INPAINT_TELEA)[..., ::-1].copy()
        out[ky + d, kx] = a[ky, kx]
    after = measure(out, sx, sy + d)
    return out, dict(delta=d, featureBottom=int(fe), before=m, after=after)


def with_rotation(a, sx, sy, angle, fn):
    """Run fn on an upright copy of a crop around the seed (the egg's axis tilted by `angle` deg), paste back the changed pixels."""
    if not angle: return fn(a, sx, sy)
    h, w = a.shape[:2]
    M = cv2.getRotationMatrix2D((sx, sy), angle, 1.0)
    up = cv2.warpAffine(a, M, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    res, info = fn(up, sx, sy)
    diff = (np.abs(res.astype(int) - up.astype(int)).sum(axis=2) > 6).astype('uint8')
    diff = cv2.dilate(diff, np.ones((5, 5), np.uint8))
    Mi = cv2.getRotationMatrix2D((sx, sy), -angle, 1.0)
    back = cv2.warpAffine(res, Mi, (w, h), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REFLECT)
    mask = cv2.warpAffine(diff * 255, Mi, (w, h), flags=cv2.INTER_LINEAR) > 127
    out = a.copy(); out[mask] = back[mask]
    info['angle'] = angle
    return out, info


def ground(a, color=(0xF3, 0xED, 0xE3)):
    """Flat ground: everything connected to the border that is not ink/character becomes #F3EDE3 (spec 3)."""
    lum = a.astype(int).sum(axis=2) / 3
    fig = (lum < 110) | ((a[..., 0].astype(int) - a[..., 2].astype(int)) > 25) | (lum > 225)
    fig = cv2.morphologyEx(fig.astype('uint8'), cv2.MORPH_CLOSE, np.ones((5, 5), np.uint8))
    n, lab = cv2.connectedComponents((1 - fig).astype('uint8'))
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    bg = cv2.erode(bg.astype('uint8'), np.ones((3, 3), np.uint8)).astype(bool)
    out = a.copy(); out[bg] = color
    # soften the seam one pixel wide
    edge = cv2.dilate(bg.astype('uint8'), np.ones((3, 3), np.uint8)).astype(bool) & ~bg
    out[edge] = ((out[edge].astype(int) + np.array(color)) // 2).astype('uint8')
    return out


if __name__ == '__main__':
    cmd, src, dst = sys.argv[1:4]
    a = np.asarray(Image.open(src).convert('RGB')).copy()
    opt = lambda k, d=None: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
    if cmd == 'band':
        results = []
        for seed in [s for s in sys.argv[4:] if ',' in s and not s.startswith('--')]:
            sx, sy = map(int, seed.split(','))
            a, info = with_rotation(a, sx, sy, float(opt('--angle', 0)), lambda im, x, y: shift_band(im, x, y, float(opt('--target', 0.489)), float(opt('--feature-frac')) if opt('--feature-frac') else None))
            results.append(dict(seed=[sx, sy], **info))
        Image.fromarray(a).save(dst)
        print(json.dumps(results))
    elif cmd == 'ground':
        Image.fromarray(ground(a)).save(dst)
        print(json.dumps(dict(ground='#F3EDE3')))
