/**
 * Starting points: looks and kinds of post. Never a limit, because every pick can be changed in words and
 * both lists take anything typed. `minutes` is the skill's own number where it has one, else a guess for 15 seconds; a look without a sample has not been made here yet.
 */
export type Made = 'drawn' | 'paper' | 'clay' | 'felt' | 'puppet' | '3d' | 'real' | 'type';
export type Mood = 'funny' | 'calm' | 'dramatic' | 'cozy' | 'strange';
export interface Look { id: string; name: string; made: Made; moods: Mood[]; minutes: number; line: string; sample?: boolean; /** Its id in the skill's own catalog. Without one it travels as words. */ skill?: string }

export const MADE: Record<Made, string> = { drawn: 'Drawn', paper: 'Paper', clay: 'Clay', felt: 'Felt and wool', puppet: 'Puppets', '3d': '3D', real: 'Real pictures', type: 'Words that move' };
export const MOODS: Record<Mood, string> = { funny: 'Funny', calm: 'Calm', dramatic: 'Dramatic', cozy: 'Cozy', strange: 'Strange' };

const look = (id: string, name: string, made: Made, moods: Mood[], minutes: number, line: string, skill?: string, sample = false): Look => ({ id, name, made, moods, minutes, line, skill, sample });
export const LOOKS: Look[] = [
  look('quick', 'Quick cartoon', 'drawn', ['funny'], 30, 'Loose lines, fast jokes', 'quick-doodle', true),
  look('clay', 'Handmade clay', 'clay', ['funny', 'cozy'], 45, 'Thumbprints and all', 'clay', true),
  look('felt', 'Fuzzy felt', 'felt', ['cozy', 'calm'], 45, 'Stitched people in a wool world', 'felt', true),
  look('bold', 'Bold cartoon', 'drawn', ['funny', 'dramatic'], 45, 'Thick shapes, big faces', 'bold-cartoon', true),
  look('ink', '1930s ink', 'drawn', ['funny', 'strange'], 45, 'Rubber arms, film scratches', 'ink-1930s', true),
  look('paper', 'Cut paper', 'paper', ['cozy', 'funny'], 45, 'Scissors, layers, real shadows', 'cut-paper', true),
  look('gloss', 'Glossy 3D', '3d', ['cozy', 'dramatic'], 240, 'Soft light, shiny things', 'glossy-3d', true),
  look('phone', 'App on a 3D phone', '3d', ['calm'], 20, 'Your real screens, slowly turning', 'phone-studio', true),
  look('demo', 'App demo', 'real', ['calm'], 30, 'One feature, shown properly', 'app-recording', true),
  look('tip', 'Photo tip', 'real', ['calm'], 15, 'One picture, one useful thing', 'object-still', true),
  look('mood', 'Nature film', 'real', ['calm', 'dramatic'], 40, 'Quiet voice, slow pictures', undefined, true),
  look('game', 'Play along', 'type', ['funny'], 20, 'The viewer has to guess', 'living-page', true),
  look('toycast', 'Toy people', '3d', ['funny', 'cozy'], 90, 'Round faces, grown-up trouble', 'toy-cast'),
  look('folded', 'Folded 3D people', '3d', ['funny', 'strange'], 90, 'Flat planes, low warm sun', 'folded-3d'),
  look('blockduo', 'Block duo', '3d', ['funny'], 90, 'One doubts, one shows', 'block-duo'),
  look('stick', 'Stick figures', 'drawn', ['funny'], 20, 'One rants, or one explains it all', 'stick-figures'),
  look('foodtalk', 'Talking food', '3d', ['funny'], 90, 'It tells you off, then helps', 'talking-food'),
  look('puppet-film', 'Puppet feature film', 'puppet', ['dramatic', 'cozy'], 240, 'Tiny costumes, painted skies, moved by hand'),
  look('watercolor', 'Watercolor storybook', 'drawn', ['calm', 'cozy'], 45, 'Paint that spreads as you watch'),
  look('woodcut', 'Woodcut', 'drawn', ['dramatic', 'strange'], 35, 'Two inks and deep cuts'),
  look('noir', 'Ink noir', 'drawn', ['dramatic', 'funny'], 35, 'Venetian blinds, long shadows'),
  look('comic', 'Comic pages', 'drawn', ['funny', 'dramatic'], 35, 'Panels that slam in'),
  look('anime', 'Hand-drawn anime', 'drawn', ['dramatic', 'calm'], 60, 'Wind, clouds, one long look'),
  look('chalk', 'Chalkboard', 'drawn', ['calm', 'funny'], 25, 'Drawn and smudged in front of you'),
  look('pencil', 'Flipbook pencil', 'drawn', ['cozy', 'funny'], 25, 'A doodle in the corner of a page'),
  look('shadow', 'Shadow puppets', 'paper', ['dramatic', 'calm'], 35, 'Black shapes, one lamp', 'shadow-puppets', true),
  look('popup', 'Pop-up book', 'paper', ['cozy', 'dramatic'], 60, 'Pages fold up into places'),
  look('collage', 'Magazine collage', 'paper', ['strange', 'funny'], 35, 'Old photos with new mouths'),
  look('embroidery', 'Embroidery', 'felt', ['calm', 'cozy'], 50, 'Drawn one stitch at a time'),
  look('knit', 'Knitted world', 'felt', ['cozy'], 75, 'Everything is a sweater'),
  look('miniature', 'Tiny model set', '3d', ['calm', 'cozy'], 90, 'A town that fits on a table', 'miniature', true),
  look('lowpoly', 'Old video game', '3d', ['funny', 'strange'], 60, 'Chunky shapes, big pixels'),
  look('pixel', 'Pixel game', 'drawn', ['funny'], 30, 'Sixteen colors and a jump button'),
  look('glass', 'Stained glass', 'drawn', ['dramatic', 'calm'], 45, 'Lead lines, moving sun'),
  look('blueprint', 'Exploded drawing', 'drawn', ['calm'], 35, 'How it works, piece by piece'),
  look('poster', 'Big type', 'type', ['dramatic', 'funny'], 25, 'Only words, perfectly timed'),
  look('letters', 'Letters as characters', 'type', ['funny', 'strange'], 30, 'The words act it out'),
  look('vhs', 'Home video tape', 'real', ['funny', 'strange'], 35, 'Tracking lines and a wrong date'),
  look('objects', 'Real things, drawn faces', 'real', ['funny'], 40, 'Eyes on a tomato'),
  look('satisfying', 'Satisfying loop', '3d', ['calm', 'strange'], 60, 'It never quite ends'),
];

export interface Kind { id: string; name: string; line: string; film: boolean; seconds?: number; skill?: string }
const kind = (id: string, name: string, line: string, seconds?: number, skill?: string): Kind => ({ id, name, line, film: seconds !== undefined, seconds, skill });
export const KINDS: Kind[] = [
  kind('video', 'video', 'Anything that moves', 15),
  kind('story', 'little story', 'A beginning, a turn and an ending', 30, 'story'),
  kind('episode', 'series episode', 'Same people, new trouble', 40),
  kind('trailer', 'trailer', 'Makes them want the rest', 45, 'trailer'),
  kind('demo', 'app demo', 'One feature from your real app', 25, 'demo'),
  kind('loop', 'endless loop', 'The end is the beginning', 8),
  kind('joke', 'one-joke video', 'Set up, wait, land it', 10, 'joke'),
  kind('game', 'play-along', 'The viewer guesses before the answer', 25, 'game'),
  kind('scene', 'film scene', 'A mood, a flight, a chase', 12, 'scene'),
  kind('explainer', 'explainer', 'How it works, or how it began', 45, 'explainer'),
  kind('tip', 'useful tip', 'A question, one answer, the reason', 15, 'tip'),
  kind('howto', 'how-to', 'One thing, done properly', 25),
  kind('before', 'before and after', 'Two states, one cut', 12),
  kind('ranking', 'ranking', 'Worst to best, with opinions', 30),
  kind('song', 'music video', 'Cut to a real track', 30),
  kind('news', 'fake news report', 'Serious voice, silly subject', 25),
  kind('letter', 'read-aloud letter', 'A voice and one picture', 30),
  kind('carousel', 'carousel', 'Pictures to swipe through', undefined, 'carousel'),
  kind('comic', 'comic strip', 'Four panels, one laugh'),
  kind('picture', 'single picture', 'One image and a caption', undefined, 'picture'),
  kind('meme', 'meme', 'A picture everyone gets at once'),
  kind('chart', 'chart or fact', 'One number worth sharing'),
  kind('quiz', 'quiz post', 'They answer in the comments'),
  kind('text', 'text post', 'Only words, best on X', undefined, 'words'),
  kind('thread', 'thread', 'A few posts that lead somewhere'),
  kind('other', 'something else', 'Describe it in your own words', 15),
];
/** Who tells it. The ids are the free voices the skill already reads with; `public/voices` holds one spoken line of each. */
export const VOICES: Array<{ id: string; name: string; line: string }> = [
  { id: 'bm_george', name: 'a calm British man', line: 'Dry and unhurried' },
  { id: 'bm_fable', name: 'a British storyteller', line: 'Good for once upon a time' },
  { id: 'bf_emma', name: 'a clear British woman', line: 'Crisp and friendly' },
  { id: 'am_michael', name: 'a friendly American man', line: 'Like a neighbor explaining' },
  { id: 'am_puck', name: 'a playful young man', line: 'Quick, for jokes' },
  { id: 'am_onyx', name: 'a deep American man', line: 'Slow, for trailers' },
  { id: 'af_heart', name: 'a warm American woman', line: 'Soft and close' },
  { id: 'af_bella', name: 'a lively American woman', line: 'Bright, for demos' },
  { id: 'af_nicole', name: 'a whisper', line: 'Right by your ear' },
];
export const TELLERS = [
  { id: 'auto', name: 'whoever fits best', line: "The app's usual voice, or one that suits the idea" },
  { id: 'cast', name: 'the characters', line: 'They talk to each other, nobody explains' },
  { id: 'none', name: 'nobody', line: 'Only music, sounds and words on screen' },
];
export const tellerName = (id: string) => (id === 'mine' ? 'your recording' : [...TELLERS, ...VOICES].find((v) => v.id === id)?.name ?? 'whoever fits best');
export const kindOf = (id: string) => KINDS.find((k) => k.id === id) ?? KINDS[0]!;
export const isFilm = (id: string) => kindOf(id).film;
export const lookOf = (id: string | null) => LOOKS.find((l) => l.id === id) ?? null;
export const howLong = (minutes: number) => (minutes >= 90 ? `${Math.round(minutes / 30) / 2} hours` : `${minutes} minutes`);

/** Filled-in examples to change, from the skill's own templates. They sit after the owner's templates and never narrow a request. */
export const STARTERS: Array<{ id: string; name: string; draft: { kind: string; look: string | null; seconds: number | null; words: string; lookWords?: string; see?: 'look'; platforms?: Array<'instagram'> } }> = [
  { id: 'flight', name: 'A flight, as a miniature', draft: { kind: 'scene', look: 'miniature', seconds: 13, words: 'A small child in a knitted hat on the back of a leaf-winged creature with bark scales, flying from an autumn forest up into wool clouds at sunset. Four shots: at us, beside them, up through, and one wide quiet one.' } },
  { id: 'argument', name: 'Two people, mid-argument', draft: { kind: 'story', look: 'quick', seconds: 35, words: 'A divorced couple dividing the kitchen are already arguing about one good pan. It is really about who gets to feel at home. One quiet beat with the music off, then a last line nobody expects.' } },
  { id: 'need', name: 'The moment somebody needs it', draft: { kind: 'demo', look: 'demo', seconds: 25, words: "A guest says at the door that they don't eat eggs. The real app rewrites the cake without eggs. End on the cake in their hands, not on the logo." } },
  { id: 'question', name: 'One question, one answer', draft: { kind: 'tip', look: 'tip', seconds: 14, words: 'How do I halve three quarters of a cup? Show the wrong habit happening, then the answer, six tablespoons, then why in one line.' } },
  { id: 'round', name: 'Beat the round', draft: { kind: 'game', look: 'game', seconds: 75, words: 'Five rounds of guessing the hidden rule from three words, easy to nearly impossible. The rule in six words. A kind, funny verdict for each score out of 5.' } },
  { id: 'send', name: 'A comic to send to one person', draft: { kind: 'carousel', look: 'quick', seconds: null, platforms: ['instagram'], words: 'Six drawings about pretending you were not asleep when they phone. The punchline alone on the last. Somebody should think of one friend and send it.' } },
  { id: 'told', name: 'A friend tells you what happened', draft: { kind: 'story', look: 'toycast', seconds: 60, words: "One voice, present tense: it's eleven at night and I'm telling my plant about my boss. It gets worse one logical step at a time, because the neighbour has heard everything since March. The wall keeps coming back, and the last line turns the first one around. A new picture for each phrase." } },
  { id: 'duo', name: 'One doubts, one shows', draft: { kind: 'explainer', look: 'blockduo', seconds: 50, words: 'I threw out half my fridge again. A yellow basket on legs answers in three numbered steps, and the person objects before each one. Forty dollars is counted out behind them, one coin at a time.' } },
  { id: 'rant', name: 'A rant beside somebody who stares', draft: { kind: 'joke', look: 'stick', seconds: 40, words: 'In a laundromat at night, one figure complains about people who ask how you are and do not wait for the answer, more and more official. The other only stares. The topic stays on screen the whole time.' } },
  { id: 'every', name: 'Every one of them, in a minute', draft: { kind: 'explainer', look: 'stick', seconds: 60, words: 'A small presenter explains every way to order an egg. First the rule behind them: was it flipped, and how runny is the yolk. Then each one, a new drawing for every phrase. End on a card worth saving.' } },
  { id: 'food', name: 'The food tells you off', draft: { kind: 'tip', look: 'foodtalk', seconds: 30, words: 'An onion, a loaf of bread and a tomato each stand where the mistake happens and tell the viewer off, then give one tip that is true and has a source. One picture for each.' } },
  { id: 'new-look', name: 'A look nobody has used', draft: { kind: 'story', look: null, seconds: 30, see: 'look', words: 'The last leaf on a tree refuses to let go.', lookWords: 'Shadow puppets on wet paper, lit by one lantern' } },
];
