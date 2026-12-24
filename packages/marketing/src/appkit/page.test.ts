import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import { filmSeekPage } from './page.js';

const dir = mkdtempSync(path.join(tmpdir(), 'page-'));
const write = (name: string, script: string) => {
  const f = path.join(dir, name);
  writeFileSync(f, `<body style="margin:0"><canvas width="1080" height="1920"></canvas><script>${script}</script></body>`);
  return f;
};

describe('filmSeekPage', () => {
  it('draws the moment it is asked for', async () => {
    const page = write('ok.html', "const c=document.querySelector('canvas').getContext('2d');window.END=1;window.seek=t=>{c.fillStyle=t<0.5?'#f00':'#00f';c.fillRect(0,0,1080,1920)}");
    const { file } = await filmSeekPage(page, path.join(dir, 'out'), { stills: [0.8, 0.2] });
    const [late, early] = await Promise.all(file.split('\n').map((f) => sharp(readFileSync(f)).stats()));
    expect(late!.dominant.b).toBeGreaterThan(200);
    expect(early!.dominant.r).toBeGreaterThan(200);
  });

  it('refuses a page that cannot be asked for a moment', async () => {
    await expect(filmSeekPage(write('bad.html', ''), path.join(dir, 'bad'))).rejects.toThrow(/window.seek/);
  });
});
