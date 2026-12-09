import { describe, expect, it } from 'vitest';
import { a1Timeline, b1Timeline, B1_VO, b1TakeOf, RECIPEFIX_ICON_SHA256 } from './formats/hybridProofs.js';
import { aboutPoint, mapPoint } from '../video/HybridFilm.js';

const track = { swing: [null], bridge: [null] };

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
    expect(plates.length).toBeGreaterThanOrEqual(9);
    // the opening frames (before the photograph, `from` 0) carry their own framing; every plate state after the photograph shares ONE affine
    const after = plates.filter((l) => l.from >= 4.45);
    expect(after.length).toBeGreaterThanOrEqual(7);
    expect(new Set(after.map((l) => JSON.stringify(l.affine))).size).toBe(1);
    expect(after[0]!.affine).toBeDefined();
    const opening = plates.filter((l) => l.from < 4.45);
    expect(opening.map((l) => (l as { src: string }).src)).toEqual(['b1/plate-hidden.png', 'b1/key2.png']);
    expect(new Set(opening.map((l) => JSON.stringify(l.affine))).size).toBe(1);
  });
  it('B1 v3: the two-key diagram is on screen from frame 0 to 2.0 s and the photograph follows', () => {
    const { layers } = b1Timeline();
    const media = layers.filter((l) => l.type === 'media') as Array<{ src: string; from: number; to: number }>;
    const first = media.filter((l) => l.from === 0).map((l) => l.src).sort();
    expect(first).toEqual(['b1/key2.png', 'b1/plate-hidden.png']); // both keys, and not the photograph
    for (const m of media.filter((l) => l.from === 0)) expect(m.to).toBeLessThanOrEqual(2.0);
    const photo = media.find((l) => l.src === 'b1/onion.png')!;
    expect(photo.from).toBe(2.0);
    const hook = layers.find((l) => l.type === 'text' && (l as { text: string }).text.startsWith('It takes two keys'))!;
    expect(hook.from).toBe(0);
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
