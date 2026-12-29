import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(__dirname, '../../../..');
const skill = join(root, '.claude/skills/social-media');
const job = (...args: string[]) => execFileSync('python3', [join(skill, 'job.py'), ...args], { encoding: 'utf8', stdio: 'pipe' });

describe('the social-media skill and the site agree', () => {
  it('has a catalog, instructions and templates that fit together', () => {
    expect(job('check').trim()).toBe('fine');
  });

  it('starts every look from a file, command or skill that exists', () => {
    const { looks } = JSON.parse(readFileSync(join(skill, 'catalog.json'), 'utf8')) as { looks: { id: string; start_from: string[] }[] };
    for (const look of looks)
      for (const from of look.start_from) {
        if (from.startsWith('pnpm ')) continue;
        const path = from.startsWith('skill:') ? `.claude/skills/${from.slice(6)}/SKILL.md` : from;
        expect(existsSync(join(root, path)), `${look.id}: ${from}`).toBe(true);
      }
  });

  it('opens a job, and refuses one that claims approval or points outside its folder', () => {
    const dir = join(mkdtempSync(join(tmpdir(), 'post-')), 'v1');
    job('new', dir, '--words', 'A fox who is late', '--platforms', 'tiktok');
    expect(job('check', dir).trim()).toBe('fine');
    writeFileSync(join(dir, 'result.json'), JSON.stringify({ files: [{ platform: 'tiktok', path: '../../secret.mp4' }], not_checked: ['ears'], approved: true }));
    let said = '';
    try {
      job('check', dir);
    } catch (e) {
      said = (e as { stdout: string }).stdout;
    }
    expect(said).toContain('not a file in this folder');
    expect(said).toContain("the owner's to say");
  });
});
