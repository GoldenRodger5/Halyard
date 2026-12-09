#!/usr/bin/env python3
"""Technical QC of the campaign verticals by ffprobe / ffmpeg. Read-only on the media; writes stills and a JSON to OUT_DIR.
usage: video_qc.py inventory.json OUT_DIR
Platform limits come from the repo's adapters: IG Reels 3-900 s (preflight.ts), YouTube Shorts <= 180 s (youtube/variant.ts),
TikTok 3-600 s (adapters/tiktok.ts). Required: 1080x1920, 30 fps, audio present, about -14 LUFS (plan, accepted -16..-12), true peak <= -1 dBTP.
"""
import json, os, re, subprocess, sys
from PIL import Image, ImageStat

LIMITS = {'tiktok': (3, 600), 'instagram_reel': (3, 900), 'youtube_short': (1, 180)}

def run(cmd):
    return subprocess.run(cmd, capture_output=True, text=True, check=False)

def probe(path):
    j = json.loads(run(['ffprobe', '-v', 'error', '-print_format', 'json', '-show_format', '-show_streams', path]).stdout)
    v = next(s for s in j['streams'] if s['codec_type'] == 'video')
    a = [s for s in j['streams'] if s['codec_type'] == 'audio']
    num, den = v['r_frame_rate'].split('/')
    return dict(width=v['width'], height=v['height'], fps=round(int(num) / int(den), 3), vcodec=v['codec_name'], pix_fmt=v.get('pix_fmt'), duration=float(j['format']['duration']), vduration=float(v.get('duration', 0)), audio=bool(a), acodec=a[0]['codec_name'] if a else None, achannels=a[0].get('channels') if a else None, arate=a[0].get('sample_rate') if a else None, aduration=float(a[0].get('duration', 0)) if a else None, bytes=int(j['format']['size']))

def loudness(path):
    r = run(['ffmpeg', '-nostats', '-hide_banner', '-i', path, '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    t = r.stderr
    i = re.findall(r'I:\s+(-?[\d.]+) LUFS', t); p = re.findall(r'Peak:\s+(-?[\d.]+) dBFS', t)
    return dict(integratedLufs=float(i[-1]) if i else None, truePeakDb=float(p[-1]) if p else None)

def frame(path, t, out):
    run(['ffmpeg', '-y', '-v', 'error', '-ss', str(t), '-i', path, '-frames:v', '1', out])
    im = Image.open(out).convert('L'); st = ImageStat.Stat(im)
    return dict(t=t, mean=round(st.mean[0], 1), std=round(st.stddev[0], 1))

def main(inv_path, out_dir):
    inv = json.load(open(inv_path)); os.makedirs(out_dir, exist_ok=True)
    res = []
    for a in inv['assets']:
        if a['type'] != 'video': continue
        f = a['files'][0]; name = a['folder'].replace('claude-2026', '')
        p = probe(f['path']); l = loudness(f['path'])
        mid = round(p['duration'] / 2, 2)
        f0 = frame(f['path'], 0, f'{out_dir}/{name}-t0.png'); fm = frame(f['path'], mid, f'{out_dir}/{name}-mid.png')
        last = frame(f['path'], max(0, p['duration'] - 0.2), f'{out_dir}/{name}-end.png')
        plat = ['tiktok', 'instagram_reel', 'youtube_short']
        defects = []
        if (p['width'], p['height']) != (1080, 1920): defects.append(f"size {p['width']}x{p['height']}")
        if abs(p['fps'] - 30) > 0.01: defects.append(f"fps {p['fps']}")
        if not p['audio']: defects.append('no audio stream')
        elif p['aduration'] and p['aduration'] < p['duration'] - 1.0: defects.append(f"audio ends {p['duration'] - p['aduration']:.1f}s before video")
        if l['integratedLufs'] is None or not (-16.0 <= l['integratedLufs'] <= -12.0): defects.append(f"loudness {l['integratedLufs']} LUFS outside -16..-12")
        if l['truePeakDb'] is not None and l['truePeakDb'] > -0.5: defects.append(f"peak {l['truePeakDb']} dBFS")
        if f0['std'] < 8: defects.append(f"frame 0 looks blank (std {f0['std']})")
        limits = {k: LIMITS[k][0] <= p['duration'] <= LIMITS[k][1] for k in plat}
        for k, ok in limits.items():
            if not ok: defects.append(f'duration {p["duration"]:.1f}s outside {k} limit {LIMITS[k]}')
        res.append(dict(folder=a['folder'], file=f['path'], sha256=f['sha256'], probe=p, loudness=l, frame0=f0, frameMid=fm, frameEnd=last, platformDurationOk=limits, defects=defects, pass_=not defects))
        print(name[:34].ljust(34), f"{p['width']}x{p['height']}@{p['fps']}", f"{p['duration']:.1f}s", l['integratedLufs'], l['truePeakDb'], 'f0std', f0['std'], 'DEFECTS' if defects else 'ok', defects)
    json.dump(res, open(f'{out_dir}/video_qc.json', 'w'), indent=1)

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
