/**
 * §583. What a line can show, read from the line itself.
 *
 * A piece that says "about 25 percent is still in the pan" and shows only the
 * sentence has thrown its picture away. This finds the one thing in a line that
 * can be drawn, and returns null when there is none, which is most lines.
 *
 * Nothing is invented. Every device is a restatement of characters already in
 * the text, and a figure whose meaning is unclear is not drawn. The rule about
 * which moments earn motion, and leaving the rest still, is adapted from the
 * `find-animation-opportunities` skill in github.com/60fps-Design/plugin (MIT,
 * © 2026 60fps.design).
 */
export type Device =
  /** `fill` is set only when the percentage is a share of a whole. */
  | { kind: 'percent'; label: string; fill: number | null }
  | { kind: 'year'; label: string }
  | { kind: 'count'; label: string; count: number }
  /** The line is a claim the piece is about to correct, so it gets crossed out. */
  | { kind: 'strike' };

/** Units nobody counts as objects. Two hours is not two of something on a table. */
const NOT_OBJECTS =
  /^(?:seconds|minutes|hours|days|weeks|months|years|decades|centuries|degrees|times|percent|grams|ounces|pounds|calories|milligrams|kilograms|millilitres|milliliters|liters|litres|inches|dollars|cents|euros|points|this|is|was|has|as|its|plus|versus)$/i;

export function deviceFor(line: { text: string; kicker?: string | null }): Device | null {
  if (/^(?:the )?(?:myth|false|wrong)$/i.test(line.kicker?.trim() ?? '')) return { kind: 'strike' };

  const text = line.text;

  /* Exactly one percentage. Two are a comparison, and picking one would mislead. */
  const percents = [...text.matchAll(/(?<![\d.,–-])(\d{1,3}(?:\.\d+)?)\s?(?:%|percent\b)/gi)];
  if (percents.length > 1) return null;
  if (percents.length === 1) {
    const match = percents[0]!;
    const before = text.slice(0, match.index);
    const after = text.slice(match.index + match[0].length);
    /* "10 to 25 percent" is a range, and so is "10 – 25 percent". */
    if (/\d\s*(?:to|or|and|[-–—])\s*$/i.test(before)) return null;
    const value = Number(match[1]);
    const share = value > 0 && value <= 100 && /^\s+of\b/i.test(after);
    return { kind: 'percent', label: `${match[1]}%`, fill: share ? value / 100 : null };
  }

  const year = text.match(/\b(?:in|since|by|around|until|before|after)\s+(1\d{3}|20\d{2})\b(?!\s*(?:%|percent|[a-z]+s\b))/i);
  if (year) return { kind: 'year', label: year[1]! };

  const count = text.match(/^(?:[^\d]*?\s)?(\d{1,2})\s+((?:[a-z]+\s)?[a-z]+s)\b/i);
  if (count) {
    const n = Number(count[1]);
    const noun = count[2]!.split(' ');
    const before = text.slice(0, text.indexOf(count[1]!));
    if (n >= 2 && n <= 12 && !/[$£€#]$/.test(before) && !noun.some((w) => NOT_OBJECTS.test(w))) {
      return { kind: 'count', label: String(n), count: n };
    }
  }
  return null;
}

/** A percentage part way through counting up. It lands on exactly what the line says. */
export function percentAt(label: string, run: number): string {
  if (run >= 1) return label;
  const places = label.replace('%', '').split('.')[1]?.length ?? 0;
  return `${(Number.parseFloat(label) * run).toFixed(places)}%`;
}
