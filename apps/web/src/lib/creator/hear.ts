/**
 * What a plain description already says: the app, the length, the places, the kind, the look, the voice, the first stop.
 * The sentence above the box follows it while someone types. Only what is plainly said counts, because a wrong catch is
 * worse than none, and anything picked by hand stays. Shapes and words only, safe in the browser.
 */
import type { Draft, Platform } from './contract';

export const HEARD = ['app', 'seconds', 'platforms', 'kind', 'look', 'voice', 'see'] as const;
export type HeardKey = (typeof HEARD)[number];
/** `guess` means the app was not named, only its subject was. A missing key means the words say nothing about it. */
export type Heard = Partial<Pick<Draft, HeardKey>> & { guess?: boolean };

type Says<T> = Array<[T, RegExp]>;
// "plat rant" and "plantrant" are the same app.
const APP_NAMES: Says<string> = [
  ['recipefix', /\breci?pe?\s?-?fix\b/], ['plantrant', /\bplan?t\s?-?\s?rant\b/], ['wordcrag', /\bword\s?-?crag\b/], ['pantrylark', /\bpantry\s?-?lark\b/],
  ['kinolog', /\bkino\s?-?log\b/], ['nutrivize', /\bnutri\s?-?vi[sz]e\b/], ['bodiivo', /\bbodii?vo\b/],
];
const APP_SUBJECTS: Says<string> = [
  ['plantrant', /\b(rant|vent|talk|confess|complain|rehears|practic|practis|tell|admit)\w*\b[^.!?]{0,60}\b(to|at|with)\b[^.!?]{0,20}\bplants?\b/], ['recipefix', /\b(recipes?|egg-free|gluten-free|dairy-free|cooking substitut\w+)\b/],
  ['wordcrag', /\bword game\b/], ['pantrylark', /\bpantry\b/], ['kinolog', /\b(movie|film) (diary|log)\b/], ['nutrivize', /\b(calorie|macro) (count|track)\w*/], ['bodiivo', /\bworkout (app|plan|log)\b/],
];
const PLACES: Says<Platform> = [['tiktok', /\btik\s?-?toks?\b/], ['instagram', /\b(instagram|insta|reels?)\b/], ['youtube', /\b(youtube|yt)\b/], ['x', /\b(twitter|tweets?|(?:on|for|to|and) x)(?=$|[\s.,!?])/]];
const KIND_WORDS: Says<string> = [
  ['carousel', /\bcarousel\b/], ['trailer', /\btrailer\b/], ['demo', /\b(app|product|feature) demo\b|\bdemo (video|of the app)\b/], ['explainer', /\bexplainer\b/], ['howto', /\bhow-?to (video|post)\b/],
  ['before', /\bbefore[- ]and[- ]after\b/], ['song', /\bmusic video\b/], ['comic', /\bcomic strip\b/], ['meme', /\bmeme\b/], ['loop', /\b(endless|seamless) loop\b/], ['quiz', /\bquiz post\b/],
  ['text', /\btext post\b/], ['thread', /\b(twitter|x) thread\b/], ['picture', /\b(single|one) (picture|image)\b|\b(picture|image) post\b/], ['episode', /\bseries episode\b/],
];
const LOOK_WORDS: Says<string> = [
  ['clay', /\bclay(mation)?\b(?! pots?\b)/], ['bold', /\bbold cartoons?\b/], ['quick', /\b(quick|doodle) cartoons?\b|\bdoodle style\b/], ['ink', /\b1930'?s (ink|cartoons?|style|animation)\b|\brubber[- ]hose\b/],
  ['felt', /\b(fuzzy|wool|needle) felt\b|\bfelt (puppets?|animation|world|style|characters?)\b/], ['shadow', /\bshadow puppets?\b/], ['paper', /\bcut[- ]paper\b|\bpaper cut-?outs?\b/], ['watercolor', /\bwatercolou?r (style|animation|storybook|look)\b|\bin watercolou?rs?\b/],
  ['anime', /\banime\b/], ['noir', /\bink noir\b|\bfilm noir\b/], ['chalk', /\bchalkboard (style|animation)\b/], ['popup', /\bpop-?up book\b/], ['collage', /\b(magazine )?collage style\b|\bmagazine collage\b/],
  ['embroidery', /\bembroider(y|ed) (style|animation|look)\b/], ['knit', /\bknitted (world|style|look|animation)\b/], ['pixel', /\bpixel (art|game|style)\b/], ['glass', /\bstained[- ]glass (style|animation|look)\b/],
  ['lowpoly', /\blow[- ]?poly\b/], ['woodcut', /\bwoodcut\b/], ['vhs', /\bvhs\b/], ['puppet-film', /\bpuppet (feature )?film\b/], ['gloss', /\bglossy 3d\b/], ['blueprint', /\bblueprint style\b/],
  ['toycast', /\b(toy|round) (people|characters?|cast)\b/], ['folded', /\bfolded[- ](3d|paper people)\b/], ['blockduo', /\bblock(y)? (duo|people|characters?|hosts?)\b/],
  ['stick', /\bstick[- ](figures?|man|men|people)\b/], ['foodtalk', /\btalking (food|fruits?|vegetables?|onions?)\b/],
];
const VOICE_WORDS: Says<string> = [
  ['none', /\b(no|without( a| any)?) (voice|voices|voice-?over|narration|talking|speech)\b/], ['cast', /\bno narrator\b|\bthey talk to each other\b|\bcharacters (do the )?talk(ing)?\b/],
  ['bm_fable', /\bbritish storyteller\b/], ['bf_emma', /\bbritish (woman|female)\b/], ['bm_george', /\bbritish (man|male|voice|narrator|narration)\b/], ['af_nicole', /\bwhisper(ed|ing) (voice|narrat\w+)\b/], ['am_onyx', /\bdeep (american )?(male )?voice\b/],
];
const STOP_WORDS: Says<Draft['see']> = [
  ['look', /\b(style|test pictures?) first\b/], ['plan', /\b(show me |see )?the (idea|plan|script) first\b/], ['rough', /\brough (cut |version )?first\b/], ['final', /\b(no rough|straight to (the )?(final|finished)|only the finished)\b/],
];

const first = <T,>(all: Says<T>, text: string) => all.find(([, r]) => r.test(text))?.[0];
/** "Not for RecipeFix" and "nothing like claymation" say what it is not, so they are not heard as a wish. */
const without = (text: string) => text.replace(/\b(not|isn't|never|nothing|unlike|instead of|rather than)\b(\s+(for|on|about|in|like|a|an|the))*\s+[\w'-]+(\s?(rant|fix|crag|lark|log))?/g, ' ');

/** The app a sentence names. "Like the RecipeFix one, but for PlantRant" means PlantRant. Two with no "for" are nobody's guess. */
export function namedApp(words: string): string | undefined {
  const text = without(words.toLowerCase()), named = APP_NAMES.filter(([, r]) => r.test(text)).map(([id]) => id);
  if (named.length < 2) return named[0];
  const meant = APP_NAMES.filter(([, r]) => new RegExp(`\\b(?:for|about) (?:my app |the app )?${r.source.replace(/^\\b/, '')}`).test(text)).map(([id]) => id);
  return meant.length === 1 ? meant[0] : undefined;
}

/** A length such as "about 20 seconds", "10-15 sec" or "half a minute". The longer one of two. Not a moment in the film, such as "at 5 seconds". */
export function saidSeconds(words: string): number | null {
  const text = words.toLowerCase().replace(/\b(at|after|in|every|last|first|for the first|wait|waits) \d{1,3}[\s-]*(s|secs?|seconds?)\b/g, ' ');
  if (/\bhalf a minute\b/.test(text)) return 30;
  if (/\b(a|one|1)[\s-]minute\b(?= (long|video|film|trailer|explainer|demo|story))/.test(text)) return 60;
  const m = /\b(\d{1,3})(?:\s*(?:-|–|to|or)\s*(\d{1,3}))?[\s-]*(?:s|secs?|seconds?)\b/.exec(text), n = m ? Number(m[2] ?? m[1]) : 0;
  return n >= 4 && n <= 180 ? n : null;
}

export function hear(words: string, own: Array<{ id: string; name: string }> = []): Heard {
  const text = without(words.toLowerCase().replace(/[’‘]/g, "'")), out: Heard = {};
  const app = /\b(no app|not for (an|any) app|without an app)\b/i.test(words) ? null : namedApp(words), subject = app === undefined ? APP_SUBJECTS.filter(([, r]) => r.test(text)) : [];
  if (app !== undefined) out.app = app;
  else if (subject.length === 1 && APP_NAMES.every(([, r]) => !r.test(text))) { out.app = subject[0]![0]; out.guess = true; }
  const seconds = saidSeconds(words), places = PLACES.filter(([, r]) => r.test(text)).map(([p]) => p);
  if (seconds) out.seconds = seconds;
  if (places.length) out.platforms = places;
  const kind = first(KIND_WORDS, text), mine = own.find((s) => s.name.length > 3 && text.includes(s.name.toLowerCase()));
  const look = mine?.id ?? first(LOOK_WORDS, text), voice = first(VOICE_WORDS, text), see = first(STOP_WORDS, text);
  if (kind) out.kind = kind;
  if (look) out.look = look;
  if (voice) out.voice = voice;
  if (see) out.see = see;
  return out;
}
