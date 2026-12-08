/**
 * The owner's review page for a batch of runs: each video (a 540p preview), its median
 * viewer-review scores against the posting bar, the three individual reviews, notes,
 * the TikTok caption and the sources. Written to runs/<date>/review/ for publishing.
 *
 * The owner's own yes/no is the real gate; this page is how they give it quickly.
 */
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { creativeDigest } from './distributionSafety.js';
import { POST_BAR, type Critique } from './critique.js';
import { REPO_ROOT } from './runContext.js';
import type { StudioRecord } from './studio.js';

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const KEYS = ['stop', 'stay', 'engage', 'human'] as const;
const LABEL = { stop: 'Stops the scroll', stay: 'Watches to the end', engage: 'Comments or saves', human: 'Looks made by a person' };

export function buildReviewPage(runDirs: string[], opts: { title: string; outDir: string }): string {
  const out = opts.outDir;
  mkdirSync(path.join(out, 'v'), { recursive: true });
  const manifest = path.join(out,'candidates.json');
  const prior: string[] = existsSync(manifest) ? JSON.parse(readFileSync(manifest,'utf8')) : [];
  const byId = new Map<string,string>();
  for (const dir of [...prior,...runDirs]) {
    if (existsSync(path.join(dir,'record.json'))) byId.set(JSON.parse(readFileSync(path.join(dir,'record.json'),'utf8')).id,path.resolve(dir));
  }
  const allDirs = [...byId.values()].sort((a,b)=>{
    const chosen=(dir:string)=>{const f=path.join(dir,'editorial-review.json');return existsSync(f) && String(JSON.parse(readFileSync(f,'utf8')).decision).startsWith('Selected') ? 1 : 0;};
    return chosen(b)-chosen(a);
  });
  writeFileSync(manifest,JSON.stringify(allDirs,null,2));
  const cards: string[] = [];
  for (const dir of allDirs) {
    const r = JSON.parse(readFileSync(path.join(dir, 'record.json'), 'utf8')) as StudioRecord & { series?: { name: string } };
    const cf = path.join(dir, 'critique.json');
    const c = existsSync(cf) ? (JSON.parse(readFileSync(cf, 'utf8')) as Critique) : null;
    const packetHref = path.relative(out,path.join(dir,'distribution-dry-run.json')).split(path.sep).join('/');
    const fullHref = path.relative(out,path.resolve(REPO_ROOT,r.outputs.video!)).split(path.sep).join('/');
    const variants = Object.entries(r.posts).map(([name,post])=>`<details><summary>${esc(name)}</summary>${post.media.filter(file=>/\.(?:jpg|jpeg|png|webp)$/i.test(file)).map(file=>{const href=path.relative(out,path.resolve(REPO_ROOT,file)).split(path.sep).join('/');return `<a href="${esc(href)}" target="_blank"><img src="${esc(href)}" alt="${esc(name)} export" loading="lazy" style="max-width:100%;max-height:360px;object-fit:contain"></a>`;}).join('')}<pre>${esc([post.text,...(post.thread??[]),post.pinned_comment??''].join('\n\n'))}</pre></details>`).join('');
    const id = r.id;
    const digest = creativeDigest(r);
    const currentCritique = c?.reviewedCreativeDigest ? c.reviewedCreativeDigest === digest : false;
    const editorialFile = path.join(dir,"editorial-review.json");
    const editorial = existsSync(editorialFile) ? JSON.parse(readFileSync(editorialFile,"utf8")) : null;
    const qaHtml = r.qa ? `<p class="leave"><b>${r.qa.passed?'Technical export checks passed; creative approval is still required':'Draft held: export checks failed'}</b></p>${!r.qa.passed?`<ul>${r.qa.checks.filter(c=>!c.passed).map(c=>`<li>${esc(c.id)}: ${esc(c.detail)}</li>`).join('')}</ul>`:''}` : '';
    const editorialHtml = editorial ? `<p class="leave"><b>${esc(editorial.decision)}</b></p><details><summary>Editorial / viewer critique</summary><p>${esc(editorial.stop)}</p><p>${esc(editorial.exit)}</p><p>${esc(editorial.expert)}</p><ul>${[...(editorial.improvements??[]),...(editorial.finalAppliedChanges??[])].map((x:string)=>`<li>${esc(x)}</li>`).join('')}</ul><p>${esc(editorial.performance)}</p></details>` : "";
    const ownerHtml = `<section class="owner-review" data-id="${esc(id)}" data-digest="${digest}"><p class="leave">Your creative choice: <b class="choice-status">Not reviewed</b></p><div class="choices"><button type="button" data-choice="pilot" aria-pressed="false">Choose for pilot</button><button type="button" data-choice="hold" aria-pressed="false">Hold</button></div><label>Review note<textarea aria-label="Review note for ${esc(r.summary)}" rows="2" placeholder="What works or needs changing"></textarea></label></section>`;
    const video = path.resolve(REPO_ROOT, r.outputs.video!);
    const preview = path.join(out, 'v', `${id}.mp4`);
    const previewHashFile = `${preview}.sha256`;
    const videoHash = createHash('sha256').update(readFileSync(video)).digest('hex');
    if (!existsSync(preview) || !existsSync(previewHashFile) || readFileSync(previewHashFile,'utf8') !== videoHash) {
      execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', video, '-vf', 'scale=540:-2', '-c:v', 'libx264', '-crf', '27', '-preset', 'medium', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', preview]);
      writeFileSync(previewHashFile,videoHash);
    }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0.4', '-i', video, '-frames:v', '1', '-vf', 'scale=540:-2', '-q:v', '4', path.join(out, 'v', `${id}.jpg`)]);
    const rows = c
      ? KEYS.map((k) => {
          const v = c.scores[k];
          const ok = v >= POST_BAR[k];
          const dots = (c.samples ?? []).map((s) => `<span class="dot" style="left:${(((s.scores[k] - 1) / 9) * 100).toFixed(1)}%"></span>`).join('');
          return `<div class="score"><div class="score-head"><span>${LABEL[k]}</span><b class="${ok ? 'ok' : 'under'}">${v}</b></div><div class="track" role="img" aria-label="${LABEL[k]}: median ${v} of 10, bar ${POST_BAR[k]}"><span class="fill ${ok ? 'ok' : 'under'}" style="width:${v * 10}%"></span><span class="bar" style="left:${POST_BAR[k] * 10}%"></span>${dots}</div></div>`;
        }).join('')
      : '<p class="leave">Not reviewed yet.</p>';
    const notes = c ? [...(c.cringe ?? []).slice(0, 2), ...c.problems.slice(0, 3)].map((n) => `<li>${esc(n)}</li>`).join('') : '';
    const srcs = (r.sources ?? []).map((s) => `<li><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.name)}</a></li>`).join('');
    const verdict = c && !currentCritique ? '<span class="pill under">Archived model review</span>' : c ? (c.verdict === 'post' ? '<span class="pill ok">Model recommends posting</span>' : '<span class="pill under">Revise</span>') : '';
    cards.push(`<article class="reel" id="${esc(id)}"><video controls playsinline preload="metadata" poster="v/${esc(id)}.jpg" src="v/${esc(id)}.mp4"></video><div class="body"><p class="series">${esc(r.series?.name ?? r.format)} ${verdict}</p><h2>${esc(r.summary)}</h2>${qaHtml}${ownerHtml}${editorialHtml}<div class="scores">${rows}</div>${c ? `<p class="impression">“${esc(c.first_impression)}”</p><p class="leave">Would stop watching: <span>${esc(c.would_leave_at)}</span></p><details><summary>Reviewer notes</summary><ul>${notes}</ul></details>` : ''}<details><summary>Delivery / owner approval</summary><p>No owner approval recorded. <a href="${esc(packetHref)}">Export packet</a></p></details><p><a href="${esc(fullHref)}" download>Full export</a></p><details><summary>All platform captions / comments</summary>${variants}</details><details><summary>TikTok caption</summary><pre>${esc(r.posts.tiktok?.text ?? Object.values(r.posts)[0]?.text ?? '')}</pre></details><details><summary>Sources (${(r.sources ?? []).length})</summary><ul class="src">${srcs}</ul></details></div></article>`);
  }
  const scheduleFile = path.join(REPO_ROOT,'runs/schedule/2026-11-02.json');
  const queue: Array<{day:string;slot:string;command:string;posts:string[]}> = existsSync(scheduleFile) ? JSON.parse(readFileSync(scheduleFile,'utf8')) : [];
  const queueHtml = queue.map((v)=>`<tr><td>${esc(v.day)} ${esc(v.slot)} America/New_York</td><td>${esc(v.command)}</td><td>${esc(v.posts.join(', '))}</td><td>Planning only</td></tr>`).join('');
  const page = `<title>${esc(opts.title)}</title>
<meta name="claude:viewport-fit-sides" content="cover">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument+Serif&family=Inter:wght@400;600&display=swap">
<style>
/* A contact sheet of vertical reels, each with its review scorecard. RecipeFix's video system: paper, ink, stamp red. */
:root{--bg:#F1ECE4;--panel:#FBF8F3;--ink:#1B1410;--muted:#6A5D50;--line:#DED4C6;--red:#B8322A;--green:#17804A;--track:#E6DDD0;--display:'Instrument Serif',Georgia,serif;--body:Inter,system-ui,sans-serif}
@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#16110E;--panel:#211A16;--ink:#F3ECE3;--muted:#B5A795;--line:#3A302A;--red:#E0645A;--green:#3DBA78;--track:#2F2621;color-scheme:dark}}
:root[data-theme="dark"]{--bg:#16110E;--panel:#211A16;--ink:#F3ECE3;--muted:#B5A795;--line:#3A302A;--red:#E0645A;--green:#3DBA78;--track:#2F2621;color-scheme:dark}
body{background:var(--bg);color:var(--ink);font-family:var(--body);font-size:15px;line-height:1.5}
.wrap{max-width:1180px;margin:0 auto;padding-left:max(16px,env(safe-area-inset-left,0px));padding-right:max(16px,env(safe-area-inset-right,0px));padding-block:32px 56px}
h1{font-family:var(--display);font-weight:400;font-size:clamp(34px,5vw,52px);line-height:1;margin:0 0 10px;text-wrap:balance}
header p{max-width:68ch;margin:0 0 8px;color:var(--muted)}
.owner-review{border-block:1px solid var(--line);padding:10px 0}.choices{display:flex;gap:8px;flex-wrap:wrap;margin-block:8px}.choices button,header button{min-height:40px;padding:8px 12px;border:1px solid var(--line);border-radius:6px;background:var(--panel);color:var(--ink);font:600 13px var(--body);cursor:pointer}.choices button[aria-pressed="true"]{background:var(--ink);color:var(--panel)}.owner-review label{display:grid;gap:4px;font-size:12px;color:var(--muted)}.owner-review textarea{width:100%;box-sizing:border-box;background:var(--bg);border:1px solid var(--line);border-radius:5px;padding:8px;color:var(--ink);font:13px var(--body)}
.grid{display:grid;grid-template-columns:1fr;gap:22px;margin-top:24px}
.reel{display:grid;grid-template-columns:minmax(0,320px) minmax(0,1fr);gap:18px;background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:14px}
.reel video{width:100%;aspect-ratio:9/16;border-radius:10px;background:#000;max-width:100%}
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
details ul{margin:6px 0 0;padding-left:18px;font-size:13px;color:var(--muted)} pre{white-space:pre-wrap;font:13px/1.45 var(--body);margin:6px 0 0;color:var(--muted)} .src a{color:var(--ink)}
@media (max-width:560px){.reel{grid-template-columns:1fr}.reel video{max-width:260px;justify-self:center}}
</style>
<div class="wrap"><header><h1>${esc(opts.title)}</h1>
<p>Model critiques use sampled frames, not real audience tests. Dots show the sample count (archived reviews may describe earlier exports). The bar shows the score, the dark tick is the advisory posting bar (${KEYS.map((k) => POST_BAR[k]).join(' / ')}), and the dots are model samples. Owner approval is separate.</p>
<p>${allDirs.length} candidates. Owner approval is required for the exact creative files, captions, accounts and schedule. Model scores are advisory.<br>Every on-screen claim traces to the sources under each video. Nothing here has been posted.</p><p>Choose creatives and download your decisions. These choices do not approve public posting, accounts or schedules.</p><button type="button" id="download-decisions">Download review decisions</button></header>
<details><summary>Two-week queue (${queue.length} planned slots)</summary><div style="overflow:auto"><table><thead><tr><th>Local time</th><th>Creative</th><th>Platforms</th><th>Delivery</th></tr></thead><tbody>${queueHtml}</tbody></table></div><p>Planning only. Each exact export and RecipeFix account needs owner approval. No live schedule exists.</p></details><p><a href="../voice-quality/index.html">Listen to the voice auditions</a> · <a href="https://web.descript.com/3b3a42d8-32ca-49e6-aed8-e0ee2ba16c28/2cdec" target="_blank" rel="noopener">Editable Descript source project</a></p><div class="grid">${cards.join('')}</div></div>
<script>
const reviews = Array.from(document.querySelectorAll('.owner-review'));
for (const el of reviews) {
 const key='recipefix-marketing-review:'+el.dataset.digest;
 let state={decision:'unreviewed',note:''};try{state=JSON.parse(localStorage.getItem(key))||state;}catch{}
 const paint=()=>{el.querySelector('.choice-status').textContent=state.decision==='pilot'?'Chosen for pilot':state.decision==='hold'?'Hold':'Not reviewed';for(const b of el.querySelectorAll('[data-choice]'))b.setAttribute('aria-pressed',String(b.dataset.choice===state.decision));};
 const save=()=>{try{localStorage.setItem(key,JSON.stringify(state));}catch{}paint();};
 el.querySelector('textarea').value=state.note;
 for(const b of el.querySelectorAll('[data-choice]'))b.addEventListener('click',()=>{state.decision=b.dataset.choice;save();});
 el.querySelector('textarea').addEventListener('input',e=>{state.note=e.target.value;save();});paint();
 el.readDecision=()=>({id:el.dataset.id,creativeDigest:el.dataset.digest,...state});
}
document.getElementById('download-decisions').addEventListener('click',()=>{
 const payload={brand:'recipefix',purpose:'creative-review-only',publicationApproved:false,createdAt:new Date().toISOString(),creativeReviews:reviews.map(el=>el.readDecision())};
 const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}));const a=document.createElement('a');a.href=url;a.download='recipefix-creative-review.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
</script>`;
  writeFileSync(path.join(out, 'index.html'), page);
  return path.join(out, 'index.html');
}
