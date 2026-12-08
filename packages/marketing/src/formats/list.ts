/**
 * List videos (`mk list <id>`): a claim, then one sourced item every ~2.5 s.
 * Items come from facts/lists.yaml and must point at a fact in food-facts.yaml,
 * whose source is shown under the item. See video/ListShort.tsx for why this
 * format exists.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import yaml from 'js-yaml';
import { forbiddenMatches, numbersIn, type GateCheck } from '../copyGate.js';
import { claimById, forbiddenClaims, isQuotable, loadKnowledgePack, productPostsPaused } from '../knowledge.js';
import { hashtags, searchPhrase, seriesNumber } from '../keywords.js';
import { loadIdeas, REPO_ROOT } from '../runContext.js';
import { FPS, curatedStockClip, check, contactSheet, duration, generatedPhoto, humanTextProblems, openStudio, qaFrame, relRepo, renderStills, renderVideo, runCost, sfx, transcriptCheck, voice, writeJson, writeStudioPreview, type PlatformPost, type StudioRecord } from '../studio.js';
import { voiceDirection } from '../makeShort.js';
import { loadFacts } from './quiz.js';

interface ListItemSpec {
  fact: string;
  voice_line?: string;
  stock_query?: string;
  name: string;
  stamp: string;
  /** The words to mark in the source quote; defaults to the stamp. Must appear verbatim. */
  highlight?: string;
  line: string;
  image: string;
}
interface ListSpec {
  series: string;
  kind?: 'warnings' | 'swaps';
  stock_query?: string;
  motion_only?: boolean;
  voice_hook?: string;
  voice_close?: string;
  close_stock_query?: string;
  reveal_label?: string;
  /** The guess prompt before each stamp; defaults per kind. Set "" to turn the guess off. */
  guess?: string;
  /** Heading of the closing checklist; defaults to "Check the label" (warnings) or "The swaps". */
  close_title?: string;
  topic: string;
  hook: string;
  hook_sub?: string;
  hook_image: string;
  save: string;
  /** The question the video ends on (comments beat saves for reach). */
  ask?: string;
  /** A small line under the checklist (an allergy list's "ingredients vary" caveat). */
  note?: string;
  tie: string;
  search?: string[];
  caption: string;
  tags: string[];
  claims: string[];
  items: ListItemSpec[];
  twist?: ListItemSpec;
}

/**
 * The part of a source quote shown on screen: a window around the highlighted words,
 * cut at word boundaries. Throws when the words are not in the quote, so a marker can
 * never land on text the source does not say.
 */
/** On-screen reading pace (words a second) and the time a beat's text takes to arrive. */
/** CREATIVE_STRATEGY.md §2: 2.5 words/s for sentences, 0.3 s a word for short display text, 0.8 s per new photo. */
export const READ_WPS = Number(process.env.MK_READ_WPS || 2.5);
const DISPLAY_S_PER_WORD = 0.3;
const ENTRANCE_S = 0.8;

export function quoteExcerpt(quote: string, hl: string, before = 22, after = 28): { text: string; at: number; len: number } {
  const i = quote.toLowerCase().indexOf(hl.toLowerCase());
  if (i < 0) throw new Error(`highlight "${hl}" is not in the source quote "${quote.slice(0, 80)}…"`);
  let a = Math.max(0, i - before);
  let b = Math.min(quote.length, i + hl.length + after);
  if (a > 0) a = quote.indexOf(' ', a) + 1 || a;
  if (b < quote.length) b = quote.lastIndexOf(' ', b) > i + hl.length ? quote.lastIndexOf(' ', b) : b;
  const pre = a > 0 ? '…' : '';
  const text = `${pre}${quote.slice(a, b).trim()}${b < quote.length ? '…' : ''}`;
  return { text, at: pre.length + (i - a), len: hl.length };
}

export function loadLists(): Record<string, ListSpec> {
  return (yaml.load(readFileSync(path.join(REPO_ROOT, 'packages/marketing/facts/lists.yaml'), 'utf8')) as { lists: Record<string, ListSpec> }).lists;
}

export async function makeList(id: string, opts: { voice: boolean; date?: string; look?: 'sticker' | 'editorial' | 'magazine' | 'native' }): Promise<StudioRecord> {
  const spec = loadLists()[id];
  if (!spec) throw new Error(`unknown list ${id}; known: ${Object.keys(loadLists()).join(', ')}`);
  const facts = new Map(loadFacts().map((f) => [f.id, f]));
  const all = [...spec.items, ...(spec.twist ? [spec.twist] : [])];
  for (const it of all) if (!facts.has(it.fact)) throw new Error(`${id}: item "${it.name}" points at unknown fact ${it.fact}`);

  const ideas = loadIdeas();
  const pack = loadKnowledgePack({ kind: 'git', repo: ideas.product_repo, ref: ideas.knowledge.ref, path: ideas.knowledge.path });
  for (const c of spec.claims) if (!isQuotable(claimById(pack, c))) throw new Error(`${c} not quotable at ${pack.commit}`);
  const paused = productPostsPaused(pack);
  // Native is the default since 2026-10-27 (owner: the card looks read as Canva).
  const look = opts.look ?? 'native';
  const s = openStudio('list', look !== 'native' ? `${id}-${look}` : id, opts.date);
  const fx = sfx(s);

  const guessText = spec.guess ?? (spec.kind === 'swaps' ? 'Swap it for…' : "What's hiding in it?");
  // ── Timeline: reading pace, or the narrator's clock when voiced ──
  // The owner found ~2.2 s an item too fast to read (2026-10-27): each beat now holds for its
  // entrance plus the line at READ_WPS words a second.
  const sec = (x: number) => Math.ceil(x * FPS);
  const words = (x: string) => x.split(/\s+/).filter(Boolean).length;
  const readFor = (x: string, min: number, max: number, display = '') => Math.min(max, Math.max(min, ENTRANCE_S + words(x) / READ_WPS + words(display) * DISPLAY_S_PER_WORD));
  const clipStill=(file:string,name:string)=>{const out=`real-${name}.jpg`;execFileSync('ffmpeg',['-v','error','-y','-ss','0.5','-i',path.join(s.pub,file),'-frames:v','1','-q:v','2',path.join(s.pub,out)]);return out;};
  const hookVo = opts.voice ? await voice(s,spec.voice_hook??spec.hook,'hook') : null;
  const hookEnd = Math.max(sec(readFor(`${spec.hook} ${spec.hook_sub ?? ''}`, 2.2, 3.8)), sec((hookVo?.seconds ?? 0) + 0.3));
  let t = hookEnd;
  const items: Array<{ n: number; name: string; stamp: string; line: string; quote: string; source: string; photo: string; start: number; end: number; [k: string]: unknown }> = [];
  for (const [i, it] of all.entries()) {
    const twist = spec.twist === it || spec.kind === 'swaps';
    const vo = opts.voice ? await voice(s,it.voice_line??`${it.name}. ${it.stamp}. ${it.line}`,`item${i+1}`) : null;
    const start = t;
    t += Math.max(sec(readFor(`${it.name} ${it.stamp} ${it.line}`, 4.2, 6.4)), sec((vo?.seconds ?? 0) + 0.5));
    const src = facts.get(it.fact)!.source;
    const q = quoteExcerpt(src.quote, it.highlight ?? it.stamp, 50, 70);
    const itemVideo=curatedStockClip(s,it.stock_query ?? (i===0 ? spec.stock_query : undefined),`${id}-item${i+1}`);
    if(spec.motion_only&&!itemVideo)throw new Error(`${id}: reviewed action footage missing for ${it.name}; no still fallback`);
    items.push({ n: i + 1, name: it.name, revealLabel: spec.reveal_label ?? (spec.kind === 'swaps' ? 'Swap' : 'Check'), video: itemVideo, guess: i === 0 ? guessText || undefined : undefined, stamp: it.stamp, line: it.line, quote: q.text, hlAt: q.at, hlLen: q.len, source: src.short.split(',')[0]!.trim(), photo: spec.motion_only&&itemVideo ? clipStill(itemVideo,`${id}-item${i+1}`) : await generatedPhoto(s, it.image, `${id}-${i + 1}`, 'tall'), start, end: t, twist, audio: vo?.file ?? null });
  }
  const closeStart = t;
  const closeTitle = spec.close_title ?? (spec.kind === 'swaps' ? 'The swaps' : 'Check the label');
  const closeVoice=opts.voice&&spec.voice_close?await voice(s,spec.voice_close,'close'):null;
  const total = closeStart + Math.max(sec(readFor('',6.5,7.5,all.map(it=>`${it.name} ${it.stamp}`).join(' '))),sec((closeVoice?.seconds??0)+0.5));
  const hookVideo=curatedStockClip(s,spec.stock_query,`${id}-hook`);
  if(spec.motion_only&&!hookVideo)throw new Error(`${id}: reviewed opening action footage missing; no still fallback`);
  const props = {
    kind: spec.kind ?? 'warnings',
    motionOnly: Boolean(spec.motion_only),
    look,
    label: spec.series,
    hook: { video: hookVideo, text: spec.hook, sub: spec.hook_sub, photo: spec.motion_only&&hookVideo ? clipStill(hookVideo,`${id}-hook`) : await generatedPhoto(s, spec.hook_image, `${id}-hook`, 'tall'), start: 0, end: hookEnd, audio: hookVo?.file ?? null },
    items,
    close: { audio:closeVoice?.file??null, video: curatedStockClip(s,spec.close_stock_query??all[all.length-1]?.stock_query,`${id}-close`), start: closeStart, title: closeTitle, tips: all.map((it) => ({ name: it.name, stamp: it.stamp, ok: spec.twist === it || spec.kind === 'swaps', photo: items[all.indexOf(it)]!.photo })), save: spec.ask ?? '', note: spec.note ?? '', photo: items[items.length - 1]!.photo },
    // No whoosh/stamp effects: the owner found them grating (2026-10-27). Music beds come next.
    sfx: null as null | { whoosh: string; reveal: string },
    _fx: fx.whoosh,
  };
  if(spec.motion_only){for(const [label,file,frames] of [['hook',props.hook.video,hookEnd],...items.map(it=>[`item ${it.n}`,it.video,it.end-it.start]),['close',props.close.video,total-closeStart]] as Array<[string,unknown,number]>){if(typeof file!=='string')throw new Error(`${id} ${label}: real-action clip required; still-image fallback refused`);const clipSeconds=duration(path.join(s.pub,file));if(clipSeconds+0.03<frames/FPS)throw new Error(`${id} ${label}: ${clipSeconds}s clip is shorter than ${frames/FPS}s beat`);}}
  writeJson(path.join(s.dir, 'render-props.json'), props);
  const video = await renderVideo(s, 'ListShort', props, total, s.id);
  contactSheet(video, path.join(s.dir, 'contact.png'), 1.0);
  // The same list as a photo carousel (TikTok photo mode): each beat at rest, plus the
  // checklist, taken before the loop seam. Carousels earn saves; video earns reach.
  mkdirSync(path.join(s.dir, 'photos'), { recursive: true });
  const stills = [
    { t: (hookEnd - 6) / FPS, name: '01-cover' },
    ...items.map((it, i) => ({ t: (it.end - 8) / FPS, name: `${String(i + 2).padStart(2, '0')}-item${it.n}` })),
    { t: (total - 16) / FPS, name: `${String(items.length + 2).padStart(2, '0')}-checklist` },
  ].map((x) => {
    const f = path.join(s.dir, 'photos', `${x.name}.jpg`);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', x.t.toFixed(2), '-i', video, '-frames:v', '1', '-q:v', '2', f]);
    return f;
  });

  const feedProps = {...props,note:spec.note};
  const feedWide = await renderStills(s,'ListFeedWide',feedProps,[0],'x-feed');
  const feedPortrait = await renderStills(s,'ListFeedPortrait',feedProps,items.map((_,i)=>i),'instagram-feed');

  // ── Posts ──
  // A list's search phrases are hand-picked real queries; autocomplete scoring once chose
  // "without gluten foods" over them (review 2026-10-27).
  const phrase = spec.search?.[0] ?? (await searchPhrase({ topic: spec.topic, question: spec.hook, options: [spec.items[0]!.name], correct: 0, why: spec.items.map((i) => i.line).join(' ') }));
  const lead = `${phrase.charAt(0).toUpperCase()}${phrase.slice(1)}${/^(is|are|does|do|how|can|why|what|which)\b/i.test(phrase) ? '?' : ':'}`;
  const series = { name: spec.series, n: seriesNumber(spec.series, s.id) };
  const tags = hashtags(spec.topic).map((x) => `#${x}`).join(' ');
  const body = `${lead} ${spec.caption}`;
  const sourcesText = all.map((it) => `${it.name}: ${facts.get(it.fact)!.source.short}`).join('\n') + (s.assets.some((a)=>a.provenance.startsWith('Pexels')) ? '\nFootage illustrates the topic; it is not a product-label check.' : '');
  const media = [relRepo(video)];
  const posts: Record<string, PlatformPost> = {
    tiktok: { platform: 'tiktok', kind: 'video', media, text: `${body}\n\nSources:\n${sourcesText}\n\n${tags}`, ai_voice: opts.voice, cover_ms: 400 },
    instagram_reel: { platform: 'instagram', kind: 'video', media, text: `${body}\n\n${sourcesText}\n\n${spec.tie} ${spec.save}\n\n${tags}`, ai_voice: opts.voice },
    youtube: { platform: 'youtube', kind: 'video', media, title: `${lead.replace(/:$/, '')} | ${series.name} #${series.n} #shorts`.slice(0, 100), text: `${spec.hook}.\n\n${sourcesText}\n\n${spec.tie} https://recipefix.app`, ai_voice: opts.voice },
    x: { platform: 'x', kind: 'image', media:feedWide.map(relRepo), text: `${spec.hook}.\n\n${all[0]!.line}${spec.note ? `\n\n${spec.note}` : ''}`, thread: all.map(it=>`${it.name}: ${it.line}\nSource: ${facts.get(it.fact)!.source.short}`) },
    instagram_carousel: {platform:'instagram',kind:'carousel',media:feedPortrait.map(relRepo),text:`${spec.hook}.\n\n${all.map(it=>`${it.name}: ${it.line}`).join('\n\n')}\n\n${spec.note ?? ''}\n\n${sourcesText}\n\n${tags}`},
    threads: { platform: 'threads', kind: 'video', media, text: `${spec.hook}. ${spec.caption}`, thread: [sourcesText] },
    tiktok_photos: { platform: 'tiktok', kind: 'carousel', media: stills.map(relRepo), title: spec.hook.slice(0, 90), text: `${body}\n\nSources:\n${sourcesText}\n\n${tags}` },
  };

  // The bridge (CREATIVE_STRATEGY §4): a pinned comment, never a pitch inside the video.
  const utm = (p: string, variant: string) => `https://recipefix.app/?utm_source=${encodeURIComponent(p)}&utm_medium=social&utm_campaign=list-${encodeURIComponent(id)}&utm_content=${encodeURIComponent(`${path.basename(path.dirname(s.dir))}-${s.id}-${variant}`)}`;
  for (const [k, p] of Object.entries(posts)) p.pinned_comment = `${spec.tie} ${utm(k.split('_')[0]!, k)}`;

  // ── QA ──
  const checks: GateCheck[] = [];
  for(const [i,file] of feedPortrait.entries()) checks.push(...(await qaFrame(s,file,0,`instagram-feed-${i+1}`,[items[i]!.name.replace(/^"(.*)"$/, '$1'),items[i]!.stamp,items[i]!.line,`Source: ${items[i]!.source}`,...(spec.note?[spec.note]:[])],{width:1080,height:1350},{x0:45,y0:40,x1:1035,y1:1320})));
  checks.push(...(await qaFrame(s,feedWide[0]!,0,'x-feed',[items[0]!.name.replace(/^"(.*)"$/, '$1'),items[0]!.stamp,items[0]!.line,`Source: ${items[0]!.source}`,...(spec.note?[spec.note]:[])],{width:1200,height:675},{x0:45,y0:40,x1:1155,y1:655})));
  if(spec.motion_only){const scan=spawnSync('ffmpeg',['-hide_banner','-nostats','-i',video,'-vf','freezedetect=n=-45dB:d=1.5','-an','-f','null','-'],{encoding:'utf8'});const frozen=[...String(scan.stderr).matchAll(/freeze_duration: ([\d.]+)/g)].reduce((sum,m)=>sum+Number(m[1]),0);checks.push(check('video.motion_freeze',scan.status===0&&frozen/duration(video)<0.15,`${(frozen/duration(video)*100).toFixed(1)}% frozen at existing -45dB /1.5s setting, under15% required`));checks.push(check('video.real_footage',Boolean(props.hook.video&&props.close.video&&items.every(it=>it.video)),'Every video beat uses a reviewed real-action source; no still-image fallback'));}
  const d = duration(video);
  checks.push(check('video.duration', d >= 22 && d <= 46, `${d.toFixed(1)} s (target 22–46 s: calm and readable, owner 2026-10-27)`));
  if (opts.voice) checks.push(transcriptCheck(s, video, [spec.voice_hook??spec.hook,...all.map(it=>it.voice_line??`${it.name}. ${it.stamp}. ${it.line}`),spec.voice_close??''].join(' ')));
  checks.push(...(await qaFrame(s, video, 1.2, 'hook', [spec.hook, ...(spec.hook_sub ? [spec.hook_sub] : [])])));
  for (const it of items) {
    if (look === 'native') {
      // Captions arrive in beats: check each at its own moment (name, hidden, takeaway + source).
      const len = it.end - it.start;
      checks.push(...(await qaFrame(s, video, (it.start + Math.round(len * 0.18)) / FPS, `item${it.n}-name`, [it.name])));
      checks.push(...(await qaFrame(s, video, (it.start + Math.round(len * 0.42)) / FPS, `item${it.n}-hidden`, [it.stamp.toLowerCase()])));
      checks.push(...(await qaFrame(s, video, (it.end - 8) / FPS, `item${it.n}`, [it.line, `Source: ${it.source}`])));
    } else checks.push(...(await qaFrame(s, video, (it.end - 4) / FPS, `item${it.n}`, [it.name, it.stamp, it.line, `From ${it.source}`, { text: it.quote.replace(/…/g, ''), min: 0.8 }])));
  }
  checks.push(...(await qaFrame(s, video, (total - 1.2 * FPS) / FPS, 'close', [closeTitle, ...all.map((it) => it.name.replace(/^"|"$/g, '')), ...(spec.ask ? [spec.ask] : []), ...(spec.note ? [spec.note] : [])])));
  const everything = [spec.voice_hook??'',spec.voice_close??'',...all.map(it=>it.voice_line??''),spec.hook, spec.hook_sub ?? '', spec.ask ?? '', spec.note ?? '', spec.caption, spec.save, spec.tie, ...all.flatMap((it) => [it.name, it.stamp, it.line]), ...Object.values(posts).flatMap((p) => [p.text, ...(p.thread ?? []), p.title ?? '', p.pinned_comment ?? ''])];
  const problems = humanTextProblems(everything);
  for(const it of all){const allowed=new Set(numbersIn(facts.get(it.fact)!.source.quote));for(const number of numbersIn(it.voice_line??''))if(!allowed.has(number))problems.push(`Narration for ${it.name}: number ${number} absent from its primary source`);}
  for (const c of forbiddenClaims(pack)) for (const ex of c.examples ?? []) for (const txt of everything) if (forbiddenMatches(txt, ex)) problems.push(`forbidden (${c.id}) "${ex}"`);
  const limits: Record<string, number> = { tiktok: 2200, instagram: 2200, x: 280, threads: 500, youtube: 5000 };
  for (const [k, p] of Object.entries(posts)) for (const part of [p.text, ...(p.thread ?? [])]) if (part.length > limits[p.platform]!) problems.push(`${k}: ${part.length} > ${limits[p.platform]}`);
  checks.push(check('copy.platform_rules', problems.length === 0, 'reads human, no forbidden claims, lengths', problems));
  checks.push(check('knowledge.product_posts', !paused, paused ? `paused: ${paused}` : 'release receipt present'));

  const record: StudioRecord = {
    schema: 1,
    id: s.id,
    format: 'list',
    series,
    search_phrase: phrase,
    summary: spec.hook,
    made_at: new Date().toISOString(),
    outputs: { video: relRepo(video), tiktok_slides: stills.map(relRepo) },
    posts,
    sources: all.map((it) => ({ name: facts.get(it.fact)!.source.name, url: facts.get(it.fact)!.source.url, quote: facts.get(it.fact)!.source.quote })),
    claims: spec.claims,
    assets: s.assets,
    qa: { passed: checks.every((c) => c.passed), checks },
    cost_usd: runCost(s),
    disclosures: {voice_model:opts.voice?voiceDirection().model:null,voice_id:opts.voice?voiceDirection().voice:null, ai_voice: opts.voice, tiktok_is_aigc: s.assets.some((a) => a.provenance.startsWith('OpenAI ')) || opts.voice, images: spec.motion_only?'Licensed real footage and extracted feed frames; illustrations, not product-label or RecipeFix cooking proof':'Generated ingredient stills, not photos of a specific product', knowledge_commit: pack.commit },
  };
  writeJson(path.join(s.dir, 'record.json'), record);
  writeStudioPreview(s, record);
  return record;
}
