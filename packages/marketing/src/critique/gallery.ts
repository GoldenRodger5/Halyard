/**
 * The owner review gallery: one local HTML page that lays out every campaign asset in posting order
 * (`critique gallery`). It is REGENERABLE: all of its facts come from the campaign manifest, each
 * folder's record.json and post.txt, and the critique ledger, so a fix pass and a re-run is the whole
 * update. Nothing is copied: media is referenced by file:// path.
 *
 * Three layers, so the logic is testable without a disk:
 *   collectSlots   reads folders and the ledger view into plain `SlotData` (the only I/O here)
 *   summarize      pure: counts by type against the plan, ready and not-ready, what blocks each
 *   renderGallery  pure: SlotData[] to one HTML string
 * Readiness, scores, open findings and the automated-check result are the SAME values `critique
 * status` prints: `status()`, `latestReview()`, `openFindings()`, `latestCheckRun()` from ops.ts. The
 * gallery explains a level (what blocks it) but never recomputes one.
 */
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync, openSync, readSync, closeSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ASSIGNMENT_NOTE, CAMPAIGN_SLOTS, PLAN_TOTALS, TYPE_LABEL, type CampaignSlot, type SlotType, type Week } from './campaign-manifest.js';
import { parseNumberedPosts, slidesOf } from './content-checks.js';
import { pickFinalFile } from './final.js';
import {
  type AssetStatus, type ReadinessLevel, bySeverityThenTime, currentVersion, latestCheckRun, latestReview, openFindings, status,
} from './ops.js';
import { DIMENSIONS, PASS_DIMENSION_FLOOR, PASS_TOTAL, type Scores, isOwnerGate } from './schema.js';
import type { LedgerView } from './store.js';

export const DEFAULT_GALLERY_DIR = '/Volumes/T9/Halyard-media/claude-20261208-owner-gallery/';

export interface MediaFile { abs: string; kind: 'video' | 'image'; label: string; width?: number; height?: number; bytes?: number }
export interface FindingLine { id: string; severity: string; category: string; dimension: string; timestampSec?: number; detail: string }
export interface ReviewInfo { reviewerKind: string; createdAt: string; file: string; onCurrentVersion: boolean }
export interface CheckInfo { at: string; results: Array<{ check: string; passed: boolean }> }

/** Everything the page shows about one slot, as plain data. */
export interface SlotData {
  slot: CampaignSlot;
  folderPath: string;
  found: boolean;
  /** Collection problems (folder or file missing, post not in post.txt). Any problem makes the slot not ready. */
  problems: string[];
  media: MediaFile[];
  durationSeconds?: number;
  /** post.txt for a video, carousel or image; the one post's own text for a text post. */
  caption?: string;
  status?: AssetStatus;
  review?: ReviewInfo;
  findings: FindingLine[];
  gates: string[];
  checks?: CheckInfo;
}

export type SlotLevel = ReadinessLevel;

// ---------------------------------------------------------------- text helpers

/** First sentence of a reviewer's note, collapsed to one line and capped. */
export function oneLine(text: string, max = 200): string {
  const flat = text.replace(/\s+/g, ' ').trim();
  const first = flat.match(/^.*?[.!?](?=\s|$)/)?.[0] ?? flat;
  const pick = first.length >= 24 ? first : flat;
  return pick.length > max ? `${pick.slice(0, max - 3).trimEnd()}...` : pick;
}

/** A text post is touched by a finding when it names it ("x07") or when the finding names no post at all. */
export function findingAppliesToPost(detail: string, postId: string): boolean {
  const named = detail.match(/\bx\d{2}\b/g);
  return !named || named.includes(postId);
}

const dashClean = (s: string): string => s.replace(/\s*\u2014\s*/g, ' - ').replace(/\u2013/g, '-');

/** Escape for HTML text and attributes. The page carries no em or en dash, so those are replaced first. */
export function esc(value: unknown): string {
  return dashClean(String(value)).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

const fileUrl = (abs: string): string => pathToFileURL(abs).href;
const mb = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(1)} MB`;
const secs = (s: number): string => `${s.toFixed(1)} s`;

// ---------------------------------------------------------------- collection (I/O)

function pngSize(file: string): { width: number; height: number } | undefined {
  if (!/\.png$/i.test(file)) return undefined;
  try {
    const fd = openSync(file, 'r');
    try {
      const buf = Buffer.alloc(24);
      readSync(fd, buf, 0, 24, 0);
      return buf.toString('latin1', 1, 4) === 'PNG' ? { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) } : undefined;
    } finally { closeSync(fd); }
  } catch { return undefined; }
}

function imageMedia(abs: string): MediaFile {
  const dim = pngSize(abs);
  let bytes: number | undefined;
  try { bytes = statSync(abs).size; } catch { bytes = undefined; }
  return { abs, kind: 'image', label: path.basename(abs), ...(dim ?? {}), ...(bytes !== undefined ? { bytes } : {}) };
}

function readJson(file: string): Record<string, unknown> | undefined {
  try { return existsSync(file) ? (JSON.parse(readFileSync(file, 'utf8')) as Record<string, unknown>) : undefined; } catch { return undefined; }
}

const readText = (file: string): string | undefined => { try { return existsSync(file) ? readFileSync(file, 'utf8').trim() : undefined; } catch { return undefined; } };

/** Media paths in a record are absolute, or relative to the media root. */
const absOf = (mediaRoot: string, p: string): string => (path.isAbsolute(p) ? p : path.join(mediaRoot, p));

const GATE_AUDIO = 'Audio not listened to by a person. The owner must listen to this film before it goes out.';

/** Read the folder and the ledger for one slot. */
export function collectSlot(slot: CampaignSlot, view: LedgerView, statuses: Map<string, AssetStatus>, mediaRoot: string): SlotData {
  const folderPath = path.join(mediaRoot, slot.folder);
  const base: SlotData = { slot, folderPath, found: existsSync(folderPath), problems: [], media: [], findings: [], gates: [] };
  if (!base.found) { base.problems.push(`folder not found: ${folderPath}`); return base; }

  const record = readJson(path.join(folderPath, 'record.json'));
  const data: SlotData = base;
  if (slot.type === 'video') {
    try {
      const picked = pickFinalFile(folderPath);
      const abs = path.join(folderPath, picked.name);
      data.media.push({ abs, kind: 'video', label: picked.name, bytes: statSync(abs).size });
    } catch (e) { data.problems.push(e instanceof Error ? e.message : String(e)); }
    const dur = (record?.final as { durationSeconds?: unknown } | undefined)?.durationSeconds;
    if (typeof dur === 'number') data.durationSeconds = dur;
    data.caption = readText(path.join(folderPath, 'post.txt'));
  } else if (slot.type === 'carousel' || slot.type === 'image') {
    for (const name of slidesOf(folderPath)) data.media.push(imageMedia(path.join(folderPath, name)));
    if (!data.media.length) data.problems.push('no slides found (record.json final.slides names none that exist)');
    data.caption = readText(path.join(folderPath, 'post.txt'));
  } else {
    const posts = parseNumberedPosts(readText(path.join(folderPath, 'post.txt')) ?? '');
    const mine = posts.find((p) => p.id === slot.postId);
    if (!mine) data.problems.push(`post ${slot.postId} is not in post.txt`);
    else data.caption = mine.text;
    const media = (record?.posts as Record<string, { media?: unknown }> | undefined)?.[slot.postId ?? '']?.media;
    if (Array.isArray(media)) for (const m of media) if (typeof m === 'string') data.media.push(imageMedia(absOf(mediaRoot, m)));
  }

  const st = statuses.get(slot.folder);
  if (st) data.status = st;
  const review = latestReview(view, slot.folder, ['independent', 'owner']);
  if (review) {
    const cur = currentVersion(view, slot.folder);
    data.review = { reviewerKind: review.reviewerKind, createdAt: review.createdAt, file: review.assetVersion.file, onCurrentVersion: !cur || cur.sha256 === review.assetVersion.sha256 };
  }
  const open = openFindings(view, slot.folder);
  data.findings = open
    .filter((f) => !isOwnerGate(f) && (slot.type !== 'text' || findingAppliesToPost(f.detail, slot.postId ?? '')))
    .sort(bySeverityThenTime)
    .map((f) => ({ id: f.id, severity: f.severity, category: f.category, dimension: f.dimension, ...(f.timestampSec !== undefined ? { timestampSec: f.timestampSec } : {}), detail: oneLine(f.detail) }));
  const gates: string[] = [];
  const audioListened = (record?.disclosures as { audioListened?: unknown } | undefined)?.audioListened;
  if (slot.type === 'video' && audioListened !== true) gates.push(GATE_AUDIO);
  for (const f of open.filter(isOwnerGate)) {
    const label = f.category === 'audio_unverified' ? GATE_AUDIO : `Disclosure: ${oneLine(f.detail)}`;
    if (!gates.includes(label)) gates.push(label);
  }
  data.gates = gates;
  const run = latestCheckRun(view, slot.folder);
  if (run) data.checks = { at: run.at, results: run.results.map((r) => ({ check: r.check, passed: r.passed })) };
  return data;
}

export function collectSlots(view: LedgerView, slots: readonly CampaignSlot[] = CAMPAIGN_SLOTS, mediaRoot: string): SlotData[] {
  const statuses = new Map(status(view).assets.map((a) => [a.assetId, a]));
  return slots.map((s) => collectSlot(s, view, statuses, mediaRoot));
}

// ---------------------------------------------------------------- readiness and summary (pure)

/** The slot's level: the ledger's own level for its folder, unless the slot itself could not be collected. */
export function levelOf(d: SlotData): SlotLevel {
  if (d.problems.length || !d.status) return 'not_ready';
  return d.status.level;
}

export const isReady = (d: SlotData): boolean => levelOf(d) !== 'not_ready';

/** What stands between a not-ready slot and the owner: an explanation of the level, one line per cause. */
export function blockersOf(d: SlotData): string[] {
  if (levelOf(d) !== 'not_ready') return [];
  const out = [...d.problems];
  const s = d.status;
  if (!s) { if (d.found) out.push('no record in the critique ledger for this folder'); return out; }
  if (!s.scores) out.push('no independent score yet');
  else if (!s.pass) {
    const low = DIMENSIONS.filter((k) => s.scores![k] < PASS_DIMENSION_FLOOR).map((k) => `${k} ${s.scores![k]}`);
    out.push(`latest independent score fails: total ${s.total} (needs ${PASS_TOTAL})${low.length ? `, below ${PASS_DIMENSION_FLOOR}: ${low.join(', ')}` : ''}`);
  }
  if (s.checks === 'not_run') out.push('automated checks have not run on the current version');
  if (s.checks === 'fail') out.push(`automated checks fail on the current version${d.checks ? `: ${d.checks.results.filter((r) => !r.passed).map((r) => r.check).join(', ')}` : ''}`);
  if (s.openBlockers || s.openMajors) out.push(`open findings: ${s.openBlockers} blocker, ${s.openMajors} major`);
  return out;
}

export interface TypeSummary { type: SlotType; plan: number; slots: number; ready: number; notReady: number; approved: number }
export interface Summary {
  byType: TypeSummary[];
  total: TypeSummary;
  notReady: Array<{ data: SlotData; blockers: string[] }>;
  filmsToListenTo: number;
}

const TYPES: SlotType[] = ['video', 'carousel', 'image', 'text'];

export function summarize(data: readonly SlotData[]): Summary {
  const byType: TypeSummary[] = TYPES.map((type) => {
    const mine = data.filter((d) => d.slot.type === type);
    const ready = mine.filter(isReady).length;
    return { type, plan: PLAN_TOTALS[type], slots: mine.length, ready, notReady: mine.length - ready, approved: mine.filter((d) => levelOf(d) === 'approved').length };
  });
  const sum = (k: 'plan' | 'slots' | 'ready' | 'notReady' | 'approved') => byType.reduce((n, t) => n + t[k], 0);
  return {
    byType,
    total: { type: 'video', plan: sum('plan'), slots: sum('slots'), ready: sum('ready'), notReady: sum('notReady'), approved: sum('approved') },
    notReady: data.filter((d) => !isReady(d)).map((d) => ({ data: d, blockers: blockersOf(d) })),
    filmsToListenTo: data.filter((d) => d.slot.type === 'video' && d.gates.includes(GATE_AUDIO)).length,
  };
}

// ---------------------------------------------------------------- rendering (pure)

const WEEK_THEME: Record<Week, string> = { 1: 'Meet it', 2: 'See it work', 3: 'The week', 4: 'Cook with AI' };
const LEVEL_LABEL: Record<SlotLevel, string> = { approved: 'Approved (no owner gate open)', ready_for_owner: 'Ready for the owner', not_ready: 'Not ready' };
const LEVEL_CLASS: Record<SlotLevel, string> = { approved: 'ok', ready_for_owner: 'ready', not_ready: 'no' };

const CSS = `
:root{--ink:#1c1b19;--muted:#5d5a52;--line:#d9d4c7;--bg:#f6f3ea;--card:#fffdf8;--ok:#1f6b3a;--ready:#0d5c73;--no:#a3261d;--warn:#8a5a00}
*{box-sizing:border-box}
body{margin:0;font:15px/1.5 -apple-system,BlinkMacSystemFont,"Segoe UI",Helvetica,Arial,sans-serif;color:var(--ink);background:var(--bg)}
main{max-width:1180px;margin:0 auto;padding:24px 20px 80px}
h1{font-size:28px;margin:0 0 6px}h2{font-size:22px;margin:40px 0 4px;padding-top:12px;border-top:3px solid var(--ink)}h3{font-size:17px;margin:0}
.banner{background:#fff3cf;border:1px solid #d9b84a;border-radius:8px;padding:12px 16px;margin:14px 0}
.banner ul{margin:6px 0 0 18px;padding:0}.muted{color:var(--muted)}.small{font-size:13px}
table{border-collapse:collapse;width:100%;background:var(--card)}th,td{border:1px solid var(--line);padding:6px 10px;text-align:left;vertical-align:top}th{background:#ece7d8}
td.n,th.n{text-align:right;font-variant-numeric:tabular-nums}
.card{background:var(--card);border:1px solid var(--line);border-radius:10px;margin:16px 0;padding:16px;display:grid;grid-template-columns:minmax(260px,420px) 1fr;gap:20px}
.card header{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:baseline;border-bottom:1px solid var(--line);padding-bottom:8px}
.day{font-weight:700;background:var(--ink);color:#fff;border-radius:4px;padding:1px 8px}
.badge{font-weight:700;border-radius:4px;padding:1px 8px;border:2px solid currentColor;margin-left:auto}
.badge.ok{color:var(--ok)}.badge.ready{color:var(--ready)}.badge.no{color:var(--no)}
.media video{width:100%;max-width:300px;background:#000;display:block}
.slides{display:flex;flex-wrap:wrap;gap:8px}.slides figure{margin:0;width:150px}.slides.crops figure{width:auto}
.slides img{display:block;width:100%;height:auto;border:1px solid var(--line);background:#fff}.slides.crops figure:nth-child(1) img{width:200px}.slides.crops figure:nth-child(2) img{width:300px}
figcaption{font-size:12px;color:var(--muted);word-break:break-all}
.post{border-left:4px solid var(--ink);background:#fff;padding:10px 14px;margin:0 0 10px;white-space:pre-wrap}
.caption{white-space:pre-wrap;background:#fff;border:1px solid var(--line);border-radius:6px;padding:8px 10px;margin:4px 0 0;font-size:13px;line-height:1.45;font-family:inherit}
dl{margin:0;display:grid;grid-template-columns:150px 1fr;gap:6px 12px}dt{font-weight:700;color:var(--muted)}dd{margin:0}
.scores{width:auto}.scores td,.scores th{text-align:center;padding:2px 8px}.scores .low{color:var(--no);font-weight:700}
ul.f{margin:0;padding-left:18px}.sev{font-weight:700}.sev.blocker,.sev.major{color:var(--no)}.sev.minor{color:var(--warn)}
.pass{color:var(--ok);font-weight:700}.fail{color:var(--no);font-weight:700}
a{color:#0b4f9c}.idx{columns:2;margin:6px 0 0;padding-left:18px}
@media (max-width:820px){.card{grid-template-columns:1fr}}
`;

function renderMedia(d: SlotData): string {
  if (!d.media.length) return '<p class="muted">No media found for this slot.</p>';
  if (d.slot.type === 'video') {
    const m = d.media[0]!;
    return `<video controls preload="metadata" playsinline src="${esc(fileUrl(m.abs))}"></video><p class="small muted">${esc(m.label)}</p>`;
  }
  const crops = d.slot.type === 'image';
  const figs = d.media.map((m, i) => {
    const dim = m.width && m.height ? `${m.width} x ${m.height}` : '';
    const label = d.slot.type === 'carousel' ? `Slide ${i + 1}` : dim || m.label;
    return `<figure><a href="${esc(fileUrl(m.abs))}"><img loading="lazy" src="${esc(fileUrl(m.abs))}" alt="${esc(`${d.slot.title}, ${label}`)}"></a><figcaption>${esc(label)}${d.slot.type === 'carousel' && dim ? ` (${esc(dim)})` : ''}<br>${esc(m.label)}</figcaption></figure>`;
  });
  return `<div class="slides${crops ? ' crops' : ''}">${figs.join('')}</div>`;
}

function renderScores(d: SlotData): string {
  const s = d.status;
  if (!s?.scores) return '<span class="fail">no independent score yet</span>';
  const sc: Scores = s.scores;
  const head = DIMENSIONS.map((k) => `<th>${k}</th>`).join('');
  const row = DIMENSIONS.map((k) => `<td class="${sc[k] < PASS_DIMENSION_FLOOR ? 'low' : ''}">${sc[k]}</td>`).join('');
  const r = d.review;
  const who = r ? `${r.reviewerKind} review on ${r.file}, ${r.createdAt.slice(0, 10)}${r.onCurrentVersion ? '' : ' (an earlier file than the current one)'}` : '';
  return `<table class="scores"><tr>${head}<th>total</th><th>result</th></tr><tr>${row}<td>${s.total}</td><td class="${s.pass ? 'pass' : 'fail'}">${s.pass ? 'PASS' : 'FAIL'}</td></tr></table><div class="small muted">${esc(who)}; pass is ${PASS_TOTAL} or more with every dimension at ${PASS_DIMENSION_FLOOR} or more.</div>`;
}

function renderFindings(d: SlotData): string {
  if (!d.findings.length) return 'none open';
  return `<ul class="f">${d.findings.map((f) => `<li><span class="sev ${esc(f.severity)}">${esc(f.severity)}</span> ${esc(f.category)}${f.timestampSec !== undefined ? ` at ${esc(f.timestampSec)} s` : ''}: ${esc(f.detail)} <span class="muted small">${esc(f.id)}</span></li>`).join('')}</ul>`;
}

function renderChecks(d: SlotData): string {
  if (!d.checks) return '<span class="fail">not run on the current version</span>';
  const bad = d.checks.results.filter((r) => !r.passed);
  const names = d.checks.results.map((r) => `${esc(r.check)} ${r.passed ? 'ok' : '<b>FAIL</b>'}`).join(', ');
  return `<span class="${bad.length ? 'fail' : 'pass'}">${bad.length ? 'FAIL' : 'PASS'}</span> <span class="small">(${names}; run ${esc(d.checks.at.slice(0, 16).replace('T', ' '))} UTC)</span>`;
}

function renderSize(d: SlotData): string {
  if (d.slot.type === 'video') {
    const m = d.media[0];
    return [d.durationSeconds !== undefined ? secs(d.durationSeconds) : undefined, m?.bytes !== undefined ? mb(m.bytes) : undefined].filter(Boolean).join(', ') || 'unknown';
  }
  if (d.slot.type === 'text') {
    const n = [...(d.caption ?? '').replace(/\{link\}/g, 'x'.repeat(23))].length;
    return `${n} characters (limit 280; {link} counts 23)`;
  }
  if (d.slot.type === 'carousel') return `${d.media.length} slides${d.media[0]?.width ? `, ${d.media[0].width} x ${d.media[0].height}` : ''}`;
  return d.media.map((m) => (m.width ? `${m.width} x ${m.height}` : m.label)).join(' and ') || 'unknown';
}

function renderSlot(d: SlotData): string {
  const lvl = levelOf(d);
  const blockers = blockersOf(d);
  const text = d.slot.type === 'text';
  const body = text
    ? `<div class="post">${esc(d.caption ?? '(post text missing)')}</div>${d.media.length ? '<p class="small muted">Goes out with this image:</p>' : '<p class="small muted">Text only.</p>'}${renderMedia({ ...d, slot: { ...d.slot, type: 'image' } })}`
    : renderMedia(d);
  const caption = text ? '' : `<dt>Caption (post.txt)</dt><dd>${d.caption ? `<pre class="caption">${esc(d.caption)}</pre>` : '<span class="fail">no post.txt</span>'}</dd>`;
  return `<article class="card" id="${esc(d.slot.id)}">
<header><span class="day">${esc(d.slot.day)}</span><h3>${esc(TYPE_LABEL[d.slot.type].replace(/s$/, ''))}${d.slot.postId ? ` ${esc(d.slot.postId)}` : ''}: ${esc(d.slot.title)}</h3><span class="muted small">${esc(d.slot.platforms.join(', '))}${d.slot.planNote ? ` | plan: ${esc(d.slot.planNote)}` : ''}</span><span class="badge ${LEVEL_CLASS[lvl]}">${esc(LEVEL_LABEL[lvl])}</span></header>
<div class="media">${body}</div>
<dl>
<dt>Length or size</dt><dd>${esc(renderSize(d))}</dd>
<dt>Independent score</dt><dd>${renderScores(d)}</dd>
<dt>Readiness</dt><dd>${esc(LEVEL_LABEL[lvl])}${blockers.length ? `<ul class="f">${blockers.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}</dd>
<dt>Open findings</dt><dd>${renderFindings(d)}</dd>
<dt>Owner gates open</dt><dd>${d.gates.length ? `<ul class="f">${d.gates.map((g) => `<li>${esc(g)}</li>`).join('')}</ul>` : 'none'}</dd>
<dt>Automated checks</dt><dd>${renderChecks(d)}</dd>
${caption}
<dt>Folder</dt><dd class="small muted">${esc(d.slot.folder)}${text ? ` (all 12 posts; this is ${esc(d.slot.postId)})` : ''}</dd>
</dl></article>`;
}

export interface RenderOptions { generatedAt: string; ledgerPath: string; mediaRoot: string }

export function renderGallery(data: readonly SlotData[], opts: RenderOptions): string {
  const sum = summarize(data);
  const rows = sum.byType.map((t) => `<tr><td>${esc(TYPE_LABEL[t.type])}</td><td class="n">${t.plan}</td><td class="n">${t.slots}</td><td class="n">${t.ready}</td><td class="n">${t.approved}</td><td class="n">${t.notReady}</td></tr>`).join('');
  const t = sum.total;
  const totalRow = `<tr><th>All</th><th class="n">${t.plan}</th><th class="n">${t.slots}</th><th class="n">${t.ready}</th><th class="n">${t.approved}</th><th class="n">${t.notReady}</th></tr>`;
  const blockedRows = sum.notReady.length
    ? sum.notReady.map((n) => `<tr><td><a href="#${esc(n.data.slot.id)}">Week ${n.data.slot.week} ${esc(n.data.slot.day)}: ${esc(n.data.slot.title)}</a><br><span class="small muted">${esc(TYPE_LABEL[n.data.slot.type].replace(/s$/, ''))}${n.data.slot.postId ? ` ${esc(n.data.slot.postId)}` : ''}</span></td><td><ul class="f">${n.blockers.map((b) => `<li>${esc(b)}</li>`).join('')}</ul></td></tr>`).join('')
    : '<tr><td colspan="2">Nothing is blocked.</td></tr>';
  const weeks = ([1, 2, 3, 4] as Week[]).map((w) => {
    const mine = data.filter((d) => d.slot.week === w);
    const posts = mine.filter((d) => d.slot.type === 'text').map((d) => d.slot.postId).join(', ');
    return `<h2 id="week-${w}">Week ${w}: ${esc(WEEK_THEME[w])}</h2><p class="muted small">${mine.length} slots. Text posts this week: ${esc(posts)}.</p>${mine.map(renderSlot).join('\n')}`;
  }).join('\n');
  const index = ([1, 2, 3, 4] as Week[]).map((w) => `<a href="#week-${w}">Week ${w}: ${esc(WEEK_THEME[w])}</a>`).join(' | ');
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>RecipeFix campaign: owner review gallery</title><style>${CSS}</style></head>
<body><main>
<h1>RecipeFix campaign v1: owner review gallery</h1>
<p class="muted">Every asset in posting order. Generated ${esc(opts.generatedAt)} from the critique ledger (${esc(opts.ledgerPath)}) and the media folders under ${esc(opts.mediaRoot)}. Regenerate with <code>critique gallery</code>; this page is never edited by hand.</p>
<div class="banner"><b>Read this first.</b><ul>
<li>Nothing is published. Publishing, generation and token refresh are all off.</li>
<li>The reviewers cannot hear audio. You must listen to every film yourself: ${sum.filmsToListenTo} of ${PLAN_TOTALS.video} films still have no listening recorded.</li>
<li>"Ready for the owner" means the independent score passes, the automated checks pass on the current file and no blocker or major finding is open. It is not approval. Owner gates (audio, disclosure) are yours to clear.</li>
</ul></div>
<h2 id="summary">Summary</h2>
<table><tr><th>Type</th><th class="n">Plan total</th><th class="n">In this page</th><th class="n">Ready for the owner</th><th class="n">of which no owner gate open</th><th class="n">Not ready</th></tr>${rows}${totalRow}</table>
<p class="small muted">The plan is ${PLAN_TOTALS.video} videos, ${PLAN_TOTALS.carousel} carousels, ${PLAN_TOTALS.image} images and ${PLAN_TOTALS.text} text posts. The ${PLAN_TOTALS.text} text posts share one folder and one review, so they share one level.</p>
<h3 style="margin-top:18px">What blocks each slot that is not ready</h3>
<table><tr><th style="width:36%">Slot</th><th>Blocked by</th></tr>${blockedRows}</table>
<p class="small">${index}</p>
<p class="small muted">${esc(ASSIGNMENT_NOTE)}</p>
${weeks}
</main></body></html>
`;
}

// ---------------------------------------------------------------- write

export function writeGallery(view: LedgerView, opts: { outDir: string; ledgerPath: string; mediaRoot: string; now?: Date; slots?: readonly CampaignSlot[] }): { file: string; summary: Summary } {
  const data = collectSlots(view, opts.slots ?? CAMPAIGN_SLOTS, opts.mediaRoot);
  const html = renderGallery(data, { generatedAt: (opts.now ?? new Date()).toISOString().slice(0, 16).replace('T', ' ') + ' UTC', ledgerPath: opts.ledgerPath, mediaRoot: opts.mediaRoot });
  mkdirSync(opts.outDir, { recursive: true });
  const file = path.join(opts.outDir, 'index.html');
  writeFileSync(file, html);
  return { file, summary: summarize(data) };
}
