# Voices for the animated lane

Status: December 22, 2026. The owner asked for faster, more dramatic voices with real inflection. Two free tools, two jobs:

| Job | Tool | Why |
|---|---|---|
| Characters | `scene3d/perform.py` (Chatterbox) | It acts. Anger comes out higher and louder, a sulk comes out low |
| Narrators | `scene3d/voice.py` (Kokoro) | Clear and even, and every pause can be placed |

ElevenLabs is available through Halyard. The owner wants it kept for lines that need it, so it is not part of a draft.

## Set up

`packages/marketing/scene3d/setup.sh --acting` does all of this and tries one line. By hand:

```
python3.11 -m venv VOICE
VOICE/bin/pip install torch==2.6.0 torchaudio==2.6.0 chatterbox-tts==0.1.7 faster-whisper "setuptools<80"
VOICE/bin/python packages/marketing/scene3d/perform.py quick_01 OUT
```

- The first run downloads about 3 GB from Hugging Face: `ResembleAI/chatterbox` (revision `5bb1f6ee58e50c3b8d408bc82a6d3740c2db6e18`) and the `small.en` recogniser from `Systran/faster-whisper-small.en`. After that set `HF_HUB_OFFLINE=1`.
- In a cloud session the network has to allow `huggingface.co`, `us.aws.cdn.hf.co`, `cas-bridge.xethub.hf.co`, `cas-server.xethub.hf.co` and `transfer.xethub.hf.co`. Set `HF_HUB_DISABLE_XET=1` if the download is refused.
- `ffmpeg` must have `rubberband` (`ffmpeg -filters | grep rubberband`).
- No GPU needed. Four cores take 25 to 50 seconds a line, two takes each.

Licences: Chatterbox code and weights MIT, Kokoro Apache 2.0, both allow commercial use. Chatterbox puts an inaudible watermark in what it makes. The samples in `scene3d/voices/` were made with Kokoro, so nobody real is copied. Never put a recording of a real person there without their written permission.

## Direct a line

```json
{"who": "gus", "say": "Do what to me?!", "heat": 1.0, "wpm": 220, "db": 5}
```

| Kind of line | heat | words a minute | db |
|---|---|---|---|
| Panic, an argument, an interruption | 1.0 to 1.15 | 200 to 215 | +3 to +6 |
| Explaining, quickly and brightly | 0.7 to 0.8 | 190 to 210 | 0 to +1 |
| Dry, sulking, deadpan | 0.35 to 0.5 | 105 to 165 | -1 to -2 |
| The held beat. At most three in a film | 0.35 | 70 to 100 | -2 to -3 |

- Cap the pace at 215 words a minute. `perform.py` shortens pauses, never words; faster than that needs fewer words.
- Above 1.2 heat it drops or invents words.
- Punctuation is direction. `?!` lifts, a full stop drops, and splitting one sentence into two makes a breath.
- One-word lines are the recogniser's weak spot: listen to those first.
- A new character is one line in `voices/cast.json`, then `voices/make_refs.py`.

## What was checked

A recogniser confirmed the words and the pace was measured. In a first test at rising heat, typical pitch rose by 4 to 9 semitones for the same speaker, which is the acting the old voice did not do. Whether a line is funny is for a person to hear.
