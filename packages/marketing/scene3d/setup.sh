#!/usr/bin/env bash
# Everything the 3D and voice lanes need, on a Mac or Linux. Safe to run again.
#   packages/marketing/scene3d/setup.sh            everything but the acted voices
#   packages/marketing/scene3d/setup.sh --acting   those too: another 3 GB, needs Python 3.11
#   packages/marketing/scene3d/setup.sh --human    the most human free voices (human.py): 5 GB, needs Python 3.11
#   packages/marketing/scene3d/setup.sh --drawn    only what a drawn film needs (Pip): no Blender, instruments
#                                                  or narrators. Add --acting to record new lines
# Tools go in packages/marketing/scene3d/.venv, voices in ~/.halyard-models
# (HALYARD_MODELS to change it). About 2 GB. Free, and nothing runs in the cloud.
set -euo pipefail
cd "$(dirname "$0")"
drawn= acting= human=
for f in "$@"; do case "$f" in --drawn) drawn=1 ;; --acting) acting=1 ;; --human) human=1 ;; *) echo "unknown: $f"; exit 1 ;; esac; done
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
if [ -n "$drawn" ]; then .venv/bin/python -m pip install -q $(grep -v '^bpy' requirements.txt)
else .venv/bin/python -m pip install -q -r requirements.txt; fi

sum() { if command -v sha256sum >/dev/null; then sha256sum "$1"; else shasum -a 256 "$1"; fi | cut -d' ' -f1; }
fetch() { # name, sha256, address
  if [ -f "$models/$1" ] && [ "$(sum "$models/$1")" = "$2" ]; then return; fi
  echo "downloading $1"
  curl -fsSL --retry 3 -o "$models/$1.part" "$3"
  [ "$(sum "$models/$1.part")" = "$2" ] || { echo "$1 is not the file these films were made with"; exit 1; }
  mv "$models/$1.part" "$models/$1"
}
at=https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0
if [ -z "$drawn" ] || [ -n "$acting" ]; then # also what a new character's voice is made from
fetch kokoro-v1.0.onnx 7d5df8ecf7d4b1878015a32686053fd0eebe2bc377234608764cc0ef3636a6c5 $at/kokoro-v1.0.onnx
fetch voices-v1.0.bin bca610b8308e8d99f32e6fe4197e7ec01679264efed0cac9140fe9c29f1fbf7d $at/voices-v1.0.bin
fi
if [ ! -d "$models/sherpa-onnx-whisper-base.en" ]; then # ears, to catch swallowed words
  curl -fsSL --retry 3 https://github.com/k2-fsa/sherpa-onnx/releases/download/asr-models/sherpa-onnx-whisper-base.en.tar.bz2 | tar xj -C "$models"
fi

if [ -z "$drawn" ]; then
# Real recorded instruments for band.py. Public domain (CC0), only the ones we play.
if [ ! -d "$models/vcsl/.git" ]; then
  git clone -q --filter=blob:none --no-checkout --depth 1 https://github.com/sgossner/VCSL.git "$models/vcsl"
fi
# Every time, so a machine set up last month still gets the instruments added since.
git -C "$models/vcsl" sparse-checkout set --no-cone "/LICENSE" "*Special20_Vib_[A-G]*" "*BrettTenor_NV_Main_*_vl2_*" "*BrettTenor_Staccato*vl2*" \
    "BassRecorder_Stac_*" "ocarina_*_staccato0*" "Cajon_hit*" "wood_click*" "FMPiano_*_vl2*" "LogDrum*_MedM_v2*" "Mid_ShakerDouble*" "windchimes_*" "chimes_*_ff_*" "gong_mf*" "*Player_vl2_rr1*" "Rode_Man3Open*" "Rode_Pedal*" "HiHat_*" "slapstick_rr*" "flexatone*" "BDrumNew*" "Tamb1_*" "SoloClap*" "Snare2_HitSN*" "Snare2_rollSN*" "Snare2_taps*" \
    "BrettSaxello_SusNV_*_vl2_*" "BrettSaxello_Stcts_*" "Marimba_hit_*_med_*" "Vibes_soft_*_v2_*" "Conga_Hit*" "Tumba_Hit*" "Mid_ShakerLowFaster*" "Mid_ShakerHighFaster*" \
    "/Idiophones/Struck Idiophones/Vibraphone/Bowed/" "/Idiophones/Struck Idiophones/Glockenspiel/" "**/Xylophone/Soft Mallets/" "**/Baroque Alto Recorder/Staccato/" "**/Baroque Tenor Recorder/Staccato/" "**/Baroque Soprano Recorder/Staccato/"
git -C "$models/vcsl" checkout -q

# Finished music with a licence that allows adverts (music/shelf.json), about 60 MB.
.venv/bin/python tracks.py get >/dev/null
fi

# The browser that draws cartoons, pages and still posts. Cloud machines come with one.
if [ ! -e /opt/pw-browsers/chromium ]; then
  if [ -d ../node_modules ]; then (cd .. && pnpm exec playwright install chromium)
  else echo "run 'pnpm install' at the top of the repository, then this again, to get the browser that draws cartoons"; fi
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
if [ -z "$drawn" ]; then
echo '[["It *works*. [0.3] {end up}Shall we begin?", 1.0]]' > "$try/lines.json"
.venv/bin/python voice.py "$try/lines.json" "$try/voice" 2>/dev/null | head -1
.venv/bin/python render.py sample_ledge "$try/frame" --width 180 --samples 4 --at 0.5 2>/dev/null | grep FRAME
fi

# Characters that act (perform.py) need an older Python and their own packages.
if [ -n "$acting" ]; then
  if [ ! -x .venv-acting/bin/python ]; then
    if command -v uv >/dev/null; then uv venv --python 3.11 --seed .venv-acting
    elif command -v python3.11 >/dev/null; then python3.11 -m venv .venv-acting
    else echo "Python 3.11 is missing (Mac: brew install python@3.11, or install uv)"; exit 1; fi
  fi
  ffmpeg -hide_banner -filters 2>/dev/null | grep rubberband >/dev/null || { echo "this ffmpeg has no rubberband filter, which sets the pace of acted lines"; exit 1; }
  .venv-acting/bin/python -m pip install -q torch==2.6.0 torchaudio==2.6.0 chatterbox-tts==0.1.7 faster-whisper "setuptools<81" librosa
  echo '[{"who": "pip", "say": "Wait. Is that thing on?", "heat": 0.7, "wpm": 200}]' > "$try/try.lines.json"
  .venv-acting/bin/python perform.py "$try/try" "$try/acted" --takes 1 2>"$try/acting.log" | grep '^00' || { tail -5 "$try/acting.log"; exit 1; }
fi

if [ -n "$human" ]; then
  if [ ! -x .venv-human/bin/python ]; then
    if command -v uv >/dev/null; then uv venv --python 3.11 --seed .venv-human
    elif command -v python3.11 >/dev/null; then python3.11 -m venv .venv-human
    else echo "Python 3.11 is missing (Mac: brew install python@3.11, or install uv)"; exit 1; fi
  fi
  # The ordinary torch for Linux brings 3 GB for graphics cards nobody here has
  if [ "$(uname)" = Linux ]; then .venv-human/bin/python -m pip install -q torch torchaudio --index-url https://download.pytorch.org/whl/cpu; fi
  .venv-human/bin/python -m pip install -q qwen-tts==0.1.1 faster-whisper librosa
  echo '[{"who": "narr_human", "say": "Wait. Is that thing on?"}]' > "$try/human.lines.json"
  HF_HUB_DISABLE_XET=1 .venv-human/bin/python -W ignore perform.py "$try/human" "$try/human" --takes 1 2>"$try/human.log" | grep '^00' || { tail -5 "$try/human.log"; exit 1; }
fi
echo "ready. Use $(pwd)/.venv/bin/python for the scripts here"
