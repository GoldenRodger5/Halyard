import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { beforeAll, describe, expect, it } from 'vitest';
import { REPO_ROOT } from '../runContext.js';
import { filmPhone, planPhone, type PhoneShot } from './phone.js';

const dir = mkdtempSync(path.join(tmpdir(), 'phone-'));
const flat = (file: string, background: string, width = 390, height = 844) => sharp({ create: { width, height, channels: 3, background } }).jpeg({ quality: 100 }).toFile(path.join(dir, file));
const shot = (name: string, more: Partial<PhoneShot> = {}) => {
  const file = path.join(dir, name);
  writeFileSync(file, JSON.stringify({ kit: 'kit.json', seconds: 2, ground: 'paper', phones: [{ glass: 0, shows: [{ at: 0, screen: 'green.jpg' }] }], ...more }));
  return file;
};

beforeAll(async () => {
  const font = { file: path.join('packages/marketing/scene3d/fonts/lilita-one.ttf'), weight: 400 };
  writeFileSync(path.join(dir, 'kit.json'), JSON.stringify({ name: 'Try', repo: REPO_ROOT, voice: { neverSays: ['guaranteed'] }, look: { ink: '#111111', paper: '#F4EFE6', hot: '#E9B44C', mark: '#8E1F1C', more: {}, display: font, text: font, accent: font } }));
  await Promise.all([flat('green.jpg', '#2E9E5B'), flat('wide.jpg', '#2E9E5B', 800, 600), flat('other.jpg', '#2E9E5B', 390, 780)]);
  mkdirSync(path.join(dir, 'rec'));
  await Promise.all(['00000', '00001', '00002', '00003'].map((f, i) => flat(`rec/${f}.jpg`, i < 2 ? '#2E9E5B' : '#1144CC')));
  writeFileSync(path.join(dir, 'rec/recording.json'), JSON.stringify({ fps: 30, frames: 4, viewport: { width: 390, height: 844, scale: 1 }, events: [{ frame: 2, kind: 'mark', name: 'opens' }] }));
});

/** The middle of the frame, which is the middle of the screen when the phone faces us. */
const middle = async (file: string) => {
  const { data } = await sharp(readFileSync(file)).extract({ left: 520, top: 940, width: 40, height: 40 }).resize(1, 1).raw().toBuffer({ resolveWithObject: true });
  return [...data];
};

describe('app-phone', () => {
  it("keeps the app's exact colours, whatever the light does", async () => {
    const { file } = await filmPhone(shot('ok.json'), path.join(dir, 'ok'), { stills: [1], samples: 2 });
    (await middle(file)).forEach((v, i) => expect(Math.abs(v - [0x2e, 0x9e, 0x5b][i]!)).toBeLessThanOrEqual(3));
  }, 60_000);

  it('plays a recording from the moment it is told to', async () => {
    const f = shot('rec.json', { phones: [{ glass: 0, shows: [{ at: 0, recording: 'rec', from: 'opens' }] }] });
    const { file } = await filmPhone(f, path.join(dir, 'rec-out'), { stills: [1], samples: 1 });
    const [r, , b] = await middle(file);
    expect(b! - r!).toBeGreaterThan(120);
  }, 60_000);

  it('refuses what would look wrong', async () => {
    const say = (text: string) => ({ words: [{ at: 0, to: 1, text }] });
    await expect(planPhone(shot('a.json', say('Guaranteed dinner')))).rejects.toThrow(/never says/);
    await expect(planPhone(shot('b.json', say('a line far too long for anybody to read on a small telephone screen')))).rejects.toThrow(/too small/);
    await expect(planPhone(shot('c.json', { ground: 'teal' }))).rejects.toThrow(/no colour/);
    await expect(planPhone(shot('d.json', { phones: [{ shows: [{ at: 0, screen: 'wide.jpg' }] }] }))).rejects.toThrow(/not a phone screen/);
    await expect(planPhone(shot('e.json', { phones: [{ shows: [{ at: 0, screen: 'green.jpg' }, { at: 1, screen: 'other.jpg' }] }] }))).rejects.toThrow(/different shape/);
    await expect(planPhone(shot('f.json', { camera: { zoom: 2 } }))).rejects.toThrow(/cannot move/);
    await expect(planPhone(shot('g.json', { words: [{ at: 0, to: 1, text: 'Hello', color: 'hot' }] }))).rejects.toThrow(/too faint/);
  });
});
