import { describe, expect, it } from 'vitest';
import { a1Timeline, b1Timeline, B1_VO, b1TakeOf } from './formats/hybridProofs.js';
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
    expect(plates.length).toBeGreaterThanOrEqual(7);
    expect(new Set(plates.map((l) => JSON.stringify(l.affine))).size).toBe(1);
    expect(plates[0]!.affine).toBeDefined();
  });
});
