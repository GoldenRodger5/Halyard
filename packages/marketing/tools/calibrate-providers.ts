/**
 * Bounded calibration of the real adapters, through the generation lifecycle and the canonical
 * ledger (2026-12-08). Every call is reserved before it is sent and settles at its actual cost.
 *
 *   tsx packages/marketing/tools/calibrate-providers.ts <omni|review|eleven|geminitts|all> [--ceiling USD]
 *
 * --ceiling (default 4.00) is a hard limit on NEW spend + reservations for this script: it is
 * measured against the ledger total when the script starts. Outputs, job files and one receipt per
 * call go to the calibration folder on the media volume. Identical requests are reused, never
 * paid twice; resume an interrupted video with `pnpm mk jobs resume --store <calibration>/_generations`.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ffprobeMedia, generate, GenerationStore, settleGeneration, type GenerationAdapter, type GenerationRecord, type GenerationRequest } from '../src/generationJobs.js';
import { Ledger } from '../src/ledger.js';
import { elevenLabsTtsAdapter, elevenLabsVoiceParams, geminiOmniVideoAdapter, geminiTtsAdapter, geminiVideoReviewAdapter, rightsForProvider, syncAnswerMeta } from '../src/providerAdapters.js';
import { LEDGER_FILE, SPEND_CAP_USD } from '../src/runContext.js';

const STUDIO = '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio';
const OUT = path.join(STUDIO, 'calibration');
const REF = path.join(STUDIO, 'pip/ref/pip-ref-front-happy.png');
const LINE = 'Cutting an onion takes two enzymes to make you cry. Not one.'; // B1 v2, line 1
const RIGHTS_LINKS = { 'gemini-omni': 'https://ai.google.dev/gemini-api/terms', 'gemini-video-review': 'https://ai.google.dev/gemini-api/terms', 'gemini-tts': 'https://ai.google.dev/gemini-api/terms', 'elevenlabs-tts': 'https://elevenlabs.io/terms-of-use' } as Record<string, string>;
const DOCS = {
  'gemini-omni': ['https://ai.google.dev/gemini-api/docs/omni', 'https://ai.google.dev/gemini-api/docs/background-execution', 'https://ai.google.dev/gemini-api/docs/pricing#gemini-omni-1.2-flash'],
  'gemini-video-review': ['https://ai.google.dev/gemini-api/docs/video-understanding', 'https://ai.google.dev/gemini-api/docs/pricing#gemini-3.8-flash'],
  'gemini-tts': ['https://ai.google.dev/gemini-api/docs/speech-generation', 'https://ai.google.dev/gemini-api/docs/pricing#gemini-3.8-flash-tts'],
  'elevenlabs-tts': ['https://elevenlabs.io/docs/api-reference/text-to-speech/convert-with-timestamps', 'GET https://api.elevenlabs.io/v1/models (lists eleven_v4, 2026-12-08)'],
} as Record<string, string[]>;

const args = process.argv.slice(2);
const which = args[0] ?? 'all';
const ceiling = Number(args[args.indexOf('--ceiling') + 1] || 4);
const ledger = new Ledger(LEDGER_FILE, SPEND_CAP_USD);
const store = new GenerationStore(path.join(OUT, '_generations'));
mkdirSync(OUT, { recursive: true });
const startFile = path.join(OUT, '_ledger-start.json');
if (!existsSync(startFile)) writeFileSync(startFile, JSON.stringify({ at: new Date().toISOString(), spent: ledger.spent(), reserved: ledger.reserved(), cap: ledger.capUsd }, null, 2));
const start = JSON.parse(readFileSync(startFile, 'utf8')) as { spent: number; reserved: number };
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

function guard(estimate: number) {
  const used = ledger.spent() + ledger.reserved() - start.spent - start.reserved;
  if (used + estimate > ceiling) throw new Error(`Calibration ceiling: $${used.toFixed(4)} used + $${estimate.toFixed(4)} would exceed $${ceiling.toFixed(2)}. Nothing was called.`);
}

async function run(name: string, adapter: GenerationAdapter, request: GenerationRequest, estimate: number, ext: string, notes: (r: GenerationRecord) => Record<string, unknown>) {
  guard(estimate);
  let rec = await generate({ store, ledger, adapter, commercialRights: rightsForProvider(request.provider), run: 'calibration-20261208', pollIntervalMs: 10_000, maxPolls: 60 }, request, estimate);
  if (rec.state === 'provenanced') rec = settleGeneration({ store, ledger }, rec.key);
  const file = rec.media ? path.join(OUT, `${name}.${ext}`) : null;
  if (file && rec.media) copyFileSync(rec.media.file, file);
  const { prompt, ...rest } = request;
  const receipt = {
    schema: 1, name, made: new Date().toISOString(), state: rec.state, generationKey: rec.key, operationId: rec.operationId ?? null,
    provider: request.provider, model: request.modelId, version: request.modelVersion, modelEntryId: request.modelEntryId,
    request: { ...rest, prompt, promptSha256: sha(prompt) }, docsChecked: DOCS[request.provider] ?? [],
    cost: { estimateUsd: rec.estimateUsd, actualUsd: rec.settlement?.actualUsd ?? null, source: rec.settlement?.source ?? null, billedUsd: rec.billedUsd ?? null },
    output: file && rec.media ? { file, bytes: rec.media.bytes, sha256: rec.media.sha256, mime: rec.media.mime, ffprobe: rec.media.mime.startsWith('application/') ? null : ffprobeMedia(file) } : null,
    rightsTerms: RIGHTS_LINKS[request.provider], commercialRights: rec.provenance?.commercialRights ?? null, disclosure: 'AI-generated; calibration only, not for publication.',
    error: rec.error ?? null, notes: notes(rec),
    humanReview: 'PENDING: calibration output needs a human look/listen before it counts as production evidence.',
  };
  writeFileSync(path.join(OUT, `${name}.receipt.json`), `${JSON.stringify(receipt, null, 2)}\n`);
  console.log(`${name}: ${rec.state} est $${rec.estimateUsd.toFixed(4)} actual $${rec.settlement?.actualUsd?.toFixed(4) ?? 'n/a'} (${rec.settlement?.source ?? 'unsettled'})${rec.error ? ` | ${rec.error.slice(0, 200)}` : ''}`);
  return rec;
}

const loudness = (file: string) => {
  const out = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i '${file}' -af ebur128=peak=true -f null - 2>&1 | tail -20`], { encoding: 'utf8' });
  return { integratedLufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(out)?.[1]), truePeakDbfs: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(out)?.[1]) };
};

async function main() {
  if (which === 'omni' || which === 'all') {
    const ref = store.putReference(REF);
    await run('omni-i2v-720p', geminiOmniVideoAdapter({ store }), {
      brand: 'recipefix', modelEntryId: 'google-omni-1.2-flash-720p', provider: 'gemini-omni', modelId: 'gemini-omni-1.2-flash', modelVersion: '1.2', mode: 'i2v',
      prompt: 'Animate this exact 2D cartoon character, Pip the egg with the orange headband, keeping the flat illustrated style, outlines, colours and background of the image. Pip does one small happy hop in place, lands, and smiles at the camera. Static camera, no cuts. Sound: one soft cartoon boing as Pip lands, quiet kitchen room tone. No speech, no music, no text.',
      references: [{ sha256: ref.sha256, mime: ref.mime }], aspectRatio: '9:16', seconds: 5, params: { resolution: '720p', audio: true }, purpose: 'calibration',
    }, 0.6, 'mp4', (r) => (r.media ? { loudness: loudness(r.media.file), referenceImage: { file: REF, sha256: ref.sha256, size: '560x560' } } : {}));
  }
  if (which === 'review' || which === 'all') {
    const clip = path.join(OUT, 'omni-i2v-720p.mp4');
    if (!existsSync(clip)) throw new Error('review needs omni-i2v-720p.mp4 first');
    const ref = store.putReference(clip);
    await run('gemini-video-review', geminiVideoReviewAdapter({ store }), {
      brand: 'recipefix', modelEntryId: 'google-video-understanding', provider: 'gemini-video-review', modelId: 'gemini-3.8-flash', modelVersion: '3.8', mode: 'video_review',
      prompt: 'You are reviewing a 5-second AI-generated animation for a cooking channel. Use MM:SS.s timestamps for every observation. 1) Describe every visual event in order. 2) Describe every sound you hear (or state there is none), with timestamps; say whether sound and action are in sync. 3) Character consistency: does the egg character keep the same shape, orange headband with knot, face, blush and outline style in every frame? Note any frame where it changes. 4) Artifacts: morphing, extra limbs, flicker, text, watermarks. 5) Verdict: usable as a short b-roll beat or not, and why. Be specific and terse.',
      references: [{ sha256: ref.sha256, mime: ref.mime }], params: { fps: 2 }, purpose: 'calibration',
    }, 0.05, 'json', (r) => ({ reviewText: (syncAnswerMeta(store, r.key)?.text as string | undefined) ?? null, sampling: 'static, fps 2 (10 frames over 5 s), frames + audio layers; audio is processed at 1 Kbps mono by the provider' }));
  }
  if (which === 'eleven' || which === 'all') {
    await run('elevenlabs-v4-tts', elevenLabsTtsAdapter({ store }), {
      brand: 'recipefix', modelEntryId: 'elevenlabs-v4-voice', provider: 'elevenlabs-tts', modelId: 'eleven_v4', modelVersion: 'v4', mode: 'tts',
      prompt: LINE, params: elevenLabsVoiceParams('ELEVENLABS_VOICE_ID'), purpose: 'calibration',
    }, 0.02, 'mp3', (r) => (r.media ? { loudness: loudness(r.media.file), charactersBilled: syncAnswerMeta(store, r.key)?.characters, wordsPerSecond: Number((LINE.split(/\s+/).length / (r.media.seconds ?? 1)).toFixed(2)), voice: 'account voice ELEVENLABS_VOICE_ID (RecipeFix brand voice; id not recorded)' } : {}));
  }
  if (which === 'geminitts' || which === 'all') {
    await run('gemini-tts', geminiTtsAdapter({ store }), {
      brand: 'recipefix', modelEntryId: 'google-gemini-3.8-flash-tts', provider: 'gemini-tts', modelId: 'gemini-3.8-flash-tts', modelVersion: '3.8', mode: 'tts',
      prompt: LINE, params: { voice: 'Kore', style: 'warm, curious, plain-spoken science narrator' }, purpose: 'calibration',
    }, 0.02, 'wav', (r) => (r.media ? { loudness: loudness(r.media.file), wordsPerSecond: Number((LINE.split(/\s+/).length / (r.media.seconds ?? 1)).toFixed(2)), voice: 'Kore (prebuilt)' } : {}));
  }
  console.log(`calibration new spend $${(ledger.spent() - start.spent).toFixed(4)}, open reservations $${ledger.reserved().toFixed(4)}; ledger total $${ledger.spent().toFixed(4)} of $${ledger.capUsd.toFixed(2)}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
