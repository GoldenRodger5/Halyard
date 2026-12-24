/**
 * The brand kit: the ONE place a product's identity is assembled.
 *
 * Every pipeline entry point that renders, writes copy, picks a voice, a
 * palette, a logo, a wordmark, a character, music or a call to action asks for
 * a kit BY PRODUCT ID. There is no default id. Before this file the lean lane
 * assumed RecipeFix at every one of them (`brandMark` defaulting to the
 * RecipeFix mark, `loadIdeas()` defaulting to `ideas/recipefix.yaml`, a
 * hashtag helper that always ended in `#recipefix`, a contract that only
 * accepted a RecipeFix-owned account), so a second product could only be made
 * by editing those places and hoping none was missed.
 *
 * A kit holds only what its own sources hold. A field that has no approved
 * source is `null`, and asking for it THROWS (`needVoice`, `needLogo`):
 * silence or a borrowed asset would be a lie about the brand. KinoLog's
 * fields come from `docs/marketing/second-brand-candidates/kinolog-4bedfa57/`
 * (brand.md palette, product.md identity, state.json sources) and nothing else.
 */

export const BRAND_IDS = ['recipefix', 'kinolog'] as const;
export type BrandId = (typeof BRAND_IDS)[number];

export interface BrandKit {
  id: BrandId;
  displayName: string;
  /** Text wordmark exactly as it is drawn. */
  wordmark: string;
  /** Every spelling of the brand's name a leak could take ("Recipe Fix", "recipefix"). */
  namePattern: RegExp;
  /** Domains the brand owns; empty when its sources name none (never invented). */
  domains: readonly string[];
  /** Palette tokens, hex, keyed by name. */
  palette: Readonly<Record<string, string>>;
  /** Which palette token plays which role in a still deck. Every value must be a key of `palette`. */
  theme: Readonly<Record<'ground' | 'panel' | 'ink' | 'accent' | 'secondary', string>>;
  /** Named recurring character, or null when the brand has none. */
  character: { name: string; pattern: RegExp } | null;
  /** Exact call-to-action phrases the brand may print; empty when none is approved. */
  ctas: readonly string[];
  /** Tag appended to every post's hashtags. */
  hashtag: string;
  /** Voice provider variable, or null when no voice is approved. */
  voice: { provider: 'elevenlabs'; voiceIdEnv: string } | null;
  /** Logo/mark source, or null when no mark is granted (a text wordmark is then the only mark). */
  logo: { repoPath: string; file: string } | null;
  /** A licensed music bed, or null (silent or captions only). */
  music: null;
  /** Ideas file relative to packages/marketing, or null when the brand has none. */
  ideasFile: string | null;
  /** Where the brand's knowledge pack lives, relative to the Halyard repo root. */
  packDir: string | null;
  /** Why a null field is null, for the error a caller sees. */
  absent: Readonly<Record<'voice' | 'logo' | 'character' | 'cta' | 'ideas' | 'domain', string>>;
}

const RECIPEFIX: BrandKit = {
  id: 'recipefix',
  displayName: 'RecipeFix',
  wordmark: 'RecipeFix',
  namePattern: /recipe[\s_-]?fix/i,
  domains: ['recipefix.app'],
  palette: {
    cream: '#F5EDE4',
    terracotta: '#C1714F',
    terracottaDeep: '#A65336',
    inkWarm: '#27221E',
    ink: '#1F1A17',
    secondary: '#60554D',
    rule: '#D9CBBE',
    peach: '#F2C9B4',
    correct: '#22764A',
  },
  theme: { ground: 'cream', panel: 'rule', ink: 'inkWarm', accent: 'terracottaDeep', secondary: 'secondary' },
  character: { name: 'Pip', pattern: /\bpip\b/i },
  ctas: ['Adapt a recipe', 'Free, no account to start'],
  hashtag: 'recipefix',
  voice: { provider: 'elevenlabs', voiceIdEnv: 'ELEVENLABS_VOICE_ID' },
  logo: { repoPath: 'LAUNCH_KIT/assets/brand/recipefix-mark-512.png', file: 'brand/recipefix-mark-512.png' },
  music: null,
  ideasFile: 'ideas/recipefix.yaml',
  packDir: null,
  absent: { voice: '', logo: '', character: '', cta: '', ideas: '', domain: '' },
};

const KINOLOG: BrandKit = {
  id: 'kinolog',
  displayName: 'KinoLog',
  wordmark: 'KinoLog',
  namePattern: /kino[\s_-]?log/i,
  domains: [],
  // brand.md, read from src/app/globals.css at 4bedfa57: warm dark, "house lights down".
  palette: {
    background: '#0F0D0B',
    surface: '#171411',
    raised: '#201C18',
    ink: '#F2ECE2',
    amber: '#E7B24A',
    sage: '#8FBF9A',
  },
  theme: { ground: 'background', panel: 'raised', ink: 'ink', accent: 'amber', secondary: 'sage' },
  character: null,
  ctas: [],
  hashtag: 'kinolog',
  voice: null,
  logo: null,
  music: null,
  ideasFile: null,
  packDir: 'docs/marketing/second-brand-candidates/kinolog-4bedfa57',
  absent: {
    voice: 'brand.md: no current approved voice or account is asserted',
    logo: 'brand.md: no logo, film still, poster or trailer was transferred; the text wordmark is the only mark',
    character: 'brand.md: use original cinema-related composition, with no characters, food art or logos from any other brand',
    cta: 'no approved call to action or URL exists in the KinoLog source candidate',
    ideas: 'KinoLog has no ideas file; its pack is a source candidate with zero quotable claims',
    domain: 'the KinoLog source candidate names no domain',
  },
};

const KITS: Readonly<Record<BrandId, BrandKit>> = { recipefix: RECIPEFIX, kinolog: KINOLOG };

export class BrandError extends Error {}

/** Refuses a missing, blank or unknown product id. There is no default. */
export function requireBrand(id: unknown, where: string): BrandId {
  if (typeof id !== 'string' || !id.trim()) {
    throw new BrandError(`${where}: a product id is required (one of ${BRAND_IDS.join(', ')}); refusing to default to any brand`);
  }
  const key = id.trim().toLowerCase();
  if (!(BRAND_IDS as readonly string[]).includes(key)) {
    throw new BrandError(`${where}: unknown product id "${id}" (known: ${BRAND_IDS.join(', ')})`);
  }
  return key as BrandId;
}

export function brandKit(id: unknown, where = 'brandKit'): BrandKit {
  return KITS[requireBrand(id, where)];
}

/** A format that only makes one brand's content: refuses every other id, and a missing one. */
export function requireFormatOwner(format: string, owner: BrandId, id: unknown): BrandId {
  const brand = requireBrand(id, `format ${format}`);
  if (brand !== owner) throw new BrandError(`format ${format} makes ${owner} content and cannot be rendered for ${brand}`);
  return brand;
}

/** The hex for a theme role. Throws when a kit names a token it does not have. */
export function themeColor(kit: BrandKit, role: keyof BrandKit['theme']): string {
  const hex = kit.palette[kit.theme[role]];
  if (!hex) throw new BrandError(`${kit.id}: theme role ${role} names palette token "${kit.theme[role]}", which does not exist`);
  return hex;
}

export function needVoice(kit: BrandKit): NonNullable<BrandKit['voice']> {
  if (!kit.voice) throw new BrandError(`${kit.id} has no voice: ${kit.absent.voice}`);
  return kit.voice;
}

export function needLogo(kit: BrandKit): NonNullable<BrandKit['logo']> {
  if (!kit.logo) throw new BrandError(`${kit.id} has no logo file: ${kit.absent.logo}`);
  return kit.logo;
}

export function needIdeasFile(kit: BrandKit): string {
  if (!kit.ideasFile) throw new BrandError(`${kit.id} has no ideas file: ${kit.absent.ideas}`);
  return kit.ideasFile;
}

/** The hashtags a brand's post ends with, always the brand's own. */
export function brandHashtag(kit: BrandKit): string {
  return kit.hashtag;
}

/**
 * An app connected through an app kit (packages/marketing/src/appkit). Its name, palette, logo and words come from its own
 * kit file, never from this one, so it has no id here. It may only use the compositions listed below.
 */
export const APP_KIT = 'app-kit' as const;
export type StudioBrand = BrandId | typeof APP_KIT;

/**
 * Remotion compositions that take the brand through props and carry no brand of their own. Every other composition under
 * `video/` draws the RecipeFix mark, wordmark, palette or Pip, so a studio for any other brand is refused it.
 */
export const BRAND_NEUTRAL_COMPOSITIONS: readonly string[] = ['AppDemo', 'AppFilm', 'AppPlay', 'AppSlides'];

export function assertCompositionBrand(brand: StudioBrand, compositionId: string): void {
  if (brand === 'recipefix' || BRAND_NEUTRAL_COMPOSITIONS.includes(compositionId)) return;
  throw new BrandError(`composition ${compositionId} is RecipeFix art and cannot render for ${brand}; brand-neutral compositions: ${BRAND_NEUTRAL_COMPOSITIONS.join(', ')}`);
}

// ─── leakage ──────────────────────────────────────────────────────────────────

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Every identity marker of one brand, as named patterns. The names are what a failing test prints. */
export function identityMarkers(kit: BrandKit): Array<{ kind: string; pattern: RegExp }> {
  const out: Array<{ kind: string; pattern: RegExp }> = [
    { kind: 'name', pattern: kit.namePattern },
    { kind: 'hashtag', pattern: new RegExp(`#${escapeRe(kit.hashtag)}\\b`, 'i') },
  ];
  for (const d of kit.domains) out.push({ kind: 'url', pattern: new RegExp(escapeRe(d), 'i') });
  for (const [token, hex] of Object.entries(kit.palette)) out.push({ kind: `palette:${token}`, pattern: new RegExp(escapeRe(hex), 'i') });
  if (kit.character) out.push({ kind: `character:${kit.character.name}`, pattern: kit.character.pattern });
  for (const c of kit.ctas) out.push({ kind: `cta:${c}`, pattern: new RegExp(escapeRe(c), 'i') });
  if (kit.voice) out.push({ kind: `voice:${kit.voice.voiceIdEnv}`, pattern: new RegExp(escapeRe(kit.voice.voiceIdEnv)) });
  if (kit.logo) out.push({ kind: 'logo', pattern: new RegExp(escapeRe(kit.logo.file.split('/').pop()!), 'i') });
  return out;
}

/** What of any OTHER brand's identity appears in this text, as `kind` strings. Empty means clean. */
export function brandLeaks(text: string, brand: BrandId): string[] {
  const leaks: string[] = [];
  for (const other of BRAND_IDS) {
    if (other === brand) continue;
    for (const m of identityMarkers(KITS[other])) if (m.pattern.test(text)) leaks.push(`${other}:${m.kind}`);
  }
  return [...new Set(leaks)];
}

/** Throws with every leak named. Used where a kit's output is assembled. */
export function assertNoBrandLeak(text: string, brand: BrandId, where: string): void {
  const leaks = brandLeaks(text, brand);
  if (leaks.length) throw new BrandError(`${where}: ${brand} output carries another brand's identity (${leaks.join(', ')})`);
}
