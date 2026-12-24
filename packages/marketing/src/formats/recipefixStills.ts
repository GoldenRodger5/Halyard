import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { BandLine, Block, DeckSlide, RfImageSpec, Shot } from '../../video/RfStills.js';
import { requireBrand, requireFormatOwner, type BrandId } from '../brandKit.js';
import { gitBytes, openStudio, renderStills, writeJson, type Studio } from '../studio.js';
import { studioFontAssets } from '../studioFonts.js';
import { REPO_ROOT } from '../runContext.js';
import { CP_PAIRS, CP_STEP_AFTER, CP_STEP_BEFORE, CP_STEP_HI, PACK, X_POSTS, claimsAll, stageScreens } from './recipefixMedia.js';

/** RecipeFix stills, round two (2026-12-08): carousels C1 and C2 (v2), C3 and C4 (new), four single images and the X posts.
 * Claims come only from the evidence pack. Recorded text is verbatim (a card may trim it, never reword it). No model call, no network at render time.
 */
const NATIVE = '/Volumes/T9/RecipeFix-Launch/native140-capture-20261129/native-captures';
const LANDING = '/Users/isaacmineo/PROJECT_2025/rf-landing-20261207';
const MEDIA = process.env.MK_STILLS_OUT || '/Volumes/T9/Halyard-media';
const CWAI_MP4 = `${LANDING}/public/media/landing/cook-with-ai-demo.mp4`;
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');
const N = { w: 1206, h: 2622 }, IPAD = { w: 2064, h: 2752 }, CW = { w: 720, h: 1564 };
const MARK = 'brand/recipefix-mark-512.png';

// ---------------------------------------------------------------------------------------------------------------------------------
// Recorded and fetched text
// ---------------------------------------------------------------------------------------------------------------------------------
/** landingRealResult.ts, verbatim (captured 2026-11-13). */
const PANKO_REASON = 'Gluten-free panko replaces wheat breadcrumbs while preserving the crunchy crust.';
const STEP_NOTE = 'Plan on three batches rather than two, keeping the same time per batch; check the coating early and lower the heat if the gluten-free crumbs brown too quickly.';
/** The sample week, run through the product's own consolidatePlan (src/lib/mealPlan.ts at origin/main): 41 source lines, merged by aisle. */
const MERGED_ROWS = [
  { qty: '3', name: 'lemons', from: 'From 3 dinners: Lemon Herb Roast Chicken, Garlic Shrimp Spaghetti, Pan-Seared Salmon with Cucumber Salsa' },
  { qty: '13 cloves', name: 'garlic', from: 'From 3 dinners: Lemon Herb Roast Chicken, Garlic Shrimp Spaghetti, Sweet Potato Black Bean Tacos' },
  { qty: '¾ tsp', name: 'black pepper', from: 'From 2 dinners: Lemon Herb Roast Chicken, Pan-Seared Salmon with Cucumber Salsa' },
];
/** The same consolidatePlan output, every line, grouped by the product's own aisle (29 lines from the 41 source lines). Lines are verbatim `display` strings. */
const AISLES = [
  { name: 'Produce', col: 0 as const, lines: ['3 lemons', '4 sprigs rosemary', '6 sprigs thyme', '13 cloves garlic', '1 1/2 cups cherry tomatoes, halved', '1 bunch parsley', '2 medium sweet potatoes', '2 limes', '1 ripe avocado', '1 bunch cilantro', '1/2 English cucumber', '1 ripe tomato', '1/4 red onion', '1 bunch dill', '2 cups baby spinach'] },
  { name: 'Protein', col: 1 as const, lines: ['1 whole chicken', '1 lb large shrimp, peeled and deveined', '2 skin-on salmon fillets (5 to 6 oz each, about 1 inch thick)'] },
  { name: 'Pantry', col: 1 as const, lines: ['10 tbsp olive oil', '12 oz spaghetti', '1 (15-oz) can black beans, drained and rinsed'] },
  { name: 'Spices', col: 1 as const, lines: ['3 ¾ tsp kosher salt', '¾ tsp black pepper', '1/2 teaspoon chili flakes', '1 teaspoon smoked paprika', '1 teaspoon ground cumin', 'Pinch of kosher salt'] },
  { name: 'Bakery', col: 0 as const, lines: ['8 small corn tortillas'] },
  { name: 'Other', col: 0 as const, lines: ['1/4 cup water'] },
];
const TYPESET_PILL = 'TYPESET EXAMPLE, NOT A SCREENSHOT';
/** King Arthur Baking, "How to reduce a recipe", 2020-11-23, fetched 2026-12-08 (verbatim fragments). */
export const KA = { id: 'kingArthurReduce', name: 'King Arthur Baking, How to reduce a recipe (published 2020-11-23; fetched 2026-12-08)', url: 'https://www.kingarthurbaking.com/blog/2020/11/23/how-to-reduce-a-recipe',
  quote: 'A standard large egg outside of its shell weighs about 50g. ... Lightly whisk the egg, then weigh out as much whisked egg as you need for your recipe. ... A good rule of thumb is to set your timer for half the amount of time called for in the original recipe.' };
const FINE_APP = 'Screens recorded from the real app (example kitchen). Text is from a recorded result of Nov 13, 2026.';

// ---------------------------------------------------------------------------------------------------------------------------------
// Staging: the real screens, plus the extra captures these decks use
// ---------------------------------------------------------------------------------------------------------------------------------
function stageStills(st: Studio) {
  const staged = stageScreens(st, false);
  const dir = path.join(st.pub, 'rf');
  copyFileSync(path.join(NATIVE, 'ipad140fixed-fixture-plan.png'), path.join(dir, 'ipadplan.png'));
  staged.push({ id: 'rf/ipadplan.png', sha256: sha(readFileSync(path.join(NATIVE, 'ipad140fixed-fixture-plan.png'))), licence: 'first-party app capture', provenance: `Real RecipeFix iPad app capture (build 140, seeded example kitchen), ${NATIVE}/ipad140fixed-fixture-plan.png; cropped only, below the week selector.` });
  for (const t of ['4', '8', '28', '24.6', '37']) {
    const out = path.join(dir, `cw-${t}.png`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', t, '-i', CWAI_MP4, '-frames:v', '1', out]);
    staged.push({ id: `rf/cw-${t}.png`, sha256: sha(readFileSync(out)), licence: 'first-party app recording', provenance: `Frame at ${t} s of ${CWAI_MP4}: the real Cook with AI web app in a phone-sized browser replaying the recorded 2026-11-25 evaluation (test package labels as inputs); not an iPhone recording; cropped only.` });
  }
  return staged;
}

// ---------------------------------------------------------------------------------------------------------------------------------
// Decks
// ---------------------------------------------------------------------------------------------------------------------------------
const phone = (src: string, y: number, h: number, marks?: Shot['marks']): Shot => ({ src: `rf/${src}.png`, srcW: N.w, srcH: N.h, crop: { x: 0, y, w: N.w }, h, ...(marks ? { marks } : {}) });
const cw = (t: string, y: number, h: number): Shot => ({ src: `rf/cw-${t}.png`, srcW: CW.w, srcH: CW.h, crop: { x: 0, y, w: CW.w }, h });
const endBlocks = (line: string, sub: string, extra?: string): Block[] => [
  { t: 'logo', mark: MARK, mt: 10 },
  { t: 'wordmark', size: 150, mt: 14 },
  { t: 'head', lines: [[{ t: line }]], size: 68, mt: 16 },
  { t: 'sub', text: sub, size: 42, color: '#2B1F19', mt: 24 },
  ...(extra ? [{ t: 'sub', text: extra, size: 40, mt: 12 } as Block] : []),
];
const cta = (fine: string, h = 400): NonNullable<DeckSlide['band']> => ({ tone: 'terra', h, align: 'center', lines: [{ text: 'recipefix.app', size: 76, serif: true }, { text: fine, size: 34, weight: 400, mt: 22, color: '#FFE9DA' }] });

export const DECK_C1: DeckSlide[] = [
  { kicker: 'One recorded adaptation', brand: false, blocks: [
    { t: 'head', lines: [[{ t: 'What changes' }], [{ t: 'when a recipe' }], [{ t: 'is adapted', em: true }]], size: 138, mt: 0 },
    { t: 'sub', text: 'Crispy Chicken Parmesan, gluten-free, for six instead of four.', size: 42, mt: 26 },
    { t: 'pair', old: CP_PAIRS[0]!.old, next: CP_PAIRS[0]!.next, oldSize: 58, nextSize: 72, mt: 40 },
  ], band: { tone: 'terra', h: 230, lines: [{ text: 'Swipe: the swaps, the amounts and one rewritten step.', size: 46 }] } },
  { kicker: 'Swaps', blocks: [
    { t: 'pair', old: CP_PAIRS[0]!.old, next: CP_PAIRS[0]!.next, oldSize: 78, nextSize: 104, mt: 14 },
    { t: 'pair', old: CP_PAIRS[1]!.old, next: CP_PAIRS[1]!.next, oldSize: 78, nextSize: 104, mt: 70 },
  ], band: { tone: 'ink', h: 300, lines: [{ text: 'From the recorded result', size: 34, color: '#E9C9B5' }, { text: PANKO_REASON, size: 42, weight: 400 }] } },
  { kicker: 'Amounts', blocks: [
    { t: 'pair', old: CP_PAIRS[2]!.old, next: CP_PAIRS[2]!.next, oldSize: 74, nextSize: 100, mt: 8 },
    { t: 'pair', old: '2 large eggs', next: '3 large eggs', oldSize: 74, nextSize: 100, mt: 60 },
    { t: 'pair', old: '3 tablespoons olive oil, divided', next: '4½ tablespoons olive oil, divided', oldSize: 74, nextSize: 100, mt: 60 },
  ], band: { tone: 'terra', h: 250, lines: [{ text: 'Every amount is rescaled from four servings to six.', size: 48 }] } },
  { kicker: 'The browning step, before', blocks: [
    { t: 'card', label: 'As written, for four', text: CP_STEP_BEFORE, size: 57, mt: 4 },
  ], band: { tone: 'ink', h: 400, lines: [{ text: 'Written for four.', size: 110, serif: true, italic: true }, { text: 'Four cutlets, two at a time.', size: 52, weight: 400 }] } },
  { kicker: 'The browning step, after', blocks: [
    { t: 'card', label: 'Rewritten for six', text: CP_STEP_AFTER, hi: CP_STEP_HI, tone: 'terra', size: 52, mt: 4 },
  ], band: { tone: 'terra', h: 360, lines: [{ text: 'The note on that step, from the recorded result', size: 34, color: '#FFE9DA' }, { text: STEP_NOTE, size: 38, weight: 400 }] } },
  { kicker: 'On the recipe in the app', blocks: [
    { t: 'shot', shot: phone('method', 990, 796), mt: 0 },
    { t: 'head', lines: [[{ t: 'Changed lines and rewritten steps are marked.' }]], size: 62, mt: 24 },
  ], band: { tone: 'terra', h: 170, lines: [{ text: 'Ingredients and steps, rewritten.', size: 60, serif: true }] } },
  { kicker: 'Adapt a recipe', center: true, brand: false, blocks: endBlocks('Ingredients and steps, rewritten.', 'Free, no account to start.'), band: cta(FINE_APP, 400) },
];

export const DECK_C2: DeckSlide[] = [
  { kicker: 'Plus · Plan', blocks: [
    { t: 'head', lines: [[{ t: 'One grocery list' }], [{ t: 'for the ' }, { t: 'week', em: true }]], size: 124, mt: 0 },
    { t: 'sub', text: 'Plan your week and turn it into one grocery list. Four dinners planned in the app: Crispy Gluten-Free Chicken Parmesan, Creamy Tuscan Chicken, Lemon Herb Roast Chicken and Sweet Potato Black Bean Tacos.', size: 38, mt: 24 },
  ], bleed: { src: 'rf/ipadplan.png', srcW: IPAD.w, srcH: IPAD.h, crop: { x: 0, y: 545, w: IPAD.w }, h: 560 } },
  { kicker: 'Plus · Plan', blocks: [
    { t: 'head', lines: [[{ t: 'Open the list' }], [{ t: 'from the ' }, { t: 'plan', em: true }]], size: 96, mt: 0 },
    { t: 'shot', shot: phone('plan', 642, 800, [{ x: 55, y: 659, w: 571, h: 129 }]), mt: 18 },
    { t: 'sub', text: 'Choose your dinners, then open the grocery list.', size: 36, mt: 18 },
  ] },
  { kicker: 'Shop', blocks: [
    { t: 'head', lines: [[{ t: 'One list, grouped by ' }, { t: 'aisle', em: true }]], size: 92, mt: 0 },
    { t: 'shot', shot: phone('grocery', 560, 780), mt: 44 },
    { t: 'sub', text: 'A shopping list comes with every recipe, free.', size: 38, mt: 18 },
    { t: 'sub', text: 'This list is from a different example week in the app, not the four dinners on slides 1 and 2.', size: 34, color: '#B5502A', mt: 8 },
  ] },
  { kicker: 'Sample week', blocks: [
    { t: 'pill', text: TYPESET_PILL, size: 40, mt: 0 },
    { t: 'head', lines: [[{ t: 'Shared ingredients' }], [{ t: 'merge into ' }, { t: 'one line', em: true }]], size: 80, mt: 22 },
    { t: 'rows', rows: MERGED_ROWS, mt: 20, size: 44, fromSize: 32, gap: 14 },
  ], band: { tone: 'ink', h: 190, lines: [{ text: "Sample week of four dinners, typeset from the product's own list merge. Not a screenshot.", size: 34, weight: 400 }] } },
  { kicker: 'Sample week', blocks: [
    { t: 'pill', text: TYPESET_PILL, size: 40, mt: 0 },
    { t: 'head', lines: [[{ t: 'Four dinners, ' }, { t: 'one list', em: true }]], size: 76, mt: 16 },
    { t: 'aisles', aisles: AISLES, mt: 14, size: 26 },
  ], band: { tone: 'terra', h: 170, lines: [{ text: 'Four dinners, 41 ingredient lines, merged by aisle into a shorter list.', size: 32 }] } },
  { kicker: 'Plan · Shop', center: true, brand: false, blocks: [...endBlocks('One grocery list for the week.', 'A shopping list comes with every recipe, free.', 'Planning a week is part of Plus.')], band: cta(FINE_APP, 400) },
];

const POINT = (n: number, head: string, body: string, mt = 28): Block => ({ t: 'point', n, head, body, mt });
export const DECK_C3: DeckSlide[] = [
  { kicker: 'Kitchen maths', blocks: [
    { t: 'head', lines: [[{ t: 'How to' }], [{ t: 'halve a recipe' }], [{ t: 'properly', em: true }]], size: 136, mt: 0 },
    ...[[1, 'Weigh it'], [2, 'Split the egg'], [3, 'Use a smaller pan'], [4, 'Check the oven earlier']].map(([n, h], i): Block => ({ t: 'point', n: n as number, head: h as string, body: '', mt: i ? 26 : 44, hs: 104 })),
  ], band: { tone: 'terra', h: 170, align: 'center', lines: [{ text: 'Four things to change. Swipe.', size: 72, serif: true, italic: true }] } },
  { kicker: '1 of 4', blocks: [
    POINT(1, 'Weigh, then halve.', 'Dividing cups gets tricky fast. A scale is more accurate, so halve the grams.', 0),
    { t: 'pair', old: 'Half of 1 3/4 cups: 7/8 cup', next: '105 g flour', oldSize: 76, nextSize: 190, mt: 40 },
    { t: 'sub', text: '210 g of flour is 1 3/4 cups. Half the grams is easy.', size: 50, color: '#2B1F19', mt: 30 },
  ], band: { tone: 'ink', h: 400, lines: [{ text: 'King Arthur Baking: "No matter how you\'re baking, we always suggest using a scale to weigh ingredients."', size: 48, weight: 400 }] } },
  { kicker: '2 of 4', blocks: [
    POINT(2, 'Split the egg by weight.', 'Whisk the egg, then weigh out half. A large egg out of its shell weighs about 50 g.', 0),
    { t: 'scale', text: '25 g', mt: 14 },
    { t: 'sub', text: 'A large egg is about 50 g, so half is about 25 g.', size: 46, color: '#2B1F19', mt: 18 },
  ], band: { tone: 'terra', h: 250, align: 'center', lines: [{ text: 'Whisk. Weigh. Use half.', size: 96, serif: true, italic: true }] } },
  { kicker: '3 of 4', blocks: [
    POINT(3, 'Use a smaller pan.', 'Halved batter in the original pan spreads thin. Halve the pan too.', 0),
    { t: 'pans', mt: 30 },
    { t: 'sub', text: 'Half of a 9 inch round or 8 inch square recipe fits an 8.5 × 4.5 inch loaf pan.', size: 46, color: '#2B1F19', mt: 18 },
  ], band: { tone: 'ink', h: 330, lines: [{ text: 'Or divide the batter among muffin tins for a few individual servings.', size: 50, weight: 400 }] } },
  { kicker: '4 of 4', blocks: [
    POINT(4, 'Check the oven earlier.', 'Less batter bakes faster. A good rule of thumb is to set the timer for half the original time, then check.', 0),
    { t: 'big', text: '½ the time', size: 215, caption: 'is where to start checking.', mt: 30 },
    { t: 'sub', text: 'It could vary anywhere from 5% to 50% less time.', size: 48, color: '#2B1F19', mt: 24 },
  ], band: { tone: 'terra', h: 380, lines: [{ text: 'King Arthur Baking: "There\'s no hard and fast calculation to determine just how long a reduced recipe will need to bake."', size: 48, weight: 400 }] } },
  { kicker: 'The short version', blocks: [
    POINT(1, 'Weigh, then halve.', '', 0),
    POINT(2, 'Whisk, weigh, use half the egg.', '', 52),
    POINT(3, 'Pick a smaller pan.', '', 52),
    POINT(4, 'Start checking at half the time.', '', 52),
  ], band: { tone: 'terra', h: 340, align: 'center', lines: [{ text: 'Save this for the next big recipe.', size: 74, serif: true, italic: true }] } },
  { kicker: 'Sources', brand: true, blocks: [
    { t: 'head', lines: [[{ t: 'Where this' }], [{ t: 'comes from', em: true }]], size: 130, mt: 0 },
    { t: 'sub', text: 'King Arthur Baking, "How to reduce a recipe", published November 23, 2020.', size: 54, color: '#2B1F19', mt: 34 },
    { t: 'fine', text: 'kingarthurbaking.com/blog/2020/11/23/how-to-reduce-a-recipe', size: 36, mt: 20 },
    { t: 'sub', text: 'The egg weight, the pan sizes, the timer rule and weighing all come from that page. Pans and times are starting points, so check your bake.', size: 48, mt: 40 },
  ], band: { tone: 'ink', h: 250, lines: [{ text: 'Kitchen notes', size: 64, serif: true, italic: true }] } },
];

const PLUS = 'Part of RecipeFix Plus';
const TEST_IMAGES = 'Recorded Nov 25, 2026 evaluation using test images (flat package labels made for the evaluation). Screens are from the web app, not an iPhone. Recipe and estimates are excerpts, not live AI.';
export const DECK_C4: DeckSlide[] = [
  { kicker: PLUS, blocks: [
    { t: 'head', lines: [[{ t: 'What' }], [{ t: 'Cook with AI' }], [{ t: 'does', em: true }]], size: 124, mt: 0 },
    { t: 'sub', text: 'Ask about a recipe while you cook, or have it changed.', size: 40, mt: 24 },
  ], bleed: cw('4', 1060, 520) },
  { kicker: 'Cook with AI · Plus', blocks: [
    { t: 'head', lines: [[{ t: 'Photos in,' }], [{ t: 'ideas ' }, { t: 'out', em: true }]], size: 100, mt: 0 },
    { t: 'shot', shot: cw('8', 375, 770), mt: 18 },
    { t: 'sub', text: 'In this example it saw three ingredients and offered three ideas for two. The photos are test labels.', size: 36, mt: 16 },
  ] },
  { kicker: 'Cook with AI · Plus', blocks: [
    { t: 'head', lines: [[{ t: 'Then ask' }], [{ t: 'for a ' }, { t: 'goal', em: true }]], size: 100, mt: 0 },
    { t: 'card', label: 'Asked', text: 'at least 35g protein, under 650 cal', size: 40, mt: 22 },
    { t: 'card', label: 'In this example it', text: 'Added 1 1/3 cups low-fat cottage cheese and rewrote steps 2 and 3.', tone: 'terra', size: 40, mt: 20 },
  ], bleed: cw('28', 400, 560) },
  { kicker: 'Cook with AI · Plus', blocks: [
    { t: 'head', lines: [[{ t: 'An estimate,' }], [{ t: 'for this ' }, { t: 'recipe', em: true }]], size: 100, mt: 0 },
    { t: 'sub', text: 'Estimated for that one version: 38 g protein and 641 calories per serving. An estimate in this example, not a promise.', size: 38, mt: 24 },
  ], bleed: cw('24.6', 720, 740) },
  { kicker: 'Cook with AI · Plus', blocks: [
    { t: 'head', lines: [[{ t: 'Ask a question' }], [{ t: 'while you ' }, { t: 'cook', em: true }]], size: 88, mt: 0 },
    { t: 'shot', shot: cw('37', 790, 700), mt: 18 },
  ], band: { tone: 'terra', h: 250, lines: [{ text: 'In this example: "When should I add the spinach?"', size: 44 }, { text: 'The answer quotes step 3.', size: 44, weight: 400 }] } },
  { kicker: PLUS, center: true, blocks: endBlocks('Cook with AI is part of Plus.', 'Photos are read to see what is in them, then discarded. RecipeFix never saves them.', 'Adapt a recipe free, no account to start.').map((b) => b.t === 'sub' ? { ...b, size: 34 } : b), band: cta(TEST_IMAGES, 470) },
];

// ---------------------------------------------------------------------------------------------------------------------------------
// Single images
// ---------------------------------------------------------------------------------------------------------------------------------
const IMG_BAND_PAIR: BandLine[] = [{ text: 'Ingredients and steps, rewritten.', size: 60, serif: true }, { text: 'Free, no account to start. recipefix.app', size: 38, weight: 400 }];
export const IMAGES: Array<{ n: number; spec: RfImageSpec }> = [
  { n: 1, spec: { kind: 'pair', kicker: 'One recorded adaptation', old: CP_PAIRS[1]!.old, next: CP_PAIRS[1]!.next, why: PANKO_REASON, context: 'Crispy Chicken Parmesan, gluten-free, four servings to six.', band: IMG_BAND_PAIR } },
  { n: 2, spec: { kind: 'step', kicker: 'One rewritten step', before: CP_STEP_BEFORE, after: CP_STEP_AFTER, hi: CP_STEP_HI, beforeLabel: 'As written, for four', afterLabel: 'Rewritten for six', note: STEP_NOTE, band: [{ text: STEP_NOTE, size: 34, weight: 400 }, { text: 'Gluten-free, four servings to six. recipefix.app', size: 34, weight: 600, color: '#FFE9DA' }] } },
  { n: 3, spec: { kind: 'trivia', tag: 'FOOD PUZZLE', title: ['WHICH ONE', "ISN'T A BERRY?"], accent: '', lines: ['Botanically, three are berries', 'or berry types. One is not.'], linesWide: ['Botanically, three of these are', 'berries or berry types.', 'One is not. Pick one.'] } },
  { n: 4, spec: { kind: 'pip', title: ['HALF AN EGG?', 'WEIGH IT.'], steps: [{ n: 1, text: 'Whisk the whole egg.' }, { n: 2, text: 'A large egg without the shell is about 50 g.' }, { n: 3, text: 'Weigh out half: about 25 g.' }], source: 'Source: King Arthur Baking, How to reduce a recipe', scaleText: '25 g', pose: 'presenting' } },
];

// ---------------------------------------------------------------------------------------------------------------------------------
// Records
// ---------------------------------------------------------------------------------------------------------------------------------
const SRC = {
  evidencePack: { id: 'evidencePack', name: 'RecipeFix product evidence pack v1 (2026-12-08), the only source of claims', url: `file://${PACK}`, quote: 'Ingredients and steps, rewritten. Adapt a recipe for your diet, servings and substitutions. Free, no account to start.' },
  nativeCapture: { id: 'nativeCapture', name: 'RecipeFix iPhone and iPad app captures, build 140 (seeded example kitchen)', url: `file://${NATIVE}`, quote: 'Real app screens: method with notes, plan, grocery.' },
  cpResult: { id: 'cpResult', name: 'Real production result, Crispy Chicken Parmesan, gluten-free, 4 to 6 (captured 2026-11-13)', url: `file://${LANDING}/src/data/landingRealResult.ts`, quote: STEP_NOTE },
  cwaiDemo: { id: 'cwaiDemo', name: 'Cook with AI recorded demo (2026-11-25 evaluation replayed in the web app, test images)', url: `file://${LANDING}/docs/ui/landing-evolve-20261207/CWAI_VIDEO.md`, quote: 'Recorded Nov 25 evaluation using test images. Recipe and estimates are excerpts, not live AI.' },
  consolidate: { id: 'consolidatePlan', name: "The product's own list-merging code (src/lib/mealPlan.ts consolidatePlan) run on the landing's sample week of four RecipeFix Originals", url: `file://${LANDING}/src/data/landingPersuasion.ts`, quote: 'Four dinners, 41 ingredient lines, merged by aisle into a shorter list.' },
  ucanrBerry: { id: 'ucanrBerry', name: 'UC Master Gardeners of Napa County, University of California Cooperative Extension: What makes a berry a berry? (published 2024-08-31; fetched 2026-12-08)', url: 'https://ucanr.edu/blog/napa-master-gardener-column/article/what-makes-berry-berry',
    quote: 'Bananas, tomatoes, kiwis, and eggplants are also botanically berries. ... A second subtype of berry, pepo, includes pumpkins, watermelons, cucumbers, and zucchini. ... Raspberries, blackberries, and strawberries are not from a single ovary, so they don\'t fit the botanical definition of a berry.' },
  ucrBerry: { id: 'ucrBerry', name: 'University of California, Riverside (Ezcurra lab), Chapter 3, Reproductive morphology of plants (PDF; fetched 2026-12-08)', url: 'https://ezcurralab.ucr.edu/sites/default/files/2020-05/03_reproductive_morphology.pdf',
    quote: 'In botanical terms, tomatoes, for example are berries, while, as we will see below, strawberries and raspberries are not. ... The pepo is a particular from of berry with a leathery rind derived from an inferior ovary as in squash, melons, and other plants in the squash family (Cucurbitaceae). ... Strawberries have accessory fruits, formed from the expanded dome-like receptacle of the single flower.' },
  ka: KA,
} as const;
type SrcKey = keyof typeof SRC;

interface DeckMeta { id: string; folder: string; summary: string; post: string; claims: string[]; sources: SrcKey[]; format: string; disclosures: Record<string, unknown>; deckName: string; supersedes?: string }
const DECK_META: Record<'c1' | 'c2' | 'c3' | 'c4', DeckMeta & { deck: DeckSlide[] }> = {
  c1: { id: 'recipefix-carousel-adapted-v2', folder: 'claude-20261208-recipefix-carousel-adapted', deckName: 'c1', deck: DECK_C1, format: 'product-carousel', sources: ['evidencePack', 'cpResult', 'nativeCapture'],
    summary: 'Carousel v2: what changes when a recipe is adapted, on one recorded gluten-free adaptation for six. Mixed fractions typeset with a unicode fraction; the struck and rewritten flour pair opens the deck; the real method screen has margins.',
    post: 'What changes when a recipe is adapted? One recorded example: Crispy Chicken Parmesan, gluten-free, for six instead of four. The flour and breadcrumbs swap, every amount rescales, and the browning step is rewritten: three batches, not two. Ingredients and steps, rewritten. Free, no account to start. recipefix.app Screens recorded from the real app.',
    claims: ['C1 Ingredients and steps, rewritten.', 'C2 Adapt a recipe for your diet, servings and substitutions.', 'C16 Free, no account to start.'],
    disclosures: { screens: 'Slide 6 is a crop of the real iPhone app (build 140, seeded example kitchen); the interface is not retouched.', recordedText: 'Every quoted line is verbatim from the recorded production result of 2026-11-13 (landingRealResult.ts); the step is trimmed, never reworded.' } },
  c2: { id: 'recipefix-carousel-grocery-v2', folder: 'claude-20261208-recipefix-carousel-grocery', deckName: 'c2', deck: DECK_C2, format: 'product-carousel', sources: ['evidencePack', 'nativeCapture', 'consolidate'],
    summary: 'Carousel v2: one grocery list for the week. Four planned dinners (iPad plan screen), the Open grocery list button, the aisle-grouped list, one merged line naming several dinners, and the sample week of 41 ingredient lines.',
    post: 'One grocery list for the week. Plan your dinners, open the grocery list, and shared ingredients merge into one line. Planning a week is part of Plus; a shopping list comes with every recipe, free. Sample week: four dinners, 41 ingredient lines, merged by aisle into a shorter list. The merged line and the list by aisle on slides 4 and 5 are typeset from the product\'s own consolidation of a sample week, not screenshots. Slide 3 is a different example week\'s list from the app. recipefix.app Screens recorded from the real app (example kitchen).',
    claims: ['C5 A shopping list comes with every recipe.', 'C6 Plan your week and turn it into one grocery list. (Plus)', 'C14 Four dinners, 41 ingredient lines, merged by aisle into a shorter list.'],
    disclosures: { screens: 'Slides 1 to 3 are crops of the real iPad and iPhone app (build 140, seeded example kitchen). The week selector, which holds an en dash, is cropped out; no pixel of the interface is edited.', mergedLine: 'No captured screen shows one grocery line that names several dinners. Slide 4 is typeset text from the product\'s own consolidatePlan run on the landing sample week (source recipes: four RecipeFix Originals), and says so on the slide. It is not a screenshot.', sampleWeek: 'The planned week on slide 1 (Chicken Parmesan, Creamy Tuscan Chicken, Lemon Herb Roast Chicken, Sweet Potato Black Bean Tacos) is the app capture; the 41-line sample week on slides 4 and 5 is the landing sample (C14). They are different weeks and slides 4 and 5 are labelled Sample week. The 29 figure is not used (the pack pins 41 and "shorter", not 29).' } },
  c3: { id: 'recipefix-carousel-halve', folder: 'claude-20261208-recipefix-carousel-halve', deckName: 'c3', deck: DECK_C3, format: 'utility-carousel', sources: ['ka'],
    summary: 'Utility carousel: how to halve a recipe properly. Weigh, split the egg by weight, use a smaller pan, check the oven earlier. One source slide. No product claim; a small wordmark on the last slide.',
    post: 'How to halve a recipe properly: weigh instead of using cups, split the egg by weight (a large egg is about 50 g out of its shell, so half is about 25 g), use a smaller pan, and start checking at half the time. Source: King Arthur Baking, How to reduce a recipe.',
    claims: [], disclosures: { sources: 'Egg weight, whisk-then-weigh, pan equivalents, the half-time rule and the scale advice are from the King Arthur Baking page named on slide 7, fetched 2026-12-08. The page says nothing about oven temperature, so none is stated.', noProduct: 'No product claim. A small wordmark appears on the last slide only.', arithmetic: 'Half of 50 g (25 g) and half of 210 g (105 g) and half of 1 3/4 cups (7/8 cup) are our arithmetic on the source figures.' } },
  c4: { id: 'recipefix-carousel-cook-with-ai', folder: 'claude-20261208-recipefix-carousel-cook-with-ai', deckName: 'c4', deck: DECK_C4, format: 'product-carousel', sources: ['evidencePack', 'cwaiDemo'],
    summary: 'Carousel: what Cook with AI does, on the recorded tortellini example (photos in, ideas out, a goal asked and what it reached in this example, a question while cooking). States it is part of RecipeFix Plus and carries the test-image disclosure.',
    post: 'What Cook with AI does. It is part of RecipeFix Plus. Ask about a recipe while you cook, or have it changed. In one recorded example: photos of three ingredients became ideas for two; asked for at least 35g protein and under 650 cal, it added cottage cheese, rewrote two steps and estimated 38 g protein and 641 calories for that recipe. An estimate in this example, not a promise. Recorded Nov 25, 2026 evaluation using test images. recipefix.app',
    claims: ['C8 Ask about a recipe while you cook, or have it changed. (Plus)', 'C11 Photos are read to see what is in them, then discarded. RecipeFix never saves them.', 'C13 When you ask for numbers it reports what it reached, including when it falls short.', 'C3 Nutrition is estimated.', 'C16 Free, no account to start.'],
    disclosures: { testImages: 'The three package photos are flat test labels made for the evaluation, not third-party photographs. The end slide says: ' + TEST_IMAGES, recorded: 'Screens are frames of the recorded Cook with AI web app demo (2026-11-25 evaluation). Not an iPhone recording, not a live model call.', caveat: '38 g protein and 641 calories are an estimate for that exact recipe in that recording, not a promise for any other recipe.' } },
};

const moveFile = (from: string, to: string) => { copyFileSync(from, to); rmSync(from, { force: true }); };
function readFinal(folder: string): string[] | undefined { try { return JSON.parse(readFileSync(path.join(folder, 'record.json'), 'utf8')).final?.slides; } catch { return undefined; } }

function writeDeckRecord(brand: BrandId, key: keyof typeof DECK_META, out: string, files: string[], staged: Array<{ id: string; sha256: string; licence: string; provenance: string }>, fonts: Array<unknown>, version: 'v2' | 'v1') {
  const m = DECK_META[key];
  const names = files.map((f) => path.basename(f));
  const sources = m.sources.map((k) => SRC[k]);
  const factMap = m.deck.map((_, i) => ({ slide: i + 1, sourceIds: m.sources, claims: m.claims.map((c) => c.split(' ')[0]) }));
  const record = {
    schema: 1, id: m.id, brand, format: m.format, summary: m.summary, made_at: new Date().toISOString(),
    final: { slides: names },
    outputs: { slides: files },
    posts: { instagram_carousel: { platform: 'instagram', kind: 'carousel', media: files, text: m.post } },
    sources, claims: [...m.claims],
    assets: [...(fonts as never[]), ...staged, ...files.map((f) => ({ id: f, sha256: sha(readFileSync(f)), licence: 'first-party render', provenance: 'Rendered by Halyard (video/RfStills.tsx) from recorded app captures, verbatim recorded text and a fetched source.' }))],
    qa: { passed: null, checks: [], note: 'Run `critique check` on this folder; the result is in the critique ledger.' }, cost_usd: 0,
    disclosures: { ...m.disclosures, imagery: 'Real app captures (cropped only) plus Halyard typography. No publisher photos, no stock, no invented UI.', factMap, productionReview: 'PENDING: no independent review is attached; producer self-critique only.', review: 'PENDING. Human viewing and independent rubric review remain open. Nothing is approved, scheduled or published.' },
    version,
  };
  writeJson(path.join(out, 'record.json'), record);
  writeFileSync(path.join(out, 'post.txt'), `${m.post}\n`);
  return record;
}

/** Renders one deck into `out` as slide-v2-NN.png. A folder that already holds a v1 keeps it (record.json and post.txt are copied to *-v1 first). */
export async function makeDeck(key: keyof typeof DECK_META, st: Studio, staged: ReturnType<typeof stageStills>) {
  const m = DECK_META[key];
  const out = path.join(MEDIA, m.folder);
  mkdirSync(out, { recursive: true });
  const hadV1 = existsSync(path.join(out, 'record.json')) && !readFinal(out);
  if (hadV1) {
    for (const [a, b] of [['record.json', 'record-v1.json'], ['post.txt', 'post-v1.txt'], ['render-receipt.json', 'render-receipt-v1.json']] as const) if (existsSync(path.join(out, a)) && !existsSync(path.join(out, b))) copyFileSync(path.join(out, a), path.join(out, b));
  }
  const frames = m.deck.map((_, i) => i);
  const tmp = path.join(st.dir, `out-${key}`);
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const jpgs = await renderStills(st, 'RfDeck', { slides: m.deck, total: m.deck.length }, frames, 'slide', { outDir: tmp });
  const files = jpgs.map((j, i) => {
    rmSync(j, { force: true });
    const to = path.join(out, `slide-v2-${String(i + 1).padStart(2, '0')}.png`);
    moveFile(j.replace(/\.jpg$/, '.png'), to);
    return to;
  });
  const record = writeDeckRecord(requireBrand(st.brand, 'deck record'), key, out, files, staged, studioFontAssets(st), 'v2');
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), slides: files.map((f) => ({ file: f, sha256: sha(readFileSync(f)) })), fullPlaybackApproval: false });
  return { out, files, record };
}

const IMG_META: Record<number, { post: string; claims: string[]; sources: SrcKey[]; summary: string; extra: Record<string, unknown> }> = {
  1: { summary: 'Single image: one recorded ingredient line before and after (panko, gluten-free, four servings to six).', post: 'One recorded line, rewritten. 1 1/2 cups panko breadcrumbs became 2¼ cups gluten-free panko breadcrumbs when Crispy Chicken Parmesan was adapted for gluten-free and six servings. Ingredients and steps, rewritten. Free, no account to start. recipefix.app', claims: ['C1 Ingredients and steps, rewritten.', 'C2 Adapt a recipe for your diet, servings and substitutions.', 'C16 Free, no account to start.'], sources: ['evidencePack', 'cpResult'], extra: { recordedText: 'Both lines and the reason are verbatim from the 2026-11-13 recorded result.' } },
  2: { summary: 'Single image: one recorded cooking step before and after, with the note written on the step.', post: 'The step is the point. Same recipe, same dish: the browning step as written for four, and as rewritten for six, with the note on it. Ingredients and steps, rewritten. Free, no account to start. recipefix.app', claims: ['C1 Ingredients and steps, rewritten.', 'C16 Free, no account to start.'], sources: ['evidencePack', 'cpResult'], extra: { recordedText: 'The step is trimmed (its last sentence about 165°F is left out), never reworded; the note is verbatim.' } },
  3: { summary: 'Single image: the berry puzzle question (which one is not a botanical berry), teasing the film. No answer, no product.', post: 'Botanically, three of these are berries or berry types. One is not. Which one? Pick one.', claims: [], sources: ['ucanrBerry', 'ucrBerry'], extra: { noProduct: 'No product claim and no answer on the card; the answer is in the film.', art: 'Original vector fruit art (video/trivia/FruitArt.tsx), same as the film.' } },
  4: { summary: 'Single image: a Pip tip card on halving an egg (whisk, weigh, use half), from King Arthur Baking.', post: 'Pip tip: half an egg? Whisk the whole egg, weigh it (a large egg is about 50 g out of its shell), then weigh out half, about 25 g. Source: King Arthur Baking, How to reduce a recipe.', claims: [], sources: ['ka'], extra: { noProduct: 'No product claim.', art: 'Original Pip character and kitchen props (EggCharacter, KScale, MixBowl).' } },
};

export async function makeImage(n: 1 | 2 | 3 | 4, st: Studio, staged: ReturnType<typeof stageStills>) {
  const item = IMAGES.find((i) => i.n === n)!, meta = IMG_META[n]!;
  const out = path.join(MEDIA, `claude-20261208-recipefix-image-${n}`);
  mkdirSync(out, { recursive: true });
  const tmp = path.join(st.dir, `out-img-${n}`);
  rmSync(tmp, { recursive: true, force: true }); mkdirSync(tmp, { recursive: true });
  const spec = item.spec;
  const specWide = spec.kind === 'trivia' ? { ...spec, title: ['WHICH ONE', "ISN'T A", 'BERRY?'] } : spec;
  const [a] = await renderStills(st, 'RfImage', { spec, wide: false }, [0], 'p', { outDir: tmp });
  const [b] = await renderStills(st, 'RfImageWide', { spec: specWide, wide: true }, [0], 'w', { outDir: tmp });
  const files = [[a!, 'image-1080x1350.png'], [b!, 'image-1600x900.png']].map(([j, name]) => { rmSync(j!, { force: true }); const to = path.join(out, name!); moveFile(j!.replace(/\.jpg$/, '.png'), to); return to; });
  const sources = meta.sources.map((k) => SRC[k]);
  const record = {
    schema: 1, id: `recipefix-image-${n}`, brand: st.brand, format: 'single-image', summary: meta.summary, made_at: new Date().toISOString(),
    final: { slides: files.map((f) => path.basename(f)) }, outputs: { slides: files },
    posts: { instagram_image: { platform: 'instagram', kind: 'image', media: [files[0]], text: meta.post }, x_image: { platform: 'x', kind: 'image', media: [files[1]], text: meta.post }, threads_image: { platform: 'threads', kind: 'image', media: [files[0]], text: meta.post } },
    sources, claims: meta.claims,
    assets: [...(studioFontAssets(st) as never[]), ...(n <= 2 ? [] : []), ...files.map((f) => ({ id: f, sha256: sha(readFileSync(f)), licence: 'first-party render', provenance: 'Rendered by Halyard (video/RfStills.tsx).' }))],
    qa: { passed: null, checks: [], note: 'Run `critique check` on this folder.' }, cost_usd: 0,
    disclosures: { ...meta.extra, sizes: '1080x1350 (Instagram, Threads) and 1600x900 (X): the same art laid out again for the wide frame, not a pixel crop.', productionReview: 'PENDING: no independent review is attached; producer self-critique only.', review: 'PENDING. Human viewing and independent rubric review remain open. Nothing is approved, scheduled or published.' },
  };
  writeJson(path.join(out, 'record.json'), record);
  writeFileSync(path.join(out, 'post.txt'), `${meta.post}\n`);
  void staged;
  return { out, files };
}

// ---------------------------------------------------------------------------------------------------------------------------------
// X posts, v2: the review's rewrites of x05 and x09, a verbatim x04, two new posts, and the media each one goes out with.
// ---------------------------------------------------------------------------------------------------------------------------------
const MEDIA_C1 = 'claude-20261208-recipefix-carousel-adapted', MEDIA_C2 = 'claude-20261208-recipefix-carousel-grocery', MEDIA_C4 = 'claude-20261208-recipefix-carousel-cook-with-ai';
const XPOST_V2: Record<string, { text?: string; claims?: string[]; basis?: string; media: string }> = {
  x01: { media: 'text only' },
  x02: { media: 'image: claude-20261208-recipefix-image-2/image-1600x900.png' },
  x03: { media: `carousel slide: ${MEDIA_C1}/slide-v2-01.png` },
  x04: { media: `carousel slide: ${MEDIA_C1}/slide-v2-05.png`,
    text: 'A note RecipeFix wrote on a rewritten step: "Plan on three batches rather than two, keeping the same time per batch; check the coating early and lower the heat if the gluten-free crumbs brown too quickly." From a recorded adaptation.',
    basis: 'C1; the recorded step note, verbatim (landingRealResult.ts)' },
  x05: { media: 'image: claude-20261208-recipefix-image-1/image-1600x900.png', claims: ['C2', 'C1', 'C16'],
    text: 'Adapt a recipe for your diet, servings and substitutions. The result marks the changed lines and the rewritten steps, so you can see what moved. Free, no account to start. {link}',
    basis: 'C2 approved wording; C1 capture "changed lines and rewritten steps marked"; C16. The independent review\'s exact rewrite (adds the free line and the link).' },
  x06: { media: `carousel slide: ${MEDIA_C2}/slide-v2-02.png` },
  x07: { media: `carousel slide: ${MEDIA_C2}/slide-v2-05.png` },
  x08: { media: `carousel slide: ${MEDIA_C4}/slide-v2-01.png` },
  x09: { media: `carousel slide: ${MEDIA_C4}/slide-v2-04.png`, claims: ['C8', 'C13', 'C3'],
    text: 'Cook with AI is part of RecipeFix Plus. In a recorded example it was asked for at least 35 g protein and under 650 cal. The estimate for that one recipe: 38 g protein, 641 calories. An estimate, not a promise. Test images, web app recording.',
    basis: 'Section 5 recorded example and its caveat; C8 (Plus); C13; C3. The independent review\'s exact rewrite (names the tier and the test-image disclosure).' },
  x10: { media: 'text only' },
  x11: { media: 'image: x11-cook-step-1.webp (evidence pack cook-640.webp, unretouched)', claims: ['C7', 'C5'],
    text: 'Cook Mode, step by step. Open a recipe and cook it one step at a time. The example here is Lemon Herb Roast Chicken, step 1 of 8. Cook Mode is free. {link}',
    basis: 'C7 approved wording and tier (Free); pack row for the cook capture (Lemon Herb Roast Chicken, serves 4, step 1 of 8)' },
  x12: { media: 'text only', claims: ['C2', 'C5', 'C7', 'C6', 'C8', 'C16'],
    text: 'What is free and what is Plus. Free to start: adapt a recipe, a shopping list with every recipe, and Cook Mode. Plus: plan your week into one grocery list, and Cook with AI. No prices here, they are on the site. {link}',
    basis: 'C2, C5, C7 (free tiers); C6 and C8 (Plus only); C16. No numbers, no price (C15 not used).' },
};
const XPOST_ORDER = ['x01', 'x02', 'x03', 'x04', 'x05', 'x06', 'x07', 'x08', 'x09', 'x10', 'x11', 'x12'];
export function makeXPostsV2(brandId: BrandId): { out: string; count: number } {
  const brand = requireFormatOwner('rf-x-posts-v2', 'recipefix', brandId);
  const out = path.join(MEDIA, 'claude-20261208-recipefix-x-posts-v2');
  mkdirSync(out, { recursive: true });
  const base = new Map(X_POSTS.map((p) => [p.id, p]));
  const posts = XPOST_ORDER.map((id) => {
    const o = XPOST_V2[id]!, b = base.get(id);
    const text = o.text ?? b?.text, claims = o.claims ?? b?.claims, basis = o.basis ?? b?.basis;
    if (!text || !claims || !basis) throw new Error(`${id}: no text, claims or basis`);
    return { id, text, claims, basis, media: o.media };
  });
  const bad = posts.flatMap((p) => [p.text.length >= 280 ? `${p.id}: ${p.text.length} chars` : '', /[\u2013\u2014]/.test(p.text) ? `${p.id}: dash` : '', (p.text.match(/\{link\}/g) ?? []).length > 1 ? `${p.id}: links` : '', /#/.test(p.text) ? `${p.id}: hashtag` : '', /\$\d/.test(p.text) ? `${p.id}: price` : ''].filter(Boolean));
  if (bad.length) throw new Error(bad.join('; '));
  writeFileSync(path.join(out, 'post.txt'), posts.map((p) => `[${p.id}] ${p.text}`).join('\n\n') + '\n');
  const claimText: Record<string, string> = { ...claimsAll, C3: 'Nutrition estimates. Always say "estimate".', C8: 'Ask about a recipe while you cook, or have it changed.', C13: 'When you ask for numbers it reports what it reached, including when it falls short.' };
  const used = [...new Set(posts.flatMap((p) => p.claims))].sort();
  const record = {
    schema: 1, id: 'recipefix-x-posts-v2', brand, format: 'x-posts', summary: `${posts.length} text posts for X (v2). x05 and x09 use the independent review's exact rewrites, x04 quotes the recorded note verbatim, x11 and x12 are new, and every post names the media it goes out with.`, made_at: new Date().toISOString(),
    outputs: { slides: [] },
    posts: Object.fromEntries(posts.map((p) => [p.id, { platform: 'x', kind: p.media === 'text only' ? 'text' : 'image', media: p.media === 'text only' ? [] : [p.media.replace(/^[a-z ]+: /, '')], mediaNote: p.media, text: p.text }])),
    sources: [SRC.evidencePack, SRC.cpResult, SRC.cwaiDemo].filter(Boolean), claims: used.map((c) => `${c} ${claimText[c] ?? ''}`.trim()),
    claimMap: posts.map((p) => ({ post: p.id, claims: p.claims, basis: p.basis, characters: p.text.length, media: p.media })),
    assets: [], qa: { passed: null, checks: [], note: 'Run `critique check` on this folder.' }, cost_usd: 0,
    disclosures: { review: 'PENDING. Human review required; nothing is scheduled or published. {link} is a placeholder the publisher fills. No price or free-allowance number appears; re-read pricing.ts and limits.ts before one is added.', recordedExamples: 'Posts x03, x04 and x09 quote recorded results (2026-11-13 production result; 2026-11-25 evaluation) and say so. x09 carries the test-image disclosure.', versions: 'Supersedes claude-20261208-recipefix-x-posts (v1 folder kept). x05 and x09 follow the independent review exactly; x11 and x12 are new.' },
  };
  writeJson(path.join(out, 'record.json'), record);
  return { out, count: posts.length };
}

/** One studio, one bundle for the whole run (the bundle is the slow part). */
export async function makeAllStills(only: string[], workRoot: string, brandId: BrandId) {
  const brand = requireFormatOwner('rf-stills', 'recipefix', brandId);
  const st = openStudio('original', 'recipefix-stills', '2026-12-08', workRoot, { brand, brandMark: false });
  const staged = stageStills(st);
  const gitMark = gitBytes('LAUNCH_KIT/assets/brand/recipefix-mark-512.png');
  mkdirSync(path.join(st.pub, 'brand'), { recursive: true });
  writeFileSync(path.join(st.pub, MARK), gitMark);
  const done: string[] = [];
  for (const k of only) {
    if (k === 'x') { const r = makeXPostsV2(brand); done.push(`x: ${r.count} posts in ${r.out}`); continue; }
    if (k === 'c1' || k === 'c2' || k === 'c3' || k === 'c4') { const r = await makeDeck(k, st, staged); done.push(`${k}: ${r.files.length} slides in ${r.out}`); }
    else if (/^i[1-4]$/.test(k)) { const r = await makeImage(Number(k[1]) as 1 | 2 | 3 | 4, st, staged); done.push(`${k}: ${r.files.length} images in ${r.out}`); }
  }
  return done;
}
