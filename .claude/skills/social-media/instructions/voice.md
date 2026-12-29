---
id: voice
when: somebody speaks
---
# Voices

Read `voice-editor` for narration and `animated-series` for acted characters. The rules that decide whether it sounds alive:

- One voice belongs to one show. Look in `packages/marketing/scene3d/shows/` and the app's kit first. A new show gets a new voice.
- Write **who is speaking, to whom, in what state** beside every line. "Tired, dry, to a friend at the fridge" beats "sad".
- The owner's choice of narrator, when there is one, wins over everything here.
- Record at least six takes of every line that matters (`--takes 6`; the programs default to three or four), three of the rest; keep the one the listener program understands and whose pitch moves most.
- Never stretch or squeeze a recording. Change the words, or record again.
- Cut by the times a recogniser hears, not the times the voice program reports.
- Shouts are louder than asides. Overlap interruptions by a tenth of a second.
- The recogniser that picks takes can be fooled ("I'm the human" for "I'm cumin"). Names, brands and odd words get a second listener: `check_film.py --ears`.
- Acted voices need about 4.5 GB of memory: nothing else heavy at the same time. On a busy machine set `OMP_NUM_THREADS=1`; it was twenty times quicker. Allow a minute or two a line.
- Captions come from the final recording, checked word for word against it. Record again, check again.
- Hold two seconds after the last word.

Use the free voices in `tools.md`. The paid voice is kept for things the owner names.
