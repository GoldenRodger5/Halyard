import { describe, expect, it } from 'vitest';
import { C_SCROLL, K1_SHA256, readyToCookTimeline } from './formats/hybridProofC.js';

describe('Proof C Ready to Cook rough cut', () => {
  const text = (): string => { const { layers, end } = readyToCookTimeline(); return [...layers.flatMap((l) => (l.type === 'text' ? [l.text] : [])), end.title, ...end.lines.map((l) => (typeof l === 'string' ? l : l.text))].join('\n'); };
  it('states the tier split the source states, and nothing the capture does not show', () => {
    const t = text();
    expect(t).toMatch(/free with an account/);
    expect(t).toMatch(/missing[\s\S]*Plus/);
    expect(t).toMatch(/Example kitchen/);
    expect(t).toMatch(/estimated/);
    expect(t).not.toMatch(/no account|without an account|sign.?up free|\$|price|per month|cook mode|timer|adapt(ed|ing)? for|AI/i);
    expect(t).not.toMatch(/Cook now/); // no outcome of the button is claimed
  });
  it('uses one genuine capture, pinned by hash, and no other picture', () => {
    const media = readyToCookTimeline().layers.filter((l) => l.type === 'media') as Array<{ src: string; rect: number[]; dy: Array<[number, number]> }>;
    expect(media.map((m) => m.src)).toEqual(['c/k1-kitchen.png']);
    expect(K1_SHA256).toBe('e0e9323b9fd37ceac04bfb34134a5c19ef69473e1d3dc994c09b0c20d2d316f7');
    const m = media[0]!;
    expect(m.rect[2]).toBe(1080); expect(Math.abs(m.rect[3]! / m.rect[2]! * 1320 - 2868)).toBeLessThan(2); // aspect untouched
    expect(Math.min(...m.dy.map((k) => k[1]))).toBe(-C_SCROLL);
    expect(m.rect[3]! - C_SCROLL).toBeGreaterThanOrEqual(1920); // the scroll never runs past the bottom of the capture
  });
  it('is 15 to 20 seconds with the claims on screen before the end card', () => {
    const f = readyToCookTimeline();
    expect(f.seconds).toBeGreaterThanOrEqual(15); expect(f.seconds).toBeLessThanOrEqual(20);
    expect(f.end.from).toBeLessThan(f.seconds);
    const claim = f.layers.find((l) => l.type === 'text' && /free with an account/.test(l.text)) as { to: number };
    expect(claim.to).toBeLessThanOrEqual(f.end.from);
    // the pills sit below the draft banner (y 24..78) and never overlap one another in time
    const pills = f.layers.filter((l) => l.type === 'text' && l.bg && l.y < 400) as Array<{ from: number; to: number; y: number }>;
    expect(pills.length).toBe(3);
    for (const p of pills) expect(p.y).toBeGreaterThanOrEqual(80);
    for (const [i, a] of pills.entries()) for (const b of pills.slice(i + 1)) expect(a.to <= b.from || b.to <= a.from).toBe(true);
  });
});
