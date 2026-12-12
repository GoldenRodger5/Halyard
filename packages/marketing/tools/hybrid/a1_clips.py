"""A1 "The Note": deterministic picture clips (no model call), 1080x1920, 30 fps.

  python3 -I a1_clips.py <A1 dir> <out dir> <selection.json>

bridge.mp4      F3f2049a3: the hold's shut door; the warm light snaps on, M's shadow (cut from the layout's own reveal
                frame k6) slides in and its hand reaches the door handle, then the door is yanked open (2.5D squeeze on
                the hinge side, warm interior behind). Cuts into the paid reveal shot.
local-swing.mp4 The door swing done with local 2D tooling from the same two stocked keyframes (try -> fail), for the
                side-by-side comparison against the paid take.
paid-*.mp4      Each selected paid take: the chosen window, 24 -> 30 fps, 720p -> 1080x1920 (lanczos), audio dropped.
note-track.json Four corners of the blank note per frame of the paid door-swing clip (colour segmentation), so the
                lettering is composited, never generated.
"""
import json, os, subprocess, sys
import numpy as np
import cv2
from PIL import Image, ImageFilter

A1, OUT, SEL = sys.argv[1], sys.argv[2], sys.argv[3]
os.makedirs(OUT, exist_ok=True)
FPS, W, H = 30, 1080, 1920
sel = json.load(open(SEL))
FR = os.path.join(A1, 'production/frames')
S = W / 1024  # keyframe px -> board px (art is 1080x1620 on top)


def writer(path, frames):
    p = subprocess.Popen(['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS), '-i', '-', '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', path], stdin=subprocess.PIPE)
    n = 0
    for f in frames:
        p.stdin.write(np.ascontiguousarray(f, dtype=np.uint8).tobytes()); n += 1
    p.stdin.close(); p.wait()
    return n


board = lambda name: np.asarray(Image.open(os.path.join(FR, name)).convert('RGB')).astype(np.float32)
ease = lambda x: 0.5 - 0.5 * np.cos(np.pi * np.clip(x, 0, 1))

# ---------------- bridge: light snap + M's shadow pulls the door ----------------
k5 = board('board-k5-sealed-1080.png')
k6 = np.asarray(Image.open(os.path.join(A1, 'keyframes/a1-k6-silhouette-wide.png')).convert('RGB')).astype(np.float32)
lum6 = k6.mean(axis=2)
yy, xx = np.mgrid[0:1536, 0:1024]
glow6 = np.hypot(xx - 215, yy - 640) < 520
shadow6 = ((lum6 < 105) & glow6 & (xx < 300) & (yy > 250) & (yy < 1290)).astype(np.uint8)
shadow6 = cv2.morphologyEx(shadow6, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
shadow6 = cv2.GaussianBlur(shadow6.astype(np.float32), (9, 9), 0)
sh_board = cv2.resize(shadow6, (W, int(1536 * S)))[:1620]
by, bx = np.mgrid[0:H, 0:W]
switch = (65 * S, 556 * S)
warm = np.array([235, 180, 110], np.float32)
glow = np.exp(-(((bx - switch[0]) / 380) ** 2 + ((by - switch[1]) / 560) ** 2))[..., None]
door = (int(185), int(561), int(902), int(1371))  # main door in board px (layout sheet x 175-855, y 532-1300)
_ih = door[3] - door[1]; _iw = int(510 * _ih / 785)
interior = cv2.resize(k6[495:1280, 300:810], (_iw, _ih))
_pad = (door[2] - door[0] - _iw) // 2
interior = np.concatenate([np.repeat(interior[:, :1], _pad, axis=1), interior, np.repeat(interior[:, -1:], door[2] - door[0] - _iw - _pad, axis=1)], axis=1)
interior = interior * 0.95 + warm * 0.05


def shadow_at(dx):
    m = np.zeros((H, W), np.float32)
    M = np.float32([[1, 0, dx - 12 * S], [0, 1, -70 * S]])
    m[:1620] = cv2.warpAffine(sh_board, M, (W, 1620))
    return m[..., None]


def bridge():
    n = int(0.95 * FPS)
    for i in range(n):
        t = i / FPS
        f = k5.copy()
        if t >= 0.15:
            on = min(1.0, (t - 0.15) / 0.05)
            reach = ease((t - 0.2) / 0.45)
            sh = shadow_at(-140 + 140 * reach)
            light = glow * on * (1 - 0.85 * sh)
            f = f + (warm - f) * light * 0.42
            f = f * (1 - 0.55 * sh * on)
        if t >= 0.72:  # the yank: the door squeezes toward its hinge (right), the lit interior behind it
            k = ease((t - 0.72) / 0.2)
            x0, y0, x1, y1 = door
            panel = f[y0:y1, x0:x1].copy()
            f[y0:y1, x0:x1] = interior
            w = max(2, int((x1 - x0) * (1 - 0.9 * k)))
            sq = cv2.resize(panel, (w, y1 - y0))
            f[y0:y1, x1 - w:x1] = sq
            if k > 0.05:
                f = cv2.blur(f, (int(1 + 40 * k), 1))
        yield np.clip(f, 0, 255)


# ---------------- local door swing from the same two keyframes ----------------
k3 = board('board-k3-try-stocked-1080.png')
k3b = board('board-k3b-fail-stocked-1080.png')


def local_swing():
    n = int(2.95 * FPS)
    for i in range(n):
        t = i / FPS
        if t < 0.9:  # the yank: shake builds, slow push
            s = 1 + 0.03 * t
            amp = 6 * ease(t / 0.9)
            M = np.float32([[s, 0, -W * (s - 1) / 2 + amp * np.sin(t * 60)], [0, s, -H * (s - 1) / 2]])
            f = cv2.warpAffine(k3, M, (W, H), borderMode=cv2.BORDER_REFLECT)
        elif t < 1.15:  # whip: directional smear from try into fail
            k = (t - 0.9) / 0.25
            a = cv2.blur(k3, (int(1 + 120 * (1 - abs(2 * k - 1))), 1))
            b = cv2.blur(k3b, (int(1 + 120 * (1 - abs(2 * k - 1))), 1))
            f = a * (1 - k) + b * k
        else:  # impact: squash pulse on the whole frame, decaying shake
            u = t - 1.15
            sq = 1 + 0.06 * np.exp(-u * 9) * np.cos(u * 40)
            M = np.float32([[sq, 0, -W * (sq - 1) / 2], [0, 2 - sq, -H * (1 - sq) / 2 + 10 * np.exp(-u * 8) * np.sin(u * 70)]])
            f = cv2.warpAffine(k3b, M, (W, H), borderMode=cv2.BORDER_REFLECT)
        yield np.clip(f, 0, 255)


# ---------------- paid takes: window, fps, scale; note track ----------------
def paid(name, start, dur):
    src = os.path.join(A1, 'production/takes', f'{name}.mp4')
    dst = os.path.join(OUT, f'paid-{name}.mp4')
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-ss', f'{start}', '-t', f'{dur}', '-i', src, '-vf', f'fps={FPS},scale={W}:{H}:flags=lanczos', '-an', '-c:v', 'libx264', '-crf', '12', '-preset', 'medium', '-pix_fmt', 'yuv420p', dst], check=True)
    return dst


def note_track(clip, xmin=None):
    """xmin: columns left of it are ignored (default W/3, where Pip stands in the door swing)."""
    cap = cv2.VideoCapture(clip)
    track, prev = [], None
    while True:
        ok, bgr = cap.read()
        if not ok: break
        hsv = cv2.cvtColor(bgr, cv2.COLOR_BGR2HSV)
        # the note: warm cream paper (low saturation, high value, hue in the yellow range) on the blue-grey door
        m = ((hsv[..., 0] >= 10) & (hsv[..., 0] <= 32) & (hsv[..., 1] >= 30) & (hsv[..., 1] <= 120) & (hsv[..., 2] >= 175)).astype(np.uint8)
        m[:, :(W // 3 if xmin is None else xmin)] = 0  # Pip (cream) is on the left; the note rides the door on the right half
        m = cv2.morphologyEx(m, cv2.MORPH_OPEN, np.ones((5, 5), np.uint8))
        n, lab, st, cen = cv2.connectedComponentsWithStats(m)
        best = None
        for j in range(1, n):
            a = st[j, cv2.CC_STAT_AREA]; w, h = st[j, 2], st[j, 3]
            if not (1500 < a < 40000) or not (0.5 < w / max(1, h) < 1.8): continue
            d = 0 if prev is None else np.hypot(*(cen[j] - prev))
            if prev is not None and d > 160: continue
            if best is None or d < best[0]: best = (d, j)
        if best is None:
            track.append(None); continue
        j = best[1]; prev = cen[j]
        cnt, _ = cv2.findContours((lab == j).astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
        box = cv2.boxPoints(cv2.minAreaRect(max(cnt, key=cv2.contourArea)))
        c = box[np.argsort(box[:, 1])]  # top two, bottom two
        tl, tr = sorted(c[:2], key=lambda p: p[0]); bl, br = sorted(c[2:], key=lambda p: p[0])
        track.append([[float(v) for v in p] for p in (tl, tr, br, bl)])
    return track


if __name__ == '__main__':
    log = {}
    log['bridge'] = dict(file='bridge.mp4', frames=writer(os.path.join(OUT, 'bridge.mp4'), bridge()))
    log['localSwing'] = dict(file='local-swing.mp4', frames=writer(os.path.join(OUT, 'local-swing.mp4'), local_swing()))
    for shot, s in sel['shots'].items():
        clip = paid(s['take'], s['window'][0], s['window'][1] - s['window'][0])
        log[shot] = dict(file=os.path.basename(clip), take=s['take'], window=s['window'])
        if s.get('trackNote'):
            tr = note_track(clip)
            json.dump(tr, open(os.path.join(OUT, 'note-track.json'), 'w'))
            log[shot]['noteTrack'] = dict(frames=len(tr), found=sum(1 for x in tr if x))
    # side by side: local tooling vs the paid take, same beat, same length
    swing = os.path.join(OUT, log['s0506']['file'])
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', os.path.join(OUT, 'local-swing.mp4'), '-i', swing, '-filter_complex',
                    "[0:v]scale=540:960,drawtext=text='LOCAL 2D (cuts, smear, shake)':x=20:y=20:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.6[a];"
                    "[1:v]scale=540:960,drawtext=text='OMNI I2V (selected take)':x=20:y=20:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.6[b];[a][b]hstack,format=yuv420p[v]",
                    '-map', '[v]', '-t', '2.95', '-c:v', 'libx264', '-crf', '18', os.path.join(OUT, 'compare-door-swing-local-vs-omni.mp4')], check=True)
    json.dump(log, open(os.path.join(OUT, 'clips-log.json'), 'w'), indent=1)
    print(json.dumps(log))
