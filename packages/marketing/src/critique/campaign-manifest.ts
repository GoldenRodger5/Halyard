/**
 * The RecipeFix v1 campaign, slot by slot, in posting order (RECIPEFIX_CAMPAIGN_V1_20261208.md
 * sections 2 and 4). Each slot names ONE asset folder under the media root; the gallery
 * (`gallery.ts`) joins that folder to the critique ledger by its folder name, so the ledger's
 * asset id and the manifest's `folder` are the same string.
 *
 * Which file inside a folder is current is NOT recorded here: it is read from the folder's
 * record.json (`final.file`, `final.slides`), so a re-render changes the page without touching
 * this file. Only a change of asset or of schedule edits the manifest.
 *
 * Text posts: all 12 live in one folder (`claude-20261208-recipefix-x-posts-v2`, posts x01 to x12)
 * and are spread three to a week by `TEXT_POST_ASSIGNMENT`:
 *   week 1 (meet it):       x01 intro, x03 adapted example, x05 what the result marks
 *   week 2 (see it work):   x02 the method is the point, x04 the note on a step, x11 Cook Mode
 *   week 3 (the week):      x06 plan and grocery list, x07 sample week, x10 cook from what you have
 *   week 4 (Cook with AI):  x08 Cook with AI, x09 Cook with AI measured example, x12 free versus Plus
 * Rules kept: x03, x04 and x05 land on Thursday of week 1, Thursday of week 2 and Saturday of week 1
 * (x03 Thu and x05 Sat are two days apart, x04 is a week later, so no two of the three are on
 * adjacent days); the two Cook with AI posts are in week 4; the two plan and grocery posts are in week 3.
 * Each post's media is the one record.json names for it, so a post and the week's image or carousel
 * agree (x05 and image 1, x02 and image 2, x03 and x04 and the adapted carousel).
 */
import type { FolderKind } from './folder.js';

export type SlotType = 'video' | 'carousel' | 'image' | 'text';
export type Week = 1 | 2 | 3 | 4;
export const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;
export type Day = (typeof DAYS)[number];

/** Plan rows of section 2: A brand video, B product video, C carousel, D single image, E text post. */
export type PlanRow = 'A' | 'B' | 'C' | 'D' | 'E';

export interface CampaignSlot {
  id: string;
  week: Week;
  day: Day;
  type: SlotType;
  planRow: PlanRow;
  title: string;
  /** Platforms the plan names for this slot (section 4, "Per platform"). */
  platforms: readonly string[];
  /** Folder name under the media root; also the critique ledger asset id. */
  folder: string;
  /** What the ledger's `folderKind` calls this folder. */
  kind: FolderKind;
  /** For a text post: the numbered post in the folder's post.txt (x01 to x12). */
  postId?: string;
  /** Plan wording for the slot, shown beside the title. */
  planNote?: string;
}

/** The campaign's totals (section 2). The gallery compares the manifest and the ledger against these. */
export const PLAN_TOTALS: Record<SlotType, number> = { video: 13, carousel: 4, image: 4, text: 12 };

export const TYPE_LABEL: Record<SlotType, string> = { video: 'Videos', carousel: 'Carousels', image: 'Images', text: 'Text posts' };

export const KIND_OF_TYPE: Record<SlotType, FolderKind> = { video: 'video', carousel: 'images', image: 'images', text: 'posts' };

const VIDEO = ['TikTok', 'Instagram Reels', 'YouTube Shorts'] as const;
const CAROUSEL = ['Instagram', 'X or Threads (slide 1 as the image)'] as const;
const IMAGE = ['Instagram', 'X', 'Threads'] as const;
const TEXT = ['X', 'Threads (after X)'] as const;

export const TEXT_FOLDER = 'claude-20261208-recipefix-x-posts-v2';

const video = (id: string, week: Week, day: Day, planRow: 'A' | 'B', title: string, folder: string, planNote?: string): CampaignSlot => ({ id, week, day, type: 'video', planRow, title, platforms: VIDEO, folder, kind: 'video', ...(planNote ? { planNote } : {}) });
const carousel = (id: string, week: Week, title: string, folder: string, planNote: string): CampaignSlot => ({ id, week, day: 'Tue', type: 'carousel', planRow: 'C', title, platforms: CAROUSEL, folder, kind: 'images', planNote });
const image = (id: string, week: Week, title: string, folder: string): CampaignSlot => ({ id, week, day: 'Sun', type: 'image', planRow: 'D', title, platforms: IMAGE, folder, kind: 'images' });
const text = (week: Week, day: Day, postId: string, title: string): CampaignSlot => ({ id: `w${week}-${day.toLowerCase()}-${postId}`, week, day, type: 'text', planRow: 'E', title, platforms: TEXT, folder: TEXT_FOLDER, kind: 'posts', postId });

/** In posting order: week, then day, then (within a day) video, carousel, text, image. */
export const CAMPAIGN_SLOTS: readonly CampaignSlot[] = [
  // Week 1: meet it
  video('w1-mon-half-egg', 1, 'Mon', 'A', 'Pip and the half egg', 'claude-20261208-pip-half-egg', 'Pip half egg'),
  carousel('w1-tue-carousel-adapted', 1, 'What changes when a recipe is adapted', 'claude-20261208-recipefix-carousel-adapted', 'Carousel: what changes'),
  text(1, 'Tue', 'x01', 'Your recipe, rewritten for how you eat'),
  video('w1-wed-product-intro', 1, 'Wed', 'B', 'RecipeFix product intro', 'claude-20261208-recipefix-intro', 'Product intro'),
  text(1, 'Thu', 'x03', 'One recorded example: chicken Parmesan, gluten-free, for six'),
  video('w1-fri-berry-trivia', 1, 'Fri', 'A', 'Which one is not a berry', 'claude-20261207-trivia-berry', 'Berry trivia'),
  text(1, 'Sat', 'x05', 'Adapt for your diet, servings and substitutions'),
  image('w1-sun-image-1', 1, 'One ingredient line, before and after (image 1)', 'claude-20261208-recipefix-image-1'),

  // Week 2: see it work
  video('w2-mon-three-minute-rest', 2, 'Mon', 'A', 'Pip and the three-minute rest', 'claude-20261207-pip-rest', 'Three-minute rest'),
  carousel('w2-tue-carousel-halve', 2, 'How to halve a recipe properly', 'claude-20261208-recipefix-carousel-halve', 'Carousel: halve a recipe (utility, no product)'),
  text(2, 'Tue', 'x02', 'The method has to still work'),
  video('w2-wed-before-after', 2, 'Wed', 'B', 'Before and after', 'claude-20261208-recipefix-before-after', 'Before and after'),
  text(2, 'Thu', 'x04', 'A note RecipeFix wrote on a rewritten step'),
  video('w2-fri-tomato-court', 2, 'Fri', 'A', 'The tomato that went to court', 'claude-20261208-tomato-court', 'Tomato court'),
  text(2, 'Sat', 'x11', 'Cook Mode, step by step'),
  image('w2-sun-image-2', 2, 'One cooking step, before and after (image 2)', 'claude-20261208-recipefix-image-2'),

  // Week 3: the week
  video('w3-mon-pip-board', 3, 'Mon', 'A', 'Pip and the board that would not stay', 'claude-20261208-pip-board', 'New Pip technique'),
  carousel('w3-tue-carousel-grocery', 3, 'One grocery list for the week', 'claude-20261208-recipefix-carousel-grocery', 'Carousel: one grocery list'),
  text(3, 'Tue', 'x06', 'A shopping list with every recipe; plan the week is Plus'),
  video('w3-wed-one-week-one-list', 3, 'Wed', 'B', 'One week, one list', 'claude-20261208-recipefix-week', 'One week, one list'),
  text(3, 'Thu', 'x07', 'Sample week: four dinners, one shorter list'),
  video('w3-fri-nut-puzzle', 3, 'Fri', 'A', 'Which one is a true nut', 'claude-20261208-nut-puzzle', 'New trivia'),
  text(3, 'Sat', 'x10', 'Cook from what you have'),
  image('w3-sun-image-3', 3, 'The berry puzzle question (image 3)', 'claude-20261208-recipefix-image-3'),

  // Week 4: Cook with AI
  video('w4-mon-popsicle-story', 4, 'Mon', 'A', 'The popsicle and the patent', 'claude-20261208-popsicle-story', 'New history or science'),
  carousel('w4-tue-carousel-cook-with-ai', 4, 'What Cook with AI does', 'claude-20261208-recipefix-carousel-cook-with-ai', 'Carousel: Cook with AI (Plus stated)'),
  text(4, 'Tue', 'x08', 'Cook with AI is part of Plus'),
  video('w4-wed-cook-with-ai-story', 4, 'Wed', 'B', 'The Cook with AI story', 'claude-20261208-recipefix-cook-with-ai', 'Cook with AI story'),
  video('w4-thu-reel-extra', 4, 'Thu', 'B', 'Reel cut, mid-week extra', 'claude-20261208-recipefix-reel', 'Reel cut (B) as a mid-week extra'),
  text(4, 'Thu', 'x09', 'Cook with AI, one recorded example'),
  video('w4-fri-pilot', 4, 'Fri', 'A', 'Pip reads the whole recipe (pilot)', 'claude-20261208-pip-reads-the-recipe', 'Pilot, 65 to 90 s'),
  text(4, 'Sat', 'x12', 'What is free and what is Plus'),
  image('w4-sun-image-4', 4, 'Pip tip card on halving an egg (image 4)', 'claude-20261208-recipefix-image-4'),
];

/** Per week, the three text posts as the manifest assigns them (shown on the page). */
export const TEXT_POST_ASSIGNMENT: Record<Week, readonly string[]> = {
  1: ['x01', 'x03', 'x05'],
  2: ['x02', 'x04', 'x11'],
  3: ['x06', 'x07', 'x10'],
  4: ['x08', 'x09', 'x12'],
};

export const ASSIGNMENT_NOTE =
  'Text posts are assigned from the 12 in x-posts-v2: week 1 x01, x03, x05; week 2 x02, x04, x11; week 3 x06, x07, x10 (plan and grocery posts x06 and x07 here); week 4 x08, x09, x12 (Cook with AI posts x08 and x09 here). x03, x04 and x05 sit on Thursday of week 1, Thursday of week 2 and Saturday of week 1, so no two of them fall on adjacent days. Each week also has one carousel on Tuesday and one image on Sunday; the week 4 reel is the Thursday extra. Days are a proposal for the owner to move.';
