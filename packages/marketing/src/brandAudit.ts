/**
 * The leakage audit on FINISHED files: does a brand's output carry another brand's identity?
 *
 * Three things are read, because a leak can ride on any of them and a clean source says nothing about the
 * file that was actually written:
 *   1. every text file (record, copy, post text, receipt) for another brand's name, URL, hashtag, palette
 *      token, character, call to action, voice variable and logo file name;
 *   2. every slide PNG, OCR'd, for the words a viewer can read (name, URL, character, call to action);
 *   3. every slide's PIXELS for another brand's palette colours, so a RecipeFix-coloured slide is caught
 *      even when it prints no RecipeFix word.
 * Tokens that sit within a few levels of the brand's OWN palette cannot be told apart in pixels (KinoLog's
 * ink F2ECE2 against RecipeFix's cream F5EDE4) and are skipped there; the text scan still covers them.
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { BRAND_IDS, brandKit, brandLeaks, requireBrand, type BrandId } from './brandKit.js';
import type { GateCheck } from './copyGate.js';
import { ocrWords } from './qa/image.js';

const TEXT_FILES = ['record.json', 'copy.json', 'post.txt', 'render-receipt.json'];
const PIXEL_TOLERANCE = 6;
/** More than this share of a slide in another brand's exact colour is a leak (a few anti-aliased pixels are not). */
const PIXEL_SHARE_LIMIT = 0.0005;
/** Own-palette closeness below which a foreign colour cannot be told apart in pixels. */
const INDISTINGUISHABLE = 12;

const rgb = (hex: string): [number, number, number] => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number];
const near = (a: [number, number, number], b: [number, number, number], t: number): boolean => Math.abs(a[0] - b[0]) <= t && Math.abs(a[1] - b[1]) <= t && Math.abs(a[2] - b[2]) <= t;

/** Foreign palette tokens whose colour is distinguishable from every colour of this brand's own palette. */
export function foreignPixelTokens(brand: BrandId): Array<{ owner: BrandId; token: string; hex: string }> {
  const own = Object.values(brandKit(brand).palette).map(rgb);
  const out: Array<{ owner: BrandId; token: string; hex: string }> = [];
  for (const other of BRAND_IDS) {
    if (other === brand) continue;
    for (const [token, hex] of Object.entries(brandKit(other).palette)) {
      if (!own.some((c) => near(c, rgb(hex), INDISTINGUISHABLE))) out.push({ owner: other, token, hex });
    }
  }
  return out;
}

/** Share of pixels within tolerance of each foreign token, for one image. */
export async function foreignPixelShares(png: Buffer, brand: BrandId): Promise<Array<{ owner: BrandId; token: string; hex: string; share: number }>> {
  const { data, info } = await sharp(png).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const tokens = foreignPixelTokens(brand).map((t) => ({ ...t, c: rgb(t.hex), n: 0 }));
  const total = info.width * info.height;
  for (let i = 0; i < data.length; i += 3) {
    const px: [number, number, number] = [data[i]!, data[i + 1]!, data[i + 2]!];
    for (const t of tokens) if (near(px, t.c, PIXEL_TOLERANCE)) t.n++;
  }
  return tokens.map((t) => ({ owner: t.owner, token: t.token, hex: t.hex, share: t.n / total }));
}

export interface BrandAudit {
  brand: BrandId;
  passed: boolean;
  checks: GateCheck[];
  slides: number;
  ocrText: string;
}

const ok = (id: string, detail: string): GateCheck => ({ id, passed: true, detail, problems: [] });
const fail = (id: string, problems: string[]): GateCheck => ({ id, passed: false, detail: problems.join(' | '), problems });

/** Audits a finished asset folder as `brand`. Reads files only: no render, no network, no model. */
export async function auditBrandOutput(dir: string, brandId: BrandId): Promise<BrandAudit> {
  const brand = requireBrand(brandId, 'auditBrandOutput');
  const checks: GateCheck[] = [];
  const names = readdirSync(dir);

  for (const f of TEXT_FILES.filter((n) => names.includes(n))) {
    const leaks = brandLeaks(readFileSync(path.join(dir, f), 'utf8'), brand);
    checks.push(leaks.length ? fail(`text:${f}`, leaks) : ok(`text:${f}`, 'no other brand identity'));
  }
  if (names.includes('record.json')) {
    const rec = JSON.parse(readFileSync(path.join(dir, 'record.json'), 'utf8')) as { brand?: unknown };
    checks.push(rec.brand === brand ? ok('record.brand', `record.brand is ${brand}`) : fail('record.brand', [`record.brand is ${String(rec.brand)}, expected ${brand}`]));
  }

  const slides = names.filter((n) => /\.png$/i.test(n)).sort();
  let ocrText = '';
  for (const s of slides) {
    const png = readFileSync(path.join(dir, s));
    const words = ocrWords(png).map((w) => w.text).join(' ');
    ocrText += `${words}\n`;
    const leaks = brandLeaks(words, brand);
    checks.push(leaks.length ? fail(`ocr:${s}`, leaks) : ok(`ocr:${s}`, 'no other brand word readable on the slide'));
    const shares = (await foreignPixelShares(png, brand)).filter((t) => t.share > PIXEL_SHARE_LIMIT);
    checks.push(shares.length ? fail(`pixels:${s}`, shares.map((t) => `${t.owner}:palette:${t.token} ${t.hex} ${(t.share * 100).toFixed(2)}%`)) : ok(`pixels:${s}`, 'no other brand palette colour'));
  }
  const jpegDir = path.join(dir, 'instagram');
  if (existsSync(jpegDir)) {
    for (const j of readdirSync(jpegDir).filter((n) => /\.jpe?g$/i.test(n)).sort()) {
      const shares = (await foreignPixelShares(readFileSync(path.join(jpegDir, j)), brand)).filter((t) => t.share > PIXEL_SHARE_LIMIT);
      checks.push(shares.length ? fail(`pixels:instagram/${j}`, shares.map((t) => `${t.owner}:palette:${t.token} ${t.hex}`)) : ok(`pixels:instagram/${j}`, 'no other brand palette colour'));
    }
  }
  return { brand, passed: checks.length > 0 && checks.every((c) => c.passed), checks, slides: slides.length, ocrText };
}
