#!/bin/bash
# bash on_mac.sh BRANCH NAME : draws toycast/NAME.js from BRANCH with this Mac's graphics chip and leaves
# /Volumes/T9/Developer/halyard-draw/out/NAME.mp4, without sound. One film at a time: a second one waits its turn.
# The way there and back is docs/DRAW_ON_THE_MAC.md. Nothing outside halyard-draw is touched.
set -uo pipefail
branch=$1 name=$2 base=${HALYARD_DRAW:-/Volumes/T9/Developer/halyard-draw}
[[ $name =~ ^[a-z0-9_]+$ ]] || { echo "FAILED: odd name"; exit 1; }
export PATH="$(ls -d "$HOME"/.nvm/versions/node/v2[2-9]*/bin 2>/dev/null | tail -1):/opt/homebrew/bin:/usr/local/bin:$PATH"
mkdir -p "$base/out"
fail() { echo "FAILED: $1"; exit 1; }
# whose turn it is
for i in $(seq 180); do
  mkdir "$base/turn" 2>/dev/null && break
  owner=$(cat "$base/turn/pid" 2>/dev/null) && [ -n "$owner" ] && ! kill -0 "$owner" 2>/dev/null && { rm -rf "$base/turn"; continue; }
  [ "$i" = 1 ] && echo "waiting for another film"
  [ "$i" = 180 ] && fail "another film held the Mac for half an hour"
  sleep 10
done
echo $$ > "$base/turn/pid"; trap 'rm -rf "$base/turn"' EXIT
for i in $(seq 60); do pgrep -x xcodebuild >/dev/null || break; [ "$i" = 1 ] && echo "waiting for an Xcode build, ten minutes at most"; sleep 10; done
start=$(date +%s) repo=$base/repo
[ -d "$repo/.git" ] || git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/GoldenRodger5/Halyard.git "$repo" || fail "clone"
cd "$repo" && git fetch -q --depth 1 origin "$branch" && git checkout -qf --detach FETCH_HEAD || fail "fetch $branch"
at=packages/marketing/node_modules
if [ ! -e "$at/playwright" ]; then
  mods=$(cat "$base/node_modules.txt" 2>/dev/null)
  [ -d "$mods/playwright" ] || mods=$(find /Volumes/T9 -maxdepth 7 -path "$base" -prune -o -path "*/$at" -prune -print 2>/dev/null | while read -r d; do [ -d "$d/playwright" ] && [ -d "$d/@remotion/bundler" ] && echo "$d" && break; done)
  [ -d "$mods/playwright" ] || fail "no Halyard checkout with node_modules on T9"
  echo "$mods" > "$base/node_modules.txt"; rm -f "$at"; ln -s "$mods" "$at"
fi
cd packages/marketing/toycast; [ -f "$name.js" ] && [ -f "$name.timing.json" ] || fail "$name.js or $name.timing.json is not on $branch"
shots=$base/shots; rm -rf "$shots"; mkdir -p "$shots"
for try in 1 2; do
  for i in 0 1 2; do caffeinate -i node shoot.mjs "$shots" --film "$name" --timing "$name.timing.json" --samples "${SAMPLES:-8}" --fine "${FINE:-0.7}" --part $i/3 > "$base/draw_$i.log" 2>&1 & done; wait
  want=$(node -p "Math.round(JSON.parse(require('fs').readFileSync('$name.timing.json')).T * 24)"); have=$(ls "$shots" | grep -c '^[0-9]*\.jpg$')
  [ "$have" = "$want" ] && break
done
[ "$have" = "$want" ] || { tail -5 "$base"/draw_?.log; fail "$have of $want pictures"; }
drawn=$(date +%s)
ffmpeg -y -v error -framerate 24 -i "$shots/%05d.jpg" -c:v libx264 -crf 17 -pix_fmt yuv420p -movflags +faststart "$base/out/$name.mp4" < /dev/null || fail "ffmpeg"
rm -rf "$shots"
echo "DONE $base/out/$name.mp4 $want pictures, drawn in $((drawn - start)) s, $(( $(date +%s) - start )) s with the video"
