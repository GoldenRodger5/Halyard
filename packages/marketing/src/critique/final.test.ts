import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { pickFinalFile } from './final.js';

const folderWith = (files: string[], record?: unknown) => {
  const d = mkdtempSync(path.join(tmpdir(), 'final-'));
  for (const f of files) writeFileSync(path.join(d, f), '');
  if (record !== undefined) writeFileSync(path.join(d, 'record.json'), JSON.stringify(record));
  return d;
};

describe('pickFinalFile', () => {
  it('uses record.json final.file (by base name) when several mp4s exist', () => {
    const d = folderWith(['film.mp4', 'film-v2.mp4'], { final: { file: '/Volumes/elsewhere/film-v2.mp4' } });
    expect(pickFinalFile(d)).toMatchObject({ name: 'film-v2.mp4', via: 'record' });
  });
  it('lets --file override the record, and reports the record final beside it', () => {
    const d = folderWith(['film.mp4', 'film-v2.mp4'], { final: { file: 'film-v2.mp4' } });
    expect(pickFinalFile(d, 'film.mp4')).toEqual({ name: 'film.mp4', via: 'override', recordFinal: 'film-v2.mp4' });
  });
  it('takes the only mp4 when there is no record', () => {
    expect(pickFinalFile(folderWith(['only.mp4']))).toEqual({ name: 'only.mp4', via: 'only-mp4' });
  });
  it('never guesses: several mp4s and no record.final fails and lists them', () => {
    const d = folderWith(['b.mp4', 'a.mp4'], { id: 'x' });
    expect(() => pickFinalFile(d)).toThrow(/2 \.mp4 files \(a\.mp4, b\.mp4\).*--file/);
  });
  it('fails clearly when the record names a file that is not there, or --file names a non-mp4', () => {
    const d = folderWith(['a.mp4'], { final: { file: 'gone.mp4' } });
    expect(() => pickFinalFile(d)).toThrow(/names final\.file gone\.mp4.*found: a\.mp4/);
    expect(() => pickFinalFile(d, 'post.txt')).toThrow(/not an \.mp4.*a\.mp4/);
    mkdirSync(path.join(d, 'empty'));
    expect(() => pickFinalFile(path.join(d, 'empty'))).toThrow(/holds no \.mp4/);
  });
});
