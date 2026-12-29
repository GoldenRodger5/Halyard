"""The example in flat/pip/CARD.md: a mug, and the tea bag somebody forgot. Copy it, then replace everything in it."""
from kit import Cut, Mouths

FPS = 24
TITLE = 'Five Minutes'
TEXT = ['You said five minutes!', 'And how long has it been?', "It's Thursday!", "I'm getting stronger."]
AT = [0.3, 2.0, 3.6, 5.6]  # story time: rough is fine, `Cut` moves everything to fit the voices
LINES = list(zip(AT, TEXT))
say = Mouths('example', LINES, {0: 'mug', 1: 'teabag', 2: 'mug', 3: 'teabag'})
NOTES = []
SHOTS = [(name, a, b, lambda s, t: None) for name, a, b in [('fight', 0.0, 3.5), ('thursday', 3.5, 5.0), ('stronger', 5.0, 8.0)]]
END = 8.0
# One gap a line: under 0.15 an argument, 0.3 a normal turn, over 0.6 a held beat, below zero talks over. `beats` pins a cut the same way
cut = Cut(say, start=0.2, gaps=[0.0, 0.05, 0.0, 0.3], beats={3.5: 0.02, 5.0: 0.3})
LINES, SHOTS, NOTES, END = cut.apply(LINES, SHOTS, NOTES, END)
END = LINES[-1][0] + len(say.lines[-1][2]) / 24 + 1.0  # one second after the last word

UNDERSTAND = ['A tea bag was forgotten in a mug for days', 'The mug is angry and the tea bag enjoys it']  # what a stranger must say back
FACTS = 'none'  # or 'facts/NAME.md' with sources
TRACK = 'tough'


def cues(real):
    """Every sound is a recording of a real thing, placed where it is seen. Times here are film times, so go through cut.story."""
    at = lambda t, name, db=0.0: real.at(cut.story(t), name, db)
    shot = {s[0]: s[1] for s in SHOTS}
    real.music(cut.story(0), cut.story(shot['stronger']), -6)
    at(shot['thursday'], 'bench-thud', -8)
    at(shot['stronger'] + 0.05, 'cricket', -10)
