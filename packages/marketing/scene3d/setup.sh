#!/usr/bin/env bash
# Everything the 3D and voice lanes need, on a Mac or Linux. Safe to run again.
#   packages/marketing/scene3d/setup.sh
# Tools go in packages/marketing/scene3d/.venv, voices in ~/.halyard-models
# (HALYARD_MODELS to change it). About 2 GB. Free, and nothing runs in the cloud.
set -euo pipefail
cd "$(dirname "$0")"
models="${HALYARD_MODELS:-$HOME/.halyard-models}"
mkdir -p "$models"
command -v ffmpeg >/dev/null || { echo "ffmpeg is missing (Mac: brew install ffmpeg)"; exit 1; }

if [ ! -x .venv/bin/python ]; then
  # Blender's Python package is built for 3.13 only.
  if command -v uv >/dev/null; then uv venv --python 3.13 --seed .venv
  elif command -v python3.13 >/dev/null; then python3.13 -m venv .venv
  else echo "Python 3.13 is missing (Mac: brew install python@3.13, or install uv)"; exit 1; fi
fi
.venv/bin/python -m pip --version >/dev/null 2>&1 || .venv/bin/python -m ensurepip >/dev/null
.venv/bin/python -m pip install -q -r requirements.txt

sum() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
fetch() { # name, sha256, address
  if [ -f "$models/$1" ] && [ "$(sum "$models/$1")" = "$2" ]; then return; fi
  echo "downloading $1"
  curl -fL --retry 3 -o "$models/$1.part" "$3"
  [ "$(sum "$models/$1.part")" = "$2" ] || { echo "$1 is not the file these films were made with"; exit 1; }
  mv "$models/$1.part" "$models/$1"
}
at=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
fetch kokoro-v1.0.onnx 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5 $at/kokoro-v1.0.onnx
fetch voices-v1.0.bin bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d $at/voices-v1.0.bin
if [ ! -d "$models/sherpa-onnx-whisper-base.en" ]; then # ears, to catch swallowed words
  curl -fL --retry 3 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-base.en.tar.bz2 | tar xj -C "$models"
fi

# The owner's private kits and sample films travel as zips, because this repository is public.
for z in "$models"/studio-*.zip; do
  [ -f "$z" ] || continue
  if [ ! -f "$models/studio/.$(basename "$z")" ]; then # once each, so later edits are never written over
    mkdir -p "$models/studio" && unzip -nq "$z" -d "$models/studio" && touch "$models/studio/.$(basename "$z")"
  fi
done

# Prove it: one line spoken, one frame drawn.
try="$(mktemp -d)"
echo '[["It *works*. [0.3] {end up}Shall we begin?", 1.0]]' > "$try/lines.json"
.venv/bin/python voice.py "$try/lines.json" "$try/voice" 2>/dev/null | head -1
.venv/bin/python render.py sample_ledge "$try/frame" --width 180 --samples 4 --at 0.5 2>/dev/null | grep FRAME
echo "ready. Use $(pwd)/.venv/bin/python for the scripts here"
