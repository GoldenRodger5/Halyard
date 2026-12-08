import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { CampaignSlot } from './campaign-manifest.js';
import { type SlotData, blockersOf, collectSlots, esc, findingAppliesToPost, isReady, levelOf, oneLine, renderGallery, summarize } from './gallery.js';
import { type AssetStatus, buildReview, status } from './ops.js';
import type { LedgerEvent } from './schema.js';
import { reduce } from './store.js';

// ---- factories: every test builds its own objects (no shared fixture, no mutation between tests)

const slot = (over: Partial<CampaignSlot> = {}): CampaignSlot => ({
  id: 'w1-mon-a', week: 1, day: 'Mon', type: 'video', planRow: 'A', title: 'Pip and the half egg', platforms: ['TikTok', 'Instagram Reels'], folder: 'asset-a', kind: 'video', ...over,
});

const statusOf = (over: Partial<AssetStatus> = {}): AssetStatus => ({
  assetId: 'asset-a', scores: { hook: 2, story: 1.5, craft: 1.5, truth: 2, brand: 2 }, total: 9, pass: true,
  openBlockers: 0, openMajors: 0, openTotal: 0, awaitingOwner: 1, checks: 'pass', level: 'ready_for_owner', ...over,
});

const data = (over: Partial<SlotData> = {}): SlotData => ({
  slot: slot(), folderPath: '/media/asset-a', found: true, problems: [],
  media: [{ abs: '/media/asset-a/film-v2.mp4', kind: 'video', label: 'film-v2.mp4', bytes: 5 * 1024 * 1024 }],
  durationSeconds: 30.7, caption: 'Pip is an egg.', status: statusOf(),
  review: { reviewerKind: 'independent', createdAt: '2026-12-08T10:00:00.000Z', file: 'film-v2.mp4', onCurrentVersion: true },
  findings: [], gates: ['Audio not listened to by a person. The owner must listen to this film before it goes out.'],
  checks: { at: '2026-12-08T11:00:00.000Z', results: [{ check: 'finalHold', passed: true }, { check: 'coverFrame', passed: true }] },
  ...over,
});

const OPTS = { generatedAt: '2026-12-08 12:00 UTC', ledgerPath: '/ledger.jsonl', mediaRoot: '/media' };

describe('esc and oneLine', () => {
  it('escapes markup and quotes, and turns em and en dashes into plain hyphens', () => {
    expect(esc('<script>alert("x")</script> & \'y\'')).toBe('&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &amp; &#39;y&#39;');
    expect(esc('one \u2014 two, 23\u201329')).toBe('one - two, 23-29');
  });
  it('keeps the first sentence of a note on one line and caps it', () => {
    expect(oneLine('First sentence here is long enough.   Second sentence.')).toBe('First sentence here is long enough.');
    expect(oneLine(`${'word '.repeat(80)}end`, 60).length).toBe(60);
    expect(oneLine(`${'word '.repeat(80)}end`, 60).endsWith('...')).toBe(true);
  });
  it('applies a finding to a post only when it names that post or names none', () => {
    expect(findingAppliesToPost('x07 (and x06) still point at an old slide', 'x07')).toBe(true);
    expect(findingAppliesToPost('x07 (and x06) still point at an old slide', 'x01')).toBe(false);
    expect(findingAppliesToPost('the whole set repeats one example', 'x01')).toBe(true);
  });
});

describe('levels, blockers and summary', () => {
  it('takes the level from the ledger status, and a collection problem forces not ready', () => {
    expect(levelOf(data())).toBe('ready_for_owner');
    expect(levelOf(data({ status: statusOf({ level: 'approved' }) }))).toBe('approved');
    expect(levelOf(data({ problems: ['folder not found: /x'], status: statusOf({ level: 'approved' }) }))).toBe('not_ready');
    expect(levelOf(data({ status: undefined }))).toBe('not_ready');
    expect(isReady(data({ status: statusOf({ level: 'not_ready' }) }))).toBe(false);
  });

  it('explains each cause of not ready, one line apiece, and says nothing for a ready slot', () => {
    expect(blockersOf(data())).toEqual([]);
    const bad = data({
      status: statusOf({ level: 'not_ready', scores: { hook: 2, story: 1, craft: 1.5, truth: 2, brand: 1.5 }, total: 8, pass: false, checks: 'fail', openMajors: 2 }),
      checks: { at: '2026-12-08T11:00:00.000Z', results: [{ check: 'finalHold', passed: true }, { check: 'frameUse', passed: false }] },
    });
    expect(blockersOf(bad)).toEqual([
      'latest independent score fails: total 8 (needs 8.5), below 1.5: story 1',
      'automated checks fail on the current version: frameUse',
      'open findings: 0 blocker, 2 major',
    ]);
    expect(blockersOf(data({ status: statusOf({ level: 'not_ready', scores: undefined, total: undefined, pass: undefined, checks: 'not_run' }) }))).toEqual([
      'no independent score yet', 'automated checks have not run on the current version',
    ]);
    expect(blockersOf(data({ found: false, problems: ['folder not found: /media/asset-a'], status: undefined }))).toEqual(['folder not found: /media/asset-a']);
  });

  it('counts by type against the plan and lists what blocks each not-ready slot', () => {
    const rows = [
      data(),
      data({ slot: slot({ id: 'v2', folder: 'asset-b' }), status: statusOf({ level: 'not_ready', checks: 'not_run' }) }),
      data({ slot: slot({ id: 'c1', type: 'carousel', kind: 'images', folder: 'asset-c' }), status: statusOf({ level: 'approved' }), gates: [] }),
      data({ slot: slot({ id: 't1', type: 'text', kind: 'posts', folder: 'asset-t', postId: 'x01' }), gates: [] }),
    ];
    const s = summarize(rows);
    const t = (type: string) => s.byType.find((r) => r.type === type)!;
    expect([t('video').plan, t('video').slots, t('video').ready, t('video').notReady]).toEqual([13, 2, 1, 1]);
    expect([t('carousel').plan, t('carousel').slots, t('carousel').ready, t('carousel').approved]).toEqual([4, 1, 1, 1]);
    expect([t('image').plan, t('image').slots]).toEqual([4, 0]);
    expect([t('text').plan, t('text').slots, t('text').ready]).toEqual([12, 1, 1]);
    expect([s.total.plan, s.total.slots, s.total.ready, s.total.notReady]).toEqual([33, 4, 3, 1]);
    expect(s.notReady.map((n) => n.data.slot.id)).toEqual(['v2']);
    expect(s.notReady[0]!.blockers).toEqual(['automated checks have not run on the current version']);
    expect(s.filmsToListenTo).toBe(2);
  });
});

describe('renderGallery', () => {
  it('shows a video with controls and no autoplay, by file:// path, with its facts', () => {
    const html = renderGallery([data({ findings: [{ id: 'Fabc', severity: 'minor', category: 'caption_overlap', dimension: 'craft', timestampSec: 6, detail: 'The caption touches the towel.' }] })], OPTS);
    expect(html).toContain('<video controls preload="metadata" playsinline src="file:///media/asset-a/film-v2.mp4">');
    expect(html).not.toMatch(/autoplay/i);
    expect(html).toContain('30.7 s, 5.0 MB');
    expect(html).toContain('Pip is an egg.');
    expect(html).toContain('<td class="pass">PASS</td>');
    expect(html).toContain('minor</span> caption_overlap at 6 s: The caption touches the towel.');
    expect(html).toContain('Audio not listened to by a person');
    expect(html).toContain('finalHold ok, coverFrame ok');
    expect(html).toContain('Ready for the owner');
  });

  it('states what the owner must know at the top, and the totals against the plan', () => {
    const html = renderGallery([data()], OPTS);
    expect(html).toContain('Nothing is published. Publishing, generation and token refresh are all off.');
    expect(html).toContain('The reviewers cannot hear audio. You must listen to every film yourself: 1 of 13 films');
    expect(html).toContain('<tr><td>Videos</td><td class="n">13</td><td class="n">1</td><td class="n">1</td>');
    expect(html).toContain('<th class="n">33</th><th class="n">1</th>');
  });

  it('shows every carousel slide and both image crops, and a text post with its own media', () => {
    const png = (n: string, w: number, h: number) => ({ abs: `/media/c/${n}.png`, kind: 'image' as const, label: `${n}.png`, width: w, height: h });
    const carousel = data({ slot: slot({ id: 'c', type: 'carousel', kind: 'images', title: 'What changes' }), media: [1, 2, 3, 4, 5].map((i) => png(`slide-0${i}`, 1080, 1350)), durationSeconds: undefined });
    const image = data({ slot: slot({ id: 'i', type: 'image', kind: 'images', title: 'One line' }), media: [png('image-1080x1350', 1080, 1350), png('image-1600x900', 1600, 900)] });
    const post = data({ slot: slot({ id: 't', type: 'text', kind: 'posts', postId: 'x04', title: 'A note' }), caption: 'A note RecipeFix wrote.', media: [png('slide-v2-05', 1080, 1350)], gates: [] });
    const html = renderGallery([carousel, image, post], OPTS);
    for (const i of [1, 2, 3, 4, 5]) expect(html).toContain(`src="file:///media/c/slide-0${i}.png"`);
    expect(html).toContain('Slide 5 (1080 x 1350)');
    expect(html).toContain('<figcaption>1080 x 1350');
    expect(html).toContain('<figcaption>1600 x 900');
    expect(html).toContain('<div class="post">A note RecipeFix wrote.</div>');
    expect(html).toContain('Goes out with this image:');
    expect(html).toContain('x04: A note');
    expect(html).toContain('src="file:///media/c/slide-v2-05.png"');
    expect(html).not.toContain('<video');
  });

  it('lists what blocks a not-ready slot in the summary and on its card, and links the two', () => {
    const html = renderGallery([data({ status: statusOf({ level: 'not_ready', checks: 'not_run' }) })], OPTS);
    expect(html).toContain('<a href="#w1-mon-a">Week 1 Mon: Pip and the half egg</a>');
    expect(html.match(/automated checks have not run on the current version/g)).toHaveLength(2);
    expect(html).toContain('badge no');
  });

  it('escapes everything it injects and carries no em or en dash, whatever the ledger or post held', () => {
    const evil = '<img src=x onerror=alert(1)> \u2014 and \u2013 "quoted"';
    const html = renderGallery([data({
      slot: slot({ title: evil }), caption: evil, findings: [{ id: 'F1', severity: 'major', category: 'other', dimension: 'brand', detail: evil }], gates: [evil],
      media: [{ abs: '/media/a b/"x".mp4', kind: 'video', label: evil }],
    })], OPTS);
    expect(html).not.toContain('<img src=x');
    expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
    expect(html).not.toMatch(/[\u2013\u2014]/);
    expect(html).toContain('src="file:///media/a%20b/%22x%22.mp4"');
  });

  it('works offline: no external request of any kind', () => {
    const html = renderGallery([data()], OPTS);
    expect(html).not.toMatch(/https?:\/\//);
    expect(html).not.toContain('<script');
    expect(html).not.toContain('<link');
  });
});

describe('collectSlots (temp folders and a built ledger view)', () => {
  const png1x1 = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNgYGD4DwABBAEAwS2OUAAAAABJRU5ErkJggg==', 'base64');
  const build = () => {
    const root = mkdtempSync(path.join(tmpdir(), 'gallery-'));
    const film = path.join(root, 'film-folder'); mkdirSync(film);
    writeFileSync(path.join(film, 'film-v1.mp4', ), 'old'); writeFileSync(path.join(film, 'film-v2.mp4'), '12345678');
    writeFileSync(path.join(film, 'record.json'), JSON.stringify({ final: { file: 'film-v2.mp4', durationSeconds: 28.5 }, disclosures: { audioListened: false } }));
    writeFileSync(path.join(film, 'post.txt'), 'A caption.');
    const posts = path.join(root, 'posts-folder'); mkdirSync(posts);
    writeFileSync(path.join(posts, 'post.txt'), '[x01] First post.\n\n[x02] Second post {link}\n');
    writeFileSync(path.join(posts, 'record.json'), JSON.stringify({ posts: { x02: { media: ['posts-folder/pic.png'] } } }));
    writeFileSync(path.join(posts, 'pic.png'), png1x1);
    const version = { file: 'film-v2.mp4', sha256: 'a'.repeat(64) };
    const review = buildReview({ assetId: 'film-folder', reviewId: 'r1', reviewerKind: 'independent', scores: { hook: 2, story: 2, craft: 2, truth: 2, brand: 2 }, findings: [
      { dimension: 'craft', category: 'caption_overlap', severity: 'minor', detail: 'Caption crowds the towel. And more text.', requestedFix: 'move it' },
      { dimension: 'truth', category: 'audio_unverified', severity: 'major', detail: 'Reviewer cannot hear audio.', requestedFix: 'owner listens' },
    ] }, new Date('2026-12-08T10:00:00Z'), version);
    const events: LedgerEvent[] = [...review.events, { type: 'check', run: { assetId: 'film-folder', assetVersion: version, results: [{ check: 'finalHold', passed: true }], at: '2026-12-08T11:00:00.000Z' } }];
    return { root, view: reduce(events) };
  };

  it('joins folder, record, post.txt and the ledger into the same level `status` reports', () => {
    const { root, view } = build();
    const slots = [slot({ folder: 'film-folder' }), slot({ id: 'm', folder: 'missing-folder' })];
    const [film, missing] = collectSlots(view, slots, root);
    expect(film!.media.map((m) => m.label)).toEqual(['film-v2.mp4']);
    expect(film!.durationSeconds).toBe(28.5);
    expect(film!.caption).toBe('A caption.');
    expect(film!.findings.map((f) => f.category)).toEqual(['caption_overlap']);
    expect(film!.gates).toHaveLength(1);
    expect(film!.checks?.results).toEqual([{ check: 'finalHold', passed: true }]);
    expect(levelOf(film!)).toBe(status(view).assets.find((a) => a.assetId === 'film-folder')!.level);
    expect(levelOf(film!)).toBe('ready_for_owner');
    expect(missing!.found).toBe(false);
    expect(levelOf(missing!)).toBe('not_ready');
    expect(blockersOf(missing!)[0]).toContain('folder not found');
  });

  it('collects one numbered post with its media, and reports a post that is not in post.txt', () => {
    const { root, view } = build();
    const [second, absent] = collectSlots(view, [
      slot({ id: 't2', type: 'text', kind: 'posts', folder: 'posts-folder', postId: 'x02' }),
      slot({ id: 't9', type: 'text', kind: 'posts', folder: 'posts-folder', postId: 'x09' }),
    ], root);
    expect(second!.caption).toBe('Second post {link}');
    expect(second!.media.map((m) => [m.label, m.width, m.height])).toEqual([['pic.png', 1, 1]]);
    expect(absent!.problems).toEqual(['post x09 is not in post.txt']);
    expect(levelOf(absent!)).toBe('not_ready');
  });
});
