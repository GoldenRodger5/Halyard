import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { a1Timeline, b1Timeline, B1_VO, b1TakeOf, RECIPEFIX_ICON_SHA256, KNIFE_PAPER, B1_PLATE, B1_KEY2_BOX, B1_KNIFE_BAND } from './formats/hybridProofs.js';
import { aboutPoint, mapPoint, textOpacity, type Layer, type TextLayer } from '../video/HybridFilm.js';

const track = { swing: [null], bridge: [null] };

type Rect = [number, number, number, number];
const hit = (a: Rect, b: Rect): boolean => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const lines = (t: string): string[] => t.split('\n');
/** A conservative box for a text layer: Inter bold ~0.58 em per character, regular ~0.48 em (measured 0.465 on the v4 render), pill padding 22 x 10 when it has a background. */
function textRect(l: TextLayer): Rect {
  const em = l.font === 'bold' ? 0.58 : 0.48, pad = l.bg ? 22 : 0;
  const w = Math.min(l.w, Math.max(...lines(l.text).map((x) => x.length)) * l.size * em + 2 * pad);
  const h = lines(l.text).length * l.size * 1.15 + (l.bg ? 20 : 0);
  const x = l.align === 'right' ? l.x + l.w - w : l.align === 'center' || l.align === undefined ? l.x + (l.w - w) / 2 : l.x;
  return [x, l.y, x + w, l.y + h];
}
const live = (l: Layer, t: number): boolean => t >= l.from && t < l.to;
const PLATE_FAMILY = ['b1/plate-hidden.png', 'b1/plate-silenced.png', 'b1/drop.png', 'b1/key2.png', 'b1/plume.png'];

describe('hybrid v2 recomposite', () => {
  it('scales about a point and maps a picture point through the same affine', () => {
    const a = aboutPoint(1.25, 0.5, 0);
    expect(a).toEqual({ s: 1.25, tx: -135, ty: 0 });
    expect(mapPoint(a, 540, 0)).toEqual([540, 0]); // the anchor stays put
    expect(mapPoint(a, 1080, 1920)).toEqual([1215, 2400]); // the dead floor leaves the frame
  });
  it('A1: every picture shot that carries a floor is reframed, and a note shares its picture\'s affine', () => {
    const { layers } = a1Timeline(track);
    const media = layers.filter((l) => l.type === 'media');
    const unframed = media.filter((l) => !l.affine).map((l) => (l as { src: string }).src);
    expect(unframed).toEqual(['a1/cutin-slice-alone-1080.png']); // already fills the frame
    for (const n of layers.filter((l) => l.type === 'note')) {
      const same = media.find((m) => m.from === n.from && m.affine);
      expect(same?.affine).toEqual(n.affine);
    }
    expect(media.filter((l) => l.affine).length).toBe(media.length - 1);
  });
  it('B1: l2 is the respelled take, the disclosure is at least 34 px, and every plate overlay shares the plate affine', () => {
    const l2 = B1_VO.find((l) => l.id === 'l2')!;
    expect(b1TakeOf(l2)).toBe('b1-el-brand-l2fixe');
    expect(b1TakeOf(B1_VO.find((l) => l.id === 'l1')!)).toBe('b1-el-brand-l1');
    const { layers, end } = b1Timeline();
    const disclosure = end.lines.find((l) => typeof l !== 'string' && l.text === 'Voiceover is synthetic.');
    expect(disclosure && typeof disclosure !== 'string' ? disclosure.size : 0).toBeGreaterThanOrEqual(34);
    const plateSrc = ['b1/plate-hidden.png', 'b1/plate-silenced.png', 'b1/drop.png', 'b1/key2.png', 'b1/plume.png'];
    const plates = layers.filter((l) => l.type === 'media' && plateSrc.includes((l as { src: string }).src));
    expect(plates.length).toBeGreaterThanOrEqual(7);
    // v5: every plate state, the opening included, shares ONE affine (v4 dissolved a 1.22 copy over a 1.0 copy and printed a ghost at 4.3 to 4.7 s)
    expect(new Set(plates.map((l) => JSON.stringify(l.affine))).size).toBe(1);
    expect(plates[0]!.affine).toEqual(B1_PLATE);
  });
  it('B1 v4: the in-film "Illustration, AI-generated diagram" label is at least 36 px, one layer from frame 0 to the bridge', () => {
    const { layers } = b1Timeline();
    const labels = layers.filter((l) => l.type === 'text' && (l as { text: string }).text === 'Illustration, AI-generated diagram') as Array<{ from: number; to: number; size: number; y: number }>;
    expect(labels.length).toBe(1);
    expect(labels[0]!.size).toBeGreaterThanOrEqual(36);
    expect(labels[0]!.from).toBe(0);
    expect(labels[0]!.to).toBeGreaterThan(24);
    expect(labels[0]!.y + labels[0]!.size * 1.15).toBeLessThanOrEqual(1650); // clear of the caption
    // every plate state is an opaque full-frame picture: the label must be drawn after (above) all of them or it is hidden
    const lastPlate = Math.max(...layers.map((l, i) => (l.type === 'media' && /^b1\/plate-/.test((l as { src: string }).src) && l.from < 24 ? i : -1)));
    expect(lastPlate).toBeGreaterThan(0);
    expect(layers.indexOf(labels[0] as never)).toBeGreaterThan(lastPlate);
  });
  it('B1 v4: the sharp-vs-blunt shot has its own paper behind the lowered plate, so no dark film base shows above it', () => {
    const { layers } = b1Timeline();
    const knife = layers.find((l) => l.type === 'media' && (l as { src: string }).src === 'b1/knife.png')! as { from: number; to: number; affine: { ty: number } };
    expect(knife.affine.ty).toBeGreaterThan(0); // the plate is lowered, which is what exposed the strip
    const fills = layers.filter((l) => l.type === 'rect' && l.from <= knife.from && l.to >= knife.to) as Array<{ x: number; y: number; w: number; h: number; color: string }>;
    const covering = fills.filter((r) => r.x <= 0 && r.y <= 0 && r.w >= 1080 && r.h >= 1920);
    expect(covering.length).toBe(1);
    expect(covering[0]!.color).toBe(KNIFE_PAPER);
    expect(layers.indexOf(covering[0] as never)).toBeLessThan(layers.indexOf(knife as never)); // drawn beneath the plate
    expect(KNIFE_PAPER).toBe('rgb(250, 237, 208)'); // the plate's own border colour, measured from plates/knife.png
  });
  it('B1 v5: one plate, one affine, no differently scaled copy on screen at any frame from 0 to the bridge', () => {
    const { layers } = b1Timeline();
    const media = layers.filter((l) => l.type === 'media') as Array<Layer & { src: string }>;
    const bases = media.filter((l) => l.src === 'b1/plate-hidden.png');
    expect(bases.length).toBe(1); // ONE base layer, not a hand-over between two
    expect(bases[0]!.from).toBe(0);
    expect(bases[0]!.to).toBeGreaterThanOrEqual(24);
    expect((bases[0] as { fadeIn?: number }).fadeIn).toBeUndefined(); // it is never faded in over something else
    expect(media.filter((l) => l.src === 'b1/key2.png').length).toBe(1); // the second key is one overlay (opacity keyed), not two copies
    let frames = 0;
    for (let f = 0; f < 24 * 30; f++) {
      const t = f / 30;
      const visible = media.filter((l) => PLATE_FAMILY.includes(l.src) && live(l, t));
      frames++;
      expect(new Set(visible.map((l) => JSON.stringify(l.affine))).size).toBe(1);
    }
    expect(frames).toBe(720); // the sweep ran over every frame
    // no photograph, inset or otherwise, anywhere in the film's picture layers
    expect(media.map((l) => l.src).filter((x) => /onion|inset/.test(x))).toEqual([]);
  });
  it('B1 v5: a title is fully readable on frame 0 and on frame 60 (2.0 s), and there is no frame of the opening without one', () => {
    const { layers } = b1Timeline();
    const titles = layers.filter((l) => l.type === 'text' && /^(Two keys make you cry|Two enzymes)/.test((l as TextLayer).text)) as TextLayer[];
    expect(titles.map((l) => l.text)).toEqual(['Two keys make you cry.', 'Two enzymes, not one.']);
    // each title is one line and ends above the art's ink top (233 px at the plate affine), so it never sits on the diagram
    for (const l of titles) expect(textRect(l)[3]).toBeLessThanOrEqual(mapPoint(B1_PLATE, 0, 233)[1]);
    const at = (f: number): number => Math.max(...titles.map((l) => textOpacity(l, f / 30)));
    expect(at(0)).toBeGreaterThanOrEqual(0.99);
    expect(at(60)).toBeGreaterThanOrEqual(0.99);
    let swept = 0;
    for (let f = 0; f < Math.floor(4.45 * 30); f++) { swept++; expect(at(f)).toBeGreaterThanOrEqual(0.99); }
    expect(swept).toBe(133);
    // the KEY 1 / KEY 2 labels, the diagram label and the first caption are also there on frame 0 (a thumbnail grab is not a bare diagram)
    for (const re of [/^KEY 1/, /^KEY 2/, /^Illustration, AI-generated/]) {
      const l = layers.find((x) => x.type === 'text' && re.test((x as TextLayer).text)) as TextLayer;
      expect(textOpacity(l, 0)).toBeGreaterThanOrEqual(0.99);
    }
    const cap = layers.find((x) => x.type === 'caption' && (x as { text: string }).text.startsWith('Cutting an onion')) as { from: number };
    expect(cap.from).toBe(0);
  });
  it('B1 v5: nothing covers the second key, and no picture inset exists to', () => {
    const { layers } = b1Timeline();
    const key2: Rect = [...mapPoint(B1_PLATE, B1_KEY2_BOX[0], B1_KEY2_BOX[1]), ...mapPoint(B1_PLATE, B1_KEY2_BOX[2], B1_KEY2_BOX[3])] as Rect;
    const texts = layers.filter((l) => l.type === 'text' && l.from < 4.75) as TextLayer[];
    expect(texts.length).toBe(5);
    for (const t of texts.filter((x) => !/^KEY 2/.test(x.text))) expect(hit(textRect(t), key2)).toBe(false);
    // a picture layer with its own rect (an inset) must not meet key 2 at all
    for (const m of layers.filter((l) => l.type === 'media' && (l as { rect?: Rect }).rect)) {
      const r = (m as unknown as { rect: Rect }).rect;
      expect(hit([r[0], r[1], r[0] + r[2], r[1] + r[3]], key2)).toBe(false);
    }
    // the key sits inside the frame and under the ink top, so the sweep above was over a real rectangle
    expect(key2[1]).toBeGreaterThan(900); expect(key2[3]).toBeLessThan(1480);
  });
  it('B1 v5: the sharp-vs-blunt group is composed outside the art band: no label meets the knife, and the group is not off-centre', () => {
    const { layers } = b1Timeline();
    const knife = layers.find((l) => l.type === 'media' && (l as { src: string }).src === 'b1/knife.png')! as Layer & { affine: { ty: number } };
    const band: Rect = [0, B1_KNIFE_BAND.top + knife.affine.ty, 1080, B1_KNIFE_BAND.top + knife.affine.ty + B1_KNIFE_BAND.height];
    const group = layers.filter((l) => (l.type === 'text' || l.type === 'caption') && live(l, 33.5)) as Array<TextLayer>;
    const texts = group.filter((l) => l.type === 'text');
    expect(texts.length).toBe(5); // title, Illustration, two claims, source note
    for (const t of texts) { const r = textRect(t); expect(hit(r, band)).toBe(false); expect(r[0]).toBeGreaterThanOrEqual(0); expect(r[2]).toBeLessThanOrEqual(1080); }
    const ill = texts.find((t) => t.text === 'Illustration')!;
    expect(textRect(ill)[3]).toBeLessThanOrEqual(band[1]); // in a reserved row above the art
    const title = texts.find((t) => t.text.startsWith('Sharp vs blunt'))!;
    expect(hit(textRect(title), textRect(ill))).toBe(false);
    const claims = texts.filter((t) => /^(sharp|blunt):/.test(t.text));
    expect(claims.length).toBe(2);
    expect(hit(textRect(claims[0]!), textRect(claims[1]!))).toBe(false); // side by side, each under its own onion
    // balance: the stack from title top to source note bottom is centred within 130 px of the middle of the frame above the 1650 caption
    const top = Math.min(...texts.map((t) => textRect(t)[1])), bottom = Math.max(...texts.map((t) => textRect(t)[3]));
    expect(Math.abs((top + bottom) / 2 - 1650 / 2)).toBeLessThan(130);
    expect(bottom).toBeLessThan(1650);
  });
  it('B1 v5: no end-card line can wrap, and "AI-generated" is never split', () => {
    const { end } = b1Timeline();
    const ls = end.lines.map((l) => (typeof l === 'string' ? { text: l, size: 42 } : l) as { text: string; size: number; bold?: boolean });
    expect(ls.length).toBe(7);
    for (const l of ls) for (const x of lines(l.text)) expect(x.length * l.size * (l.bold ? 0.58 : 0.47)).toBeLessThanOrEqual(1000);
    const ai = ls.find((l) => /AI-generated/.test(l.text))!;
    expect(ai.text).toBe('Diagrams and illustrations\nare AI-generated.');
    expect(ls.some((l) => /AI-\n/.test(l.text))).toBe(false);
    // and the renderer forbids a wrap inside a line (white-space: pre), so the estimate above is the whole story
    const src = readFileSync(new URL('../video/HybridFilm.tsx', import.meta.url), 'utf8');
    expect(src.match(/whiteSpace: 'pre', marginTop/g)?.length).toBe(1);
    // the credit the photograph needs is on the card, and the photograph is the card's picture
    expect(ls.some((l) => l.text === 'Onion photo: Ocdp, CC0, Wikimedia Commons')).toBe(true);
    expect(end.image?.src).toBe('b1/end-onions.png');
  });
  it('B1 v3: the caption is held across the pause before l3r with a hard hand-over, and the other captions are untouched', () => {
    const { layers } = b1Timeline();
    const caps = layers.filter((l) => l.type === 'caption') as Array<{ from: number; to: number; text: string; fadeIn?: number; fadeOut?: number }>;
    const l2 = caps.find((c) => c.text.startsWith('First, alliinase'))!;
    const l3 = caps.find((c) => c.text.startsWith('Then a second enzyme'))!;
    expect(l2.to).toBe(l3.from); // no frame without a caption between them
    expect(l2.fadeOut).toBeLessThan(0.05);
    expect(l3.fadeIn).toBeLessThan(0.05);
    expect(caps.find((c) => c.text.startsWith('Cutting an onion'))!.fadeOut).toBeUndefined();
  });
  it('B1 v3: the end card carries the product mark, the wordmark and one line that names no feature, price or offer', () => {
    const { end } = b1Timeline();
    expect(end.brand?.name).toBe('RecipeFix');
    expect(end.brand?.icon).toBe('b1/recipefix-icon.svg');
    expect(end.brand?.line).toBe('Kitchen science from RecipeFix, recipefix.app');
    expect(end.brand?.line).not.toMatch(/free|\$|price|plan|adapt|scan|save|app store|download|no account/i);
    expect(RECIPEFIX_ICON_SHA256).toBe('dd6e01b59ead1f547cf958fecebc07fc6a823a76d7f96cad85257dd9fc0422dc');
  });
});
