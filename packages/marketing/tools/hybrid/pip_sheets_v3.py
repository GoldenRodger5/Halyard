"""Pip v3 sheets: VECTOR_CORRECTION_SPEC.md applied deterministically to the v2 sheets (no model call).
  python3 -I pip_sheets_v3.py <pip/v2 dir> <out dir>
Writes pip-v3-*.png, measurements-v3.jsonl and touchup-v3.json (every op, delta and before/after).
"""
import json, os, sys
import numpy as np
import cv2
from PIL import Image, ImageDraw
sys.path.insert(0, os.path.dirname(__file__))
import pip_touchup as P

SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
log = []


def figures(a, min_area=40000):
    """Seeds: one per figure, the centre of each large warm body blob, just below its band."""
    comp_all = P.body_mask(a, 0, 0)[1]  # orange
    r, g, b = [a[..., i].astype(int) for i in range(3)]
    lum = (r + g + b) / 3
    light = (lum > 150) & (r >= g - 5) & (r - b > 8)
    body = (light | comp_all).astype('uint8')
    # the sheet ground is warm too: drop pixels close to the ground colour sampled at the corners
    ground = np.median(np.concatenate([a[:8, :8].reshape(-1, 3), a[-8:, -8:].reshape(-1, 3)]), axis=0)
    body &= (np.abs(a.astype(int) - ground).sum(axis=2) > 18).astype('uint8')
    n, lab, stats, cent = cv2.connectedComponentsWithStats(cv2.morphologyEx(body, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8)))
    seeds = []
    for i in range(1, n):
        if stats[i, cv2.CC_STAT_AREA] < min_area: continue
        x, y, w, h = stats[i, :4]
        sx, sy = int(x + w / 2), int(y + h * 0.72)
        if not body[sy, sx]:
            ys, xs = np.nonzero(lab[y:y + h, x:x + w] == i); sx, sy = int(x + xs.mean()), int(y + ys.mean())
        seeds.append((sx, sy))
    return sorted(seeds, key=lambda s: (s[1] // 300, s[0]))


def side_arm(a):
    """Spec section 2 on pip-v2-side-back.png (left figure): erase the near arm that crosses the cheek, rebuild the
    front outline it covered, draw the arm from the side seam, down then forward, mitten below the mouth line.
    Coordinates are the spec's, in the v2 sheet's pixels (the band shift above moves features by 25 px)."""
    a = a.copy()
    ink = np.array([46, 30, 44])
    lum = a.astype(int).sum(axis=2) / 3
    # 1) the old stroke + mitten: dark or ring pixels in the arm's corridor, not the mouth, not the outline above it
    poly = np.array([[95, 640], [180, 640], [360, 598], [372, 622], [230, 690], [180, 735], [95, 735]], np.int32)
    zone = np.zeros(lum.shape, np.uint8); cv2.fillPoly(zone, [poly], 1)
    old = (zone > 0) & ((lum < 120) | (np.abs(a.astype(int) - np.array([248, 238, 222])).sum(axis=2) < 40))
    old &= ~((np.arange(a.shape[1])[None, :] >= 168) & (np.arange(a.shape[1])[None, :] <= 205) & (np.arange(a.shape[0])[:, None] <= 622))
    hole = cv2.dilate(old.astype('uint8') * 255, np.ones((7, 7), np.uint8))
    # 2) the front outline through the hole, from the rows above and below it (x of the leftmost ink per row)
    rows, xs = [], []
    for y in list(range(560, 636)) + list(range(745, 800)):
        d = np.nonzero(lum[y, 90:300] < 110)[0]
        if len(d): rows.append(y); xs.append(90 + d[0])
    fit = np.polyfit(rows, xs, 2)
    bg = np.median(a[600:700, 20:60].reshape(-1, 3), axis=0)
    cream = np.median(a[640:700, 260:300].reshape(-1, 3), axis=0)
    filled = cv2.inpaint(np.ascontiguousarray(a[..., ::-1]), hole, 7, cv2.INPAINT_TELEA)[..., ::-1].copy()
    for y in range(630, 750):
        x0 = int(round(np.polyval(fit, y)))
        seg = hole[y] > 0
        for x in range(80, 320):
            if not seg[x]: continue
            filled[y, x] = bg if x < x0 else ink if x < x0 + 19 else filled[y, x]
    a = filled
    # 3) the new arm, supersampled 4x: root on the side seam behind the cheek, down first, then forward
    S = 4
    layer = Image.new('RGBA', (a.shape[1] * S, a.shape[0] * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    p0, p1, p2, p3 = np.array([425, 575]), np.array([432, 640]), np.array([418, 688]), np.array([372, 708])
    pts = [((1 - t) ** 3) * p0 + 3 * ((1 - t) ** 2) * t * p1 + 3 * (1 - t) * t * t * p2 + (t ** 3) * p3 for t in np.linspace(0, 1, 120)]
    for x, y in pts: d.ellipse([(x - 9.5) * S, (y - 9.5) * S, (x + 9.5) * S, (y + 9.5) * S], fill=tuple(ink) + (255,))
    mx, my, rx, ry = 345, 712, 31, 38
    d.ellipse([(mx - rx) * S, (my - ry) * S, (mx + rx) * S, (my + ry) * S], fill=tuple(ink) + (255,))
    d.ellipse([(mx - rx + 9) * S, (my - ry + 9) * S, (mx + rx - 9) * S, (my + ry - 9) * S], fill=tuple(int(c) for c in cream) + (255,))
    layer = layer.resize((a.shape[1], a.shape[0]), Image.LANCZOS)
    base = Image.fromarray(a).convert('RGBA'); base.alpha_composite(layer)
    log.append(dict(op='side_arm', root=[425, 575], mitten=dict(center=[mx, my], rx=rx, ry=ry), strokePx=19, outlineFit=[float(v) for v in fit]))
    return np.asarray(base.convert('RGB')).copy()


meas = open(os.path.join(OUT, 'measurements-v3.jsonl'), 'w')
for name in ['turnaround', 'side-back', 'expressions', 'poses']:
    a = np.asarray(Image.open(os.path.join(SRC, f'pip-v2-{name}.png')).convert('RGB')).copy()
    if name == 'expressions':
        a = P.ground(a); log.append(dict(sheet=name, op='ground', color='#F3EDE3'))
    seeds = figures(a)
    for sx, sy in seeds:
        try:
            a2, info = P.shift_band(a, sx, sy)
        except Exception as e:  # a figure the band finder cannot read (e.g. back view knot only) is left as is
            log.append(dict(sheet=name, seed=[sx, sy], op='band', skipped=str(e))); continue
        if info['delta'] > 0 and 0.47 <= info['after']['band_top_frac'] <= 0.51:
            a = a2
        else:
            info['kept_original'] = True
        log.append(dict(sheet=name, seed=[sx, sy], op='band', **info))
    if name == 'side-back':
        a = side_arm(a)
    Image.fromarray(a).save(os.path.join(OUT, f'pip-v3-{name}.png'))
    for sx, sy in seeds:
        try: meas.write(json.dumps(dict(file=f'pip-v3-{name}.png', seed=[sx, sy], **P.measure(a, sx, sy))) + '\n')
        except Exception as e: meas.write(json.dumps(dict(file=f'pip-v3-{name}.png', seed=[sx, sy], error=str(e))) + '\n')
meas.close()
json.dump(log, open(os.path.join(OUT, 'touchup-v3.json'), 'w'), indent=1)
print(json.dumps([{k: v for k, v in l.items() if k in ('sheet', 'op', 'seed', 'delta', 'kept_original', 'skipped')} | ({'after': l['after']['band_top_frac']} if 'after' in l else {}) for l in log]))
