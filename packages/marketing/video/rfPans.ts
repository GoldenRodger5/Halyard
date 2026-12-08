/** Pan areas for the pan-areas carousel and the X thread. Pure arithmetic: width x length for a rectangle, pi x r x r for a round.
 * Same batter depth is assumed, so the area ratio is the guide. Nothing here is a measured bake.
 */
export type PanShape = { kind: 'rect'; w: number; l: number } | { kind: 'round'; d: number };
export interface Pan { id: string; name: string; short: string; shape: PanShape; area: number }

const rect = (id: string, name: string, short: string, w: number, l: number): Pan => ({ id, name, short, shape: { kind: 'rect', w, l }, area: w * l });
const round = (id: string, name: string, short: string, d: number): Pan => ({ id, name, short, shape: { kind: 'round', d }, area: Math.PI * (d / 2) ** 2 });

export const PANS: Pan[] = [
  rect('half', 'Half sheet, 12 x 17 in', '12 × 17', 12, 17),
  rect('jelly', 'Jelly roll, 10 x 15 in', '10 × 15', 10, 15),
  rect('p9x13', '9 x 13 in', '9 × 13', 9, 13),
  round('r10', '10 in round', '10 in round', 10),
  rect('p9x9', '9 x 9 in', '9 × 9', 9, 9),
  round('r9', '9 in round', '9 in round', 9),
  rect('p8x8', '8 x 8 in', '8 × 8', 8, 8),
  rect('loaf', 'Loaf, 9 x 5 in', '9 × 5 loaf', 9, 5),
];
export const pan = (id: string): Pan => { const p = PANS.find((x) => x.id === id); if (!p) throw new Error(`unknown pan ${id}`); return p; };
export const sq = (a: number): string => (Math.abs(a - Math.round(a)) < 0.05 ? String(Math.round(a)) : a.toFixed(1));
/** How much batter a recipe written for `from` needs in `to`, at the same depth. */
export const ratio = (from: Pan, to: Pan): number => to.area / from.area;

/** The two pans closest in area to `from` (by distance from a ratio of 1), nearest first. */
export function closest(from: Pan, n = 2): Array<{ pan: Pan; ratio: number }> {
  return PANS.filter((p) => p.id !== from.id).map((p) => ({ pan: p, ratio: ratio(from, p) })).sort((a, b) => Math.abs(Math.log(a.ratio)) - Math.abs(Math.log(b.ratio))).slice(0, n);
}
