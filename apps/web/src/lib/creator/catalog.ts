/**
 * Starting points: looks and kinds of post. Never a limit, because every pick can be changed in words and
 * both lists take anything typed. `minutes` is a guess for 15 seconds; a look without a sample has not been made here yet.
 */
export type Made = 'drawn' | 'paper' | 'clay' | 'felt' | 'puppet' | '3d' | 'real' | 'type';
export type Mood = 'funny' | 'calm' | 'dramatic' | 'cozy' | 'strange';
export interface Look { id: string; name: string; made: Made; moods: Mood[]; minutes: number; line: string; sample?: boolean }

export const MADE: Record<Made, string> = { drawn: 'Drawn', paper: 'Paper', clay: 'Clay', felt: 'Felt and wool', puppet: 'Puppets', '3d': '3D', real: 'Real pictures', type: 'Words that move' };
export const MOODS: Record<Mood, string> = { funny: 'Funny', calm: 'Calm', dramatic: 'Dramatic', cozy: 'Cozy', strange: 'Strange' };

const look = (id: string, name: string, made: Made, moods: Mood[], minutes: number, line: string, sample = false): Look => ({ id, name, made, moods, minutes, line, sample });
export const LOOKS: Look[] = [
  look('quick', 'Quick cartoon', 'drawn', ['funny'], 25, 'Loose lines, fast jokes', true),
  look('clay', 'Handmade clay', 'clay', ['funny', 'cozy'], 75, 'Thumbprints and all', true),
  look('felt', 'Fuzzy felt', 'felt', ['cozy', 'calm'], 75, 'Stitched people in a wool world', true),
  look('bold', 'Bold cartoon', 'drawn', ['funny', 'dramatic'], 35, 'Thick shapes, big faces', true),
  look('ink', '1930s ink', 'drawn', ['funny', 'strange'], 30, 'Rubber arms, film scratches', true),
  look('paper', 'Cut paper', 'paper', ['cozy', 'funny'], 30, 'Scissors, layers, real shadows', true),
  look('gloss', 'Glossy 3D', '3d', ['cozy', 'dramatic'], 180, 'Soft light, shiny things', true),
  look('phone', 'App on a 3D phone', '3d', ['calm'], 40, 'Your real screens, slowly turning', true),
  look('demo', 'App demo', 'real', ['calm'], 45, 'One feature, shown properly', true),
  look('tip', 'Photo tip', 'real', ['calm'], 25, 'One picture, one useful thing', true),
  look('mood', 'Nature film', 'real', ['calm', 'dramatic'], 40, 'Quiet voice, slow pictures', true),
  look('game', 'Play along', 'type', ['funny'], 35, 'The viewer has to guess', true),
  look('puppet-film', 'Puppet feature film', 'puppet', ['dramatic', 'cozy'], 240, 'Tiny costumes, painted skies, moved by hand'),
  look('watercolor', 'Watercolor storybook', 'drawn', ['calm', 'cozy'], 45, 'Paint that spreads as you watch'),
  look('woodcut', 'Woodcut', 'drawn', ['dramatic', 'strange'], 35, 'Two inks and deep cuts'),
  look('noir', 'Ink noir', 'drawn', ['dramatic', 'funny'], 35, 'Venetian blinds, long shadows'),
  look('comic', 'Comic pages', 'drawn', ['funny', 'dramatic'], 35, 'Panels that slam in'),
  look('anime', 'Hand-drawn anime', 'drawn', ['dramatic', 'calm'], 60, 'Wind, clouds, one long look'),
  look('chalk', 'Chalkboard', 'drawn', ['calm', 'funny'], 25, 'Drawn and smudged in front of you'),
  look('pencil', 'Flipbook pencil', 'drawn', ['cozy', 'funny'], 25, 'A doodle in the corner of a page'),
  look('shadow', 'Shadow puppets', 'paper', ['dramatic', 'calm'], 35, 'Black shapes, one lamp'),
  look('popup', 'Pop-up book', 'paper', ['cozy', 'dramatic'], 60, 'Pages fold up into places'),
  look('collage', 'Magazine collage', 'paper', ['strange', 'funny'], 35, 'Old photos with new mouths'),
  look('embroidery', 'Embroidery', 'felt', ['calm', 'cozy'], 50, 'Drawn one stitch at a time'),
  look('knit', 'Knitted world', 'felt', ['cozy'], 75, 'Everything is a sweater'),
  look('miniature', 'Tiny model set', '3d', ['calm', 'cozy'], 120, 'A town that fits on a table'),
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

export interface Kind { id: string; name: string; line: string; film: boolean; seconds?: number }
const kind = (id: string, name: string, line: string, seconds?: number): Kind => ({ id, name, line, film: seconds !== undefined, seconds });
export const KINDS: Kind[] = [
  kind('video', 'video', 'Anything that moves', 15),
  kind('story', 'little story', 'A beginning, a turn and an ending', 30),
  kind('episode', 'series episode', 'Same people, new trouble', 40),
  kind('trailer', 'trailer', 'Makes them want the rest', 45),
  kind('demo', 'app demo', 'One feature from your real app', 25),
  kind('loop', 'endless loop', 'The end is the beginning', 8),
  kind('joke', 'one-joke video', 'Set up, wait, land it', 10),
  kind('game', 'play-along', 'The viewer guesses before the answer', 25),
  kind('howto', 'how-to', 'One thing, done properly', 25),
  kind('before', 'before and after', 'Two states, one cut', 12),
  kind('ranking', 'ranking', 'Worst to best, with opinions', 30),
  kind('song', 'music video', 'Cut to a real track', 30),
  kind('news', 'fake news report', 'Serious voice, silly subject', 25),
  kind('letter', 'read-aloud letter', 'A voice and one picture', 30),
  kind('carousel', 'carousel', 'Pictures to swipe through'),
  kind('comic', 'comic strip', 'Four panels, one laugh'),
  kind('picture', 'single picture', 'One image and a caption'),
  kind('meme', 'meme', 'A picture everyone gets at once'),
  kind('chart', 'chart or fact', 'One number worth sharing'),
  kind('quiz', 'quiz post', 'They answer in the comments'),
  kind('text', 'text post', 'Only words, best on X'),
  kind('thread', 'thread', 'A few posts that lead somewhere'),
  kind('other', 'something else', 'Describe it in your own words', 15),
];
export const kindOf = (id: string) => KINDS.find((k) => k.id === id) ?? KINDS[0]!;
export const isFilm = (id: string) => kindOf(id).film;
export const lookOf = (id: string | null) => LOOKS.find((l) => l.id === id) ?? null;
export const howLong = (minutes: number) => (minutes >= 90 ? `${Math.round(minutes / 30) / 2} hours` : `${minutes} minutes`);
