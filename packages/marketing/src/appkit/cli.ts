import { buildSocialReport, socialReportMarkdown, type SocialReportInput } from '@halyard/core';
/* eslint-disable no-console -- a CLI: stdout is its interface */
/** The `mk app-*` commands: learn an app, hold its kit to the evidence, make its films and posts. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { humanTextProblems } from '../studio.js';
import { makeDemo } from './demo.js';
import { makeFilm } from './film.js';
import { checkKit, loadKit } from './kit.js';
import { learnApp } from './learn.js';
import { filmSeekPage } from './page.js';
import { filmPhone } from './phone.js';
import { makePlay } from './play.js';
import { record, type Walkthrough } from './record.js';
import { makePost, type Place } from './post.js';
import { makeDeck } from './slides.js';
import { adjust, checkStrategy, planCalendar, planPage, readResults, type AppStrategy, type Result } from './strategy.js';

export const APP_COMMANDS = `
 *   pnpm mk app-learn <repo> --out <dir>      read an app's repository: evidence.json + artwork.jpg
 *   pnpm mk app-check <kit.json>              hold a brand kit to what the app really says and holds
 *   pnpm mk app-record <walk.json> --out <dir>  film a real web app frame by frame
 *   pnpm mk app-demo <demo.json> --out <dir>  cut a recording into a vertical demo film
 *   pnpm mk app-play <play.json> --out <dir> [--stills [frame,frame]]  a film the viewer plays along with; stills to check it first
 *   pnpm mk app-film <film.json> --out <dir>  cut 3D shots and the recorded app into one film (--stills 1,5.2 to look first)
 *   pnpm mk app-page <page.html> --out <dir> [--sound mix.wav] [--stills 0,2.5]  film a page that draws itself for any second
 *   pnpm mk app-phone <shot.json> --out <dir> [--stills 0,2.5] [--samples 4] [--sound mix.wav]  the app's real screens on a 3D phone, lit like a photo
 *   pnpm mk app-post <post.json> --out <dir> [--for tiktok,x]  a carousel, a picture or only words, drawn in each place's own shape and checked
 *   pnpm mk app-slides <deck.json> --out <dir>  the older carousel layouts: climb, shelf, paper, poster
 *   pnpm mk app-results <evidence.json> --out <dir>  reconcile a source-pinned, read-only observation report
 *   pnpm mk app-strategy <strategy.json> --out <dir> [--weeks 4] [--results results.json]  check a marketing plan, lay out its calendar, and move it by what the numbers say`;

/** Runs the command if it is one of ours. Returns false when it is not. */
export async function appCommand(cmd: string | undefined, rest: string[]): Promise<boolean> {
  if (!cmd?.startsWith('app-')) return false;
  const out = rest[rest.indexOf('--out') + 1];
  const target = rest[0];
  const needOut = () => {
    if (!rest.includes('--out') || !out) throw new Error(`${cmd} needs --out <dir>`);
    return out;
  };
  if (!target || target.startsWith('--')) throw new Error(`usage:${APP_COMMANDS.replace(/\n \*/g, '\n')}`);
  switch (cmd) {
    case 'app-learn': {
      const e = await learnApp(target, needOut());
      console.log(`${e.screens.length} screens, ${e.images.length} pictures, ${e.fonts.length} fonts, ${e.colours.length} colours at ${e.commit.slice(0, 8)}`);
      for (const r of e.reading.slice(0, 12)) console.log(`read  ${r.file}  (${r.why})`);
      return true;
    }
    case 'app-check': {
      const problems = checkKit(loadKit(target), humanTextProblems);
      if (problems.length) throw new Error(problems.join('\n'));
      console.log('kit is backed by the app');
      return true;
    }
    case 'app-record': {
      const r = await record(JSON.parse(readFileSync(target, 'utf8')) as Walkthrough, needOut());
      console.log(`${r.frames} frames, ${(r.frames / r.fps).toFixed(1)} s`);
      return true;
    }
    case 'app-film':
    case 'app-demo': {
      const stills = rest.includes('--stills') ? rest[rest.indexOf('--stills') + 1]!.split(',').map(Number) : [];
      const r = cmd === 'app-film' ? await makeFilm(target, needOut(), stills) : await makeDemo(target, needOut());
      for (const c of r.checks) console.log(`${c.passed ? 'pass' : 'FAIL'}  ${c.id}  ${c.detail}`);
      if (r.checks.some((c) => !c.passed)) process.exitCode = 1;
      console.log(r.file);
      return true;
    }
    case 'app-play': {
      const i = rest.indexOf('--stills');
      const r = await makePlay(target, needOut(), i < 0 ? undefined : (rest[i + 1] ?? '').split(',').filter(Boolean).map(Number));
      for (const c of r.checks) console.log(`${c.passed ? 'pass' : 'FAIL'}  ${c.id}  ${c.detail}`);
      if (r.checks.some((c) => !c.passed)) process.exitCode = 1;
      console.log(r.file);
      return true;
    }
    case 'app-page': {
      const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
      const r = await filmSeekPage(target, needOut(), { sound: flag('--sound'), stills: flag('--stills')?.split(',').map(Number) });
      console.log(r.file);
      return true;
    }
    case 'app-phone': {
      const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
      const r = await filmPhone(target, needOut(), { sound: flag('--sound'), stills: flag('--stills')?.split(',').map(Number), samples: flag('--samples') ? Number(flag('--samples')) : undefined });
      console.log(r.file);
      return true;
    }
    case 'app-post': {
      const places = rest.includes('--for') ? (rest[rest.indexOf('--for') + 1]!.split(',') as Place[]) : undefined;
      const { files, findings } = await makePost(target, needOut(), places);
      for (const f of files) console.log(f);
      for (const f of findings.filter((x) => x.level !== 'pass' || rest.includes('--all'))) console.log(f.level.padEnd(5), f.what.padEnd(30), f.says);
      const bad = findings.filter((f) => f.level === 'FAIL').length;
      console.log(`${findings.filter((f) => f.level === 'pass').length} checks passed, ${bad} to fix, ${findings.filter((f) => f.level === 'WARN').length} to fix or explain. Nobody has looked at it yet.`);
      if (bad) process.exitCode = 1;
      return true;
    }
    case 'app-slides': {
      for (const f of await makeDeck(target, needOut())) console.log(f);
      return true;
    }
    case 'app-results': {
      const report = buildSocialReport(JSON.parse(readFileSync(target, 'utf8')) as SocialReportInput);
      const dir = needOut();
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, 'exchange.json'), JSON.stringify(report, null, 2) + '\n');
      writeFileSync(path.join(dir, 'report.md'), socialReportMarkdown(report));
      console.log(`${report.brand}: ${report.publications.length} reconciled identities; ${report.integrationGaps.length} explicit gaps`);
      return true;
    }
    case 'app-strategy': {
      const dir = needOut();
      const flag = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
      let plan = JSON.parse(readFileSync(target, 'utf8')) as AppStrategy;
      const kit = loadKit(path.resolve(path.dirname(target), plan.kit));
      const problems = checkStrategy(plan, kit, humanTextProblems);
      if (problems.length) throw new Error(problems.join('\n'));
      const results = flag('--results');
      if (results) {
        const verdicts = readResults(plan, JSON.parse(readFileSync(results, 'utf8')) as Result[]);
        for (const v of verdicts) console.log(`${v.say.padEnd(9)}  ${v.pillar}  ${v.why}`);
        plan = adjust(plan, verdicts);
      }
      const weeks = Number(flag('--weeks') ?? 4);
      if (!Number.isInteger(weeks) || weeks < 1) throw new Error('--weeks needs a whole number');
      const slots = planCalendar(plan, weeks);
      mkdirSync(dir, { recursive: true });
      writeFileSync(path.join(dir, 'calendar.json'), JSON.stringify(slots, null, 1));
      writeFileSync(path.join(dir, 'plan.md'), planPage(plan, kit, slots));
      const toMake = slots.filter((x) => !x.piece);
      console.log(`${slots.length} posts over ${weeks} weeks, ${slots.length - toMake.length} finished, ${toMake.length} still to make`);
      return true;
    }
    default:
      throw new Error(`unknown command ${cmd}${APP_COMMANDS}`);
  }
}
