"""Speak a script with a local voice, free and offline, and direct how it is said.

    python voice.py lines.json OUT [--voice bm_george] [--pitch 1.0] [--listen WHISPER_DIR]

lines.json is [["text", speed], ...], or ["text", speed, "voice", pitch] for a
line somebody else says. Files come out as OUT/00.wav, 01.wav ...,
48 kHz mono, which is what sound.py and `mk app-demo` read. A pitch above 1
makes the speaker smaller: read slowly, then raise it, so the words stay clear.

Directions go in the text. Read flat, a script sounds like a list; each line
wants one word that matters and one place to breathe.

    *word*      the word that matters: longer, higher, a little louder
    _word_      thrown away: quicker and lower
    [0.6]       silence, in seconds
    {...}       how the words up to the next silence are said, any of
                pace 1.1    quicker (0.85 is slower)
                pitch -2    whole phrase lower, in semitones
                range 1.4   the voice's own ups and downs, made bigger (1 is as it comes)
                end up      the last word rises, as a question or a tease (or: down)

    "Pick a word. [0.9] {pitch -1}_Any_ word. [0.8] {end up}Got it?"

Pitch and length are changed inside the model, before it makes sound, so there is
none of the smear that comes from bending a finished recording.

OUT/mouth.json is the loudness of each line, 24 values a second. Copy it beside
the episode as episode_NN.mouth.json and `kit.Mouths` moves the lips with it.
--listen has a speech recogniser write down what it hears, which finds swallowed
words. It does not say whether a line is any good; a person has to hear it.
"""
import argparse
import json
import os
import re
import subprocess

import numpy as np
import onnx
import onnxruntime
import soundfile as sf
from kokoro_onnx import Kokoro
from onnx import TensorProto, helper

MODELS = os.environ.get('HALYARD_MODELS') or os.path.expanduser('~/.halyard-models')  # setup.sh fills it
RATE = 24000
FRAME = 600  # samples in one unit of phoneme length


def opened(path):
    """The model with its phoneme lengths, pitch and loudness within reach."""
    m = onnx.load(path)
    made = []
    for name, shape in {'stretch': [1], 'bend': [1, 1], 'push': [1, 1]}.items():
        m.graph.input.append(helper.make_tensor_value_info(name, TensorProto.FLOAT, [None] * len(shape)))
    for source, by, out in (('/encoder/Clip_output_0', 'stretch', 'duration'), ('/encoder/Squeeze_output_0', 'bend', 'f0'), ('/encoder/Squeeze_1_output_0', 'push', 'energy')):
        at = next(i for i, n in enumerate(m.graph.node) if source in n.output)
        for n in m.graph.node:
            for i, name in enumerate(n.input):
                if name == source:
                    n.input[i] = out
        steps = [helper.make_node('Mul', [source, by], [f'{out}_raw' if out == 'duration' else out])]
        if out == 'duration':
            m.graph.initializer.append(helper.make_tensor('least', TensorProto.FLOAT, [], [1.0]))
            steps += [helper.make_node('Round', ['duration_raw'], ['duration_round']), helper.make_node('Max', ['duration_round', 'least'], ['duration'])]
        for k, step in enumerate(steps):
            m.graph.node.insert(at + 1 + k, step)
        made.append(helper.make_tensor_value_info(out, TensorProto.FLOAT, None))
    m.graph.output.extend(made)
    return onnxruntime.InferenceSession(m.SerializeToString(), providers=['CPUExecutionProvider'])


def phrases(text):
    """Splits a directed line into (how, words, silence after)."""
    parts = re.split(r'\[([\d.]+)\]', text)
    for i in range(0, len(parts), 2):
        how = {'pace': 1.0, 'pitch': 0.0, 'range': 1.2, 'end': None}
        said = parts[i].strip()
        given = re.match(r'\{([^}]*)\}', said)
        if given:
            said = said[given.end():].strip()
            for bit in given.group(1).split(','):
                key, value = bit.split()
                if key not in how:
                    raise ValueError(f'"{key}" is not a direction, in: {text}')
                how[key] = value if key == 'end' else float(value)
        if said or i == 0:
            if '{' in said:
                raise ValueError(f'a direction goes at the start of a phrase, after a [silence], in: {text}')
            yield how, said, float(parts[i + 1]) if i + 1 < len(parts) else 0.0


def smooth(x, n):
    w = np.hanning(n + 2)[1:-1]
    return np.convolve(np.pad(x, n // 2, mode='edge'), w / w.sum(), 'valid')[:len(x)]


class Speaker:
    def __init__(self, model, voices):
        self.kokoro = Kokoro(model, voices)
        self.model = model
        self.session = None
        self.vowels = {self.kokoro.tokenizer.vocab[c] for c in 'aeiouæɐɑɒɔəɘɚɛɜɞɪɨʉʊʌɤøœːˑ' if c in self.kokoro.tokenizer.vocab}

    def plain(self, text, voice, speed):
        x, _ = self.kokoro.create(text, voice=voice, speed=speed, lang='en-us' if voice[0] == 'a' else 'en-gb')
        return x

    def directed(self, text, voice, speed):
        """Says the whole line in one breath, so words keep their neighbours, then opens it up at the silences."""
        self.session = self.session or opened(self.model)
        lang = 'en-us' if voice[0] == 'a' else 'en-gb'
        tokens, stretch, lift, push, spread_by, ends, gaps = [], [], [], [], [], [], []
        for how, said, silence in phrases(text):
            # Each marked word is spelled out in sounds on its own, so its place in the line is known.
            for piece in re.findall(r'\*[^*]+\*[.,!?;:…]*|_[^_]+_[.,!?;:…]*|[^*_]+', said):
                mark = piece[0] if piece[0] in '*_' else ''
                sounds = self.kokoro.tokenizer.phonemize(piece.replace('*', '').replace('_', '').strip(), lang)
                ids = list(self.kokoro.tokenizer.tokenize((' ' if tokens and not re.match(r'\s*[.,!?;:…]', piece) else '') + sounds))
                tokens += ids
                # People lean on the vowel. A long last consonant grows a syllable: "posh" turns into "poshy".
                stretch += [(1.32 if mark == '*' and k in self.vowels else 0.86 if mark == '_' else 1.0) / how['pace'] for k in ids]
                lift += [{'*': 3.2, '_': -1.8}.get(mark, 0.0) + how['pitch']] * len(ids)
                push += [{'*': 1.12, '_': 0.94}.get(mark, 1.0)] * len(ids)
                spread_by += [how['range']] * len(ids)
            ends.append((len(tokens), how))
            gaps.append(silence)
        # A very short line is outside what the voice learned; the style of a slightly longer one says it more clearly.
        style = self.kokoro.get_voice_style(voice)[min(max(len(tokens), 24), 510) - 1]
        feed = {self.kokoro._tokens_input: np.array([[0, *tokens, 0]], dtype=np.int64), 'style': np.asarray(style, dtype=np.float32), 'speed': np.array([speed], dtype=np.float32), 'stretch': np.array([1, *stretch, 1], dtype=np.float32)}
        one = np.ones((1, 1), dtype=np.float32)
        length, f0 = (np.asarray(v).ravel() for v in self.session.run(['duration', 'f0'], {**feed, 'bend': one, 'push': one}))
        length = length.astype(int)
        edge = np.concatenate([[0], np.cumsum(length)])  # edge[k + 1] is where token k starts
        over = lambda v: smooth(np.repeat([v[0], *v, v[-1]], length * 2).astype(float), 9)
        voiced = f0 > 50
        middle = np.median(f0[voiced])
        shape = 12 * np.log2(np.maximum(f0, 50) / middle) * over(spread_by) + over(lift)
        began = 0
        for stop, how in ends:  # the model lets nearly every phrase fall away, so a last word is drawn, not nudged
            here = np.where(voiced[edge[began + 1] * 2:edge[stop + 1] * 2])[0]
            if how['end'] and len(here):
                last = edge[began + 1] * 2 + here[-1] + 1
                n = min(30, (len(here) + 1) // 2)
                drawn = np.linspace(*{'up': (-1.0, 7.0), 'down': (-1.0, -7.0)}[how['end']], n) + how['pitch']
                shape[last - n:last] += (drawn - shape[last - n:last]) * np.clip(np.linspace(0, 2, n), 0, 1)
            began = stop
        wanted = np.clip(middle * 2 ** (shape / 12), middle * 0.52, middle * 2.1)
        feed['bend'] = np.where(voiced, wanted / np.maximum(f0, 50), 1.0)[None].astype(np.float32)
        feed['push'] = over(push)[None].astype(np.float32)
        x = np.asarray(self.session.run(None, feed)[0]).ravel()
        made, start = [], 0
        for (stop, _), silence in zip(ends, gaps):
            if stop < len(tokens):  # cut at the quietest moment near the join
                around = edge[stop + 1] * FRAME
                look = np.arange(max(start + 1, around - 3 * FRAME), min(len(x) - 1, around + 2 * FRAME), 60)
                cut = int(look[np.argmin([np.abs(x[max(0, k - 120):k + 120]).mean() for k in look])])
            else:
                cut = len(x)
            made += [trimmed(x[start:cut]), np.zeros(int(silence * RATE), dtype=np.float32)]
            start = cut
        return np.concatenate(made)

    def line(self, text, voice, speed):
        return self.directed(text, voice, speed) if re.search(r'[*_\[{]', text) else trimmed(self.plain(text, voice, speed))


def trimmed(x):
    loud = np.where(np.abs(x) > 0.01)[0]
    x = x[max(0, loud[0] - int(0.02 * RATE)):loud[-1] + int(0.06 * RATE)].copy()
    x[:120] *= np.linspace(0, 1, 120)
    x[-240:] *= np.linspace(1, 0, 240)  # no click where a phrase stops
    return x


def listener(folder):
    import sherpa_onnx
    find = lambda part: next(os.path.join(folder, f) for f in sorted(os.listdir(folder)) if part in f)
    ears = sherpa_onnx.OfflineRecognizer.from_whisper(encoder=find('encoder'), decoder=find('decoder'), tokens=find('tokens'))

    def hear(x):
        s = ears.create_stream()
        s.accept_waveform(RATE, np.asarray(x, dtype=np.float32))
        ears.decode_stream(s)
        return s.result.text.strip()
    return hear


def main():
    a = argparse.ArgumentParser()
    a.add_argument('lines')
    a.add_argument('out')
    a.add_argument('--model', default=os.path.join(MODELS, 'kokoro-v1.0.onnx'))
    a.add_argument('--voices', default=os.path.join(MODELS, 'voices-v1.0.bin'))
    a.add_argument('--voice', default='af_heart')
    a.add_argument('--pitch', type=float, default=1.0)
    a.add_argument('--listen')
    a = a.parse_args()

    mouths = []
    speaker = Speaker(a.model, a.voices)
    hear = listener(a.listen) if a.listen else None
    os.makedirs(a.out, exist_ok=True)
    for i, (text, speed, *who) in enumerate(json.load(open(a.lines))):
        voice, pitch = who or (a.voice, a.pitch)
        x = speaker.line(text, voice, speed)
        raw = os.path.join(a.out, f'{i:02d}.raw.wav')
        out = os.path.join(a.out, f'{i:02d}.wav')
        sf.write(raw, x, RATE)
        subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', f'asetrate={RATE}*{pitch},aresample=48000', '-ac', '1', out], check=True)
        os.remove(raw)
        y, rate = sf.read(out)  # how wide the mouth is, 24 times a second
        step = rate // 24
        loud = [float(np.sqrt((y[k:k + step] ** 2).mean())) for k in range(0, len(y), step)]
        mouths.append([round(min(1, v / (0.8 * max(loud))), 2) for v in loud])
        print(f'{i:02d}  {len(y) / rate:.2f} s  {text}' + (f'\n        heard: {hear(x)}' if hear else ''), flush=True)
    json.dump(mouths, open(os.path.join(a.out, 'mouth.json'), 'w'))


if __name__ == '__main__':
    main()
