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

describe('Proof C v2: the live recording rough cut', () => {
  const live = () => import('./formats/hybridProofC.js');
  it('uses ONE genuine recording pinned by hash, cropped never stretched, and no other picture', async () => {
    const m = await live(); const f = m.liveReadyToCookTimeline();
    const media = f.layers.filter((l) => l.type === 'media') as Array<{ src: string; kind: string; from: number; to: number; rect?: number[] }>;
    expect(media).toEqual([{ type: 'media', kind: 'video', src: 'c/live-stage.mp4', from: 0, to: 15.5 }]);
    expect(m.LIVE_SHA256).toBe('2b8fe603b93f556a6c840cab4b4e3fbd4cd45838e6765810d5ba654dace31da3');
    // the stage picture is derived from the pinned file only: four literal spans, each inside the 44.3 s recording, back to back
    expect(m.LIVE_SPANS).toEqual([{ from: 10.0, seconds: 4.0 }, { from: 17.0, seconds: 4.5 }, { from: 30.5, seconds: 3.0 }, { from: 39.0, seconds: 4.0 }]);
    expect(m.LIVE_SPANS.reduce((a, s) => a + s.seconds, 0)).toBe(15.5);
    for (const s of m.LIVE_SPANS) expect(s.from + s.seconds).toBeLessThanOrEqual(44.2);
    const args = m.liveStageArgs('/in.mp4', '/out.mp4');
    const graph = args[args.indexOf('-filter_complex') + 1]!;
    for (const s of ['trim=start=10:duration=4', 'trim=start=17:duration=4.5', 'trim=start=30.5:duration=3', 'trim=start=39:duration=4']) expect(graph).toContain(s);
    expect(graph).toContain('concat=n=4:v=1:a=0'); expect(graph).toContain('overlay=160:330');
    // a crop of 780 x 1428 (rows 130 to 1558: header and tab bar cut) scaled to 760 x 1392: the same aspect, so nothing is stretched
    expect(m.LIVE_CROP).toBe('crop=780:1428:0:130,scale=760:1392:flags=lanczos,setsar=1');
    expect(Math.abs(780 / 1428 - 760 / 1392)).toBeLessThan(0.001);
    expect(args.filter((a) => a === '-an').length + args.filter((a) => a === '-i').length).toBe(1); // one input: only the pinned recording
    expect(args[args.indexOf('-i') + 1]).toBe('/in.mp4');
  });
  it('states the tier split the source states, shows nothing the recording does not, and claims no outcome', async () => {
    const m = await live(); const { layers, end } = m.liveReadyToCookTimeline();
    const t = [...layers.flatMap((l) => (l.type === 'text' ? [l.text] : [])), end.title, ...end.lines.map((l) => (typeof l === 'string' ? l : l.text))].join('\n');
    expect(t).toMatch(/free with an account/); expect(t).toMatch(/missing[\s\S]*Plus/); expect(t).toMatch(/Example kitchen/); expect(t).toMatch(/estimated/);
    expect(t).toMatch(/recorded live on recipefix\.app, 2026-12-09/);
    expect(t).not.toMatch(/no account|without an account|sign.?up free|\$|price|per month|cook mode|timer|adapt(ed|ing)? for|AI|stock|photo/i);
    expect(t).not.toMatch(/Cook now|added to your list|on your list now/);
  });
  it('is 15 to 20 s, claims before the end card, and nothing overlaps: pills sit above the phone, the label below, none touch', async () => {
    const m = await live(); const f = m.liveReadyToCookTimeline();
    expect(f.seconds).toBeGreaterThanOrEqual(15); expect(f.seconds).toBeLessThanOrEqual(20);
    const claim = f.layers.find((l) => l.type === 'text' && /free with an account/.test(l.text)) as { to: number };
    expect(claim.to).toBeLessThanOrEqual(f.end.from);
    const phone = { rect: [160, 330, 760, 1392] }; // where liveStageArgs overlays the recording
    const pills = f.layers.filter((l) => l.type === 'text' && l.bg) as Array<{ from: number; to: number; y: number; size: number; text: string }>;
    expect(pills.length).toBe(5);
    for (const p of pills) { expect(p.y).toBeGreaterThanOrEqual(100); expect(p.y + p.size * 1.3 * p.text.split('\n').length).toBeLessThan(phone.rect[1]!); }
    for (const [i, a] of pills.entries()) for (const b of pills.slice(i + 1)) expect(a.to <= b.from || b.to <= a.from).toBe(true);
    const label = f.layers.find((l) => l.type === 'text' && /recorded live/.test(l.text)) as { y: number };
    expect(label.y).toBeGreaterThanOrEqual(phone.rect[1]! + phone.rect[3]! + 6);
    // the red ring sits inside the phone, only while the "Add missing with Plus" pill is up
    const ring = f.layers.find((l) => l.type === 'rect' && /B3261E/i.test(l.border ?? '')) as { from: number; to: number; x: number; y: number; w: number; h: number };
    const plus = pills.find((p) => /Plus/.test(p.text))!;
    expect(ring.from).toBeGreaterThanOrEqual(plus.from); expect(ring.to).toBeLessThanOrEqual(plus.to);
    expect(ring.x).toBeGreaterThanOrEqual(phone.rect[0]!); expect(ring.x + ring.w).toBeLessThanOrEqual(phone.rect[0]! + phone.rect[2]!);
    expect(ring.y).toBeGreaterThanOrEqual(phone.rect[1]!); expect(ring.y + ring.h).toBeLessThanOrEqual(phone.rect[1]! + phone.rect[3]!);
  });
});
