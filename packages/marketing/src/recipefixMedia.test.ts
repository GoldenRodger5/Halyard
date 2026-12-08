import { describe, expect, it } from 'vitest';
import { BA_SCRIPT, CAROUSEL_A, CAROUSEL_B, CWAI_SCRIPT, FILM_SPECS, INTRO_SCRIPT, REEL_SCRIPT, VISIBLE, X_POSTS, baScenes, introScenes, reelScenes, cwaiScenes } from './formats/recipefixMedia.js';
import { repairBeatAlignment } from './localNarration.js';
import { FPS } from './studio.js';

const dash = /[–—]/;
const fake = (script: ReadonlyArray<{ id: string; minSeconds: number }>) => { let at = 0; return script.map((l) => { const frames = Math.round(l.minSeconds * FPS); const b = { id: l.id, from: at, frames, caption: l.id }; at += frames; return b; }); };

describe('RecipeFix product media (2026-12-08)', () => {
  const films = [
    { name: 'intro', script: INTRO_SCRIPT, scenes: introScenes(), visible: VISIBLE.intro() },
    { name: 'before-after', script: BA_SCRIPT, scenes: baScenes(), visible: VISIBLE.ba() },
    { name: 'reel', script: REEL_SCRIPT, scenes: reelScenes(), visible: VISIBLE.reel() },
    { name: 'cook-with-ai', script: CWAI_SCRIPT, scenes: cwaiScenes(), visible: VISIBLE.cwai() },
  ] as const;
  for (const f of films) {
    it(`${f.name}: one scene per narration beat, in order, and no dash anywhere the reader sees`, () => {
      expect(f.scenes.map((s) => s.id)).toEqual(f.script.map((l) => l.id));
      expect(f.visible.length).toBeGreaterThan(6);
      expect([...f.script.map((l) => l.text), ...f.visible].filter((t) => dash.test(t))).toEqual([]);
    });
  }
  it('the four films sit in their briefed duration bands and each has a product end card', () => {
    expect(FILM_SPECS.intro.band).toEqual({ minSeconds: 30, maxSeconds: 45 });
    expect(FILM_SPECS['before-after'].band).toEqual({ minSeconds: 20, maxSeconds: 30 });
    expect(FILM_SPECS['cook-with-ai'].band).toEqual({ minSeconds: 25, maxSeconds: 40 });
    expect(FILM_SPECS.reel.band).toEqual({ minSeconds: 15, maxSeconds: 20 });
    for (const f of films) expect(f.scenes.at(-1)!.kind).toBe('end');
  });
  it('forbidden claims never appear in any visible or spoken text', () => {
    const all = [...films.flatMap((f) => [...f.script.map((l) => l.text), ...f.visible]), ...X_POSTS.map((p) => p.text)].join('\n').toLowerCase();
    for (const bad of ['$', 'rating', 'stars', 'guarantee', 'allergy', 'celiac', 'calories remaining', 'unlimited', 'in a minute', 'in seconds', 'diets', 'thousands', 'loved by', 'trusted by']) expect(all.includes(bad), bad).toBe(false);
  });
  it('Cook with AI is called Plus on the film and in its end card', () => {
    const end = cwaiScenes().at(-1)!;
    expect(end.kind === 'end' && end.plus).toContain('Plus');
    expect(CWAI_SCRIPT.at(-1)!.text).toContain('Plus');
  });
  it('X posts: 6 to 10, each under 280 characters, at most one {link}, no hashtag, each mapped to claim rows', () => {
    expect(X_POSTS.length).toBeGreaterThanOrEqual(6);
    expect(X_POSTS.length).toBeLessThanOrEqual(10);
    for (const p of X_POSTS) {
      expect(p.text.length, p.id).toBeLessThan(280);
      expect((p.text.match(/\{link\}/g) ?? []).length, p.id).toBeLessThanOrEqual(1);
      expect(p.text.includes('#'), p.id).toBe(false);
      expect(p.claims.length, p.id).toBeGreaterThan(0);
      expect(p.claims.every((c) => /^C\d+$/.test(c)), p.id).toBe(true);
    }
    expect(new Set(X_POSTS.map((p) => p.id)).size).toBe(X_POSTS.length);
  });
  it('carousels have 5 to 7 slides and end on the product card', () => {
    for (const c of [CAROUSEL_A, CAROUSEL_B]) { expect(c.length).toBeGreaterThanOrEqual(5); expect(c.length).toBeLessThanOrEqual(7); expect(c.at(-1)!.kind).toBe('end'); }
    expect(JSON.stringify([CAROUSEL_A, CAROUSEL_B])).not.toMatch(dash);
  });
});

describe('repairBeatAlignment', () => {
  const beats = [{ id: 'a', from: 0, frames: 90, caption: 'one two three' }, { id: 'b', from: 90, frames: 90, caption: 'four five' }];
  it('keeps a good alignment and clamps a tail that runs into the next beat', () => {
    const good = [{ word: 'one', start: 0.3, end: 0.6 }, { word: 'two', start: 0.6, end: 0.9 }, { word: 'three', start: 0.9, end: 2.9 }, { word: 'four', start: 3.3, end: 3.6 }, { word: 'five', start: 3.6, end: 4.0 }];
    const r = repairBeatAlignment(good, beats, [1.0, 1.0]);
    expect(r.repaired).toEqual([]);
    expect(r.aligned[2]!.end).toBeLessThanOrEqual(0.3 + 1.0 + 0.3 + 1e-9);
  });
  it('rebuilds a beat whose words collapse onto one span or leave the beat, and leaves the other beat alone', () => {
    const bad = [{ word: 'one', start: 0.3, end: 0.6 }, { word: 'two', start: 0.6, end: 0.9 }, { word: 'three', start: 0.9, end: 1.2 }, { word: 'four', start: 5.0, end: 5.0 }, { word: 'five', start: 5.0, end: 5.0 }];
    const r = repairBeatAlignment(bad, beats, [1.0, 1.0]);
    expect(r.repaired).toEqual(['b']);
    expect(r.aligned[3]!.start).toBeCloseTo(3.3, 5);
    expect(r.aligned[4]!.end).toBeCloseTo(4.3, 5);
    expect(r.aligned[3]!.end).toBeLessThanOrEqual(r.aligned[4]!.start + 1e-9);
  });
});
