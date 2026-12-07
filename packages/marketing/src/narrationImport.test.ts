import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { readNarrationWavs } from './localNarration.js';

const directory = mkdtempSync(path.join(os.tmpdir(), 'halyard-voice-import-test-'));
const wav = Buffer.alloc(46);
wav.write('RIFF', 0); wav.writeUInt32LE(38, 4); wav.write('WAVEfmt ', 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22); wav.writeUInt32LE(24000, 24); wav.writeUInt32LE(48000, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write('data', 36); wav.writeUInt32LE(2, 40);
const wavFile = path.join(directory, 'line.wav'); writeFileSync(wavFile, wav);
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
const script = [{ id: 'method', text: 'Use half by weight.' }];
const manifest = { schema: 1, engine: 'kokoro-onnx', voice: 'af_heart', licence: 'Apache-2.0 model; retained licence receipt', provenance: { licenceReceiptSha256: 'a'.repeat(64) }, lines: [{ ...script[0], file: 'line.wav', sha256: hash(wav) }] };
const save = (name: string, value: unknown) => { const file = path.join(directory, name); writeFileSync(file, JSON.stringify(value)); return file; };

it('binds exact script text and relative WAV bytes to the retained source manifest', () => {
  const file = save('valid.json', manifest), imported = readNarrationWavs(file, script);
  expect(imported.lines[0]!.file).toBe(wavFile);
  expect(imported.manifestSha256).toBe(hash(readFileSync(file)));
  expect(imported.listeningApproval).toBe('outstanding');
});

it('refuses wrong copy, changed audio and duplicate beat identities', () => {
  expect(() => readNarrationWavs(save('copy.json', { ...manifest, lines: [{ ...manifest.lines[0], text: 'Use all of it.' }] }), script)).toThrow(/text differs/);
  expect(() => readNarrationWavs(save('audio.json', { ...manifest, lines: [{ ...manifest.lines[0], sha256: '0'.repeat(64) }] }), script)).toThrow(/bytes\/hash/);
  expect(() => readNarrationWavs(save('duplicate.json', { ...manifest, lines: [manifest.lines[0], manifest.lines[0]] }), [...script, { id: 'payoff', text: 'Done.' }])).toThrow(/unique/);
});
