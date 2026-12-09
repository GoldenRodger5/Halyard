import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { requireFormatOwner, type BrandId } from '../brandKit.js';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import type { RfScene, RfSlide, Crop, Mark, HeadWord, Strip, ShotPart } from '../../video/RfProduct.js';
import { captionTopFor } from '../../video/rfLayout.js';
import type { FoleyCue } from '../foley.js';
import { FPS, gitBytes, openStudio, renderStills, writeJson, type Studio, type StudioRecord } from '../studio.js';
import { makeNarratedFilm, type NarratedFilmSpec } from '../narratedFilm.js';
import { studioFontAssets } from '../studioFonts.js';
import { REPO_ROOT } from '../runContext.js';

/** RecipeFix product media, 2026-12-08. Every claim traces to PRODUCT_EVIDENCE_PACK_v1_20261208.md (rf-landing-20261207 at 978e318);
 * every screen is a recorded capture of the real app; every quoted line is a recorded result. No provider call, no network.
 */
const NATIVE = '/Volumes/T9/RecipeFix-Launch/native140-capture-20261129/native-captures';
const LANDING = '/Users/isaacmineo/PROJECT_2025/rf-landing-20261207';
export const PACK = `${LANDING}/docs/marketing/PRODUCT_EVIDENCE_PACK_v1_20261208.md`;

const SCREEN = { adapt: 'iphone140clean-fixture-adapt.png', method: 'iphone140clean-fixture-method.png', parmesan: 'iphone140clean-fixture-parmesan.png', plan: 'iphone140clean-fixture-plan.png', grocery: 'iphone140clean-fixture-grocery.png', cook: 'iphone140clean-fixture-cook.png' } as const;
/** A second capture session of the same build and seeded kitchen (film C, take 2): ONE dinner, Lemon Herb Roast Chicken, runs through its plan, its grocery lines and Cook Mode step 1. */
const NATIVE_C = '/Volumes/T9/RecipeFix-Launch/native140-capture-20261129/film-c-current140-take2';
const SCREEN_C = { planWed: 'plan.png', groceryList: 'grocery.png', cookStep: 'step.png' } as const;
/** Two screens captured 2026-12-08 from the PRODUCTION web app (recipefix.app) at an iPhone viewport (402 wide, 3x), signed in as the eval account, through real taps only: Save on the Lemon Herb Roast Chicken Original, then More, Add to shopping list, Add 8 items to my list (the app own add-to-list action), then the Grocery tab and Cook, Start cooking (4 servings): its shopping list (8 lines) and Cook Mode, Before you start. The native app is a WebView of this same app. */
const WEB_C = '/Volumes/T9/Halyard-media/_captures/recipefix-web-20261208-v3';
const WEB_SCREEN = { webList: { file: 'grocery-list-lemon-herb-roast-chicken.png', w: 1206, h: 4500, what: "the free per-recipe shopping list, 8 lines, 'Grocery list' page" }, webGather: { file: 'cook-mode-gather-lemon-herb-roast-chicken.png', w: 1206, h: 3000, what: "Cook Mode, Before you start, 'Gather your ingredients', Everything you need 8" } } as const;
const N = { w: 1206, h: 2622 }, V = { w: 720, h: 1564 };
/** Real screens peeking up under the typeset scenes, so the lower half carries the app rather than empty cream. */
const STRIP_STEP: Strip = { src: 'rf/method.png', srcW: N.w, srcH: N.h, crop: { x: 90, y: 1520, w: 1120 }, top: 1500 };
const require = createRequire(import.meta.url);
const sha = (b: Buffer) => createHash('sha256').update(b).digest('hex');

/** Copies the recorded screens (and the brand mark) into the studio's public dir, and returns their provenance. */
export function stageScreens(st: Studio, withVideo: boolean) {
  const dir = path.join(st.pub, 'rf'); mkdirSync(dir, { recursive: true }); mkdirSync(path.join(st.pub, 'brand'), { recursive: true });
  const out: Array<{ id: string; sha256: string; licence: string; provenance: string }> = [];
  for (const [key, file] of Object.entries(SCREEN)) {
    copyFileSync(path.join(NATIVE, file), path.join(dir, `${key}.png`));
    out.push({ id: `rf/${key}.png`, sha256: sha(readFileSync(path.join(NATIVE, file))), licence: 'first-party app capture', provenance: `Real RecipeFix iPhone app capture (build 140, seeded example kitchen), ${NATIVE}/${file}; cropped and panned only, interface not retouched.` });
  }
  for (const [key, file] of Object.entries(SCREEN_C)) {
    copyFileSync(path.join(NATIVE_C, file), path.join(dir, `${key}.png`));
    out.push({ id: `rf/${key}.png`, sha256: sha(readFileSync(path.join(NATIVE_C, file))), licence: 'first-party app capture', provenance: `Real RecipeFix iPhone app capture (build 140, seeded example kitchen, film C take 2: Lemon Herb Roast Chicken through plan, grocery and Cook Mode), ${NATIVE_C}/${file}; cropped and panned only, interface not retouched.` });
  }
  for (const [key, c] of Object.entries(WEB_SCREEN)) {
    copyFileSync(path.join(WEB_C, c.file), path.join(dir, `${key}.png`));
    out.push({ id: `rf/${key}.png`, sha256: sha(readFileSync(path.join(WEB_C, c.file))), licence: 'first-party app capture', provenance: `Real RecipeFix production web app (recipefix.app) at 402x1000 css px, 3x, signed in as the eval account, real taps only (Save on the RecipeFix Original, then the app own Add to shopping list; recapture 2026-12-08, replaces the superseded v2 capture, which was not genuine) (8 ingredients, 4 servings); ${c.what}; ${WEB_C}/${c.file}; cropped and panned only, interface not retouched.` });
  }
  if (withVideo) {
    const src = `${LANDING}/public/media/landing/cook-with-ai-demo.mp4`;
    copyFileSync(src, path.join(dir, 'cwai.mp4'));
    const still = path.join(dir, 'cwai-still.png');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '24.6', '-i', src, '-frames:v', '1', still]);
    out.push({ id: 'rf/cwai-still.png', sha256: sha(readFileSync(still)), licence: 'first-party app recording', provenance: `Frame at 24.6 s of ${src} (the estimate card with both goal ticks); shown peeking up under the end card only.` });
    out.push({ id: 'rf/cwai.mp4', sha256: sha(readFileSync(src)), licence: 'first-party app recording', provenance: `${src}: the real Cook with AI web app in a phone-sized browser replaying the recorded 2026-11-25 evaluation; 37.9 s, 720x1564, no audio; not an iPhone recording; test package labels as inputs (docs/ui/landing-evolve-20261207/CWAI_VIDEO.md).` });
  }
  const mark = gitBytes('LAUNCH_KIT/assets/brand/recipefix-mark-512.png');
  writeFileSync(path.join(st.pub, 'brand/recipefix-mark-512.png'), mark);
  out.push({ id: 'brand/recipefix-mark-512.png', sha256: sha(mark), licence: 'first-party brand mark', provenance: 'recipe-fix LAUNCH_KIT/assets/brand/recipefix-mark-512.png' });
  copyFileSync(path.join(path.dirname(require.resolve('@fontsource/instrument-serif/package.json')), 'files/instrument-serif-latin-400-italic.woff2'), path.join(st.pub, 'fonts', 'InstrumentSerif-Italic.woff2'));
  return out;
}

const shot = (id: string, screen: keyof typeof SCREEN | keyof typeof SCREEN_C | keyof typeof WEB_SCREEN, c0: Crop, c1: Crop, extra: { kicker?: string; head?: HeadWord[][]; pair?: { old: string; next: string }; big?: boolean; note?: string; strap?: string; h?: number; wide?: boolean | number; then?: ShotPart } = {}, marks: Mark[] = []): RfScene =>
  ({ id, kind: 'shot', src: `rf/${screen}.png`, srcW: screen in WEB_SCREEN ? WEB_SCREEN[screen as keyof typeof WEB_SCREEN].w : N.w, srcH: screen in WEB_SCREEN ? WEB_SCREEN[screen as keyof typeof WEB_SCREEN].h : N.h, crop0: c0, crop1: c1, marks, ...extra } as RfScene);

// ----- recorded text (verbatim) -----------------------------------------------------------------------------------------
// Crispy Chicken Parmesan, gluten-free, 4 to 6 servings: a real production result captured 2026-11-13
// (rf-landing-20261207/src/data/landingRealResult.ts, which holds it verbatim); the original is the RecipeFix Original
// (src/data/recipefixOriginalsExpansion.ts).
export const CP_PAIRS = [
  { old: '1/2 cup all-purpose flour', next: '¾ cup gluten-free all-purpose flour blend' },
  { old: '1 1/2 cups panko breadcrumbs', next: '2¼ cups gluten-free panko breadcrumbs' },
  { old: '4 chicken breast cutlets', next: '6 chicken breast cutlets' },
];
export const CP_STEP_BEFORE = 'Heat 2 tablespoons of the olive oil in a large skillet over medium-high heat. When the oil shimmers, add two cutlets and cook for 2 to 3 minutes a side, until the coating is deep golden. Move them to the rack and repeat with the remaining oil and cutlets.';
export const CP_STEP_AFTER = 'Heat 1½ tablespoons of the olive oil in a large skillet over medium-high heat until shimmering, then cook two cutlets for 2 to 3 minutes per side until golden, transfer them to the prepared rack, and repeat for two more batches with fresh oil divided evenly between them.';
export const CP_STEP_HI = ['1½ tablespoons', 'two more batches'];
export const CP_STEP_NOTE = 'Plan on three batches rather than two, keeping the same time per batch; check the coating early and lower the heat if the gluten-free crumbs brown too quickly.';

// End-card disclosures are set large (46 px, check `disclosureSize` wants 34 px of text height), so they are short.
const FINE_APP = 'Voiceover is synthetic. Screens recorded from the real app (example kitchen). Recorded gluten-free result, Nov 13, 2026.';
const FINE_WEEK = 'Voiceover is synthetic. Screens recorded from the real app (example kitchen).';
const claimsAll = { C1: 'Ingredients and steps, rewritten.', C2: 'Adapt a recipe for your diet, servings and substitutions.', C5: 'A shopping list comes with every recipe.', C6: 'Plan your week and turn it into one grocery list.', C7: 'Cook Mode, step by step.', C16: 'Free, no account to start.' };

// ----- 1. Product intro --------------------------------------------------------------------------------------------------
export const INTRO_SCRIPT = [
  { id: 'hook', text: 'Your recipe, rewritten for how you eat.', minSeconds: 3.6 },
  { id: 'bring', text: 'Bring a link, pasted text or a photo.', minSeconds: 3.6 },
  { id: 'adapt', text: 'Choose your diet and servings. Ingredients and steps, rewritten.', minSeconds: 5.0 },
  { id: 'steps', text: 'The method changes too, so the swap still works.', minSeconds: 4.2 },
  { id: 'plan', text: 'In Plus, plan your week and turn it into one grocery list.', minSeconds: 5.0 },
  { id: 'shop', text: 'A shopping list comes with every recipe.', minSeconds: 4.0 },
  { id: 'cook', text: 'Then cook it, step by step.', minSeconds: 3.6 },
  { id: 'end', text: 'RecipeFix. Free, no account to start.', minSeconds: 4.6 },
] as const;
export const introScenes = (): RfScene[] => [
  shot('hook', 'adapt', { x: 0, y: 1100, w: 1206 }, { x: 30, y: 1160, w: 1146 }, { kicker: 'Adapt · gluten-free · serves 4 to 6', pair: CP_PAIRS[2] }, [{ x: 365, y: 1955, w: 700, h: 195, at: 10 }, { x: 365, y: 2172, w: 790, h: 150, at: 30 }]),
  shot('bring', 'adapt', { x: 0, y: 840, w: 1206 }, { x: 0, y: 900, w: 1206 }, { kicker: 'Start with what you have' }, [{ x: 60, y: 925, w: 1090, h: 140, at: 16 }, { x: 60, y: 1478, w: 860, h: 100, at: 50 }]),
  shot('adapt', 'parmesan', { x: 0, y: 700, w: 1206 }, { x: 0, y: 760, w: 1206 }, { kicker: 'What changed on the recipe' }, [{ x: 48, y: 1765, w: 1040, h: 125, at: 16 }, { x: 48, y: 1925, w: 1000, h: 150, at: 44 }, { x: 48, y: 2118, w: 1060, h: 75, at: 74 }]),
  shot('steps', 'method', { x: 110, y: 640, w: 1100 }, { x: 110, y: 800, w: 1100 }, { kicker: 'Steps rewritten, with a note' }, [{ x: 175, y: 795, w: 980, h: 190, at: 14 }, { x: 175, y: 1790, w: 1000, h: 190, at: 64 }]),
  // ONE dinner runs through the next three beats: Lemon Herb Roast Chicken on Wednesday's plan, its lemons and parsley on the grocery list, its first step in Cook Mode.
  // The windows end above the floating tab bar (source y 2377) and keep the full width, so nothing of the real UI is clipped or overlapped.
  shot('plan', 'planWed', { x: 0, y: 500, w: 1206 }, { x: 0, y: 514, w: 1206 }, { kicker: 'Plus · plan your week' }, [{ x: 50, y: 1034, w: 1100, h: 530, at: 18 }]),
  shot('shop', 'groceryList', { x: 0, y: 820, w: 1000 }, { x: 0, y: 839, w: 1000 }, { kicker: 'Shopping list · lemons and parsley, named' }, [{ x: 40, y: 1234, w: 1120, h: 175, at: 12 }, { x: 40, y: 1440, w: 1120, h: 150, at: 40 }]),
  shot('cook', 'cookStep', { x: 0, y: 120, w: 1206 }, { x: 0, y: 190, w: 1206 }, { kicker: 'Cook Mode · the same dinner' }, [{ x: 40, y: 235, w: 640, h: 100, at: 10 }, { x: 55, y: 500, w: 1095, h: 300, at: 40 }]),
  { id: 'end', kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'Ingredients and steps, rewritten.', sub: 'Free, no account to start.', plus: 'Planning a week is part of Plus.', fine: FINE_APP },
];

// ----- 2. Before / after -------------------------------------------------------------------------------------------------
export const BA_SCRIPT = [
  { id: 'hook', text: 'Gluten-free, for six instead of four.', minSeconds: 3.4 },
  { id: 'lines', text: 'The flour and the breadcrumbs swap. Every amount is rescaled.', minSeconds: 5.4 },
  { id: 'step', text: 'Then the method changes. Six cutlets means three batches, not two.', minSeconds: 6.8 },
  { id: 'marked', text: 'On the recipe, changed lines and rewritten steps are marked.', minSeconds: 5.0 },
  { id: 'end', text: 'RecipeFix. Ingredients and steps, rewritten.', minSeconds: 4.4 },
] as const;
export const baScenes = (): RfScene[] => [
  shot('hook', 'adapt', { x: 0, y: 1100, w: 1206 }, { x: 30, y: 1160, w: 1146 }, { kicker: 'A recorded adaptation · serves 4 to 6', pair: CP_PAIRS[0] }, [{ x: 365, y: 1955, w: 700, h: 195, at: 10 }, { x: 365, y: 2172, w: 790, h: 150, at: 30 }]),
  shot('lines', 'parmesan', { x: 0, y: 700, w: 1206 }, { x: 30, y: 760, w: 1146 }, { kicker: 'What changed · gluten-free · serves 4 to 6' }, [{ x: 48, y: 1765, w: 1040, h: 125, at: 14 }, { x: 48, y: 1925, w: 1000, h: 150, at: 52 }]),
  { id: 'step', kind: 'stepdiff', kicker: 'The browning step', before: CP_STEP_BEFORE, after: CP_STEP_AFTER, hi: CP_STEP_HI, note: CP_STEP_NOTE, beforeLabel: 'As written', afterLabel: 'Rewritten for six', strip: STRIP_STEP },
  shot('marked', 'method', { x: 110, y: 640, w: 1100 }, { x: 110, y: 800, w: 1100 }, { kicker: 'On the recipe in the app' }, [{ x: 175, y: 795, w: 980, h: 190, at: 14 }, { x: 175, y: 1790, w: 1000, h: 190, at: 64 }]),
  { id: 'end', kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'Ingredients and steps, rewritten.', sub: 'Free, no account to start.', fine: FINE_APP },
];

// ----- 4. Reel ------------------------------------------------------------------------------------------------------------
export const REEL_SCRIPT = [
  { id: 'hook', text: 'Gluten-free, for six. Watch the steps change.', minSeconds: 3.4 },
  { id: 'lines', text: 'Flour and breadcrumbs swap. Every amount rescales.', minSeconds: 4.2 },
  { id: 'step', text: 'Six cutlets means three batches, not two.', minSeconds: 5.6 },
  { id: 'end', text: 'RecipeFix. Ingredients and steps, rewritten.', minSeconds: 4.6 },
] as const;
export const reelScenes = (): RfScene[] => [
  shot('hook', 'adapt', { x: 0, y: 1100, w: 1206 }, { x: 30, y: 1160, w: 1146 }, { kicker: 'Gluten-free · watch the steps change', pair: CP_PAIRS[1], big: true }, [{ x: 365, y: 1955, w: 700, h: 195, at: 8 }, { x: 365, y: 2172, w: 790, h: 150, at: 22 }]),
  shot('lines', 'parmesan', { x: 0, y: 700, w: 1206 }, { x: 30, y: 760, w: 1146 }, { kicker: 'What changed · gluten-free · serves 4 to 6' }, [{ x: 48, y: 1765, w: 1040, h: 125, at: 10 }, { x: 48, y: 1925, w: 1000, h: 150, at: 40 }]),
  { id: 'step', kind: 'stepdiff', kicker: 'The browning step', before: CP_STEP_BEFORE, after: CP_STEP_AFTER, hi: CP_STEP_HI, note: CP_STEP_NOTE, beforeLabel: 'As written', afterLabel: 'Rewritten for six', strip: STRIP_STEP },
  { id: 'end', kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'Ingredients and steps, rewritten.', sub: 'Free, no account to start.', fine: FINE_APP, quick: true },
];

// ----- 3. Cook with AI ----------------------------------------------------------------------------------------------------
// Segments of the 37.9 s recording (CWAI_VIDEO.md, "Timed story"): the beat plays its segment, sped or slowed to fit the narration.
export const CWAI_SCRIPT = [
  { id: 'ask', text: 'Photograph what you have. Ask what to make.', minSeconds: 3.4 },
  { id: 'ideas', text: 'It lists what it sees and offers three ideas.', minSeconds: 5.0 },
  { id: 'pick', text: 'Pick one and it writes the recipe.', minSeconds: 4.2 },
  { id: 'goal', text: 'Set a goal: at least thirty five grams of protein, under six fifty calories.', minSeconds: 5.4 },
  { id: 'estimate', text: 'In this example it estimates thirty eight grams of protein and six forty one calories.', minSeconds: 5.6 },
  { id: 'changed', text: 'It adds a line and rewrites steps two and three.', minSeconds: 4.4 },
  { id: 'cook', text: 'While you cook, ask: when should I add the spinach? The answer quotes step three.', minSeconds: 5.6 },
  { id: 'end', text: 'Cook with AI is part of RecipeFix Plus.', minSeconds: 4.2 },
] as const;
// Where each beat plays in the 37.9 s recording (CWAI_VIDEO.md, "Timed story"; checked against frames), and how it is cropped.
// A beat that outlasts its footage holds the last frame, which for the answer is the natural pause.
// Every app scene is a 956 px window (62 px margins, 60 px with its 2 px outline) over a 680 source px column (x 16 to 696): text sits at 1.41x, so the body text (14 px x-height in the recording) renders at about 19.8 px x-height (36 px type).
// Windows are cards: they end at y 1700 or above, never at the bottom edge of the frame; the lower crops end at source y 1434, the gap under the composer, so no tab bar label is cut.
const CW = (y: number): Crop => ({ x: 16, y, w: 680 });
const CWAI_SEG: Record<string, { start: number; rate: number; c0: Crop; c1: Crop }> = {
  ask: { start: 1.2, rate: 0.75, c0: { x: 8, y: 1060, w: 460 }, c1: { x: 8, y: 1060, w: 460 } },
  ideas: { start: 6.2, rate: 1.0, c0: CW(440), c1: CW(618) },
  pick: { start: 11.2, rate: 1.1, c0: CW(618), c1: CW(120) },
  goal: { start: 16.9, rate: 1.0, c0: CW(618), c1: CW(420) },
  estimate: { start: 23.4, rate: 0.6, c0: CW(618), c1: CW(618) },
  changed: { start: 26.6, rate: 0.8, c0: CW(640), c1: CW(650) },
  cook: { start: 33.0, rate: 1.0, c0: CW(618), c1: CW(618) },
};
/** Marks on the recording, in source pixels of the 720x1564 frame: the three test photos while they are on screen, the one added ingredient line and the reason printed under it. */
// The recording scrolls from the added line to the rewritten steps at about 28.7 s of the source (frame 79 of the changed beat), so those marks leave before it.
const CWAI_MARKS: Record<string, Mark[]> = { ask: [{ x: 25, y: 1172, w: 400, h: 132, at: -14 }], changed: [{ x: 28, y: 684, w: 570, h: 30, at: 20, to: 62, fade: true }, { x: 40, y: 732, w: 636, h: 76, at: 44, to: 62, fade: true }] };
// The opening cuts from the photos, large, to the whole composer and tab bar once the voice says 'ask' (1.67 s; source 2.45 s at 0.75x, as the three photos are sent).
const CWAI_ASK_THEN = { at: 50, src: 'rf/cwai.mp4', srcW: V.w, srcH: V.h, video: { start: 2.45, rate: 0.75 }, h: 287, crop0: CW(1230), crop1: CW(1230) };
const DEMO_KICKER = 'Cook with AI · Plus · recorded demo';
const CWAI_KICK: Record<string, string> = { ask: DEMO_KICKER, ideas: DEMO_KICKER, pick: DEMO_KICKER, goal: 'Goal set. Numbers shown are estimates', changed: 'Estimates, for this recipe only', estimate: 'Estimate, for this recipe', cook: 'Ask while you cook' };
export const cwaiScenes = (_beats?: ReadonlyArray<{ id: string; frames: number }>): RfScene[] => [
  ...Object.entries(CWAI_SEG).map(([id, g]): RfScene => ({ id, kind: 'shot', kicker: CWAI_KICK[id], ...(id === 'ask' ? { head: [[{ t: 'Three photos,' }], [{ t: 'one dinner for two.', em: true }]], note: 'Test images, recorded Nov 25 evaluation.', h: 522, then: CWAI_ASK_THEN } : {}), wide: 956, ...(id === 'changed' ? { h: 900 } : id === 'ask' ? {} : { h: 1170 }), ...(id === 'changed' ? { head: [[{ t: 'One line added,' }], [{ t: 'and its reason.', em: true }]] } : {}), src: 'rf/cwai.mp4', srcW: V.w, srcH: V.h, video: { start: g.start, rate: g.rate }, crop0: g.c0, crop1: g.c1, marks: CWAI_MARKS[id] })),
  { id: 'end', kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'Ask about a recipe while you cook, or have it changed.', sub: 'RecipeFix is free, no account to start.', plus: 'Cook with AI is part of Plus.', quick: true, capTop: 1440,
    fine: 'Test images, recorded Nov 25 evaluation in the web app. Answers are recorded, not live. Estimates are for this recipe only. Voiceover is synthetic.' },
];

// ----- 5. Plan your dinners (concept replaced 2026-12-08: the One week, one list film, v1 to v3, is superseded) ---------------
export const WEEK_SCRIPT = [
  { id: 'hook', text: 'Plan your dinners for the week.', minSeconds: 3.6 },
  { id: 'plan', text: 'Wednesday is Lemon Herb Roast Chicken.', minSeconds: 4.0 },
  { id: 'shop', text: 'A shopping list comes with every recipe, free.', minSeconds: 4.6 },
  { id: 'cook', text: 'And Cook Mode takes you through it, step by step.', minSeconds: 5.4 },
  { id: 'end', text: 'RecipeFix. Planning a week is part of Plus.', minSeconds: 4.6 },
] as const;
// Plan your dinners: four planned dinners, then ONE of them (Wednesday, Lemon Herb Roast Chicken) through its shopping-list lines and Cook Mode. Every screen is a real capture of a dish in the plan.
// The plan is two crops of the same seeded week (Mon and Tue from one capture, Wed and Thu from the next). No list from another week and no merged line is shown or claimed.
// Window edges fall in the gaps between rows (never through a row), the date-range selector (an en dash in the app) is cropped out, and boxes fade in whole so a half-drawn box never crosses text.
const WK_H = (top: number, bottom: number, width = 1000) => Math.round((bottom - top) * width / N.w);
/** The list and Cook Mode windows are 960 px wide (60 px margins) and end above the bottom 60 px. */
const WK_W = 960;
const c = (y: number, w = 1206): Crop => ({ x: 0, y, w });
export const weekScenes = (): RfScene[] => [
  shot('hook', 'plan', c(850), c(850), { kicker: 'Four dinners planned · Planning is part of Plus', wide: true, h: WK_H(850, 2366), then: { at: 56, src: 'rf/planWed.png', srcW: N.w, srcH: N.h, crop0: c(850), crop1: c(850), h: WK_H(850, 2366) } }),
  shot('plan', 'planWed', c(850), c(850), { kicker: 'Planning the week is part of RecipeFix Plus', wide: true, h: WK_H(850, 2366) }, [{ x: 34, y: 1016, w: 1146, h: 567, at: 14, fade: true }]),
  // The free per-recipe list, captured whole from production (8 lines, 4 servings): the first view ends in the gap above Pantry, the second starts in the gap below the Produce rows.
  shot('shop', 'webList', c(530), c(530), { kicker: 'Free shopping list · Lemon Herb Roast Chicken', wide: WK_W, h: WK_H(530, 2190, WK_W), then: { at: 82, src: 'rf/webList.png', srcW: WEB_SCREEN.webList.w, srcH: WEB_SCREEN.webList.h, crop0: c(1790), crop1: c(1790), h: WK_H(1790, 2990, WK_W) } }),
  shot('cook', 'webGather', c(306), c(306), { kicker: 'Cook Mode · Lemon Herb Roast Chicken', wide: WK_W, h: WK_H(306, 1975, WK_W), then: { at: 66, src: 'rf/cookStep.png', srcW: N.w, srcH: N.h, crop0: c(170), crop1: c(170), h: WK_H(170, 1780, WK_W), marks: [{ x: 40, y: 886, w: 1130, h: 200, at: 14, fade: true }] } }),
  { id: 'end', kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'Plan the week, then cook.', sub: 'Free, no account to start.', plus: 'Planning the week is part of RecipeFix Plus.', fine: FINE_WEEK },
];

// ----- shared film machinery -----------------------------------------------------------------------------------------------
function foleyFor(beats: ReadonlyArray<{ id: string; from: number; frames: number }>): FoleyCue[] {
  const c: FoleyCue[] = [];
  beats.forEach((b, i) => {
    const at = (f: number) => (b.from + f) / FPS;
    c.push({ kind: 'whoosh', at: at(0), gain: i === 0 ? 0.16 : 0.2 }, { kind: 'tick', at: at(14), gain: 0.22 }, { kind: 'tock', at: at(34), gain: 0.2 }, { kind: 'tick', at: at(60), gain: 0.2 });
    if (b.frames > 100) c.push({ kind: 'tock', at: at(90), gain: 0.18 });
    if (i === beats.length - 1) c.push({ kind: 'ding', at: at(14), gain: 0.3 });
  });
  return c;
}
const visibleOf = (scenes: RfScene[]) => scenes.flatMap((s) => s.kind === 'shot' ? [s.kicker ?? '', s.note ?? '', s.strap ?? '', s.pair?.old ?? '', s.pair?.next ?? '', ...(s.head ?? []).flatMap((l) => l.map((w) => w.t))] : s.kind === 'redpen' ? [s.kicker, s.foot ?? '', ...s.pairs.flatMap((p) => [p.old, p.next])] : s.kind === 'stepdiff' ? [s.kicker, s.before, s.after, s.note, s.beforeLabel, s.afterLabel] : [s.line, s.sub, s.plus ?? '', s.fine, 'RecipeFix', 'recipefix.app']).filter(Boolean);
export const VISIBLE = { intro: () => visibleOf(introScenes()), ba: () => visibleOf(baScenes()), reel: () => visibleOf(reelScenes()), cwai: () => visibleOf(cwaiScenes()), week: () => visibleOf(weekScenes()) };

const SOURCES = [
  { id: 'evidencePack', name: 'RecipeFix product evidence pack v1 (2026-12-08), the only source of claims', url: `file://${PACK}`, quote: 'Ingredients and steps, rewritten. Adapt a recipe for your diet, servings and substitutions. Free, no account to start.' },
  { id: 'nativeCapture', name: 'RecipeFix iPhone app capture, build 140 (seeded example kitchen)', url: `file://${NATIVE}`, quote: 'Real app screens: adapt, method with notes, what changed, plan, grocery, Cook Mode.' },
  { id: 'cpResult', name: 'Real production result, Crispy Chicken Parmesan, gluten-free, 4 to 6 (captured 2026-11-13)', url: `file://${LANDING}/src/data/landingRealResult.ts`, quote: 'Plan on three batches rather than two, keeping the same time per batch; check the coating early and lower the heat if the gluten-free crumbs brown too quickly.' },
  { id: 'webCapture', name: 'RecipeFix production web app capture, 2026-12-08 (eval account, real taps: Save on the Original, then the app own add-to-list)', url: `file://${WEB_C}`, quote: 'Real app screens: the free shopping list for one recipe (8 lines) and Cook Mode, Before you start, Everything you need 8.' },
  { id: 'cwaiDemo', name: 'Cook with AI recorded demo (2026-11-25 evaluation replayed in the web app)', url: `file://${LANDING}/docs/ui/landing-evolve-20261207/CWAI_VIDEO.md`, quote: 'Recorded Nov 25 evaluation using test images. Recipe and estimates are excerpts, not live AI.' },
];
const baseSpec = {
  studioId: 'recipefix-film', compositionId: 'RfProduct', format: 'product-film',
  stage: (st: Studio) => stageScreens(st, false),
  editorial: { scope: 'product_marketing', hasProductPromotion: true, hasBrandMarks: true },
  commercial: 'RecipeFix product film. Claims limited to the 2026-12-08 evidence pack (rows named in the factMap); no price, rating, user count, diet count, health or allergy claim.',
  imagery: 'Real RecipeFix app captures (iPhone build 140 example kitchen), cropped and panned only; the red-pen lines and step notes are typeset by Halyard from verbatim recorded text. No publisher photos, no stock, no invented UI.',
  syntheticMedia: 'Synthetic narration (Kokoro, af_heart voice); foley is synthesized. Screens recorded from the real app; no live model call was made.',
  uncertainty: 'Gluten-free example is a recorded production result (2026-11-13), shown as one example, not a safety claim. Plan and grocery screens are a seeded example kitchen. "Free, no account to start" is C16; limits and Plus pricing deliberately not stated. Review PENDING.',
  sources: SOURCES, productionSources: ['video/RfProduct.tsx', 'src/formats/recipefixMedia.ts', 'src/narratedFilm.ts', 'src/motionQa.ts', 'src/foley.ts', 'video/KineticCaptions.tsx', 'video/premium/motion.ts'],
  motionFloor: 0.3, hookFloor: 0.8,
} as const;
const rfProps = (scenes: (beats: NarratedFilmSpec['props'] extends (n: infer P) => unknown ? P extends { beats: infer B } ? B : never : never) => RfScene[]) => (n: { beats: never; frames: number; audio: string; captions: never }) => ({ ...n, scenes: scenes(n.beats) });

const mid = (beats: ReadonlyArray<{ from: number; frames: number }>) => beats.map((b) => b.from + Math.round(b.frames * 0.6));
/** Where the caption plate sits at a frame: the read-back QA looks there instead of the default band. */
const captionAt = (scenes: () => RfScene[]) => (frame: number, beats: ReadonlyArray<{ id: string; from: number; frames: number }>) => captionTopFor(scenes().find((s) => s.id === beats.find((b) => frame >= b.from && frame < b.from + b.frames)?.id));
const mk = (over: Partial<NarratedFilmSpec> & Pick<NarratedFilmSpec, 'outName' | 'script' | 'band' | 'summary' | 'postText' | 'claims' | 'visibleCopy' | 'factMap' | 'props'>): NarratedFilmSpec => ({ ...baseSpec, foley: foleyFor, keyFrames: mid, ...over } as unknown as NarratedFilmSpec);

export const INTRO_SPEC = mk({
  captionTopAt: captionAt(introScenes),
  outName: 'recipefix-product-intro', script: INTRO_SCRIPT, band: { minSeconds: 30, maxSeconds: 45 }, platforms: ['tiktok', 'instagram'],
  summary: 'RecipeFix in one film: a recipe rewritten for diet and servings with rewritten steps, then plan, shop and cook, on real app screens.',
  postText: 'RecipeFix rewrites a recipe you already have for how you eat and how many you are feeding. Ingredients and steps, rewritten. Then plan your week (Plus), shop and cook. Free, no account to start. recipefix.app Voiceover added; screens recorded from the real app.',
  claims: ['C1 Ingredients and steps, rewritten.', 'C2 Adapt a recipe for your diet, servings and substitutions.', 'C5 A shopping list comes with every recipe.', 'C6 Plan your week and turn it into one grocery list. (Plus)', 'C7 Cook Mode, step by step.', 'C16 Free, no account to start.'],
  visibleCopy: VISIBLE.intro(), props: rfProps(() => introScenes()) as never,
  factMap: (id) => ({ kind: 'product_claim', sourceIds: ['evidencePack', 'nativeCapture'], ...{ claim: ({ hook: 'C1/C2', bring: 'pack section 1', adapt: 'C2, C1', steps: 'C1', plan: 'C6', shop: 'C5', cook: 'C7', end: 'C16, C1' } as Record<string, string>)[id] } }),
});
export const BA_SPEC = mk({
  captionTopAt: captionAt(baScenes),
  outName: 'recipefix-before-after', script: BA_SCRIPT, band: { minSeconds: 20, maxSeconds: 30 }, platforms: ['tiktok', 'instagram'],
  summary: 'One recorded adaptation, Crispy Chicken Parmesan gluten-free for six: swapped and rescaled lines in red pen, the browning step before and after, and the marked recipe.',
  postText: 'One real adaptation: Crispy Chicken Parmesan, gluten-free, for six instead of four. The flour and breadcrumbs swap, every amount rescales, and the browning step is rewritten: three batches, not two. Ingredients and steps, rewritten. recipefix.app Voiceover added; recorded result.',
  claims: ['C1 Ingredients and steps, rewritten.', 'C2 Adapt a recipe for your diet, servings and substitutions.'],
  visibleCopy: VISIBLE.ba(), props: rfProps(() => baScenes()) as never,
  factMap: (id) => ({ kind: 'product_claim', sourceIds: id === 'marked' ? ['evidencePack', 'nativeCapture'] : ['evidencePack', 'cpResult'], ...{ claim: ({ hook: 'C2', lines: 'C1, C2', step: 'C1', marked: 'C1 capture', end: 'C1' } as Record<string, string>)[id] } }),
});
export const REEL_SPEC = mk({
  captionTopAt: captionAt(reelScenes),
  outName: 'recipefix-reel', script: REEL_SCRIPT, band: { minSeconds: 15, maxSeconds: 20 }, platforms: ['instagram', 'tiktok'], hookFloor: 1.0,
  summary: 'Instagram Reel cut: gluten-free for six, the red-pen swaps and the rewritten browning step, 18 seconds.',
  postText: 'Gluten-free, for six. Watch the steps change: flour and breadcrumbs swap, every amount rescales, three batches not two. Ingredients and steps, rewritten. Free, no account to start. recipefix.app Voiceover added; recorded result.',
  claims: ['C1 Ingredients and steps, rewritten.', 'C2 Adapt a recipe for your diet, servings and substitutions.', 'C16 Free, no account to start.'],
  visibleCopy: VISIBLE.reel(), props: rfProps(() => reelScenes()) as never,
  factMap: (id) => ({ kind: 'product_claim', sourceIds: ['evidencePack', 'cpResult'], ...{ claim: ({ hook: 'C2', lines: 'C1, C2', step: 'C1', end: 'C1, C16' } as Record<string, string>)[id] } }),
});
export const CWAI_SPEC = mk({
  captionTopAt: captionAt(cwaiScenes),
  outName: 'recipefix-cook-with-ai', script: CWAI_SCRIPT, band: { minSeconds: 25, maxSeconds: 40 }, platforms: ['tiktok', 'instagram'],
  stage: (st: Studio) => stageScreens(st, true),
  summary: 'Cook with AI feature story on the real recording: three photos and a question, ideas, a goal of at least 35 g protein under 650 cal, the change and the estimate, a question while cooking. Part of Plus.',
  postText: 'Cook with AI, part of RecipeFix Plus: photograph what you have, get ideas, set a goal, ask while you cook. In this recorded example the estimate was 38 g protein and 641 calories; an estimate for that one recipe, not a promise. Recorded evaluation with test images, web app. recipefix.app Voiceover added.',
  claims: ['C8 Ask about a recipe while you cook, or have it changed. (Plus only)', 'C13 When you ask for numbers it reports what it reached, including when it falls short.', 'C3 Nutrition estimates.', 'C16 Free, no account to start.'],
  visibleCopy: VISIBLE.cwai(), props: rfProps((beats) => cwaiScenes(beats)) as never,
  factMap: (id) => ({ kind: 'product_claim', sourceIds: ['evidencePack', 'cwaiDemo'], ...{ claim: ({ ask: 'C8 recorded example', ideas: 'recorded example', pick: 'recorded example', goal: 'C13', changed: 'recorded example', estimate: 'C13, C3, recorded example', cook: 'C8', end: 'C8, C16' } as Record<string, string>)[id] } }),
  uncertainty: 'The recording replays the 2026-11-25 evaluation in the web app (not an iPhone). Test package labels are inputs; answers are recorded model outputs; 38 g protein and 641 cal are estimates for that one recipe and not a promise. Cook with AI is Plus only (TIER_MATRIX). Review PENDING.',
});

export const WEEK_SPEC = mk({
  captionTopAt: captionAt(weekScenes),
  outName: 'recipefix-plan-your-dinners', script: WEEK_SCRIPT, band: { minSeconds: 20, maxSeconds: 30 }, platforms: ['tiktok', 'instagram'],
  summary: 'Plan your dinners: four dinners planned for the week, one of them (Lemon Herb Roast Chicken) through its shopping-list lines and Cook Mode, on real app screens (example kitchen). Planning the week is Plus; the shopping list for any recipe and Cook Mode are free.',
  postText: 'Plan your dinners for the week (planning the week is part of RecipeFix Plus), then take one of them to its shopping list and cook it step by step. A shopping list comes with every recipe, free. Free, no account to start. recipefix.app Voiceover added; screens recorded from the real app (example kitchen).',
  claims: ['C5 A shopping list comes with every recipe.', 'C7 Cook Mode, step by step.', 'C16 Free, no account to start.', 'Tier: planning the week is part of RecipeFix Plus (pack C6 tier column); no claim that a plan becomes one list.'],
  visibleCopy: VISIBLE.week(), props: rfProps(() => weekScenes()) as never,
  factMap: (id) => ({ kind: 'product_claim', sourceIds: ['evidencePack', 'nativeCapture', 'webCapture'], ...{ claim: ({ hook: 'Plus tier (C6 tier column)', plan: 'Plus tier; sample week, four meals', shop: 'C5', cook: 'C7', end: 'C16, Plus tier' } as Record<string, string>)[id] } }),
  uncertainty: 'Plan, shopping-list and Cook Mode screens are a seeded example kitchen (iPhone build 140). The plan is four meals over four days from two crops of the same week (Mon and Tue, then Wed and Thu). The shopping-list scene (v3) is a capture of the production web app (recipefix.app, eval account, 2026-12-08) of the free per-recipe list for Lemon Herb Roast Chicken at 4 servings, produced by the app own add-to-list through real taps only (Save on the Original, then More, Add to shopping list, Add 8 items to my list); no row was written directly. It shows all 8 lines under the app own 8 to buy count, so it matches Cook Mode (Everything you need, 8); the app shows Chicken with quantity 1 for 1 whole chicken, about 4 lb (its own parsing). The list and the saved recipe were removed afterwards with the app own Clear list and Delete recipe. The v2 capture (rows written directly) is superseded and not genuine; its stills are deleted. The film does not say the list was built from the plan. Cook Mode: the Gather your ingredients screen is a capture of the same real-tap saved recipe (Cook, Start cooking), step 1 of 8 is the native take-2 capture. Concept v1 (One week, one list) and its rounds v1 to v3 are superseded: no merged-list capture exists because planning is Plus only and the eval account was shown the paywall. No number beyond the four meals shown. Review PENDING.',
});

export const FILM_SPECS = { intro: INTRO_SPEC, 'before-after': BA_SPEC, reel: REEL_SPEC, 'cook-with-ai': CWAI_SPEC, week: WEEK_SPEC } as const;
export type RfFilmKey = keyof typeof FILM_SPECS;
export const makeRfFilm = (key: RfFilmKey, opts: { brand: BrandId; outDir: string; date?: string; stillsOnly?: boolean; scale?: number; narrationManifest?: string }): Promise<StudioRecord> => makeNarratedFilm(FILM_SPECS[key], opts);

/** scripts.json for tools/kokoro-batch.py: one batch holds every film's lines so the text is single-sourced. */
export function writeNarrationScripts(dir: string, only?: readonly string[]) {
  mkdirSync(dir, { recursive: true });
  const body = Object.fromEntries(Object.entries({ intro: INTRO_SCRIPT, ba: BA_SCRIPT, reel: REEL_SCRIPT, cwai: CWAI_SCRIPT, week: WEEK_SCRIPT }).filter(([k]) => !only || only.includes(k)).map(([k, v]) => [k, v.map((l) => ({ id: l.id, text: l.text }))]));
  writeJson(path.join(dir, 'scripts.json'), body);
  return path.join(dir, 'scripts.json');
}

// ----- 5. Carousels (1080x1350 PNG) ---------------------------------------------------------------------------------------
const CAROUSEL_FINE = 'Screens recorded from the real app (example kitchen). Text is from a recorded result.';
export const CAROUSEL_A: RfSlide[] = [
  { kind: 'cover', kicker: 'One recorded adaptation', head: [[{ t: 'What changes' }], [{ t: 'when a recipe' }], [{ t: 'is adapted', em: true }]], sub: 'Crispy Chicken Parmesan, gluten-free, for six instead of four.' },
  { kind: 'redpen', kicker: 'Swaps', pairs: CP_PAIRS.slice(0, 2), foot: 'The flour and the breadcrumbs swap.' },
  { kind: 'redpen', kicker: 'Amounts', pairs: [CP_PAIRS[2]!, { old: '2 large eggs', next: '3 large eggs' }, { old: '3 tablespoons olive oil, divided', next: '4½ tablespoons olive oil, divided' }], foot: 'Every amount is rescaled from four servings to six.' },
  { kind: 'text', kicker: 'The browning step, before', before: CP_STEP_BEFORE, beforeLabel: 'As written', note: 'Written for four.' },
  { kind: 'text', kicker: 'The browning step, after', after: CP_STEP_AFTER, hi: CP_STEP_HI, afterLabel: 'Rewritten for six', note: CP_STEP_NOTE },
  { kind: 'shot', kicker: 'On the recipe in the app', caption: 'Changed lines and rewritten steps are marked.', src: 'rf/method.png', srcW: N.w, srcH: N.h, crop: { x: 60, y: 640, w: 1080 } },
  { kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'Ingredients and steps, rewritten.', sub: 'Free, no account to start.', fine: CAROUSEL_FINE },
];
export const CAROUSEL_B: RfSlide[] = [
  { kind: 'cover', kicker: 'Plan · Shop', head: [[{ t: 'One grocery list' }], [{ t: 'for the ' }, { t: 'week', em: true }]], sub: 'Plan your week and turn it into one grocery list.' },
  { kind: 'shot', kicker: 'Plus · Plan', caption: 'Choose your dinners for the week.', src: 'rf/plan.png', srcW: N.w, srcH: N.h, crop: { x: 0, y: 380, w: 1206 } },
  { kind: 'shot', kicker: 'Plus · Plan', caption: 'Open the grocery list from the plan.', src: 'rf/plan.png', srcW: N.w, srcH: N.h, crop: { x: 20, y: 590, w: 760 } },
  { kind: 'shot', kicker: 'Shop', caption: 'One list, grouped by aisle.', src: 'rf/grocery.png', srcW: N.w, srcH: N.h, crop: { x: 0, y: 400, w: 1206 } },
  { kind: 'shot', kicker: 'Shop', caption: 'Shared ingredients merge, and what you have is flagged.', src: 'rf/grocery.png', srcW: N.w, srcH: N.h, crop: { x: 30, y: 1000, w: 1146 } },
  { kind: 'big', kicker: 'Sample week', head: [[{ t: 'Four dinners,' }], [{ t: '41 ingredient lines,' }], [{ t: 'a shorter list.', em: true }]], sub: 'Four dinners, 41 ingredient lines, merged by aisle into a shorter list. Sample week.' },
  { kind: 'end', mark: 'brand/recipefix-mark-512.png', line: 'One grocery list for the week.', sub: 'A shopping list comes with every recipe, free.', plus: 'Planning a week is part of Plus.', fine: CAROUSEL_FINE },
];

const CAROUSEL_META = {
  a: { id: 'recipefix-carousel-adapted', summary: 'Carousel: what changes when a recipe is adapted, on one recorded gluten-free adaptation for six (swaps, amounts, the browning step before and after, the marked recipe).',
    post: 'What changes when a recipe is adapted? One recorded example: Crispy Chicken Parmesan, gluten-free, for six instead of four. The flour and breadcrumbs swap, every amount rescales, and the browning step is rewritten: three batches, not two. Ingredients and steps, rewritten. Free, no account to start. recipefix.app Screens recorded from the real app.',
    claims: ['C1 Ingredients and steps, rewritten.', 'C2 Adapt a recipe for your diet, servings and substitutions.', 'C16 Free, no account to start.'], sourceIds: ['evidencePack', 'cpResult', 'nativeCapture'] },
  b: { id: 'recipefix-carousel-grocery', summary: 'Carousel: one grocery list for the week, from the planner to the aisle-grouped list, with the sample week of four dinners and 41 ingredient lines.',
    post: 'One grocery list for the week. Plan your dinners, open the grocery list, and shared ingredients are merged by aisle. Planning a week is part of Plus; a shopping list comes with every recipe, free. Sample week: four dinners, 41 ingredient lines, merged into a shorter list. recipefix.app Screens recorded from the real app (example kitchen).',
    claims: ['C5 A shopping list comes with every recipe.', 'C6 Plan your week and turn it into one grocery list. (Plus)', 'C14 Four dinners, 41 ingredient lines, merged by aisle into a shorter list.'], sourceIds: ['evidencePack', 'nativeCapture'] },
} as const;

export function finishRfCarousel(key: 'a' | 'b', r: Awaited<ReturnType<typeof makeRfCarousel>>) {
  const brand = r.brand;
  const meta = CAROUSEL_META[key];
  const texts = r.slides.flatMap((s) => Object.values(s).flatMap((v) => typeof v === 'string' ? [v] : Array.isArray(v) ? JSON.stringify(v).match(/"(?:t|old|next)":"([^"]*)"/g) ?? [] : []));
  const dash = [...texts, meta.post].filter((t) => /[–—]/.test(t));
  const dims = r.files.map((f) => execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', f], { encoding: 'utf8' }).trim());
  const checks = [
    { id: 'slides.count', passed: r.files.length >= 5 && r.files.length <= 7, detail: `${r.files.length} slides`, problems: [] as string[] },
    { id: 'slides.canvas', passed: dims.every((d) => d === '1080,1350'), detail: [...new Set(dims)].join(' '), problems: [] as string[] },
    { id: 'copy.no_dashes', passed: dash.length === 0, detail: `${texts.length} strings scanned`, problems: dash },
  ];
  const record = {
    schema: 1, id: meta.id, brand, format: 'product-carousel', summary: meta.summary, made_at: new Date().toISOString(),
    outputs: { slides: r.files },
    posts: { instagram_carousel: { platform: 'instagram', kind: 'carousel', media: r.files, text: meta.post } },
    sources: SOURCES.filter((x) => (meta.sourceIds as readonly string[]).includes(x.id)), claims: [...meta.claims],
    assets: [...r.studioFonts, ...r.staged, ...r.files.map((f) => ({ id: f, sha256: sha(readFileSync(f)), licence: 'first-party render', provenance: 'Rendered by Halyard from recorded app captures and verbatim recorded text.' }))],
    qa: { passed: checks.every((c) => c.passed), checks }, cost_usd: 0,
    disclosures: {
      screens: 'Screens recorded from the real app (iPhone build 140, seeded example kitchen); cropped only. Quoted lines are verbatim from a recorded production result (2026-11-13).',
      imagery: 'Real app captures plus Halyard typography. No publisher photos, no stock, no invented UI.',
      factMap: r.slides.map((_, i) => ({ slide: i + 1, sourceIds: meta.sourceIds, claims: meta.claims.map((c) => c.split(' ')[0]) })),
      productionReview: 'PENDING: no independent review is attached; producer self-critique only.',
      review: 'PENDING. Human viewing and independent rubric review remain open. Nothing is approved, scheduled or published.',
    },
  };
  writeJson(path.join(r.out, 'record.json'), record);
  writeFileSync(path.join(r.out, 'post.txt'), `${meta.post}\n`);
  writeJson(path.join(r.out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), slides: r.files.map((f) => ({ file: f, sha256: sha(readFileSync(f)) })), fullPlaybackApproval: false });
  return record;
}

// ----- 6. X posts ---------------------------------------------------------------------------------------------------------
/** Each post rests on named evidence-pack rows (claims table, section 5 example) and nothing else. {link} is a placeholder. */
export const X_POSTS: ReadonlyArray<{ id: string; text: string; claims: string[]; basis: string }> = [
  { id: 'x01', text: 'Your recipe, rewritten for how you eat. Bring a link, pasted text or a photo, and RecipeFix rewrites the ingredients and the steps. Free, no account to start. {link}', claims: ['C1', 'C16'], basis: 'Section 1 plain words; C1 "Ingredients and steps, rewritten."; C16' },
  { id: 'x02', text: 'Swapping an ingredient on a list is easy. Making the method still work is the point. RecipeFix rewrites the cooking steps, not just the ingredients.', claims: ['C1'], basis: 'Section 1 ("The steps are the point"); C1' },
  { id: 'x03', text: 'One recorded example: Crispy Chicken Parmesan, gluten-free, for six instead of four. The flour and breadcrumbs swap, every amount rescales, and the browning step becomes three batches, not two. {link}', claims: ['C1', 'C2'], basis: 'C1/C2 capture (adapt-phone-top, landing real result 2026-11-13, landingRealResult.ts)' },
  { id: 'x04', text: 'A note RecipeFix wrote on a rewritten step: "Plan on three batches rather than two. Check the coating early and lower the heat if the gluten-free crumbs brown too quickly." From a recorded adaptation.', claims: ['C1'], basis: 'C1; landingRealResult.ts step note (verbatim, trimmed)' },
  { id: 'x05', text: 'Adapt a recipe for your diet, servings and substitutions. The result marks the changed lines and the rewritten steps, so you can see what moved.', claims: ['C2', 'C1'], basis: 'C2 approved wording; C1 capture "changed lines and rewritten steps marked"' },
  { id: 'x06', text: 'A shopping list comes with every recipe. Plan your week and turn it into one grocery list: that part is Plus. {link}', claims: ['C5', 'C6'], basis: 'C5 and C6 approved wordings' },
  { id: 'x07', text: 'Sample week: four dinners, 41 ingredient lines, merged by aisle into a shorter list. Planning a week is part of Plus; the shopping list for any recipe is free.', claims: ['C14', 'C5', 'C6'], basis: 'C14 safe form (41 pinned by landingPersuasion.test.tsx); C5; C6' },
  { id: 'x08', text: 'Cook with AI is part of RecipeFix Plus. Ask about a recipe while you cook, or have it changed. Photograph what you have, get ideas, set a goal, or ask a question mid-recipe.', claims: ['C8'], basis: 'C8 approved wording; section 5 recorded example beats' },
  { id: 'x09', text: 'In a recorded example, Cook with AI was asked for at least 35g protein, under 650 cal. It estimated 38 g protein and 641 calories for that recipe. An estimate for one example, not a promise. Test images, web app recording.', claims: ['C13', 'C3'], basis: 'Section 5 real recorded example and its caveat; C13; C3' },
  { id: 'x10', text: 'See what you can cook from what you have. Looking is free. Putting the missing items on your list in one tap is Plus. {link}', claims: ['C9'], basis: 'C9 approved wording and tier note' },
];
export function writeRfPosts(outDir: string, brandId: BrandId) {
  const brand = requireFormatOwner('rf-posts', 'recipefix', brandId);
  const out = path.resolve(outDir); mkdirSync(out, { recursive: true });
  const bad = X_POSTS.flatMap((p) => [p.text.length >= 280 ? `${p.id}: ${p.text.length} chars` : '', /[–—]/.test(p.text) ? `${p.id}: dash` : '', (p.text.match(/\{link\}/g) ?? []).length > 1 ? `${p.id}: links` : '', /#/.test(p.text) ? `${p.id}: hashtag` : ''].filter(Boolean));
  if (bad.length) throw new Error(bad.join('; '));
  writeFileSync(path.join(out, 'post.txt'), X_POSTS.map((p) => `[${p.id}] ${p.text}`).join('\n\n') + '\n');
  const record = {
    schema: 1, id: 'recipefix-x-posts', brand, format: 'x-posts', summary: `${X_POSTS.length} text posts for X, each resting on named evidence-pack claims.`, made_at: new Date().toISOString(),
    outputs: { slides: [] }, posts: Object.fromEntries(X_POSTS.map((p) => [p.id, { platform: 'x', kind: 'text', media: [], text: p.text }])),
    sources: SOURCES.filter((x) => ['evidencePack', 'cpResult', 'cwaiDemo'].includes(x.id)), claims: Object.values(claimsAll),
    claimMap: X_POSTS.map((p) => ({ post: p.id, claims: p.claims, basis: p.basis, characters: p.text.length })),
    assets: [], qa: { passed: true, checks: [{ id: 'x.length', passed: true, detail: `max ${Math.max(...X_POSTS.map((p) => p.text.length))} characters (limit 279)`, problems: [] }, { id: 'x.dashes_links_hashtags', passed: true, detail: 'no em/en dash, at most one {link}, no hashtag', problems: [] }] }, cost_usd: 0,
    disclosures: { review: 'PENDING. Human review required; nothing is scheduled or published. {link} is a placeholder the publisher fills. Re-read pricing.ts and limits.ts before any number is added.', recordedExamples: 'Posts x03, x04 and x09 quote recorded results (2026-11-13 production result; 2026-11-25 evaluation) and say so.' },
  };
  writeJson(path.join(out, 'record.json'), record);
  return record;
}
export async function makeRfCarousel(key: 'a' | 'b', opts: { brand: BrandId; outDir: string; date?: string }) {
  const brand = requireFormatOwner('rfcarousel', 'recipefix', opts.brand);
  const slides = key === 'a' ? CAROUSEL_A : CAROUSEL_B;
  const out = path.resolve(opts.outDir);
  mkdirSync(out, { recursive: true });
  const st = openStudio('original', `recipefix-carousel-${key}`, opts.date, path.join(out, '_work'), { brand, brandMark: false });
  const staged = stageScreens(st, false);
  const props = { slides, total: slides.length };
  const frames = slides.map((_, i) => i);
  const files = await renderStills(st, 'RfCarousel', props, frames, 'slide', { outDir: out });
  // renderStills writes PNG then JPEG; keep the PNG deliverables, drop the JPEG twins.
  const pngs = files.map((f) => f.replace(/\.jpg$/, '.png'));
  for (const f of files) execFileSync('rm', ['-f', f]);
  const named = pngs.map((f, i) => { const to = path.join(out, `slide-${String(i + 1).padStart(2, '0')}.png`); execFileSync('mv', [f, to]); return to; });
  return { brand, out, files: named, staged, slides, studioFonts: studioFontAssets(st), root: REPO_ROOT };
}
export { claimsAll };
