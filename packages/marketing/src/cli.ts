#!/usr/bin/env tsx
/* eslint-disable no-console -- a CLI: stdout is its interface */
/**
 * `pnpm mk <command>` — local creative production and publication review exports.
 *
 * EVERY command that renders or writes copy takes --brand <recipefix|kinolog>; a missing id is an error and
 * a RecipeFix-only format refuses any other brand (cliBrand.ts). Examples below omit it for width.
 *
 *   pnpm mk audit-brand <dir> --brand <id>  fail if the finished files carry another brand's name, URL, palette, character or CTA
 *   pnpm mk deck --brand <id> --spec <deck.json> --out <dir>  brand-kit Instagram carousel (PNG master + JPEG), $0
 *   pnpm mk brief                     print the assembled brief and the pack's state
 *   pnpm mk plan                      list ideas, check every cited claim against the pack
 *   pnpm mk make <idea-id> [--copy f] render + QA one idea (model copy, or a reviewed copy file)
 *   pnpm mk gate <drafts.json>        copy-gate platform variants that reuse a QA-passed asset
 *   pnpm mk quiz [fact-id…] [--voice]  list facts, or make a quiz video + posts (silent unless --voice)
 *   pnpm mk recipe [original-id] [--voice]  list Originals, or make a recipe video + posts
 *   pnpm mk list [id] [--voice]       list video: a claim, then one sourced item every ~2.5 s
 *   pnpm mk app                       RecipeFix intro video from real screen recordings
 *   pnpm mk film [--cut appstore,wide] [--out dir]  premium product film from a real iOS capture (silent, $0)
 *   pnpm mk lead [--film intro,trivia,story] [--out dir] [--stills-only --scale 0.5]  real captures + original SVG, local narration ($0)
 *   pnpm mk egg --out <new-dir> [--stills-only]  original half-an-egg character comedy, local narration ($0)
 *   pnpm mk cheese --out <new-dir> [--stills-only]  sourced 65–90s culinary investigation, original art ($0)
 *   pnpm mk product-intro --captures <manifest> --ingredient-capture <png> --out <new-dir>  short genuine-proof introduction ($0)
 *   pnpm mk transform [id] [--voice]  list transforms, or make a before/after video from a stored real result
 *   pnpm mk recheck-captions <run> --props <original-props.json> --platform <platform> --out <new-dir>  immutable all-cue QA recheck
 *   pnpm mk attach-review <run> --manifest <final-review.json> --platform <platform> --out <new-dir>  immutable post-render critique
 *   pnpm mk critique <run>            automated viewer critique, never owner approval
 *   pnpm mk plan-week [--start D] [--per-day N]  7-day varied slate → runs/schedule/D.json
 *   pnpm mk run-plan <plan>          make, QA, critique and export review requests
 *   pnpm mk slides quiz <set>         quiz as an Instagram carousel + TikTok photo slideshow + X/Threads posts
 *   pnpm mk slides swaps <topic>      ingredient swap guide carousel from a stored real RecipeFix result
 *   pnpm mk image <fact-id>           one 4:5 question image (X/Threads/Instagram) + an X text-only variant
 *   pnpm mk history [story-id]        list stories, or make a narrated food-history video + posts
 *   pnpm mk versus [set] [--no-voice] list this-or-that sets, or make a 3-round split-screen video + posts
 *   pnpm mk app-learn | app-check | app-record | app-demo | app-slides   any app, from its own repository (see .claude/skills/app-brand)
 *   pnpm mk accounts                  Blotato accounts the lane posts to (read-only)
 *   pnpm mk publish <run> --brand <b> [--only a,b] [--at ISO]  dry-run review export; live publication uses the durable worker
 *   pnpm mk import-campaign <source-dir> --brand <b> --out <dir>  verify and import existing files; no media generation
 *   pnpm mk import-captures <manifest> --brand <b> --out <dir>  import product-owned image evidence with its limitations
 *   pnpm mk status <run>              re-check submitted posts
 *   pnpm mk ledger                    the spend ledger and the cap
 *
 * Paid calls (copy, voice) go through the ledger and stop before the cap.
 */
import path from 'node:path';
import { appCommand } from './appkit/cli.js';
import { loadIdeas, LEDGER_FILE, openRun, REPO_ROOT, SPEND_CAP_USD } from './runContext.js';
import { localDate, relRepo } from './studio.js';
import { claimById, isQuotable, loadKnowledgePack, productPostsPaused } from './knowledge.js';
import { Ledger } from './ledger.js';
import { jobsCommand } from './generationCli.js';
import { commandBrand } from './cliBrand.js';

function report(r: { id: string; qa: { passed: boolean; checks: Array<{ id: string; passed: boolean; detail: string; problems: string[] }> }; cost_usd: number; outputs: unknown }): void {
  console.log(`${r.id}: ${r.qa.passed ? 'QA PASS' : 'QA FAIL'} · $${r.cost_usd.toFixed(3)} · runs/…/${r.id}/preview.html`);
  for (const c of r.qa.checks) if (!c.passed) console.log(`  FAIL ${c.id}: ${c.detail} | ${c.problems.join(' | ')}`);
}

async function main(): Promise<void> {
  const [cmd, ...rest] = process.argv.slice(2);
  const flag = (name: string) => {
    const i = rest.indexOf(name);
    return i >= 0 ? rest[i + 1] : undefined;
  };
  // The product id, resolved ONCE and refused when missing: no command below may assume a brand.
  const brand = commandBrand(cmd, flag('--brand'));

  // Any app, from its own repository and brand kit (src/appkit).
  if (await appCommand(cmd, rest)) return;

  if (cmd === 'brief') {
    const ideas = loadIdeas(brand!);
    const id = rest[0] ?? ideas.ideas[0]!.id;
    const ctx = openRun(id, brand!);
    console.log(ctx.brief);
    console.log(`\n---\nknowledge commit ${ctx.pack.commit}; product posts paused: ${ctx.paused ?? 'no'}`);
    return;
  }

  if (cmd === 'plan') {
    const ideas = loadIdeas(brand!);
    const pack = loadKnowledgePack({ kind: 'git', repo: ideas.product_repo, ref: ideas.knowledge.ref, path: ideas.knowledge.path });
    console.log(`Knowledge ${pack.commit} · product posts paused: ${productPostsPaused(pack) ?? 'no'}`);
    for (const idea of ideas.ideas) {
      const bad = idea.claim_ids.filter((id) => !isQuotable(claimById(pack, id)));
      console.log(
        `${idea.id.padEnd(4)} ${idea.format.padEnd(12)} ${idea.pillar.padEnd(15)} ${bad.length ? `BLOCKED (not quotable: ${bad.join(', ')})` : 'ok'}  ${idea.question}`,
      );
    }
    return;
  }

  if (cmd === 'make') {
    const id = rest[0];
    if (!id) throw new Error('usage: pnpm mk make <idea-id> [--copy <reviewed copy.json>]');
    const idea = loadIdeas(brand!).ideas.find((i) => i.id === id);
    if (!idea) throw new Error(`unknown idea ${id}`);
    const copyFile = flag('--copy') ? path.resolve(flag('--copy')!) : undefined;
    if (idea.format === 'ig_carousel') {
      const { makeCarousel } = await import('./makeCarousel.js');
      await makeCarousel(id, { brand: brand!, copyFile, date: flag('--date') });
    } else {
      const { makeShort } = await import('./makeShort.js');
      await makeShort(id, { brand: brand!, copyFile, date: flag('--date'), voice: !rest.includes('--no-voice') });
    }
    return;
  }

  if (cmd === 'quiz') {
    const ids = rest.filter((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeQuiz, loadFacts } = await import('./formats/quiz.js');
    if (!ids.length) {
      for (const f of loadFacts()) console.log(`${f.id.padEnd(22)} ${f.topic.padEnd(14)} ${f.question}`);
      const { loadSets } = await import('./formats/quiz.js');
      for (const [k, v] of Object.entries(loadSets())) console.log(`set:${k.padEnd(18)} ${v.label}: ${v.facts.join(', ')}`);
      return;
    }
    const r = await makeQuiz(ids, { brand: brand!, voice: rest.includes('--voice'), date: flag('--date') });
    report(r);
    return;
  }

  if (cmd === 'recipe') {
    const id = rest.find((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeRecipe, loadOriginals } = await import('./formats/recipe.js');
    if (!id) {
      for (const o of loadOriginals().originals) console.log(`${o.id.padEnd(32)} ${o.totalMinutes} min · serves ${o.servings}`);
      return;
    }
    report(await makeRecipe(id, { brand: brand!, voice: rest.includes('--voice'), date: flag('--date') }));
    return;
  }

  if (cmd === 'slides' && rest[0] === 'nugget') {
    if (!flag('--captures') || !flag('--ingredient-capture') || !flag('--out')) throw new Error('usage: pnpm mk slides nugget --captures <manifest> --ingredient-capture <png> --out <new-directory>');
    const { makeRecipeNugget } = await import('./formats/recipeNugget.js');
    report(await makeRecipeNugget({ brand: brand!, capturesManifest: flag('--captures')!, ingredientCapture: flag('--ingredient-capture')!, outDir: flag('--out')! }));
    return;
  }

  if (cmd === 'slides') {
    const [kind, name] = rest.filter((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeQuizSlides, makeSwapSlides, loadSlidesFile } = await import('./formats/slides.js');
    if (kind === 'quiz' && name) report(await makeQuizSlides(name, { brand: brand!, date: flag('--date') }));
    else if (kind === 'swaps' && name) report(await makeSwapSlides(name, { brand: brand!, date: flag('--date') }));
    else {
      const f = loadSlidesFile();
      console.log(`usage: pnpm mk slides quiz <${Object.keys(f.quiz_decks).join('|')}> | slides swaps <${Object.keys(f.swap_guides).join('|')}>`);
      process.exitCode = 1;
    }
    return;
  }

  if (cmd === 'image') {
    const id = rest.find((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeFactImage } = await import('./formats/slides.js');
    if (!id) throw new Error('usage: pnpm mk image <fact-id> (pnpm mk quiz lists them)');
    report(await makeFactImage(id, { brand: brand!, date: flag('--date') }));
    return;
  }

  if (cmd === 'list') {
    const id = rest.find((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeList, loadLists } = await import('./formats/list.js');
    if (!id) {
      for (const [k, v] of Object.entries(loadLists())) console.log(`${k.padEnd(16)} ${v.hook}`);
      return;
    }
    report(await makeList(id, { brand: brand!, voice: rest.includes('--voice'), date: flag('--date'), look: flag('--look') as 'sticker' | 'editorial' | 'magazine' | 'native' | undefined }));
    return;
  }

  if (cmd === 'batch') {
    // mk batch list [id…|all] [--look …] : render, review (median of 3), then build the review page.
    const kind = rest[0];
    if (kind !== 'list') throw new Error('usage: pnpm mk batch list [id… | all]');
    const { makeList, loadLists } = await import('./formats/list.js');
    const { critique } = await import('./critique.js');
    const { buildReviewPage } = await import('./reviewPage.js');
    const named = rest.slice(1).filter((r) => !r.startsWith('--') && r !== flag('--date') && r !== flag('--look'));
    const ids = !named.length || named.includes('all') ? Object.keys(loadLists()) : named;
    const dirs: string[] = [];
    const rows: string[] = [];
    for (const id of ids) {
      const rec = await makeList(id, { brand: brand!, voice: rest.includes('--voice'), date: flag('--date'), look: flag('--look') as 'sticker' | 'editorial' | 'magazine' | 'native' | undefined });
      const dir = path.dirname(path.resolve(REPO_ROOT, rec.outputs.video!));
      dirs.push(dir);
      const c = rec.qa.passed ? await critique(dir) : null;
      const s = c?.scores;
      rows.push(`${id.padEnd(22)} QA ${rec.qa.passed ? 'pass' : 'FAIL'}  ${s ? `${s.stop}/${s.stay}/${s.engage}/${s.human}  ${c!.verdict}` : '(not reviewed: fix QA first)'}`);
      console.log(rows[rows.length - 1]);
    }
    const page = buildReviewPage(dirs, { title: 'RecipeFix List Reels', outDir: path.join(REPO_ROOT, 'runs', flag('--date') ?? localDate(), 'review') });
    console.log(`\n${rows.join('\n')}\n→ ${relRepo(page)}`);
    return;
  }

  if (cmd === 'history') {
    const id = rest.find((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeHistory, loadStories } = await import('./formats/history.js');
    if (!id) {
      for (const st of loadStories()) console.log(`${st.id.padEnd(18)} ${st.year} ${st.beats[0]!.screen}`);
      return;
    }
    report(await makeHistory(id, { brand: brand!, date: flag('--date') }));
    return;
  }

  if (cmd === 'versus') {
    const id = rest.find((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeVersus, loadVersus } = await import('./formats/versus.js');
    if (!id) {
      const doc = loadVersus();
      for (const [k, v] of Object.entries(doc.sets)) console.log(`${k.padEnd(12)} ${v.rounds.join(', ')}`);
      return;
    }
    report(await makeVersus(id, { brand: brand!, date: flag('--date'), voice: !rest.includes('--no-voice') }));
    return;
  }

  if (cmd === 'film') {
    // Premium product film from a real capture. Silent, no paid calls. --cut appstore|wide (default both), --out <dir>.
    const { makeFilm } = await import('./formats/film.js');
    const cut = flag('--cut');
    const records = await makeFilm({ brand: brand!, cuts: cut ? (cut.split(',') as Array<'appstore' | 'wide'>) : undefined, date: flag('--date'), footage: flag('--footage'), outDir: flag('--out') ? path.resolve(flag('--out')!) : undefined });
    for (const r of records) report(r);
    return;
  }

  if (cmd === 'lead') {
    // H2 lead films for RecipeFix: --film intro,trivia,story (default all), --out <dir>. Local narration, no paid calls.
    const { makeLead, makeLeadStills } = await import('./formats/lead.js');
    const films = (flag('--film') ?? 'intro,trivia,story').split(',') as Array<'intro' | 'trivia' | 'story'>;
    if (films.some((film) => !['intro', 'trivia', 'story'].includes(film))) throw new Error('Unknown lead film; choose intro, trivia or story.');
    if (rest.includes('--stills-only')) {
      if (!flag('--out')) throw new Error('--stills-only requires --out so work files and frames have an explicit location.');
      for (const film of films) {
        const receipt = await makeLeadStills(film, { brand: brand!, date: flag('--date'), outDir: path.resolve(flag('--out')!), scale: flag('--scale') ? Number(flag('--scale')) : 0.5 });
        console.log(`${film}: ${receipt.files.length} checkpoint stills, ${receipt.durationSeconds.toFixed(2)} s timeline; full video/audio QA and approval remain outstanding.`);
      }
    } else {
      for (const f of films) report(await makeLead(f, { brand: brand!, date: flag('--date'), outDir: flag('--out') ? path.resolve(flag('--out')!) : undefined }));
    }
    return;
  }

  if (cmd === 'deck') {
    if (!flag('--spec') || !flag('--out')) throw new Error('usage: pnpm mk deck --brand <id> --spec <deck.json> --out <new-directory>');
    const { makeBrandDeck } = await import('./formats/brandDeck.js');
    const r = await makeBrandDeck({ brand: brand!, specFile: path.resolve(flag('--spec')!), outDir: flag('--out')! });
    console.log(`${String(r.record.id)}: ${r.passed ? 'QA PASS' : 'QA FAIL'} · $0.000 · ${r.outDir}`);
    for (const c of (r.record.qa as { checks: Array<{ id: string; passed: boolean; problems: string[] }> }).checks) if (!c.passed) console.log(`  FAIL ${c.id}: ${c.problems.join(' | ')}`);
    return;
  }

  if (cmd === 'audit-brand') {
    const dir = rest.find((value) => !value.startsWith('--'));
    if (!dir) throw new Error('usage: pnpm mk audit-brand <asset-dir> --brand <id>');
    const { auditBrandOutput } = await import('./brandAudit.js');
    const a = await auditBrandOutput(path.resolve(dir), brand!);
    console.log(`${a.brand}: ${a.passed ? 'NO LEAK' : 'LEAK'} · ${a.slides} slides · ${a.checks.length} checks`);
    for (const c of a.checks) if (!c.passed) console.log(`  FAIL ${c.id}: ${c.problems.join(' | ')}`);
    process.exitCode = a.passed ? 0 : 1;
    return;
  }

  if (cmd === 'import-campaign') {
    const source = rest.find((value) => !value.startsWith('--'));
    if (!source || !flag('--brand') || !flag('--out')) throw new Error('usage: pnpm mk import-campaign <source-dir> --brand <brand> --out <new-directory>');
    const { importCampaign } = await import('./importCampaign.js');
    const receipt = await importCampaign(source, { brand: flag('--brand')!, outDir: flag('--out')! });
    console.log(`${receipt.filesVerified} files verified · ${receipt.placements} placements imported · 0 approved/scheduled/published\n${receipt.gallery}`);
    return;
  }

  if (cmd === 'garlic') {
    if (!flag('--out')) throw new Error('usage: pnpm mk garlic --out <new-directory> [--stills-only] [--narration-manifest <json>]');
    const { makeGarlicComedy } = await import('./formats/garlic.js');
    report(await makeGarlicComedy({ brand: brand!,reviewManifest:flag('--review-manifest'),outDir:flag('--out')!,narrationManifest:flag('--narration-manifest'),date:flag('--date'),stillsOnly:rest.includes('--stills-only'),scale:flag('--scale')?Number(flag('--scale')):0.5}));
    return;
  }
  if (cmd === 'hybrid-note' || cmd === 'hybrid-onion') {
    if (!flag('--out')) throw new Error(`usage: pnpm mk ${cmd} --out <dir> (--review-manifest <json> --shot-acceptance <json> [--candidate <suffix>] | --review-manifest <json> --legacy-shot-selection --candidate <suffix> | --stills-only)`);
    const { makeHybridNote, makeHybridOnion } = await import('./formats/hybridProofs.js');
    const make = cmd === 'hybrid-note' ? makeHybridNote : makeHybridOnion;
    console.log(JSON.stringify(await make({ outDir: path.resolve(flag('--out')!), reviewManifest: flag('--review-manifest'), stillsOnly: rest.includes('--stills-only'), candidate: flag('--candidate'), shotAcceptance: flag('--shot-acceptance'), legacyShotSelection: rest.includes('--legacy-shot-selection') }), null, 1));
    return;
  }
  if (cmd === 'hybrid-shot-binding') {
    // what an independent reviewer is shown for generated-shot acceptance: the exact current bytes, never a verdict
    const proof = flag('--proof'); if ((proof !== 'a1' && proof !== 'b1') || !flag('--out')) throw new Error('usage: pnpm mk hybrid-shot-binding --proof a1|b1 --out <json>');
    const { hybridShotBindingFor } = await import('./formats/hybridProofs.js');
    const { writeFileSync } = await import('node:fs');
    const binding = hybridShotBindingFor(proof);
    writeFileSync(path.resolve(flag('--out')!), JSON.stringify({ note: 'Binding only. An independent reviewer writes the acceptance (schema hybrid_generated_shot_acceptance) around this exact binding; code never writes a verdict.', binding }, null, 1));
    console.log(`${proof}: ${binding.takes.length} takes, ${binding.narration.length} narration lines, ${binding.derived.length} derived files, plan ${binding.plan.slice(0, 12)} -> ${flag('--out')}`);
    return;
  }
  if (cmd === 'hybrid-review-manifest') {
    const proof = flag('--proof'); if ((proof !== 'a1' && proof !== 'b1') || !flag('--out')) throw new Error('usage: pnpm mk hybrid-review-manifest --proof a1|b1 --out <json>');
    const { buildHybridReviewManifest } = await import('./formats/hybridProofs.js');
    const m = buildHybridReviewManifest(proof, path.resolve(flag('--out')!));
    console.log(`${proof}: ${m.review.reviews.map((r) => `${r.stage}=${r.verdict} by ${r.reviewer}`).join(', ')} -> ${flag('--out')}`);
    return;
  }
  if (cmd === 'rf-scripts') {
    if (!flag('--out')) throw new Error('usage: pnpm mk rf-scripts --out <new-batch-directory>');
    const { writeNarrationScripts } = await import('./formats/recipefixMedia.js');
    console.log(writeNarrationScripts(path.resolve(flag('--out')!), flag('--only') ? flag('--only')!.split(',') : undefined));
    return;
  }
  if (cmd === 'rf-film') {
    const key = rest.find((value) => !value.startsWith('--'));
    if (!key || !flag('--out') || !flag('--narration-manifest')) throw new Error('usage: pnpm mk rf-film <intro|before-after|cook-with-ai|reel|week> --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makeRfFilm } = await import('./formats/recipefixMedia.js');
    report(await makeRfFilm(key as never, { brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'rf-posts') {
    if (!flag('--out')) throw new Error('usage: pnpm mk rf-posts --out <new-directory>');
    const { writeRfPosts } = await import('./formats/recipefixMedia.js');
    console.log(`${writeRfPosts(flag('--out')!, brand!).claimMap.length} posts written`);
    return;
  }
  if (cmd === 'rf-carousel') {
    const key = rest.find((value) => !value.startsWith('--'));
    if (!key || !flag('--out')) throw new Error('usage: pnpm mk rf-carousel <a|b> --out <new-directory>');
    const { makeRfCarousel } = await import('./formats/recipefixMedia.js');
    const r = await makeRfCarousel(key as 'a' | 'b', { brand: brand!, outDir: flag('--out')!, date: flag('--date') });
    const { finishRfCarousel } = await import('./formats/recipefixMedia.js');
    const rec = finishRfCarousel(key as 'a' | 'b', r);
    console.log(`${r.files.length} slides in ${r.out}; QA ${rec.qa.passed ? 'pass' : 'FAIL'}`);
    return;
  }
  if (cmd === 'rf-stills') {
    const which = rest.find((value) => !value.startsWith('--')) ?? 'all';
    if (!flag('--work')) throw new Error('usage: pnpm mk rf-stills <all|c1,c2,c3,c4,i1,i2,i3,i4,x> --work <scratch-directory>');
    const { makeAllStills } = await import('./formats/recipefixStills.js');
    const only = which === 'all' ? ['c1', 'c2', 'c3', 'c4', 'i1', 'i2', 'i3', 'i4', 'x'] : which.split(',');
    for (const line of await makeAllStills(only, flag('--work')!, brand!)) console.log(line);
    return;
  }
  if (cmd === 'food-puzzle') {
    if (!flag('--out')) throw new Error('usage: pnpm mk food-puzzle --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makeFoodPuzzle } = await import('./formats/foodPuzzle.js');
    report(await makeFoodPuzzle({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'pip-rest') {
    if (!flag('--out')) throw new Error('usage: pnpm mk pip-rest --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makePipRest } = await import('./formats/pipRest.js');
    report(await makePipRest({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'half-egg-v2') {
    if (!flag('--out')) throw new Error('usage: pnpm mk half-egg-v2 --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makeHalfEggV2 } = await import('./formats/pipEgg.js');
    report(await makeHalfEggV2({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'tomato-court') {
    if (!flag('--out')) throw new Error('usage: pnpm mk tomato-court --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makeTomatoCourt } = await import('./formats/tomatoCourt.js');
    report(await makeTomatoCourt({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'pip-board') {
    if (!flag('--out')) throw new Error('usage: pnpm mk pip-board --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makePipBoard } = await import('./formats/pipBoard.js');
    report(await makePipBoard({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'nut-puzzle') {
    if (!flag('--out')) throw new Error('usage: pnpm mk nut-puzzle --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makeNutPuzzle } = await import('./formats/nutPuzzle.js');
    report(await makeNutPuzzle({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'pop-story') {
    if (!flag('--out')) throw new Error('usage: pnpm mk pop-story --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makePopStory } = await import('./formats/popStory.js');
    report(await makePopStory({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'pip-pilot') {
    if (!flag('--out')) throw new Error('usage: pnpm mk pip-pilot --out <new-directory> --narration-manifest <json> [--stills-only] [--scale 0.5]');
    const { makePipPilot } = await import('./formats/pipPilot.js');
    report(await makePipPilot({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : undefined }));
    return;
  }
  if (cmd === 'egg') {
    if (!flag('--out')) throw new Error('usage: pnpm mk egg --out <new-directory> [--stills-only] [--scale 0.5] [--narration-manifest <json>]');
    const { makeEggComedy } = await import('./formats/egg.js');
    report(await makeEggComedy({ brand: brand!, reviewManifest: flag('--review-manifest'), outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only'), scale: flag('--scale') ? Number(flag('--scale')) : 0.5 }));
    return;
  }

  if (cmd === 'import-captures') {
    const manifest = rest.find((value) => !value.startsWith('--'));
    if (!manifest || !flag('--brand') || !flag('--out')) throw new Error('usage: pnpm mk import-captures <manifest> --brand <brand> --out <new-directory>');
    const { importCaptureSet } = await import('./importCampaign.js');
    const receipt = await importCaptureSet(manifest, { brand: flag('--brand')!, outDir: flag('--out')! });
    console.log(`${receipt.images.length} actual capture hashes verified · ${receipt.native ? 'native' : 'non-native'} · 0 approved\n${receipt.gallery}`);
    return;
  }

  if (cmd === 'cheese') {
    if (!flag('--out')) throw new Error('usage: pnpm mk cheese --out <new-directory> [--stills-only] [--narration-manifest <json>]');
    const { makeCheeseMystery } = await import('./formats/cheese.js');
    report(await makeCheeseMystery({ brand: brand!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only') }));
    return;
  }

  if (cmd === 'product-intro') {
    if (!flag('--captures') || !flag('--ingredient-capture') || !flag('--out')) throw new Error('usage: pnpm mk product-intro --captures <manifest> --ingredient-capture <build-140-parmesan.png> --out <new-directory> [--stills-only] [--narration-manifest <json>]');
    const { makeProductIntro } = await import('./formats/productIntro.js');
    report(await makeProductIntro({ brand: brand!, capturesManifest: flag('--captures')!, ingredientCapture: flag('--ingredient-capture')!, outDir: flag('--out')!, narrationManifest: flag('--narration-manifest'), date: flag('--date'), stillsOnly: rest.includes('--stills-only') }));
    return;
  }

  if (cmd === 'app') {
    const { makeApp } = await import('./formats/app.js');
    report(await makeApp({ brand: brand!, date: flag('--date'), voice: rest.includes('--voice') }));
    return;
  }

  if (cmd === 'transform') {
    const id = rest.find((r) => !r.startsWith('--') && r !== flag('--date'));
    const { makeTransform, loadTransforms } = await import('./formats/transform.js');
    if (!id) {
      for (const t of loadTransforms()) console.log(`${t.id.padEnd(24)} Recipe Fixed #${t.number}  ${t.keyword}`);
      return;
    }
    report(await makeTransform(id, { brand: brand!, voice: rest.includes('--voice'), date: flag('--date') }));
    return;
  }

  if (cmd === 'recheck-captions') {
    const runDir=rest[0],propsFile=flag('--props'),outDir=flag('--out'),platform=flag('--platform');
    if (!runDir || !propsFile || !outDir || !platform) throw new Error('usage: pnpm mk recheck-captions <run> --props <original-render-props.json> --platform <platform> --out <new-dir>');
    const { recheckCaptionRun } = await import('./captionRecheck.js');
    const result=await recheckCaptionRun({brand:brand!,runDir,propsFile,outDir,platform});
    report(result.record);
    return;
  }

  if (cmd === 'attach-review') {
    const runDir=rest[0],manifest=flag('--manifest'),outDir=flag('--out'),platform=flag('--platform');
    if (!runDir || !manifest || !outDir || !platform) throw new Error('usage: pnpm mk attach-review <run> --manifest <final-review.json> --platform <platform> --out <new-dir>');
    const { attachProductionReview } = await import('./productionReviewAttachment.js');
    const result=attachProductionReview({runDir,manifest,outDir,platform});
    console.log(`${result.recordFile}: ${result.finalAccepted ? 'independent creative review accepted; owner publication approval required' : result.blockingReason}`);
    return;
  }

  if (cmd === 'critique' && (await import('./critique/cli.js')).isLedgerCommand(rest[0])) {
    // the pre-publish critique ledger (docs/CRITIQUE_LEDGER.md); `critique <run-dir>` below is the older viewer review
    process.exitCode = (await import('./critique/cli.js')).runCritiqueCli(rest);
    return;
  }
  if (cmd === 'critique') {
    const dir = rest[0];
    if (!dir) throw new Error('usage: pnpm mk critique <run-dir>');
    const { critique } = await import('./critique.js');
    const c = await critique(dir);
    console.log(`${c.verdict.toUpperCase()}  stop ${c.scores.stop} · stay ${c.scores.stay} · engage ${c.scores.engage} · human ${c.scores.human}  ($${c.cost_usd})`);
    console.log(`first impression: ${c.first_impression}\nwould leave at: ${c.would_leave_at}\npro team would post: ${c.pro_team_would_post ? 'yes' : 'no'}${c.cringe?.length ? `\ncringe: ${c.cringe.join('; ')}` : ''}`);
    for (const p of c.problems) console.log(`  - ${p}`);
    for (const f of c.fixes) console.log(`  → ${f}`);
    return;
  }

  if (cmd === 'plan-week') {
    const { planWeek } = await import('./schedule.js');
    const start = flag('--start') ?? new Date(Date.now() + 86400_000).toLocaleDateString('en-CA');
    const items = planWeek({ brand: brand!, start, perDay: Number(flag('--per-day') ?? 2) });
    for (const it of items) console.log(`${it.day} ${it.slot}  ${it.format.padEnd(9)} ${it.command}`);
    console.log(`→ runs/schedule/${start}.json`);
    return;
  }

  if (cmd === 'run-plan') {
    if (rest.includes('--live')) throw new Error('Lean live publication is disabled; use the existing durable worker after exact owner approval.');
    // make → QA → automated critique → unapproved review request.
    const file = rest.find((r) => !r.startsWith('--'));
    if (!file) throw new Error('usage: pnpm mk run-plan <runs/schedule/DATE.json> [--live] [--tz -04:00]');
    const { readFileSync, existsSync } = await import('node:fs');
    const { execFileSync } = await import('node:child_process');
    const { critique } = await import('./critique.js');
    const { publishRun } = await import('./publish.js');
    const items = JSON.parse(readFileSync(file, 'utf8')) as Array<{ day: string; slot: string; command: string; posts: string[] }>;
    const tz = flag('--tz') ?? '-04:00';
    for (const it of items) {
      const args = it.command.split(' ');
      const out = execFileSync('npx', ['tsx', path.join(path.dirname(new URL(import.meta.url).pathname), 'cli.ts'), ...args], { encoding: 'utf8' });
      const m = /^(\S+): QA (PASS|FAIL)/m.exec(out);
      if (!m) throw new Error(`could not read the result of "${it.command}":\n${out.slice(-400)}`);
      const today = new Date().toLocaleDateString('en-CA');
      const dir = path.join(path.dirname(new URL(import.meta.url).pathname), '../../../runs', today, m[1]!);
      if (m[2] !== 'PASS' || !existsSync(dir)) { console.log(`${it.day} ${it.command}: QA FAIL, skipped`); continue; }
      const c = await critique(dir);
      console.log(`${it.day} ${it.slot} ${it.command}: ${c.verdict} ${JSON.stringify(c.scores)}`);
      if (c.verdict !== 'post') continue;
      await publishRun(dir, { live: rest.includes('--live'), only: it.posts, at: `${it.day}T${it.slot}:00${tz}`, brand: flag('--brand') });
    }
    return;
  }

  if (cmd === 'accounts') {
    const { listAccounts, accountFor } = await import('./publish.js');
    const all = await listAccounts();
    for (const a of all) console.log(`${a.platform.padEnd(10)} ${a.id.padEnd(8)} ${a.username ?? a.fullname ?? ''}`);
    const brand = flag('--brand');
    if (!brand) console.log("\n  pass --brand <name> to check that brand's BLOTATO_ACCOUNT_<BRAND>_<PLATFORM> mapping");
    else {
      for (const p of ['tiktok', 'instagram', 'x', 'threads', 'youtube', 'pinterest'] as const) {
        try {
          const id = accountFor(p, brand);
          console.log(`  ${brand} ${p.padEnd(9)} → ${id} ${all.some((a) => a.id === id) ? 'ok' : 'NOT CONNECTED'}`);
        } catch (e) {
          console.log(`  ${brand} ${p.padEnd(9)} → unmapped (${(e as Error).message.split(':')[0]})`);
        }
      }
    }
    return;
  }

  if (cmd === 'publish') {
    const dir = rest.find((r) => !r.startsWith('--') && r !== flag('--only') && r !== flag('--at'));
    if (!dir) throw new Error('usage: pnpm mk publish <run-dir> [--only tiktok,x] [--live] [--at 2026-10-27T17:00:00-04:00]');
    const { publishRun } = await import('./publish.js');
    await publishRun(dir, { live: rest.includes('--live'), only: flag('--only')?.split(','), at: flag('--at'), brand: flag('--brand') });
    return;
  }

  if (cmd === 'status') {
    const dir = rest[0];
    if (!dir) throw new Error('usage: pnpm mk status <run-dir>');
    const { pollAll } = await import('./publish.js');
    await pollAll(path.join(path.resolve(dir), 'publish.json'), 0);
    return;
  }

  if (cmd === 'gate') {
    const file = rest[0];
    if (!file) throw new Error('usage: pnpm mk gate <drafts.json>');
    const { readFileSync, writeFileSync } = await import('node:fs');
    const { runCopyGate } = await import('./copyGate.js');
    const doc = JSON.parse(readFileSync(file, 'utf8')) as {
      drafts: Array<{ id: string; idea: string; platform: 'x' | 'instagram' | 'tiktok'; text: string; hashtags: string[]; claim_ids: string[]; fact_ids: string[]; media: string }>;
    };
    const ideas = loadIdeas(brand!);
    const pack = loadKnowledgePack({ kind: 'git', repo: ideas.product_repo, ref: ideas.knowledge.ref, path: ideas.knowledge.path });
    const results = doc.drafts.map((d) => {
      const idea = ideas.ideas.find((i) => i.id === d.idea)!;
      const ctx = openRun(d.idea, brand!);
      const g = runCopyGate({
        pack,
        lines: [],
        caption: { text: d.text, hashtags: d.hashtags, platform: d.platform, claimIds: d.claim_ids, factIds: d.fact_ids },
        proofText: JSON.stringify(ctx.proof),
        factSources: idea.fact_sources,
        productTerms: ideas.product_terms,
      });
      const media = idea ? d.media : null;
      console.log(`${d.id}: ${g.passed ? 'GATE PASS' : 'GATE FAIL'}${g.checks.filter((c) => c.problems.length).map((c) => `\n  ${c.passed ? 'warn' : 'FAIL'} ${c.id}: ${c.problems.join(' | ')}`).join('')}`);
      return { id: d.id, media, passed: g.passed, checks: g.checks, knowledge_commit: pack.commit, product_posts_paused: productPostsPaused(pack) };
    });
    writeFileSync(file.replace(/\.json$/, '.gate.json'), `${JSON.stringify(results, null, 2)}\n`);
    return;
  }

  if (cmd === 'jobs') {
    await jobsCommand(rest);
    return;
  }

  if (cmd === 'ledger') {
    const ledger = new Ledger(LEDGER_FILE, SPEND_CAP_USD);
    for (const e of ledger.entries()) console.log(`${e.at} ${e.run.padEnd(16)} ${e.provider}/${e.model} ${e.purpose} $${e.usd.toFixed(4)}`);
    console.log(`total $${ledger.spent().toFixed(4)} of $${ledger.capUsd.toFixed(2)}`);
    return;
  }

  console.log('usage: pnpm mk <brief|plan|make|gate|ledger|jobs>');
  process.exitCode = 1;
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
