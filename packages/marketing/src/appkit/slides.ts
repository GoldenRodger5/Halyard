/** Renders a deck (or a single post) for any app from its kit. */
import { copyFileSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { AppSlide } from '../../video/app/AppSlides.js';
import { humanTextProblems, openStudio, renderStills } from '../studio.js';
import { APP_KIT } from '../brandKit.js';
import { cutLogo, cutOut } from './art.js';
import { inRepo, loadKit, says } from './kit.js';

export interface DeckScript {
  id: string;
  kit: string;
  /** Pictures are named by their id in the kit. */
  slides: AppSlide[];
  /** Where each fact in the deck was read. */
  sources: string[];
  caption: string;
}

/** Every word on a slide, for the copy checks. */
export function slideText(s: AppSlide): string[] {
  const own = [s.title, s.note];
  if (s.layout === 'climb') own.push(s.unit, ...s.rungs);
  if (s.layout === 'paper') own.push(s.heading, ...s.lines.flatMap((l) => [l.text, l.fix, l.add]));
  return own.filter((x): x is string => Boolean(x));
}

export async function makeDeck(scriptFile: string, outDir: string): Promise<string[]> {
  const deck = JSON.parse(readFileSync(scriptFile, 'utf8')) as DeckScript;
  const kit = loadKit(path.resolve(path.dirname(scriptFile), deck.kit));
  const text = [...deck.slides.flatMap(slideText), deck.caption];
  const said = text.join('\n').toLowerCase();
  const problems = [...humanTextProblems(text), ...kit.voice.neverSays.filter((w) => says(said, w)).map((w) => `says "${w}", which ${kit.name} never says`)];
  if (/\d/.test(said) && !deck.sources.length) problems.push('states a number and names no source');
  if (problems.length) throw new Error(problems.join('\n'));

  const s = openStudio('deck', deck.id, undefined, undefined, { brand: APP_KIT });
  const put = (file: string, to: string) => {
    const name = `app/${to}${path.extname(file)}`;
    mkdirSync(path.join(s.pub, 'app'), { recursive: true });
    copyFileSync(inRepo(kit, file), path.join(s.pub, name));
    return name;
  };
  // Logos and scenes come on a flat ground; both have to sit on a new one.
  const cut = async (id: string, file: string, how: (from: string, to: string) => Promise<string>) => {
    mkdirSync(path.join(s.pub, 'app'), { recursive: true });
    return `app/${await how(inRepo(kit, file), path.join(s.pub, 'app', `${id}-cut.png`))}`;
  };
  const logo = (from: string, to: string) => cutLogo(from, to, kit.logo.lockup);
  const logos = { 'logo.onDark': await cut('logo.onDark', kit.logo.onDark, logo), 'logo.onLight': await cut('logo.onLight', kit.logo.onLight, logo) };
  const scenes = new Map<string, string>();
  for (const x of deck.slides) {
    if (x.layout === 'shelf' && !scenes.has(x.image) && kit.images[x.image]) scenes.set(x.image, await cut(x.image, kit.images[x.image]!.file, (from, to) => cutOut(from, to, false)));
  }
  const image = (id: string) => {
    if (id === 'logo.onDark' || id === 'logo.onLight') return logos[id];
    const found = kit.images[id];
    if (!found) throw new Error(`the ${kit.name} kit has no picture called "${id}"`);
    return put(found.file, id);
  };
  const slides = deck.slides.map((x): AppSlide => {
    switch (x.layout) {
      case 'climb': return { ...x, image: image(x.image), traveller: image(x.traveller) };
      case 'shelf': return { ...x, image: scenes.get(x.image) ?? image(x.image), out: x.out && image(x.out), things: x.things.map((t) => ({ ...t, image: image(t.image) })) };
      case 'paper': return { ...x, photo: x.photo && image(x.photo) };
      case 'poster': return { ...x, image: image(x.image), logo: x.logo && image(x.logo) };
      case 'close': return { ...x, image: x.image && image(x.image), logo: image(x.logo) };
    }
  });
  const { look } = kit;
  const props = {
    look: { ink: look.ink, paper: look.paper, hot: look.hot, mark: look.mark, display: { ...look.display, file: put(look.display.file, 'display') }, text: { ...look.text, file: put(look.text.file, 'text') }, accent: { ...look.accent, file: put(look.accent.file, 'accent') } },
    slides,
  };
  return renderStills(s, 'AppSlides', props, slides.map((_, i) => i), deck.id, { outDir });
}
