# Drawing a 3D film on Isaac's Mac

Isaac, Dec 29, 2026: 3D films are drawn on his Mac from now on. Its graphics chip needs a tenth of a second where the cloud needs a whole one, with the same settings. Voices, stills, sound and checks stay in the cloud. Only the drawing moves.

1. **In the cloud,** with the voices recorded and the stills judged: `make.py NAME OUT --send` writes `toycast/NAME.timing.json`. Commit it with `NAME.js` and `on_mac.sh` and push your own branch.
2. **On the Mac:** `start_remote_control` with folder `/Volumes/T9` and this, filled in, and nothing more:

   > Run this one command, let it finish (it can wait its turn for a while) and report its last line. Don't change, install or look at anything else. `curl` is not needed: `mkdir -p /Volumes/T9/Developer/halyard-draw && cd /Volumes/T9/Developer/halyard-draw && { [ -d repo/.git ] || git clone -q --depth 1 --filter=blob:none --no-checkout https://github.com/GoldenRodger5/Halyard.git repo; } && git -C repo fetch -q --depth 1 origin BRANCH && git -C repo show FETCH_HEAD:packages/marketing/toycast/on_mac.sh > on_mac.sh && bash on_mac.sh BRANCH NAME`

   End your turn; the answer wakes you. It says `DONE` with a path, or `FAILED` with the reason.
3. **Back:** `stop_remote_control`, then the folder tools work: ask once for `/Volumes/T9/Developer/halyard-draw/out` (read only), `device_stage_files` the film, and `make.py NAME OUT --back FILE` adds the sound, runs the checks and makes the packet.

**Turns.** `on_mac.sh` draws one film at a time: a second one waits up to half an hour, and a turn left behind by a dead run is cleared. It also waits up to ten minutes for an Xcode build. So several threads may start it without asking each other. Never run `shoot.mjs` for a whole film there by hand.

**When the Mac is off, asleep or T9 is not plugged in,** Remote Control does not start or does not answer. Don't wait for hours: `make.py NAME OUT --film` still draws in the cloud, in about twenty minutes, and say so.
