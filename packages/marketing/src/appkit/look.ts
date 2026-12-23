/**
 * Does a post look like its own app, and like nobody else's?
 *
 * Two pictures are compared by their colours and by where light and dark sit.
 * That is crude, and it is enough to catch the two things that make a feed look
 * like it came out of one machine: an app wearing another app's colours, and the
 * same layout again with new words.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { inRepo, loadKit, type AppKit } from './kit.js';

export interface Look { id: string; app: string | null; /** Share of the whole post in each part of the colour space. */ colours: number[]; /** The same for the first slide, which is what a profile grid shows. */ cover: number[]; /** 12 by 12 lightness of the first slide, 0 to 1. */ layout: number[] }

const L = 6, AB = 8, SIZE = L * AB * AB;

/** Oklab, where equal steps look equal. */
function lab(r: number, g: number, b: number): [number, number, number] {
  const [R, G, B] = [r, g, b].map((c) => { const v = c / 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }) as [number, number, number];
  const l = Math.cbrt(0.4122 * R + 0.5363 * G + 0.0815 * B), m = Math.cbrt(0.2119 * R + 0.6807 * G + 0.1074 * B), s = Math.cbrt(0.0883 * R + 0.2817 * G + 0.63 * B);
  return [0.2105 * l + 0.7936 * m - 0.0041 * s, 1.978 * l - 2.4286 * m + 0.4506 * s, 0.0259 * l + 0.7828 * m - 0.8087 * s];
}

export async function measure(files: string[]): Promise<Pick<Look, 'colours' | 'cover' | 'layout'>> {
  const colours = new Array<number>(SIZE).fill(0);
  let cover: number[] = [], layout: number[] = [];
  for (const [n, f] of files.entries()) {
    const mine = new Array<number>(SIZE).fill(0);
    const px = await sharp(f).flatten({ background: '#808080' }).resize(48, 48, { fit: 'fill' }).removeAlpha().raw().toBuffer();
    const light = new Array<number>(144).fill(0);
    for (let i = 0; i < 48 * 48; i++) {
      const [l, a, b] = lab(px[i * 3]!, px[i * 3 + 1]!, px[i * 3 + 2]!);
      light[Math.floor(Math.floor(i / 48) / 4) * 12 + Math.floor((i % 48) / 4)]! += l / 16;
      // Shared between neighbouring boxes, so a colour near an edge does not jump
      const at = [l * (L - 1), ((a + 0.2) / 0.4) * (AB - 1), ((b + 0.2) / 0.4) * (AB - 1)].map((v, k) => Math.min(Math.max(v, 0), (k ? AB : L) - 1.001));
      for (let c = 0; c < 8; c++) {
        const bit = [c & 1, (c >> 1) & 1, c >> 2], low = at.map(Math.floor);
        const w = at.reduce((n, v, k) => n * (bit[k] ? v - low[k]! : 1 - v + low[k]!), 1);
        mine[(low[0]! + bit[0]!) * AB * AB + (low[1]! + bit[1]!) * AB + low[2]! + bit[2]!]! += w / (48 * 48);
      }
    }
    mine.forEach((v, i) => { colours[i]! += v / files.length; });
    if (n === 0) { cover = mine; layout = light; }
  }
  return { colours, cover, layout };
}

/** 0 for nothing in common, 1 for the same colours in the same amounts. */
export const sameColours = (a: number[], b: number[]) => a.reduce((n, v, i) => n + Math.min(v, b[i]!), 0);

/** How alike two layouts are, whatever their colours. 1 is identical, 0 unrelated. */
export function sameLayout(a: number[], b: number[]): number {
  const mean = (v: number[]) => v.reduce((x, y) => x + y, 0) / v.length, [ma, mb] = [mean(a), mean(b)];
  let ab = 0, aa = 0, bb = 0;
  a.forEach((v, i) => { const x = v - ma, y = b[i]! - mb; ab += x * y; aa += x * x; bb += y * y; });
  return aa < 1e-6 || bb < 1e-6 ? 0 : ab / Math.sqrt(aa * bb);
}

/** The brand kits kept beside this one: app-kits/ONE/kit.json, app-kits/TWO/kit.json. */
function siblings(kitFile: string): AppKit[] {
  const all = path.dirname(path.dirname(path.resolve(kitFile)));
  return readdirSync(all, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(path.join(all, d.name, 'kit.json'))).map((d) => loadKit(path.join(all, d.name, 'kit.json')));
}

/** Which app's own screens a post comes closest to, best first. Apps with no screens in their kit are left out. */
export async function closestApps(kitFile: string, colours: number[]): Promise<Array<{ app: string; alike: number }>> {
  const out: Array<{ app: string; alike: number }> = [];
  for (const kit of siblings(kitFile)) {
    const screens = (kit.post?.screens ?? []).map((f) => inRepo(kit, f)).filter(existsSync);
    if (screens.length) out.push({ app: kit.id, alike: sameColours(colours, (await measure(screens)).colours) });
  }
  return out.sort((a, b) => b.alike - a.alike);
}

/** Posts already made in the same folder: DIR/POST/look.json. */
export function madeBefore(outDir: string): Look[] {
  const all = path.dirname(path.resolve(outDir));
  return readdirSync(all, { withFileTypes: true }).filter((d) => d.isDirectory() && d.name !== path.basename(path.resolve(outDir)) && existsSync(path.join(all, d.name, 'look.json'))).map((d) => JSON.parse(readFileSync(path.join(all, d.name, 'look.json'), 'utf8')) as Partial<Look>).filter((l): l is Look => Boolean(l.cover && l.layout));
}
