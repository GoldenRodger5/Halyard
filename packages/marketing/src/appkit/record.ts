/* eslint-disable no-console -- a CLI step: stdout is its interface */
/**
 * Record a real app, frame by frame, from a written walkthrough.
 *
 * A screen recorder captures whatever the machine managed that second, so the
 * result stutters and never repeats. Here the page's clock is ours: every
 * frame advances timers, `requestAnimationFrame` and CSS animations by exactly
 * 1/fps, then takes a picture. The film is smooth on any machine, and the same
 * walkthrough gives the same film.
 *
 * Nothing on screen is drawn by us. The walkthrough only taps and types, and
 * the event log says where on the screen each thing happened, so the edit can
 * move its camera to real elements and put sounds on real key presses.
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { chromium, type Page } from 'playwright';

/** A browser already on this machine. */
const CHROME = process.env.HALYARD_CHROME || process.env.CHROME;

export type Step =
  | { do: 'goto'; url: string }
  /** Let time pass without filming, for example while a page loads. */
  | { do: 'settle'; seconds: number }
  | { do: 'hold'; seconds: number }
  | { do: 'tap'; target: string; film?: boolean; hold?: number }
  | { do: 'type'; target: string; text: string; perKey?: number }
  /** Backspace over what is there, for a word the app turned down. */
  | { do: 'erase'; target: string; letters: number; perKey?: number }
  | { do: 'scroll'; by: number; seconds: number }
  /** Hand a file to an upload field, as the camera or the photo library would. */
  | { do: 'file'; target: string; file: string }
  /** Bring an element to a height on screen (0 top, 1 bottom). No seconds means it is not filmed. */
  | { do: 'show'; target: string; at?: number; seconds?: number }
  /** Let unfilmed time pass until something is on screen. */
  | { do: 'wait'; target: string; seconds?: number }
  /** Name this moment, and note where an element is, for the edit. */
  | { do: 'mark'; name: string; focus?: string };

export interface Walkthrough {
  viewport: { width: number; height: number; scale: number };
  dark?: boolean;
  fps?: number;
  /** The date the app believes it is. */
  at: string;
  steps: Step[];
}

export interface Rect { x: number; y: number; width: number; height: number }
export interface RecordedEvent {
  frame: number;
  kind: 'tap' | 'key' | 'mark' | 'error';
  name?: string;
  rect?: Rect;
}
export interface Recording {
  fps: number;
  frames: number;
  viewport: Walkthrough['viewport'];
  events: RecordedEvent[];
}

/** Scrolls whatever scrolls: the page, or the tallest scrolling box on it, which is where React Native Web puts the screen. */
const SCROLL = `(d) => {
  // An open sheet is what a finger would move, not the page under it.
  const sheet = [...document.querySelectorAll('[role=dialog]')].at(-1);
  const root = sheet ? null : document.scrollingElement;
  const boxes = [sheet, ...(sheet ?? document).querySelectorAll('*')].filter(Boolean).filter((e) => e.scrollHeight > e.clientHeight + 4 && /auto|scroll/.test(getComputedStyle(e).overflowY) && e.clientHeight > 200);
  const box = root && root.scrollHeight > root.clientHeight + 4 ? root : boxes.sort((a, b) => b.clientHeight - a.clientHeight)[0];
  box?.scrollBy({ top: d, behavior: 'instant' });
}`;

const STEP_ANIMATIONS = `(ms) => {
  for (const a of document.getAnimations({ subtree: true })) {
    if (a.playState === 'finished' || a.playState === 'idle') continue;
    if (a.playState !== 'paused' || a.__ours === undefined) { a.pause(); a.__ours = Number(a.currentTime ?? 0); }
    a.__ours += ms;
    const end = Number(a.effect?.getComputedTiming().endTime ?? Infinity);
    if (a.__ours >= end) a.finish(); else a.currentTime = a.__ours;
  }
}`;

export async function record(walk: Walkthrough, outDir: string): Promise<Recording> {
  const browser = await chromium.launch(CHROME ? { executablePath: CHROME } : {});
  const context = await browser.newContext({
    viewport: { width: walk.viewport.width, height: walk.viewport.height },
    deviceScaleFactor: walk.viewport.scale,
    isMobile: true,
    hasTouch: true,
    colorScheme: walk.dark ? 'dark' : 'light',
  });
  const recording = await filmPage(await context.newPage(), walk, outDir);
  await browser.close();
  return recording;
}

/**
 * The same, on a page somebody else opened. An app that needs an account or a
 * paid answer usually has a test harness that supplies recorded ones: open the
 * page with that, then film it with this.
 */
export async function filmPage(page: Page, walk: Walkthrough, outDir: string): Promise<Recording> {
  const fps = walk.fps ?? 30;
  const ms = 1000 / fps;
  mkdirSync(outDir, { recursive: true });
  const events: RecordedEvent[] = [];
  let frame = 0;
  page.on('pageerror', (e) => events.push({ frame, kind: 'error', name: e.message.slice(0, 200) }));
  await page.clock.install({ time: new Date(walk.at) });
  // Stopped, or a clock inside the app would also count the time each picture takes.
  await page.clock.pauseAt(new Date(Date.parse(walk.at) + 1000));

  const advance = async () => {
    await page.clock.runFor(ms);
    await page.evaluate(`(${STEP_ANIMATIONS})(${ms})`);
  };
  const film = async (seconds: number) => {
    for (let i = 0; i < Math.max(1, Math.round(seconds * fps)); i++) {
      await advance();
      await page.screenshot({ path: path.join(outDir, `${String(frame).padStart(5, '0')}.jpg`), type: 'jpeg', quality: 92, animations: 'allow', caret: 'initial' });
      frame++;
    }
  };
  const settle = async (seconds: number, until?: () => Promise<boolean>) => {
    for (let i = 0; i < seconds * 10; i++) {
      if (await until?.()) return true;
      await page.clock.runFor(100);
      await page.evaluate(`(${STEP_ANIMATIONS})(100)`);
      await page.waitForTimeout(40);
    }
    return !until;
  };
  const glide = async (by: number, seconds: number) => {
    const n = Math.round(seconds * fps);
    let done = 0;
    for (let i = 1; i <= n; i++) {
      const u = i / n;
      const to = by * u * u * (3 - 2 * u);
      await page.evaluate(`(${SCROLL})(${to - done})`);
      done = to;
      await film(ms / 1000);
    }
  };
  const find = (p: Page, target: string) => p.locator(target).filter({ visible: true }).first();

  for (const step of walk.steps) {
    if (step.do === 'goto') await page.goto(step.url, { waitUntil: 'load' });
    else if (step.do === 'settle') await settle(step.seconds);
    else if (step.do === 'file') await page.locator(step.target).first().setInputFiles(step.file);
    else if (step.do === 'wait') {
      if (!(await settle(step.seconds ?? 60, () => find(page, step.target).isVisible()))) throw new Error(`never appeared: ${step.target}`);
    } else if (step.do === 'show') {
      const r = await find(page, step.target).boundingBox();
      if (!r) throw new Error(`nothing to show: ${step.target}`);
      const by = r.y - (step.at ?? 0.3) * walk.viewport.height;
      if (step.seconds) await glide(by, step.seconds);
      else {
        await page.evaluate(`(${SCROLL})(${by})`);
        await settle(0.5);
      }
    } else if (step.do === 'hold') await film(step.seconds);
    else if (step.do === 'tap') {
      const el = find(page, step.target);
      const rect = (await el.boundingBox()) ?? undefined;
      if (step.film !== false) events.push({ frame, kind: 'tap', rect });
      await el.dispatchEvent('click');
      if (step.film !== false) await film(step.hold ?? 0.1);
    } else if (step.do === 'type') {
      const el = find(page, step.target);
      await el.focus();
      for (const c of step.text) {
        events.push({ frame, kind: 'key', name: c, rect: (await el.boundingBox()) ?? undefined });
        await page.keyboard.type(c);
        await film(step.perKey ?? 0.1);
      }
    } else if (step.do === 'erase') {
      const el = find(page, step.target);
      await el.focus();
      for (let i = 0; i < step.letters; i++) {
        events.push({ frame, kind: 'key', name: 'Backspace' });
        await page.keyboard.press('Backspace');
        await film(step.perKey ?? 0.05);
      }
    } else if (step.do === 'scroll') await glide(step.by, step.seconds);
    else if (step.do === 'mark') {
      const rect = step.focus ? ((await find(page, step.focus).boundingBox()) ?? undefined) : undefined;
      events.push({ frame, kind: 'mark', name: step.name, rect });
    }
  }
  const recording: Recording = { fps, frames: frame, viewport: walk.viewport, events };
  writeFileSync(path.join(outDir, 'recording.json'), JSON.stringify(recording, null, 1));
  console.log(`recorded ${frame} frames (${(frame / fps).toFixed(1)} s), ${events.filter((e) => e.kind === 'error').length} page errors`);
  return recording;
}
