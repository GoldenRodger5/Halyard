/** Small repairs that let an app's own art sit on a new background. */
import path from 'node:path';
import sharp from 'sharp';

async function pixels(file: string) {
  return sharp(file, { density: 300 }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
}

const apart = (d: Buffer, a: number, b: readonly number[]) => Math.max(Math.abs(d[a]! - b[0]!), Math.abs(d[a + 1]! - b[1]!), Math.abs(d[a + 2]! - b[2]!));

/** The flat colour behind the subject, if most of the picture's edge is one colour. */
function ground(d: Buffer, w: number, h: number): number[] | null {
  const edge: number[] = [];
  for (let x = 0; x < w; x++) edge.push((2 * w + x) * 4, ((h - 3) * w + x) * 4);
  for (let y = 0; y < h; y++) edge.push((y * w + 2) * 4, (y * w + w - 3) * 4);
  const solid = edge.filter((a) => d[a + 3]! > 250);
  if (solid.length < edge.length * 0.6) return null;
  const counts = new Map<string, number>();
  for (const a of solid) {
    const k = [d[a]! >> 3, d[a + 1]! >> 3, d[a + 2]! >> 3].join();
    counts.set(k, (counts.get(k) ?? 0) + 1);
  }
  const k = [...counts].sort((x, y) => y[1] - x[1])[0]![0];
  const first = solid.find((a) => [d[a]! >> 3, d[a + 1]! >> 3, d[a + 2]! >> 3].join() === k)!;
  const c = [d[first]!, d[first + 1]!, d[first + 2]!];
  return solid.filter((a) => apart(d, a, c) < 16).length > edge.length * 0.55 ? c : null;
}

export async function cutLogo(file: string, out: string, lockup: boolean): Promise<string> {
  // A bare mark is an app icon. Its plate is part of it.
  if (lockup) return cutOut(file, out, true);
  await sharp(file, { density: 300 }).png().toFile(out);
  return path.basename(out);
}

/**
 * Removes a flat background. `everywhere` also clears it inside letters, which
 * is right for a logo and wrong for a white fridge on a white wall.
 */
export async function cutOut(file: string, out: string, everywhere: boolean): Promise<string> {
  const { data, info } = await pixels(file);
  const { width: w, height: h } = info;
  const bg = ground(data, w, h);
  if (bg) {
    const [near, far] = everywhere ? [10, 46] : [10, 22];
    const fade = (a: number) => Math.min(1, Math.max(0, (apart(data, a, bg) - near) / (far - near)));
    if (everywhere) {
      for (let a = 0; a < data.length; a += 4) data[a + 3] = Math.round(data[a + 3]! * fade(a));
    } else {
      const seen = new Uint8Array(w * h);
      const todo: number[] = [];
      for (let x = 0; x < w; x++) todo.push(x, (h - 1) * w + x);
      for (let y = 0; y < h; y++) todo.push(y * w, y * w + w - 1);
      while (todo.length) {
        const p = todo.pop()!;
        if (seen[p]) continue;
        seen[p] = 1;
        const k = fade(p * 4);
        data[p * 4 + 3] = Math.round(255 * k);
        if (k >= 1) continue;
        const x = p % w;
        if (x) todo.push(p - 1);
        if (x < w - 1) todo.push(p + 1);
        if (p >= w) todo.push(p - w);
        if (p < (h - 1) * w) todo.push(p + w);
      }
    }
  }
  await sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toFile(out);
  return path.basename(out);
}

/** A soft bank of cloud that repeats sideways, so it can drift for as long as a film needs. */
export async function mist(out: string, colour = '#dfe8ff'): Promise<void> {
  const [w, h] = [720, 256];
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(colour.slice(i, i + 2), 16));
  const hash = (x: number, y: number, k: number) => {
    const n = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453;
    return n - Math.floor(n);
  };
  const smooth = (t: number) => t * t * (3 - 2 * t);
  const cloud = (u: number, v: number) => {
    let sum = 0;
    for (let k = 0, size = 5, gain = 0.5; k < 5; k++, size *= 2, gain *= 0.52) {
      const [x, y] = [u * size, v * size * 0.55];
      const [i, j] = [Math.floor(x), Math.floor(y)];
      const [a, c] = [smooth(x - i), smooth(y - j)];
      const at = (p: number, q: number) => hash(p % size, q, k);
      sum += gain * ((at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - c) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * c);
    }
    return sum;
  };
  const px = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const edge = Math.sin((Math.PI * y) / (h - 1)) ** 1.4;
      const a = Math.max(0, Math.min(1, (cloud(x / w, y / h) * edge - 0.2) * 3));
      px.set([r!, g!, b!, Math.round(a * 255)], (y * w + x) * 4);
    }
  }
  await sharp(px, { raw: { width: w, height: h, channels: 4 } }).png().toFile(out);
}
