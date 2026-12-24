/**
 * A brand-neutral still deck: an Instagram carousel (1080x1350) drawn entirely from a BRAND KIT.
 *
 * Nothing here names a product. The palette, wordmark and (absent) logo come from `brandKit.ts` by the
 * product id the caller passes; the copy comes from a spec file the brand owns; and every claim in it is
 * listed with the KinoLog (or other brand) source it rests on. The same function makes a RecipeFix deck
 * from the RecipeFix kit; what changes is the id, not the code.
 *
 * Two outputs per slide: a PNG master (what QA reads back and `critique check` inspects) and the JPEG
 * Instagram takes. Before it writes anything it refuses any text that carries ANOTHER brand's identity.
 */
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { box, renderElement, text, type SatoriElement } from '@halyard/render';
import { assertNoBrandLeak, BrandError, brandKit, requireBrand, themeColor, type BrandId, type BrandKit } from '../brandKit.js';
import { qaStill } from '../qa/image.js';
import { REPO_ROOT } from '../runContext.js';
import { check, writeJson } from '../studio.js';
import { H, W } from './carousel.js';

export interface DeckSlideSpec {
  role: 'cover' | 'prompt' | 'close';
  kicker: string;
  headline: string;
  body: string;
}

export interface DeckClaim {
  text: string;
  slide: number;
  status: string;
  claimId: string;
  source: string;
  evidence: string;
}

export interface DeckSpec {
  id: string;
  brand: BrandId;
  format: string;
  summary: string;
  slides: DeckSlideSpec[];
  caption: string;
  hashtags: string[];
  altText: string;
  claims: DeckClaim[];
  editorial: string;
  sources: string[];
}

const RAIL = 96;
const PAD = 36;
const COL_X = RAIL + PAD;
const SAFE = { x0: COL_X - 12, y0: 60, x1: W - COL_X + 12, y1: H - 40 };
export const DECK_SAFE_BOX = SAFE;
const SIZE = { kicker: 38, cover: 116, headline: 100, body: 48, footer: 36 } as const;

const sha = (b: Buffer | string): string => createHash('sha256').update(b).digest('hex');

/** A film-strip rail: a panel column with rounded sprocket holes in the ground colour. Original drawing, no asset. */
function rail(side: 'left' | 'right', kit: BrandKit): SatoriElement {
  const holes: SatoriElement[] = [];
  for (let i = 0; i < 17; i++) holes.push(box({ width: 34, height: 50, borderRadius: 9, backgroundColor: themeColor(kit, 'ground'), marginTop: i === 0 ? 22 : 28 }));
  return box({ position: 'absolute', top: 0, [side]: 0, width: RAIL, height: H, flexDirection: 'column', alignItems: 'center', backgroundColor: themeColor(kit, 'panel') }, ...holes);
}

function footer(kit: BrandKit, index: number, total: number): SatoriElement {
  const color = themeColor(kit, 'secondary');
  return box(
    { position: 'absolute', left: COL_X, right: COL_X, bottom: 52, justifyContent: 'space-between', alignItems: 'center' },
    text(kit.wordmark, { fontFamily: 'Inter', fontWeight: 600, fontSize: SIZE.footer, color }),
    text(`${index}/${total}`, { fontFamily: 'Inter', fontWeight: 600, fontSize: SIZE.footer, color }),
  );
}

export function deckSlideElement(kit: BrandKit, spec: DeckSpec, i: number): { element: SatoriElement; intended: string[] } {
  const s = spec.slides[i]!;
  const total = spec.slides.length;
  const ink = themeColor(kit, 'ink'), accent = themeColor(kit, 'accent'), ground = themeColor(kit, 'ground'), panel = themeColor(kit, 'panel');
  const kicker = text(s.kicker.toUpperCase(), { fontFamily: 'Inter', fontWeight: 600, fontSize: SIZE.kicker, letterSpacing: 3, color: accent });
  const bar = box({ width: 132, height: 8, backgroundColor: accent, marginTop: 34, marginBottom: 6 });
  const body = text(s.body, { fontFamily: 'Inter', fontSize: SIZE.body, lineHeight: 1.32, color: ink, marginTop: 30 });
  const headSize = s.role === 'cover' ? SIZE.cover : SIZE.headline;
  const headline = text(s.headline, { fontFamily: 'Instrument Serif', fontSize: headSize, lineHeight: 1.03, color: ink, marginTop: 26 });

  // One film frame between the rails: the card is the picture area, the amber brackets are a viewfinder.
  // The card is also what makes the lower half of every slide real content rather than background.
  const bracket = (corner: 'tl' | 'tr' | 'bl' | 'br'): SatoriElement[] => {
    const v = corner[0] === 't' ? { top: 24 } : { bottom: 24 };
    const hz = corner[1] === 'l' ? { left: 24 } : { right: 24 };
    const stroke = (w: number, h: number): SatoriElement => box({ position: 'absolute', width: w, height: h, backgroundColor: accent, ...v, ...hz });
    return [stroke(56, 6), stroke(6, 56)];
  };
  const card = box(
    { position: 'absolute', left: COL_X, right: COL_X, top: 250, bottom: 160, backgroundColor: panel, borderRadius: 28 },
    ...bracket('tl'), ...bracket('tr'), ...bracket('bl'), ...bracket('br'),
    box({ flexDirection: 'column', justifyContent: 'center', width: '100%', height: '100%', padding: 72 }, kicker, headline, bar, body),
  );

  return {
    intended: [s.kicker.toUpperCase(), s.headline, s.body, kit.wordmark, `${i + 1}/${total}`],
    element: box(
      { width: W, height: H, position: 'relative', backgroundColor: ground, color: ink },
      rail('left', kit),
      rail('right', kit),
      card,
      footer(kit, i + 1, total),
    ),
  };
}

/** Everything the deck prints or publishes, as one string, for the leakage guard. */
export function deckText(spec: DeckSpec): string {
  return [spec.id, spec.summary, spec.caption, spec.hashtags.join(' '), spec.altText, spec.editorial, ...spec.slides.flatMap((s) => [s.kicker, s.headline, s.body]), ...spec.claims.flatMap((c) => [c.text, c.evidence])].join('\n');
}

const DASH = /[\u2013\u2014]/;

export function validateDeckSpec(spec: DeckSpec, brand: BrandId): string[] {
  const problems: string[] = [];
  if (spec.brand !== brand) problems.push(`spec is for ${spec.brand}, not ${brand}`);
  if (spec.slides.length < 5 || spec.slides.length > 7) problems.push(`a carousel is 5 to 7 slides, this has ${spec.slides.length}`);
  if (DASH.test(deckText(spec))) problems.push('copy contains an em or en dash');
  if (spec.caption.length > 2200) problems.push('caption over 2200 characters');
  if (spec.hashtags.length < 1 || spec.hashtags.length > 5) problems.push('1 to 5 hashtags');
  const kit = brandKit(brand, 'validateDeckSpec');
  if (!spec.hashtags.some((t) => t.toLowerCase() === `#${kit.hashtag}`)) problems.push(`hashtags must include the brand's own #${kit.hashtag}`);
  for (const c of spec.claims) if (!c.source || !c.evidence) problems.push(`claim "${c.text}" cites no source`);
  if (!spec.sources.length) problems.push('no sources listed');
  return problems;
}

export interface DeckResult {
  outDir: string;
  record: Record<string, unknown>;
  passed: boolean;
}

/**
 * Renders the deck for `brand` from a spec file. `brand` is required and must equal the spec's own; the
 * output is refused when any text carries another brand's identity, and the pixels are checked for the
 * other brands' palette afterwards by the tests, not trusted here.
 */
export async function makeBrandDeck(opts: { brand: BrandId; specFile: string; outDir: string }): Promise<DeckResult> {
  const brand = requireBrand(opts.brand, 'brand deck');
  const kit = brandKit(brand);
  const spec = JSON.parse(readFileSync(opts.specFile, 'utf8')) as DeckSpec;
  const problems = validateDeckSpec(spec, brand);
  if (problems.length) throw new BrandError(`deck ${spec.id}: ${problems.join('; ')}`);
  assertNoBrandLeak(deckText(spec), brand, `deck ${spec.id}`);
  const out = path.resolve(opts.outDir);
  if (existsSync(out)) throw new Error(`Preserve prior work; ${out} already exists. Choose a new output directory.`);
  mkdirSync(path.join(out, 'instagram'), { recursive: true });

  const checks = [check('copy.brand', true, `Spec, caption, alt text and claims carry only ${kit.displayName} identity.`)];
  const png: string[] = [], jpg: string[] = [], hashes: Array<{ file: string; sha256: string }> = [];
  for (let i = 0; i < spec.slides.length; i++) {
    const { element, intended } = deckSlideElement(kit, spec, i);
    const rendered = await renderElement(element, { aspectRatio: '4:5', size: { width: W, height: H } });
    const pngFile = path.join(out, `slide-${i + 1}.png`);
    writeFileSync(pngFile, rendered.png);
    const jpgFile = path.join(out, 'instagram', `slide-${i + 1}.jpg`);
    await sharp(rendered.png).flatten({ background: themeColor(kit, 'ground') }).jpeg({ quality: 92, chromaSubsampling: '4:4:4' }).toFile(jpgFile);
    png.push(pngFile); jpg.push(jpgFile);
    hashes.push({ file: path.basename(pngFile), sha256: sha(rendered.png) }, { file: `instagram/${path.basename(jpgFile)}`, sha256: sha(readFileSync(jpgFile)) });
    const qa = await qaStill({ png: rendered.png, intended, safeBox: SAFE, canvas: { width: W, height: H }, minWordHeight: 22, label: `${spec.id}-${i + 1}` });
    checks.push(...qa.checks.map((c) => ({ ...c, id: `slide-${i + 1}:${c.id}` })));
    const meta = await sharp(jpgFile).metadata();
    checks.push(check(`slide-${i + 1}:jpeg.format`, meta.format === 'jpeg' && meta.width === W && meta.height === H, `${meta.format} ${meta.width}x${meta.height}`));
  }

  const tags = spec.hashtags.join(' ');
  const postText = `${spec.caption}\n\n${tags}`;
  assertNoBrandLeak(postText, brand, `deck ${spec.id} post text`);
  writeFileSync(path.join(out, 'post.txt'), `${postText}\n`);
  writeJson(path.join(out, 'copy.json'), { slides: spec.slides, caption: spec.caption, hashtags: spec.hashtags, altText: spec.altText });

  const rel = (f: string): string => path.relative(REPO_ROOT, f);
  const sources = spec.sources.map((file) => ({ file, sha256: sha(readFileSync(path.join(REPO_ROOT, file))) }));
  const record = {
    schema: 1,
    id: spec.id,
    brand,
    format: spec.format,
    summary: spec.summary,
    made_at: new Date().toISOString(),
    final: { slides: png.map((f) => path.basename(f)) },
    outputs: { slides: png, instagram_jpeg: jpg },
    posts: { instagram: { platform: 'instagram', kind: 'carousel', media: jpg.map(rel), text: postText } },
    sources: sources.map((s) => ({ name: s.file, url: s.file, quote: `sha256 ${s.sha256}` })),
    claims: spec.claims.map((c) => `${c.claimId} (${c.status}): ${c.text}`),
    claimMap: spec.claims,
    editorial: spec.editorial,
    assets: [
      ...['Inter-Regular.woff', 'Inter-SemiBold.woff', 'InstrumentSerif-Regular.ttf'].map((f) => ({ id: f, licence: 'SIL-OFL-1.1', provenance: 'packages/render/assets/fonts, bundled with the Satori renderer' })),
      { id: 'film-strip rails', licence: 'first-party original drawing', provenance: 'Drawn from rectangles in brandDeck.ts; no film still, poster, trailer, logo or third-party asset' },
    ],
    brandKit: { id: kit.id, wordmark: kit.wordmark, palette: kit.palette, logo: null, character: null, voice: null, music: null, cta: null, domain: null, absent: kit.absent },
    qa: { passed: checks.every((c) => c.passed), checks },
    cost_usd: 0,
    files: hashes,
    disclosures: {
      review: 'PENDING. Human review required; nothing is scheduled or published.',
      claimStatus: 'The one product line is an identification that rests on a claim marked needs_review (not quotable). The KinoLog pack has zero quotable claims and state.json marks product posts paused (unreceipted_deploy), so this asset is a proof of the pipeline, not a publishable post.',
      media: 'No film still, poster, trailer, customer image, logo, voice or music is used.',
      ai: 'No generative model was used; layout and copy were authored in this repository.',
    },
  };
  writeJson(path.join(out, 'record.json'), record);
  assertNoBrandLeak(JSON.stringify(record), brand, `deck ${spec.id} record`);
  writeJson(path.join(out, 'render-receipt.json'), { sourceHead: execFileSync('git', ['-C', REPO_ROOT, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), specSha256: sha(readFileSync(opts.specFile)), files: hashes, approved: 0 });
  return { outDir: out, record, passed: checks.every((c) => c.passed) };
}
