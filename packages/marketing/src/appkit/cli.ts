/* eslint-disable no-console -- a CLI: stdout is its interface */
/** The `mk app-*` commands: learn an app, hold its kit to the evidence, make its films and posts. */
import { readFileSync } from 'node:fs';
import { humanTextProblems } from '../studio.js';
import { makeDemo } from './demo.js';
import { makeFilm } from './film.js';
import { checkKit, loadKit } from './kit.js';
import { learnApp } from './learn.js';
import { record, type Walkthrough } from './record.js';
import { makeDeck } from './slides.js';

export const APP_COMMANDS = `
 *   pnpm mk app-learn <repo> --out <dir>      read an app's repository: evidence.json + artwork.jpg
 *   pnpm mk app-check <kit.json>              hold a brand kit to what the app really says and holds
 *   pnpm mk app-record <walk.json> --out <dir>  film a real web app frame by frame
 *   pnpm mk app-demo <demo.json> --out <dir>  cut a recording into a vertical demo film
 *   pnpm mk app-film <film.json> --out <dir>  cut 3D shots and the recorded app into one film (--stills 1,5.2 to look first)
 *   pnpm mk app-slides <deck.json> --out <dir>  render a carousel or a single post`;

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
    case 'app-slides': {
      for (const f of await makeDeck(target, needOut())) console.log(f);
      return true;
    }
    default:
      throw new Error(`unknown command ${cmd}${APP_COMMANDS}`);
  }
}
