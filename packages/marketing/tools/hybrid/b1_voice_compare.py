"""B1 narration comparison: ElevenLabs v4, Gemini TTS (2 voices) and the scratch macOS `say` baseline, same text.
Per line: speech duration with edge silence trimmed, words/s, loudness, and an independent local ASR transcript
(whisper.cpp base.en) scored against the script: word error rate and whether each hard term was heard.
  python3 -I b1_voice_compare.py <B1 production dir> <whisper model>
Writes voice-compare.json beside the takes. Expression cannot be measured here; a human listen decides it.
"""
import json, os, re, subprocess, sys, tempfile
D, MODEL = sys.argv[1], sys.argv[2]
sys.path.insert(0, os.path.dirname(__file__))
TAKES = os.path.join(D, 'takes')
LINES = [l.split('\t') for l in open(os.path.join(D, 'spoken.tsv')).read().strip().split('\n')]
VOICES = {'el-brand': 'mp3', 'gm-kore': 'wav', 'gm-charon': 'wav', 'say-samantha': 'wav'}
TERMS = {'alliinase': r'\bal+i+n?ase|\balien ?ase|\ball? ?in ?ace', 'sulfenic': r'sul ?fen+ic|sulph?enic', 'lachrymatory': r'lach?ry?ma|lacr[iy]ma|lack ?ri', 'synthase': r'synth?ase'}
norm = lambda s: re.sub(r'[^a-z0-9 ]', ' ', s.lower().replace('-', ' ')).split()


def wer(ref, hyp):
    r, h = norm(ref), norm(hyp)
    d = [[i + j if i * j == 0 else 0 for j in range(len(h) + 1)] for i in range(len(r) + 1)]
    for i in range(1, len(r) + 1):
        for j in range(1, len(h) + 1):
            d[i][j] = min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (r[i - 1] != h[j - 1]))
    return round(d[-1][-1] / max(1, len(r)), 3)


def run(cmd): return subprocess.run(cmd, capture_output=True, text=True).stderr + subprocess.run(cmd, capture_output=True, text=True).stdout if False else subprocess.run(cmd, capture_output=True, text=True)


out = {}
tmp = tempfile.mkdtemp(dir=os.environ.get('TMPDIR'))
for v, ext in VOICES.items():
    rows = []
    for lid, spoken in LINES:
        f = os.path.join(TAKES, f'b1-{v}-{lid}.{ext}')
        if not os.path.exists(f): continue
        w = os.path.join(tmp, f'{v}-{lid}.wav')
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-af', 'silenceremove=start_periods=1:start_threshold=-45dB:stop_periods=-1:stop_threshold=-45dB:stop_duration=0.35,aresample=16000', '-ac', '1', w], check=True)
        secs = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', w], capture_output=True, text=True).stdout)
        lufs = re.search(r'I:\s+(-?[\d.]+) LUFS', subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', f, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[-1])
        asr = subprocess.run(['whisper-cli', '-m', MODEL, '-f', w, '-nt', '-np', '-t', '4'], capture_output=True, text=True).stdout.strip()
        heard = {t: bool(re.search(p, asr.lower())) for t, p in TERMS.items() if re.search(p, spoken.lower())}
        rows.append(dict(line=lid, speechSeconds=round(secs, 2), wordsPerSecond=round(len(norm(spoken)) / secs, 2), lufs=float(lufs.group(1)) if lufs else None, asr=asr, wer=wer(spoken, asr), termsHeard=heard))
    out[v] = dict(lines=rows, totalSpeechSeconds=round(sum(r['speechSeconds'] for r in rows), 2), meanWer=round(sum(r['wer'] for r in rows) / max(1, len(rows)), 3),
                  termsHeard=f"{sum(sum(r['termsHeard'].values()) for r in rows)}/{sum(len(r['termsHeard']) for r in rows)}")
json.dump(out, open(os.path.join(D, 'voice-compare.json'), 'w'), indent=1)
for v, r in out.items(): print(v, r['totalSpeechSeconds'], 's  WER', r['meanWer'], ' terms', r['termsHeard'])
for f in os.listdir(tmp): os.remove(os.path.join(tmp, f))
os.rmdir(tmp)
