"""B1 "The Onion's Second Key": the picture layers the film is composited from, all derived from ONE relay keyframe
so every state of the relay is the same plate (Fa95d37f9).  No words are drawn here; every word is set in
video/HybridFilm.tsx.  Geometry matches _work/compose-boards-r3.mts, the boards Agent C reviewed.

    python3 -I b1_plates.py STUDIO_ROOT OUT_DIR

Writes onion.png, plate-hidden.png, plate-relay.png, plate-silenced.png, and on transparency plume.png, key2.png, drop.png,
knife.png, and plates.json (sha256 of every input and output)."""
import hashlib, json, os, sys
from PIL import Image, ImageDraw, ImageEnhance

ROOT, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
W, H, PAPER = 1080, 1920, (0xFA, 0xED, 0xD0)
K = os.path.join(ROOT, 'B1-onion-second-key/keyframes')
PHOTO = os.path.join(ROOT, '_work/onion-dl/Onions_002.jpg')
RELAY = os.path.join(K, 'b1-k2-relay.png')
KNIFE = os.path.join(K, 'b1-k4-knife.png')
PLUME, KEY2 = (530, 860, 706, 1078), (268, 1038, 724, 1328)  # relay keyframe px
sha = lambda f: hashlib.sha256(open(f, 'rb').read()).hexdigest()

relay = Image.open(RELAY).convert('RGB')
hidden = relay.copy(); d = ImageDraw.Draw(hidden)
for r in (PLUME, KEY2): d.rectangle(r, fill=PAPER)
# silenced: key two at 30 % over paper, then a dashed outline of the key (as on the reviewed board)
silenced = hidden.copy()
ghost = Image.blend(Image.new('RGB', (KEY2[2] - KEY2[0], KEY2[3] - KEY2[1]), PAPER), relay.crop(KEY2), 0.3)
silenced.paste(ghost, KEY2[:2])
d = ImageDraw.Draw(silenced)
def dashed(points, on=16, off=11, width=6, fill=(0x1B, 0x2A, 0x4A)):
    import math
    for (x0, y0), (x1, y1) in zip(points, points[1:]):
        L = math.hypot(x1 - x0, y1 - y0); t = 0.0
        while t < L:
            a, b = t / L, min(L, t + on) / L
            d.line([(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a), (x0 + (x1 - x0) * b, y0 + (y1 - y0) * b)], fill=fill, width=width)
            t += on + off
import math
circle = [(330 + 62 * math.cos(a / 40 * 2 * math.pi), 1137 + 62 * math.sin(a / 40 * 2 * math.pi)) for a in range(41)]
dashed(circle, on=10, off=8)
dashed([(392, 1118), (512, 1118), (512, 1154), (392, 1154), (392, 1118)])
dashed([(470, 1154), (470, 1188), (492, 1188), (492, 1154)])

def plate(img):
    out = Image.new('RGB', (W, H), PAPER)
    out.paste(img.resize((900, 1350), Image.LANCZOS), (90, 120))
    return out

outs = {}
def save(name, img):
    p = os.path.join(OUT, name); img.save(p); outs[name] = sha(p)

ph = Image.open(PHOTO).convert('RGB').crop((1379, 0, 1379 + 1602, 2848)).resize((W, H), Image.LANCZOS)
save('onion.png', ImageEnhance.Brightness(ph).enhance(0.85))
save('plate-hidden.png', plate(hidden))
save('plate-relay.png', plate(relay))
save('plate-silenced.png', plate(silenced))
# Moving parts on transparency, at their place on the plate.  Paper is keyed out (alpha from the distance to the
# paper colour) so a part can move over the plate without carrying a paper rectangle with it.
import numpy as np
full = plate(relay); bx = lambda x: round(90 + x * 900 / 1024); by = lambda y: round(120 + y * 1350 / 1536)
def layer(box_kf, name, key=True):
    box = (bx(box_kf[0]), by(box_kf[1]), bx(box_kf[2]), by(box_kf[3]))
    crop = np.asarray(full.crop(box)).astype(np.float32)
    a = np.full(crop.shape[:2], 255.0)
    if key: a = np.clip((np.abs(crop - np.array(PAPER, np.float32)).sum(-1) - 18) * 4, 0, 255)
    rgba = np.dstack([crop, a]).astype(np.uint8)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0)); out.paste(Image.fromarray(rgba, 'RGBA'), box[:2]); save(name, out)
    return box
plume_box = layer(PLUME, 'plume.png')
key2_box = layer(KEY2, 'key2.png', key=False)
# the drop: the red-orange pixels between key one and key two
rg = np.asarray(relay.crop((430, 650, 640, 880))).astype(int)
ys, xs = np.nonzero((rg[..., 0] > 150) & (rg[..., 1] < 130) & (rg[..., 2] < 110))
DROP = (430 + xs.min() - 6, 650 + ys.min() - 6, 430 + xs.max() + 6, 650 + ys.max() + 6)
drop_box = layer(DROP, 'drop.png')
box = plume_box
kn = Image.open(KNIFE).convert('RGB').crop((0, 440, 1024, 1260)).resize((W, round(820 * W / 1024)), Image.LANCZOS)
k = Image.new('RGB', (W, H), PAPER); k.paste(kn, (0, 330)); save('knife.png', k)
json.dump({'inputs': {'relay': {'file': RELAY, 'sha256': sha(RELAY)}, 'knife': {'file': KNIFE, 'sha256': sha(KNIFE)}, 'photo': {'file': PHOTO, 'sha256': sha(PHOTO), 'licence': 'CC0 1.0, Ocdp, Wikimedia Commons File:Onions_002.jpg'}},
           'outputs': outs, 'knifeTop': 330, 'knifeHeight': round(820 * W / 1024), 'plumeBox': plume_box, 'key2Box': key2_box, 'dropBox': drop_box, 'dropKeyframePx': [int(v) for v in DROP]}, open(os.path.join(OUT, 'plates.json'), 'w'), indent=1)
print(json.dumps(outs))
