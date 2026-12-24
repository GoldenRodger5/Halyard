import { mkdtempSync, rmSync, statSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { renderFoley } from './foley.js';
import { pourBeatFoley } from './pourBeatSound.js';

describe('pour beat sound', () => {
  it('keys every cue inside the 9.6 s beat and names each gag once', () => {
    const cues = pourBeatFoley();
    expect(cues.every((c) => c.at >= 0 && c.at + (c.seconds ?? 0) <= 9.6 + 0.01)).toBe(true);
    const count = (k: string) => cues.filter((c) => c.kind === k).length;
    expect([count('pour'), count('gasp'), count('room'), count('gulp')]).toEqual([1, 2, 1, 1]);
    expect(cues.length).toBeGreaterThan(30);
    expect(pourBeatFoley({ treatment: 'editorial' }).length).toBe(cues.length + 1);
  });
  it('synthesizes the new kinds as non-empty files, and cleans up', () => {
    const dir = mkdtempSync(path.join(os.tmpdir(), 'pour-foley-'));
    try {
      const kinds = ['pour', 'splash', 'slosh', 'gasp', 'squeak', 'glug'] as const;
      const out = renderFoley(dir, kinds.map((kind, i) => ({ kind, at: i })));
      expect(out.inputs).toHaveLength(6);
      for (const input of out.inputs) expect(statSync(input.file).size).toBeGreaterThan(1500);
      expect(out.assets.every((a) => a.licence.includes('first-party'))).toBe(true);
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
});
