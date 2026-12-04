/**
 * The owner's review page for a batch of runs: each video (a 540p preview), its median
 * viewer-review scores against the posting bar, the three individual reviews, notes,
 * the TikTok caption and the sources. Written to runs/<date>/review/ for publishing.
 *
 * The owner's own yes/no is the real gate; this page is how they give it quickly.
 */
import { execFileSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { POST_BAR, type Critique } from './critique.js';
import { REPO_ROOT } from './runContext.js';
import type { StudioRecord } from './studio.js';
import type { CampaignIntake } from './importCampaign.js';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
/** Recorded critique is visible without inventing the legacy paid critic's scores. */
export function productionReviewDetails(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const packet = value as { reviews?: Array<{ stage?: string; reviewer?: string; verdict?: string; scope?: string; findings?: string[] }> };
  if (!Array.isArray(packet.reviews)) return '';
  const reviews = packet.reviews.filter(review => review && typeof review.stage === 'string');
  const final = reviews.find(review => review.stage === 'final_media');
  const status = typeof final?.verdict === 'string' ? final.verdict : 'unreviewed';
  const stages = ['concept', 'storyboard', 'rendered_scene', 'final_media'];
  const rows = stages.map(stage => {
    const review = reviews.find(entry => entry.stage === stage);
    return `<li><strong>${esc(stage.replace(/_/g, ' '))}: ${esc(String(review?.verdict ?? 'unreviewed'))}</strong>${review ? `<p>${esc(String(review.reviewer ?? ''))} · ${esc(String(review.scope ?? ''))}</p><ul>${(review.findings ?? []).filter(f => typeof f === 'string').map(f => `<li>${esc(f)}</li>`).join('')}</ul>` : ''}</li>`;
  }).join('');
  return `<section class="production-review"><p class="leave">Final creative review: ${esc(status.toUpperCase())}. Owner publication approval is still required.</p><details><summary>Independent concept, storyboard, scene and final critiques</summary><p>Frame review cannot establish smooth motion, comedy timing, natural narration or synchronized captions. Human full-speed viewing/listening and the canonical rubric remain separate acceptance requirements. No automatic approval from technical QA.</p><ol>${rows}</ol></details></section>`;
}
function creativeReferenceDetails(value: unknown): string {
  if (!value || typeof value !== 'object') return '';
  const review = value as { references?: { url: string; publishedUtc: string; observedUtc: string; statsObserved: unknown; isAdFlag: boolean; historicalReference: boolean }[]; selfCritique?: Record<string, string> };
  if (!Array.isArray(review.references) || !review.selfCritique) return '';
  const references = review.references.filter((ref) => typeof ref.url === 'string' && /^https:\/\/www\.tiktok\.com\/@[^/]+\/video\/\d+$/.test(ref.url)).map((ref) => `<li><a href="${esc(ref.url)}" target="_blank" rel="noopener">${esc(ref.url)}</a><p>Published ${esc(ref.publishedUtc)} · observed ${esc(ref.observedUtc)} · isAd:${esc(String(ref.isAdFlag))}${ref.historicalReference ? ' · historical reference' : ''}</p><pre>${esc(JSON.stringify(ref.statsObserved, null, 2))}</pre></li>`).join('');
  const critique = Object.entries(review.selfCritique).filter(([,v]) => typeof v === 'string').map(([key, text]) => `<li><strong>${esc(key)}:</strong> ${esc(text)}</li>`).join('');
  return `<details><summary>Actual TikTok references and self-critique</summary><p>Primary-player playback and timestamped visual samples were inspected. Audio was not listened to. Counts are snapshots; isAd:false does not prove organic reach. Technical QA and reference popularity do not approve our creative or predict virality.</p><ul>${references}</ul><ul>${critique}</ul></details>`;
}
const KEYS = ['stop', 'stay', 'engage', 'human'] as const;
const LABEL = { stop: 'Stops the scroll', stay: 'Watches to the end', engage: 'Comments or saves', human: 'Looks made by a person' };

export function buildReviewPage(runDirs: string[], opts: { title: string; outDir: string; reuseMedia?: boolean; compareRuns?: Record<string, string[]>; relatedLinks?: Array<{label:string;href:string}> }): string {
  const out = opts.outDir;
  mkdirSync(path.join(out, 'v'), { recursive: true });
  mkdirSync(path.join(out, 'fonts'), { recursive: true });
  for (const font of ['Inter-Regular.woff', 'Inter-SemiBold.woff', 'InstrumentSerif-Regular.ttf']) copyFileSync(path.join(REPO_ROOT, 'packages/render/assets/fonts', font), path.join(out, 'fonts', font));
  const related = (opts.relatedLinks ?? []).filter(link => /^(https?:\/\/|\/|\.\.?\/)/.test(link.href)).map(link => `<a href="${esc(link.href)}">${esc(link.label)}</a>`).join(' · ');
  const cards: string[] = [];
  for (const dir of runDirs) {
    const r = JSON.parse(readFileSync(path.join(dir, 'record.json'), 'utf8')) as StudioRecord & { series?: { name: string }; intake?: CampaignIntake };
    const cf = path.join(dir, 'critique.json');
    const c = existsSync(cf) ? (JSON.parse(readFileSync(cf, 'utf8')) as Critique) : null;
    const id = r.id;
    const mediaUrl = (file: string) => esc(path.relative(out, path.resolve(REPO_ROOT, file)).split(path.sep).map(encodeURIComponent).join('/'));
    let media: string;
    if (r.outputs.video) {
      const video = path.resolve(REPO_ROOT, r.outputs.video);
      const poster = r.intake?.previewCover ?? r.outputs.slides?.[0];
      if (opts.reuseMedia) {
        media = `<video controls playsinline preload="none"${poster ? ` poster="${mediaUrl(poster)}"` : ''} src="${mediaUrl(video)}"></video>`;
      } else {
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', 'scale=540:-2', '-c:v', 'libx264', '-crf', '27', '-preset', 'medium', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', path.join(out, 'v', `${id}.mp4`)]);
        execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0.4', '-i', video, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', path.join(out, 'v', `${id}.jpg`)]);
        media = `<video controls playsinline preload="metadata" poster="v/${esc(id)}.jpg" src="v/${esc(id)}.mp4"></video>`;
      }
    } else if (r.outputs.slides?.length) {
      media = `<div class="slides" tabindex="0" aria-label="${esc(id)} slides">${r.outputs.slides.map((file, i) => `<img loading="lazy" src="${mediaUrl(file)}" alt="${esc(r.summary)}, slide ${i + 1} of ${r.outputs.slides!.length}">`).join('')}</div>`;
    } else {
      media = `<div class="native-copy"><pre>${esc(Object.values(r.posts)[0]?.text ?? '')}</pre></div>`;
    }
    const rows = c
      ? KEYS.map((k) => {
          const v = c.scores[k];
          const ok = v >= POST_BAR[k];
          const dots = (c.samples ?? []).map((s) => `<span class="dot" style="left:${(((s.scores[k] - 1) / 9) * 100).toFixed(1)}%"></span>`).join('');
          return `<div class="score"><div class="score-head"><span>${LABEL[k]}</span><b class="${ok ? 'ok' : 'under'}">${v}</b></div><div class="track" role="img" aria-label="${LABEL[k]}: median ${v} of 10, bar ${POST_BAR[k]}"><span class="fill ${ok ? 'ok' : 'under'}" style="width:${v * 10}%"></span><span class="bar" style="left:${POST_BAR[k] * 10}%"></span>${dots}</div></div>`;
        }).join('')
      : r.disclosures?.productionReview ? '<p class="leave">Independent stage critique recorded below; no legacy visual-critic score invented.</p>' : '<p class="leave">Not reviewed yet.</p>';
    const notes = c ? [...(c.cringe ?? []).slice(0, 2), ...c.problems.slice(0, 3)].map((n) => `<li>${esc(n)}</li>`).join('') : '';
    const srcs = (r.sources ?? []).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a>${s.quote ? `<p>${esc(s.quote)}</p>` : ''}</li>`).join('');
    const checks = r.qa.checks ?? [];
    const failedChecks = checks.filter((entry) => !entry.passed);
    const limitations = Object.entries(r.disclosures ?? {}).filter(([, value]) => typeof value === 'string').map(([key, value]) => `<li><strong>${esc(key.replace(/_/g, ' '))}:</strong> ${esc(String(value))}</li>`).join('');
    const technical = `<details><summary>Export checks and limitations</summary><p>${checks.length ? `${checks.length - failedChecks.length}/${checks.length} export checks passed.` : 'No export checks recorded.'} Technical checks do not approve creative quality, playback or publication.</p>${failedChecks.length ? `<ul>${failedChecks.map((entry) => `<li>${esc(entry.detail)}</li>`).join('')}</ul>` : ''}<ul>${limitations}</ul><a href="${mediaUrl(path.join(dir, 'record.json'))}">Exact run record and full checks</a></details>`;
    const kinds = [r.outputs.video ? 'video' : r.outputs.slides?.length ? 'carousel' : 'text', ...(r.format.includes('nugget') ? ['nugget'] : []), ...(r.format.includes('evidence') ? ['evidence'] : [])].join(' ');
    const creativeHold = typeof r.disclosures?.independentCreativeReview === 'string' ? `<p class="leave creative-hold">${esc(r.disclosures.independentCreativeReview)}</p>` : '';
    const takeaway = typeof r.disclosures?.takeaway === 'string' ? `<p class="takeaway">${esc(r.disclosures.takeaway)}</p>` : '';
    const postCopy = r.posts.tiktok?.text ?? Object.values(r.posts)[0]?.text ?? '';
    const captionPreview = postCopy ? `<p class="caption-label">Caption preview</p><p class="post-preview">${esc(postCopy.slice(0, 200))}${postCopy.length > 200 ? '…' : ''}</p>` : '';
    const deck = !r.outputs.video && (r.outputs.slides?.length ?? 0) > 1 ? `<div class="deck-controls"><button data-deck="-1" aria-label="Previous slide">←</button><span class="deck-count">1 / ${r.outputs.slides!.length}</span><button data-deck="1" aria-label="Next slide">→</button></div>` : '';
    const postKinds=new Set(Object.values(r.posts).map(post=>post.kind));
    const unfinishedVideo=!r.outputs.video&&(postKinds.has('video')||(!postKinds.size&&['short-product-introduction','original-character-comedy','original-culinary-investigation'].includes(r.format)));
    const storyboard=r.outputs.video?'':unfinishedVideo?'<p class="media-state">Storyboard stills · full render pending</p>':postKinds.has('carousel')?'<p class="leave">Rendered carousel · owner review required</p>':postKinds.has('image')?'<p class="leave">Rendered still poster · owner review required</p>':postKinds.has('text')?'<p class="leave">Native text draft · owner review required</p>':'';
    const download = r.outputs.video ? `<p class="movie-download"><a download="${esc(path.basename(r.outputs.video))}" href="${mediaUrl(r.outputs.video)}">Download MP4</a> · <a href="${mediaUrl(path.join(dir, 'record.json'))}">Exact run record</a></p>` : '';
    const captureAssets = r.assets.filter((asset) => typeof asset.id === 'string' && path.isAbsolute(asset.id) && existsSync(asset.id) && /fixture|capture|Editorial quotation/i.test(asset.provenance) && /\.(png|jpe?g|webp|json)$/i.test(asset.id));
    const captureLinks = captureAssets.length ? `<details class="capture-links"><summary>Actual source captures and quoted data (${captureAssets.length})</summary><p>Original evidence with its recorded limitations. A source link does not clear native/release/rights or publication holds.</p><ul>${captureAssets.map((asset) => `<li><a href="${mediaUrl(asset.id)}">${esc(path.basename(asset.id))}</a><p>${esc(asset.provenance)} · SHA256 ${esc(asset.sha256)}</p></li>`).join('')}</ul></details>` : '';
    const comparisons = (opts.compareRuns?.[id] ?? []).map((previous, i) => {
      const old = JSON.parse(readFileSync(path.join(previous, 'record.json'), 'utf8')) as StudioRecord;
      return `<details><summary>Compare preserved version ${i + 1}</summary>${old.outputs.video ? `<video controls playsinline preload="none" src="${mediaUrl(old.outputs.video)}"></video>` : ''}${old.outputs.video ? `<p><a download="${esc(path.basename(old.outputs.video))}" href="${mediaUrl(old.outputs.video)}">Download preserved MP4</a></p>` : ''}<p class="leave">${esc(old.summary)} · ${old.qa.passed ? 'Export checks passed; approval still required.' : 'Held by export/frame checks.'}</p><p class="leave">${esc(typeof old.disclosures?.voiceCommercialRights === 'string' ? old.disclosures.voiceCommercialRights : 'Preserved comparison only; read its exact source and rights limitations.')}</p><a href="${mediaUrl(path.join(previous, 'record.json'))}">Preserved version record</a></details>`;
    }).join('');
    const verdict = c ? (c.verdict === 'post' ? '<span class="pill ok">Automated critique passed</span>' : '<span class="pill under">Revise</span>') : '';
    const intake = r.intake ? `<p class="leave">Source: ${esc(r.intake.sourceTier)} · ${esc(r.intake.sourceStatus)}. ${esc(r.intake.sourceApproval)}.</p>${r.intake.outstandingDecision ? `<p class="leave">Claim/acceptance gate: ${esc(r.intake.outstandingDecision)}</p>` : ''}` : '';
    cards.push(`<article class="reel" data-kind="${esc(kinds)}" id="${esc(id)}"><div class="preview">${media}${deck}${storyboard}</div><div class="body"><p class="series">${esc(r.series?.name ?? r.format)} ${verdict}</p><h2>${esc(r.summary)}</h2>${takeaway}${download}${captionPreview}<p class="pill under">Owner approval required</p>${creativeHold}${productionReviewDetails(r.disclosures?.productionReview)}${intake}<div class="scores">${rows}</div>${c ? `<p class="impression">“${esc(c.first_impression)}”</p><p class="leave">Would stop watching: <span>${esc(c.would_leave_at)}</span></p><details><summary>Reviewer notes</summary><ul>${notes}</ul></details>` : ''}${captureLinks}${comparisons}${creativeReferenceDetails(r.disclosures?.creativeReview)}${technical}<details><summary>Full platform copy</summary><pre>${esc(r.posts.tiktok?.text ?? Object.values(r.posts)[0]?.text ?? '')}</pre></details><details><summary>Claims and rights</summary><pre>${esc(r.claims.join(', '))}\n${esc(r.assets.map((asset) => asset.licence).filter((value, i, all) => all.indexOf(value) === i).join('\n'))}</pre></details><details><summary>Sources (${(r.sources ?? []).length})</summary><ul class="src">${srcs}</ul></details></div></article>`);
  }
  const page = `<!doctype html><html lang="en" data-layout="review"><title>${esc(opts.title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<style>
@font-face{font-family:Inter;src:url(fonts/Inter-Regular.woff);font-weight:400}@font-face{font-family:Inter;src:url(fonts/Inter-SemiBold.woff);font-weight:600}@font-face{font-family:"Instrument Serif";src:url(fonts/InstrumentSerif-Regular.ttf)}
/* A contact sheet of vertical reels, each with its review scorecard. RecipeFix's video system: paper, ink, stamp red. */
:root{--bg:#F1ECE4;--panel:#FBF8F3;--ink:#1B1410;--muted:#6A5D50;--line:#DED4C6;--red:#B8322A;--green:#17804A;--track:#E6DDD0;--display:'Instrument Serif',Georgia,serif;--body:Inter,system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#16110E;--panel:#211A16;--ink:#F3ECE3;--muted:#B5A795;--line:#3A302A;--red:#E0645A;--green:#3DBA78;--track:#2F2621;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#16110E;--panel:#211A16;--ink:#F3ECE3;--muted:#B5A795;--line:#3A302A;--red:#E0645A;--green:#3DBA78;--track:#2F2621;color-scheme:dark}
body{background:var(--bg);color:var(--ink);font-family:var(--body);font-size:15px;line-height:1.5}
.wrap{max-width:1180px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:32px 56px}
h1{font-family:var(--display);font-weight:400;font-size:clamp(34px,5vw,52px);line-height:1;margin:0 0 10px;text-wrap:balance}
header p{max-width:68ch;margin:0 0 8px;color:var(--muted)}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,540px),1fr));gap:22px;margin-top:24px}
.reel{display:grid;grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:18px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px}
.reel video{width:100%;aspect-ratio:9/16;border-radius:10px;background:#000;max-width:100%}
.slides{position:relative;display:flex;overflow:auto;scroll-snap-type:x mandatory;align-self:start;min-width:0}.slides img{width:100%;flex:0 0 100%;object-fit:contain;scroll-snap-align:start;border-radius:10px}.native-copy{align-self:start;padding:10px;border:1px solid var(--line);border-radius:10px}.native-copy pre{font-size:15px;color:var(--ink)}
.body{min-width:0;display:flex;flex-direction:column;gap:10px}
.series{margin:0;font-size:11px;font-weight:600;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.pill{letter-spacing:.06em;padding:2px 8px;border-radius:99px;color:var(--panel)} .pill.ok{background:var(--green)} .pill.under{background:var(--red)}
h2{font-family:var(--display);font-weight:400;font-size:27px;line-height:1.05;margin:0;text-wrap:balance}
.scores{display:grid;gap:8px}.score-head{display:flex;justify-content:space-between;font-size:12.5px;color:var(--muted)}
.score-head b{font-variant-numeric:tabular-nums;font-size:14px} b.ok{color:var(--green)} b.under{color:var(--red)}
.track{position:relative;height:8px;border-radius:4px;background:var(--track)}
.fill{position:absolute;inset:0 auto 0 0;border-radius:4px;opacity:.85}.fill.ok{background:var(--green)}.fill.under{background:var(--red)}
.bar{position:absolute;top:-3px;width:2px;height:14px;background:var(--ink)}
.dot{position:absolute;top:1px;width:6px;height:6px;margin-left:-3px;border-radius:50%;background:var(--ink);opacity:.55}
.impression{margin:2px 0 0;font-size:14px}.leave{margin:0;font-size:13px;color:var(--muted)}.leave span{color:var(--ink)}
details{border-top:1px solid var(--line);padding-top:6px} summary{cursor:pointer;font-size:13px;font-weight:600}
summary:focus-visible,a:focus-visible,video:focus-visible{outline:2px solid var(--red);outline-offset:2px}
details ul{margin:6px 0 0;padding-left:18px;font-size:13px;color:var(--muted)} pre{white-space:pre-wrap;font:13px/1.45 var(--body);margin:6px 0 0;color:var(--muted)} details{overflow-wrap:anywhere} .src a{color:var(--ink)}
@media (max-width:560px){.reel{grid-template-columns:1fr}.reel video{max-width:260px;justify-self:center}}

.grid{grid-template-columns:1fr;gap:30px}.reel{grid-template-columns:minmax(0,340px) minmax(0,1fr);gap:32px;padding:24px;border-radius:20px}.preview{min-width:0;align-self:start}.media-state{font-size:12px;font-weight:600;color:var(--red);text-align:center}.body details video{max-width:300px;margin:10px 0}.reel video{display:block;max-height:74vh;object-fit:contain;border:1px solid var(--line);border-radius:18px}.reel h2{font-size:34px;line-height:1.1}.reel[hidden]{display:none!important}.caption-label{font-size:11px;font-weight:600;letter-spacing:.1em;text-transform:uppercase;margin:8px 0 0;color:var(--muted)}.post-preview{font-size:15px;line-height:1.6;margin:0;padding:0 0 14px;border-bottom:1px solid var(--line)}.takeaway{font-size:20px;line-height:1.4;border-left:3px solid var(--red);padding-left:14px;margin:0}.toolbar{display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-top:25px}.toolbar div,.deck-controls{display:flex;gap:6px;align-items:center;flex-wrap:wrap}button{font:600 12px var(--body);color:var(--ink);background:var(--panel);border:1px solid var(--line);border-radius:8px;padding:9px 13px;cursor:pointer}button[aria-pressed="true"]{color:var(--panel);background:var(--ink)}button:focus-visible{outline:2px solid var(--red);outline-offset:3px}.deck-controls{justify-content:center;margin-top:10px;color:var(--muted);font-size:12px}.deck-controls button{font-size:18px;padding:3px 15px}html[data-layout="contact"] .grid{grid-template-columns:repeat(auto-fill,minmax(min(100%,540px),1fr))}html[data-layout="contact"] .reel{grid-template-columns:minmax(0,200px) minmax(0,1fr);gap:18px;padding:14px}html[data-layout="contact"] h2{font-size:27px}@media(max-width:720px){.reel,html[data-layout="contact"] .reel{grid-template-columns:1fr;padding:16px}.preview{width:min(100%,360px);justify-self:center}.reel video{max-width:100%;max-height:74vh}.reel h2{font-size:30px}.toolbar{position:static}.wrap{padding-top:22px}}
</style>
<div class="wrap"><header><h1>${esc(opts.title)}</h1>
<p>Actual media and platform copy for owner review. Automated critique scores appear only where recorded; they do not establish claim accuracy, rights or approval.</p>
<p>Source states and claim gates are preserved. No content is approved, scheduled or published by this gallery.</p>${related ? `<p>${related}</p>` : ''}</header>
<nav class="toolbar" aria-label="Review filters"><div><button data-filter="all" aria-pressed="true">All</button><button data-filter="video">Videos</button><button data-filter="carousel">Carousels</button><button data-filter="nugget">Nuggets</button><button data-filter="evidence">Source evidence</button><button data-filter="text">Text</button></div><div><button data-layout="review" aria-pressed="true">Phone preview</button><button data-layout="contact">Contact sheet</button></div></nav>
<div class="grid">${cards.join('')}</div></div>
<script>
document.querySelectorAll('[data-filter]').forEach(function(button){button.addEventListener('click',function(){document.querySelectorAll('[data-filter]').forEach(function(b){b.setAttribute('aria-pressed',String(b===button))});document.querySelectorAll('article.reel').forEach(function(card){card.hidden=button.dataset.filter!=='all'&&!card.dataset.kind.split(' ').includes(button.dataset.filter)})})});
document.querySelectorAll('button[data-layout]').forEach(function(button){button.addEventListener('click',function(){document.documentElement.dataset.layout=button.dataset.layout;document.querySelectorAll('button[data-layout]').forEach(function(b){b.setAttribute('aria-pressed',String(b===button))})})});
function slideIndex(slides){var items=Array.from(slides.children),base=items[0].offsetLeft;return items.reduce(function(best,item,index){return Math.abs(item.offsetLeft-base-slides.scrollLeft)<Math.abs(items[best].offsetLeft-base-slides.scrollLeft)?index:best},0)}
document.querySelectorAll('.slides').forEach(function(slides){slides.addEventListener('scroll',function(){var count=slides.closest('article').querySelector('.deck-count');if(count)count.textContent=(slideIndex(slides)+1)+' / '+slides.children.length})});
document.querySelectorAll('[data-deck]').forEach(function(button){button.addEventListener('click',function(){var slides=button.closest('article').querySelector('.slides'),index=Math.max(0,Math.min(slides.children.length-1,slideIndex(slides)+Number(button.dataset.deck)));slides.children[index].scrollIntoView({behavior:'smooth',block:'nearest',inline:'start'})})});
</script></html>`;
  writeFileSync(path.join(out, 'index.html'), page);
  return path.join(out, 'index.html');
}
