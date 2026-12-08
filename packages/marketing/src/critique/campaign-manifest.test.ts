import { existsSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { CAMPAIGN_SLOTS, DAYS, KIND_OF_TYPE, PLAN_TOTALS, TEXT_FOLDER, TEXT_POST_ASSIGNMENT, type CampaignSlot } from './campaign-manifest.js';
import { FOLDER_KINDS, folderKind } from './folder.js';
import { MEDIA_ROOT } from './ops.js';

const of = (type: CampaignSlot['type']) => CAMPAIGN_SLOTS.filter((s) => s.type === type);
/** Days since the start of week 1, Monday = 0. */
const dayNumber = (s: CampaignSlot) => (s.week - 1) * 7 + DAYS.indexOf(s.day);

describe('campaign manifest', () => {
  it('matches the plan totals, named literally: 13 videos, 4 carousels, 4 images, 12 text posts', () => {
    expect(of('video')).toHaveLength(13);
    expect(of('carousel')).toHaveLength(4);
    expect(of('image')).toHaveLength(4);
    expect(of('text')).toHaveLength(12);
    expect(CAMPAIGN_SLOTS).toHaveLength(33);
    expect(PLAN_TOTALS).toEqual({ video: 13, carousel: 4, image: 4, text: 12 });
  });

  it('resolves every slot to a folder kind the ledger knows, and the kind fits the slot type', () => {
    expect([...FOLDER_KINDS]).toEqual(['video', 'images', 'posts']);
    expect(KIND_OF_TYPE).toEqual({ video: 'video', carousel: 'images', image: 'images', text: 'posts' });
    for (const s of CAMPAIGN_SLOTS) {
      expect(['video', 'images', 'posts'], s.id).toContain(s.kind);
      expect(s.kind, s.id).toBe({ video: 'video', carousel: 'images', image: 'images', text: 'posts' }[s.type]);
    }
  });

  it('names the 13 films, 4 carousels and 4 images by folder, in posting order', () => {
    expect(of('video').map((s) => s.folder)).toEqual([
      'claude-20261208-pip-half-egg', 'claude-20261208-recipefix-intro', 'claude-20261207-trivia-berry',
      'claude-20261207-pip-rest', 'claude-20261208-recipefix-before-after', 'claude-20261208-tomato-court',
      'claude-20261208-pip-board', 'claude-20261208-recipefix-week', 'claude-20261208-nut-puzzle',
      'claude-20261208-popsicle-story', 'claude-20261208-recipefix-cook-with-ai', 'claude-20261208-recipefix-reel', 'claude-20261208-pip-reads-the-recipe',
    ]);
    expect(of('carousel').map((s) => s.folder)).toEqual([
      'claude-20261208-recipefix-carousel-adapted', 'claude-20261208-recipefix-carousel-halve',
      'claude-20261208-recipefix-carousel-grocery', 'claude-20261208-recipefix-carousel-cook-with-ai',
    ]);
    expect(of('image').map((s) => s.folder)).toEqual([
      'claude-20261208-recipefix-image-1', 'claude-20261208-recipefix-image-2', 'claude-20261208-recipefix-image-3', 'claude-20261208-recipefix-image-4',
    ]);
  });

  it('is in posting order, with unique slot ids, and every week has one carousel, one image and three text posts', () => {
    const days = CAMPAIGN_SLOTS.map(dayNumber);
    expect(days).toEqual([...days].sort((a, b) => a - b));
    expect(new Set(CAMPAIGN_SLOTS.map((s) => s.id)).size).toBe(33);
    for (const w of [1, 2, 3, 4] as const) {
      const mine = CAMPAIGN_SLOTS.filter((s) => s.week === w);
      expect(mine.filter((s) => s.type === 'carousel'), `week ${w}`).toHaveLength(1);
      expect(mine.filter((s) => s.type === 'image'), `week ${w}`).toHaveLength(1);
      expect(mine.filter((s) => s.type === 'text'), `week ${w}`).toHaveLength(3);
      expect(mine.filter((s) => s.type === 'video'), `week ${w}`).toHaveLength(w === 4 ? 4 : 3);
    }
  });

  it('puts Monday, Wednesday and Friday films in each week as the plan table says, and the reel as the week 4 extra', () => {
    const film = (w: number, d: string) => CAMPAIGN_SLOTS.find((s) => s.type === 'video' && s.week === w && s.day === d)?.folder;
    expect(film(1, 'Mon')).toBe('claude-20261208-pip-half-egg');
    expect(film(1, 'Wed')).toBe('claude-20261208-recipefix-intro');
    expect(film(1, 'Fri')).toBe('claude-20261207-trivia-berry');
    expect(film(2, 'Mon')).toBe('claude-20261207-pip-rest');
    expect(film(2, 'Wed')).toBe('claude-20261208-recipefix-before-after');
    expect(film(2, 'Fri')).toBe('claude-20261208-tomato-court');
    expect(film(3, 'Mon')).toBe('claude-20261208-pip-board');
    expect(film(3, 'Wed')).toBe('claude-20261208-recipefix-week');
    expect(film(3, 'Fri')).toBe('claude-20261208-nut-puzzle');
    expect(film(4, 'Mon')).toBe('claude-20261208-popsicle-story');
    expect(film(4, 'Wed')).toBe('claude-20261208-recipefix-cook-with-ai');
    expect(film(4, 'Fri')).toBe('claude-20261208-pip-reads-the-recipe');
    expect(film(4, 'Thu')).toBe('claude-20261208-recipefix-reel');
  });

  it('assigns the 12 posts once each, with plan and grocery posts in week 3 and Cook with AI posts in week 4', () => {
    const texts = of('text');
    expect(texts.every((s) => s.folder === TEXT_FOLDER)).toBe(true);
    expect(texts.map((s) => s.postId).sort()).toEqual(['x01', 'x02', 'x03', 'x04', 'x05', 'x06', 'x07', 'x08', 'x09', 'x10', 'x11', 'x12']);
    const weekOf = (id: string) => texts.find((s) => s.postId === id)!.week;
    expect(weekOf('x06')).toBe(3);
    expect(weekOf('x07')).toBe(3);
    expect(weekOf('x08')).toBe(4);
    expect(weekOf('x09')).toBe(4);
    expect(TEXT_POST_ASSIGNMENT).toEqual({ 1: ['x01', 'x03', 'x05'], 2: ['x02', 'x04', 'x11'], 3: ['x06', 'x07', 'x10'], 4: ['x08', 'x09', 'x12'] });
    for (const w of [1, 2, 3, 4] as const) expect(texts.filter((s) => s.week === w).map((s) => s.postId), `week ${w}`).toEqual(TEXT_POST_ASSIGNMENT[w]);
  });

  it('keeps x03, x04 and x05 on days that are not adjacent to each other', () => {
    const at = (id: string) => dayNumber(of('text').find((s) => s.postId === id)!);
    const [a, b, c] = [at('x03'), at('x04'), at('x05')];
    expect(Math.abs(a - b)).toBeGreaterThan(1);
    expect(Math.abs(b - c)).toBeGreaterThan(1);
    expect(Math.abs(a - c)).toBeGreaterThan(1);
  });

  // The real media volume is only mounted on the owner's machine; skip rather than fail anywhere else.
  it.skipIf(!existsSync(MEDIA_ROOT))('every slot folder exists on the media volume and the ledger reads it as the kind the manifest says', () => {
    for (const s of CAMPAIGN_SLOTS) {
      const dir = path.join(MEDIA_ROOT, s.folder);
      expect(existsSync(dir), s.folder).toBe(true);
      expect(folderKind(dir), s.folder).toBe(s.kind);
    }
  });
});
