"""The most human free voices here: Qwen3-TTS (Apache 2.0, Alibaba), local, CPU is enough.

    .venv-human/bin/python human.py WHO "who is speaking and how" "about 30 words they say" [--tries 3]

makes a new voice from a description, as voices/WHO.1.wav, .2.wav and so on.
Keep one as voices/WHO.wav, with its words in voices/WHO.txt. Nobody real is copied.
Give the words the mood of the film: every line will sound like them.

perform.py records everybody who has a WHO.txt with this. The others stay on
Chatterbox, which can shout (`heat`); this one takes its mood from the words.
Setup: ./setup.sh --human. About 3.5 s of work for each second of speech on 4 cores.
"""
import os
import sys

import soundfile as sf
import torch
from huggingface_hub import snapshot_download
from huggingface_hub.errors import LocalEntryNotFoundError
from qwen_tts import Qwen3TTSModel

torch.set_num_threads(os.cpu_count() or 4)

HERE = os.path.dirname(os.path.abspath(__file__))


def load(kind):
    name = 'Qwen/Qwen3-TTS-12Hz-1.7B-' + kind
    try:  # a folder, not a name: with a name it asks Hugging Face on every start, and stops when that answers 429
        name = snapshot_download(name, local_files_only=True)
    except LocalEntryNotFoundError:
        name = snapshot_download(name)
    return Qwen3TTSModel.from_pretrained(name, device_map='cpu', dtype=torch.bfloat16, attn_implementation='sdpa')


class Human:
    def __init__(self):
        self.model, self.known, self.sr = load('Base'), {}, 24000

    def takes(self, who, text, seeds):
        if who not in self.known:
            at = os.path.join(HERE, 'voices', who)
            self.known[who] = self.model.create_voice_clone_prompt(ref_audio=at + '.wav', ref_text=open(at + '.txt').read().strip())
        torch.manual_seed(seeds[0])  # side by side: three takes cost little more than one
        ws, sr = self.model.generate_voice_clone(text=[text] * len(seeds), language=['English'] * len(seeds), voice_clone_prompt=self.known[who] * len(seeds), max_new_tokens=40 + 6 * len(text.split()))
        assert sr == self.sr
        yield from ws


if __name__ == '__main__':
    who, how, words = sys.argv[1:4]
    m = load('VoiceDesign')
    for s in range(1, 1 + (int(sys.argv[5]) if len(sys.argv) > 5 else 3)):
        torch.manual_seed(s)
        w, sr = m.generate_voice_design(text=words, language='English', instruct=how)
        sf.write(os.path.join(HERE, 'voices', f'{who}.{s}.wav'), w[0], sr)
        print(who, s, f'{len(w[0]) / sr:.1f} s', flush=True)
