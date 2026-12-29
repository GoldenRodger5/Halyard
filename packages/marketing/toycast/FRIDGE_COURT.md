# Fridge Court: state and how to finish a case

Two people who share a kitchen go to court over food. The judge is their own fridge. Block people, under a minute, a vote and then the app at the end.

**State, December 29, 2026, 5:35 PM ET.** The pictures and the look of case 1 are approved; its voices must be smoother. Cases 2 to 7 are written and built (`fridge_court_2..7.js`, `.lines.json`) and were judged only on rough pictures with made-up timing. No final voices and no final film exist for any case yet.

| Case | Title | Posts | Hand over by (ET) |
|---|---|---|---|
| 1 | The last sip | Dec 30 | Dec 30, 6 PM |
| 2 | The dinner party | Dec 31 | Dec 31, 2:45 PM |
| 3 | The other store | Jan 1 | Jan 1, 4 PM |
| 4 | The resolution | Jan 2 | Jan 2, 2:45 PM |
| 5 | The ex's hot sauce | Jan 3 | Jan 3, 4 PM |
| 6 | Eleven mustards | Jan 4 | Jan 4, 2:45 PM |
| 7 | His mother's casserole | Jan 5 | Jan 5, 4 PM |

If case 1 is late, every case moves one day.

**To finish a case** (from this folder, `P=../scene3d/.venv/bin/python`):
1. Once: `../scene3d/setup.sh --human`. Voices are `../scene3d/voices/WHO.wav` with the words in `WHO.txt` (README, "The human voices"). The people here: `judge_fridge`, `dana`, `marcus`, and `lorraine` in case 7. One without a `.txt` is still the old robotic voice.
2. `$P make.py fridge_court_N OUT --voices`, about a minute a line, one recording at a time.
3. `$P make.py fridge_court_N OUT --stills`, now with real timing. Look at every shot: hands on things, nobody too close, captions inside x 90 to 890 and y 250 to 1480. Not yet seen: the peas opening in case 4, the first hot dog in case 6, the new receipt in case 3.
4. `--send`, commit, push, then draw on the Mac as `docs/DRAW_ON_THE_MAC.md` says, and `--back FILE`.
5. Look over the packet, then hand over film, cover, captions per platform, YouTube title and a comment to pin. Nothing in the posting queue is changed from here.

Shared parts are in `fridge_court.js`; the ending card is `pantrylark_card.js`. Copy case 5 to start a new one.
