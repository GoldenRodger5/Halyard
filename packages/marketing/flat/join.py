"""Clay frames and their sound into a film. Each picture is held, never blended.

    python join.py FRAMES sound.wav out.mp4 [--rate 12]
"""
import argparse
import glob
import os
import re
import subprocess

a = argparse.ArgumentParser()
a.add_argument('frames')
a.add_argument('sound')
a.add_argument('out')
a.add_argument('--rate', type=int, default=12)
o = a.parse_args()
n = len(glob.glob(os.path.join(o.frames, '*.jpg')))
assert os.path.exists(os.path.join(o.frames, f'{n - 1:05d}.jpg')), 'a picture is missing'
said = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', o.sound, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True, check=True).stderr
gain = -14 - float(re.findall(r'I:\s+(-?[\d.]+) LUFS', said)[-1])
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-framerate', str(o.rate), '-i', os.path.join(o.frames, '%05d.jpg'), '-i', o.sound,
                '-vf', 'scale=1080:1920:flags=lanczos,unsharp=5:5:0.5,fps=30,format=yuv420p', '-af', f'volume={gain:.2f}dB,alimiter=limit=0.84:attack=3:release=60:level=0',
                '-ar', '48000', '-c:a', 'aac', '-b:a', '192k', '-c:v', 'libx264', '-crf', '17', '-preset', 'fast', '-t', str(n / o.rate), '-movflags', '+faststart', o.out], check=True)
