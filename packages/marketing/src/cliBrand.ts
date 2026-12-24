/**
 * Which `mk` commands need a product id, and which brand may use them.
 *
 * Every command that renders, writes copy, picks a voice, palette, logo, wordmark, character, music
 * or call to action takes `--brand <id>`. A missing one is an error, never RecipeFix. A command whose
 * content is one brand's own (a quiz of RecipeFix food facts, a Pip film) accepts only that brand, so
 * `--brand kinolog` is refused instead of producing RecipeFix art under KinoLog's name.
 *
 * `cli.ts` runs `main()` on import, so the policy lives here where a test can load it. A test reads
 * `cli.ts` and fails when a command is not listed in exactly one of these sets.
 */
import { BrandError, requireBrand, requireFormatOwner, type BrandId } from './brandKit.js';

/** Content that only RecipeFix has: its facts, Originals, Pip, its captures. */
export const RECIPEFIX_ONLY_COMMANDS = [
  'quiz', 'recipe', 'slides', 'image', 'list', 'batch', 'history', 'versus', 'film', 'lead', 'garlic',
  'rf-scripts', 'rf-film', 'rf-posts', 'rf-carousel', 'rf-stills', 'food-puzzle', 'pip-rest', 'half-egg-v2',
  'tomato-court', 'pip-board', 'nut-puzzle', 'pop-story', 'pip-pilot', 'egg', 'cheese', 'product-intro',
  'app', 'transform', 'plan-week',
] as const;

/** Brand-parameterised: any registered brand, still named explicitly. */
export const ANY_BRAND_COMMANDS = ['brief', 'plan', 'make', 'gate', 'import-campaign', 'import-captures', 'recheck-captions', 'run-plan', 'deck', 'audit-brand'] as const;

/**
 * Reads or checks something that carries its own brand (a run record) or none (the ledger). The four `hybrid-*` proof commands
 * take their brand from the proof's own declaration (`hybridBrand` in formats/hybridProofs.ts, pinned by hybridBrandIsolation.test.ts),
 * never from a flag or a literal in the entrypoint, so a KinoLog proof cannot silently get RecipeFix.
 */
export const BRAND_FREE_COMMANDS = ['critique', 'attach-review', 'accounts', 'publish', 'status', 'ledger', 'jobs', 'hybrid-note', 'hybrid-onion', 'hybrid-shot-binding', 'hybrid-review-manifest'] as const;

export function classify(cmd: string | undefined): 'recipefix-only' | 'any' | 'free' | 'unknown' {
  if (!cmd) return 'unknown';
  if ((RECIPEFIX_ONLY_COMMANDS as readonly string[]).includes(cmd)) return 'recipefix-only';
  if ((ANY_BRAND_COMMANDS as readonly string[]).includes(cmd)) return 'any';
  if ((BRAND_FREE_COMMANDS as readonly string[]).includes(cmd)) return 'free';
  return 'unknown';
}

/**
 * The product id for a command, or null for a brand-free command. Throws on a missing id, an unknown
 * id, or a brand that does not own the command's content.
 */
export function commandBrand(cmd: string | undefined, flagBrand: string | undefined): BrandId | null {
  const kind = classify(cmd);
  if (kind === 'free' || kind === 'unknown') return null;
  if (kind === 'recipefix-only') return requireFormatOwner(`mk ${cmd}`, 'recipefix', flagBrand);
  return requireBrand(flagBrand, `mk ${cmd}`);
}

export { BrandError };
