/**
 * Reads an app's own repository and writes down what is really there.
 *
 * It decides nothing about taste. It gathers what a creative director would ask
 * for on day one: what the app says it does, its screens, its colours and type,
 * and a sheet of its own artwork to look at. The kit is then written from this,
 * and `checkKit` holds the kit to it.
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

export interface Evidence {
  repo: string;
  commit: string;
  /** Files that state what the app is, most useful first. */
  reading: Array<{ file: string; why: string; bytes: number }>;
  store: Array<{ file: string; title?: string; subtitle?: string; description?: string; promo?: string }>;
  screens: string[];
  colours: Array<{ hex: string; uses: number; names: string[] }>;
  fonts: string[];
  images: Array<{ file: string; width: number; height: number; cutout: boolean; group: string }>;
}

const SKIP = /(^|\/)(node_modules|dist|build|\.next|coverage|__tests__|test|tests|e2e|fixtures|archive|history)\//;
const READING: Array<[RegExp, string]> = [
  [/(^|\/)(positioning|brand|voice)[^/]*\.md$/i, 'how the app describes itself'],
  [/(^|\/)DESIGN[^/]*\.md$/i, 'the look and why'],
  [/(^|\/)claims\.ya?ml$/i, 'what may be claimed'],
  [/(^|\/)(marketing|launch|playbook)[^/]*\.md$/i, 'marketing already decided'],
  [/(^|\/)(product|blueprint|spec)[^/]*\.md$/i, 'what it does'],
  [/^(README|CLAUDE|AGENTS)\.md$/i, 'the overview'],
];

const hexOf = (h: string) => (h.length === 4 ? `#${[...h.slice(1)].map((c) => c + c).join('')}` : h).toUpperCase();

/** Colours by how often they are used, with the names the app gives them. */
export function coloursIn(sources: string[]): Evidence['colours'] {
  const seen = new Map<string, { uses: number; names: Set<string> }>();
  for (const s of sources) {
    for (const m of s.matchAll(/(?:(--)?([A-Za-z][\w-]{1,40})["']?\s*[:=]\s*["']?)?(#[0-9a-fA-F]{6}|#[0-9a-fA-F]{3})(?![0-9a-zA-Z])/g)) {
      const hex = hexOf(m[3]!);
      const entry = seen.get(hex) ?? { uses: 0, names: new Set<string>() };
      entry.uses++;
      if (m[2] && !/^(color|fill|stroke|background|backgroundColor|stop-color|borderColor|shadowColor|value|default)$/.test(m[2])) entry.names.add(m[2]);
      seen.set(hex, entry);
    }
  }
  return [...seen].map(([hex, v]) => ({ hex, uses: v.uses, names: [...v.names].slice(0, 5) })).sort((a, b) => b.uses - a.uses);
}

/** Every string under `key`, wherever a store config happens to nest it. */
function find(o: unknown, key: string): string | undefined {
  if (!o || typeof o !== 'object') return undefined;
  for (const [k, v] of Object.entries(o)) {
    if (k === key && typeof v === 'string') return v;
    const deeper = find(v, key);
    if (deeper) return deeper;
  }
  return undefined;
}

export async function learnApp(repo: string, outDir: string): Promise<Evidence> {
  const git = (...args: string[]) => execFileSync('git', ['-C', repo, ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }).trim();
  const files = git('ls-files').split('\n').filter((f) => f && !SKIP.test(f));
  const text = (f: string) => readFileSync(path.join(repo, f), 'utf8');

  const reading = READING.flatMap(([re, why]) => files.filter((f) => re.test(f)).map((file) => ({ file, why, bytes: Buffer.byteLength(text(file)) }))).slice(0, 40);
  const store = files
    .filter((f) => /store\.config\.json$/.test(f))
    .map((file) => {
      const j: unknown = JSON.parse(text(file));
      return { file, title: find(j, 'title'), subtitle: find(j, 'subtitle'), description: find(j, 'description'), promo: find(j, 'promoText') };
    });
  const screens = files.filter((f) => /(^|\/)(app|routes|pages|screens|Features?|Views)\/.*\.(tsx|jsx|swift|vue)$/.test(f) && !/(^|\/)(_|\+)|components\//.test(f));
  const code = files.filter((f) => /\.(css|scss|tsx?|jsx?|swift|json)$/.test(f) && !/lock|package\.json|\.gen\.|types\.ts/.test(f));
  const sources = code.map((f) => text(f)).filter((s) => s.length < 400_000);

  const images: Evidence['images'] = [];
  for (const file of files.filter((f) => /\.(png|jpe?g|webp)$/i.test(f))) {
    try {
      const m = await sharp(path.join(repo, file)).metadata();
      if (!m.width || !m.height || Math.max(m.width, m.height) < 160) continue;
      images.push({ file, width: m.width, height: m.height, cutout: Boolean(m.hasAlpha), group: path.dirname(file) });
    } catch {
      // Not a readable picture (a Git LFS pointer, for one). It cannot be used, so it is not listed.
    }
  }

  const evidence: Evidence = {
    repo,
    commit: git('rev-parse', 'HEAD'),
    reading,
    store,
    screens,
    colours: coloursIn(sources).slice(0, 40),
    fonts: files.filter((f) => /\.(ttf|otf|woff2?)$/i.test(f)),
    images,
  };
  mkdirSync(outDir, { recursive: true });
  writeFileSync(path.join(outDir, 'evidence.json'), `${JSON.stringify(evidence, null, 2)}\n`);
  await sheet(repo, images, path.join(outDir, 'artwork.jpg'));
  return evidence;
}

/** The app's artwork on one page, a few from every folder, so it can be looked at. */
async function sheet(repo: string, images: Evidence['images'], out: string): Promise<void> {
  const groups = new Map<string, Evidence['images']>();
  for (const i of images) groups.set(i.group, [...(groups.get(i.group) ?? []), i]);
  const picks = [...groups.values()].flatMap((g) => g.slice(0, 8)).slice(0, 80);
  if (!picks.length) return;
  const [w, h, across] = [200, 200, 10];
  const tiles = await Promise.all(
    picks.map(async (p, i) => ({
      input: await sharp(path.join(repo, p.file)).resize(w, h - 26, { fit: 'contain', background: '#8a8a8a' }).flatten({ background: '#8a8a8a' })
        .extend({ bottom: 26, background: '#111111' })
        .composite([{ input: Buffer.from(`<svg width="${w}" height="26"><text x="4" y="17" font-size="11" font-family="monospace" fill="#fff">${path.basename(p.file).slice(0, 28).replace(/[<&]/g, '')}</text></svg>`), top: h - 26, left: 0 }])
        .png().toBuffer(),
      left: (i % across) * w,
      top: Math.floor(i / across) * h,
    })),
  );
  await sharp({ create: { width: w * across, height: h * Math.ceil(picks.length / across), channels: 3, background: '#8a8a8a' } }).composite(tiles).jpeg({ quality: 82 }).toFile(out);
}
