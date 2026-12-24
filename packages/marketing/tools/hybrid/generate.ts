/**
 * Paid generation for the two hybrid proofs (2026-12-08), through the generation lifecycle and the canonical
 * ledger only: reserve -> dispatch -> verify -> settle (or release). Nothing here accepts an output: takes are
 * settled and screened; a person accepts. Purpose is `calibration` (candidate generation), never `production`.
 *
 *   tsx packages/marketing/tools/hybrid/generate.ts a1 [--shots s0506,s09,s10] [--takes 1,2,3] [--res 720p|1080p]
 *   tsx packages/marketing/tools/hybrid/generate.ts review <take-name> [...]        Gemini video+audio screen of a take
 *   tsx packages/marketing/tools/hybrid/generate.ts b1-tts                           ElevenLabs v4 + Gemini TTS narration
 *   tsx packages/marketing/tools/hybrid/generate.ts b1-fix --line l2 --tag a --spoken "..."  ONE ElevenLabs line re-spoken (respelling), same voice and settings, taken as b1-el-brand-<line>fix<tag>
 *   tsx packages/marketing/tools/hybrid/generate.ts reject <take-name> --reason "..." record a producer rejection
 *   common: --ceiling USD (default 18, hard limit on new spend + open reservations since this lane's first run)
 *
 * Identical requests are reused and never paid twice. An interrupted video resumes with
 * `pnpm mk jobs resume --store <A1>/production/_generations`.
 */
import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { ffprobeMedia, generate, GenerationStore, reviewGeneration, settleGeneration, type GenerationAdapter, type GenerationRecord, type GenerationRequest } from '../../src/generationJobs.js';
import { Ledger } from '../../src/ledger.js';
import { elevenLabsTtsAdapter, elevenLabsVoiceParams, geminiOmniVideoAdapter, geminiTtsAdapter, geminiVideoReviewAdapter, rightsForProvider, syncAnswerMeta } from '../../src/providerAdapters.js';
import { LEDGER_FILE, SPEND_CAP_USD } from '../../src/runContext.js';
import { A1_PAID_SHOTS, B1_NARRATION, B1_TTS_VOICES, NO_SPEECH } from './plan.js';

const STUDIO = '/Volumes/T9/Halyard-media/claude-20261208-hybrid-studio';
const A1 = path.join(STUDIO, 'A1-the-note/production');
const B1 = path.join(STUDIO, 'B1-onion-second-key/production');
const LANE_START = process.env.HYBRID_LANE_START ?? path.join(STUDIO, '_agent2-ledger-start.json');
const PRODUCER = 'agent2-creative-director';

const args = process.argv.slice(2);
const cmd = args[0];
const flag = (name: string) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const ceiling = Number(flag('--ceiling') ?? 18);
const ledger = new Ledger(LEDGER_FILE, SPEND_CAP_USD);
if (!existsSync(LANE_START)) writeFileSync(LANE_START, JSON.stringify({ at: new Date().toISOString(), spent: ledger.spent(), reserved: ledger.reserved(), cap: ledger.capUsd, ceiling }, null, 2));
const start = JSON.parse(readFileSync(LANE_START, 'utf8')) as { spent: number; reserved: number };
const sha = (b: Buffer | string) => createHash('sha256').update(b).digest('hex');

/** Conservative: any spend on the shared ledger since this lane started counts against this lane's ceiling. */
function guard(estimate: number) {
  const used = ledger.spent() + ledger.reserved() - start.spent - start.reserved;
  if (used + estimate > ceiling) throw new Error(`Lane ceiling: $${used.toFixed(4)} used + $${estimate.toFixed(4)} would exceed $${ceiling.toFixed(2)}. Nothing was called.`);
}

const loudness = (file: string) => {
  const out = execFileSync('sh', ['-c', `ffmpeg -hide_banner -nostats -i '${file}' -af ebur128=peak=true -f null - 2>&1 | tail -20`], { encoding: 'utf8' });
  return { integratedLufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(out)?.[1]), truePeakDbfs: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(out)?.[1]) };
};

async function run(dir: string, name: string, adapter: GenerationAdapter, request: GenerationRequest, estimate: number, ext: string, extra: (r: GenerationRecord) => Record<string, unknown> = () => ({})) {
  const store = new GenerationStore(path.join(dir, '_generations'));
  guard(estimate);
  let rec = await generate({ store, ledger, adapter, commercialRights: rightsForProvider(request.provider), run: 'hybrid-proofs-20261208', pollIntervalMs: 10_000, maxPolls: 90 }, request, estimate);
  if (rec.state === 'provenanced') rec = settleGeneration({ store, ledger }, rec.key);
  mkdirSync(path.join(dir, 'takes'), { recursive: true });
  const file = rec.media ? path.join(dir, 'takes', `${name}.${ext}`) : null;
  if (file && rec.media) copyFileSync(rec.media.file, file);
  const { prompt, ...rest } = request;
  const receipt = {
    schema: 1, name, made: new Date().toISOString(), state: rec.state, generationKey: rec.key, operationId: rec.operationId ?? null,
    provider: request.provider, model: request.modelId, version: request.modelVersion, modelEntryId: request.modelEntryId,
    request: { ...rest, prompt, promptSha256: sha(prompt) },
    cost: { estimateUsd: rec.estimateUsd, actualUsd: rec.settlement?.actualUsd ?? null, source: rec.settlement?.source ?? null },
    output: file && rec.media ? { file, bytes: rec.media.bytes, sha256: rec.media.sha256, mime: rec.media.mime, ffprobe: rec.media.mime.startsWith('application/') ? null : ffprobeMedia(file) } : null,
    commercialRights: rec.provenance?.commercialRights ?? null, error: rec.error ?? null, ...extra(rec),
    humanAcceptance: 'PENDING: a person must accept this take before it counts as production evidence.',
  };
  writeFileSync(path.join(dir, 'takes', `${name}.receipt.json`), `${JSON.stringify(receipt, null, 2)}\n`);
  console.log(`${name}: ${rec.state} est $${rec.estimateUsd.toFixed(4)} actual $${rec.settlement?.actualUsd?.toFixed(4) ?? 'n/a'}${rec.error ? ` | ${rec.error.slice(0, 160)}` : ''}`);
  return rec;
}

async function a1() {
  const want = (flag('--shots') ?? 's0506,s09,s10').split(',');
  const takes = (flag('--takes') ?? '1,2,3').split(',').map(Number);
  const res = flag('--res') ?? '720p';
  const perSecond = res === '1080p' ? 0.104 : 0.0695;
  const store = new GenerationStore(path.join(A1, '_generations'));
  const jobs: Array<Promise<GenerationRecord>> = [];
  for (const shot of A1_PAID_SHOTS.filter((s) => want.includes(s.id))) {
    const frame = path.join(A1, 'frames', shot.startFrame);
    const ref = store.putReference(frame);
    const end = shot.endFrame ? store.putReference(path.join(A1, 'frames', shot.endFrame)) : null;
    for (const take of takes) {
      const name = `${shot.id}-${res}-t${take}`;
      jobs.push(run(A1, name, geminiOmniVideoAdapter({ store }), {
        brand: 'recipefix', modelEntryId: res === '1080p' ? 'google-omni-1.2-flash-1080p' : 'google-omni-1.2-flash-720p', provider: 'gemini-omni', modelId: 'gemini-omni-1.2-flash', modelVersion: '1.2', mode: 'i2v',
        prompt: `${shot.prompt} ${NO_SPEECH}`, references: [{ sha256: ref.sha256, mime: ref.mime }, ...(end ? [{ sha256: end.sha256, mime: end.mime }] : [])], aspectRatio: '9:16', seconds: shot.seconds,
        params: { resolution: res, audio: true, attempt: take, shot: shot.id }, purpose: 'calibration',
      }, Number((perSecond * shot.seconds * 1.6 + 0.02).toFixed(4)), 'mp4', (r) => ({ shot: shot.id, take, startFrame: { file: frame, sha256: ref.sha256 }, ...(r.media ? { loudness: loudness(r.media.file) } : {}) })));
      await new Promise((r) => setTimeout(r, 1500));
    }
  }
  const settled = await Promise.allSettled(jobs);
  for (const s of settled) if (s.status === 'rejected') console.log(`job error: ${String(s.reason).slice(0, 300)}`);
}

async function review() {
  const store = new GenerationStore(path.join(A1, '_generations'));
  for (const name of args.slice(1).filter((a) => !a.startsWith('--'))) {
    const clip = path.join(A1, 'takes', `${name}.mp4`);
    const ref = store.putReference(clip);
    const shot = A1_PAID_SHOTS.find((s) => name.startsWith(s.id))!;
    await run(A1, `${name}.review`, geminiVideoReviewAdapter({ store }), {
      brand: 'recipefix', modelEntryId: 'google-video-understanding', provider: 'gemini-video-review', modelId: 'gemini-3.8-flash', modelVersion: '3.8', mode: 'video_review',
      prompt: `You are screening an AI-generated animation take for a wordless cartoon short. Intended action: ${shot.intent} Use SS.s timestamps. 1) Every visual event in order. 2) Every sound (or none), with timestamps; flag ANY human vocal sound, speech, grunt, laugh or breath. 3) Identity: does the egg character keep the same egg shape, orange headband with knot on his right, dot eyes, blush, ink outline, cream mitten hands, in every frame? List frames where it changes. 4) Props: list any object that appears that was not in the first frame (utensils, brushes, spoons, text, extra characters), with timestamps. 5) Geometry and continuity: does the fridge keep its layout (top freezer, handles left, hinge right) and do doors move physically? 6) Motion: natural or janky/morphing? 7) Does the intended action happen? Verdict line: USABLE or REJECT with the main reason. Be terse.`,
      references: [{ sha256: ref.sha256, mime: ref.mime }], params: { fps: 4 }, purpose: 'calibration',
    }, 0.05, 'json', (r) => ({ reviewText: (syncAnswerMeta(store, r.key)?.text as string | undefined) ?? null }));
  }
}

async function reject() {
  const name = args[1]!;
  const reason = flag('--reason');
  if (!reason) throw new Error('--reason is required');
  const dir = name.startsWith('b1') ? B1 : A1;
  const store = new GenerationStore(path.join(dir, '_generations'));
  const receipt = JSON.parse(readFileSync(path.join(dir, 'takes', `${name}.receipt.json`), 'utf8')) as { generationKey: string };
  const rec = reviewGeneration({ store, ledger }, receipt.generationKey, { verdict: 'rejected', reviewer: PRODUCER, reason });
  console.log(`${name}: ${rec.review?.verdict} (${rec.state})`);
}

async function b1tts() {
  const store = new GenerationStore(path.join(B1, '_generations'));
  mkdirSync(B1, { recursive: true });
  const text = B1_NARRATION.map((l) => l.text).join('\n');
  writeFileSync(path.join(B1, 'narration-text.txt'), `${text}\n`);
  const only = flag('--voices')?.split(',');
  for (const voice of B1_TTS_VOICES.filter((v) => !only || only.includes(v.id))) {
    for (const line of flag('--lines') ? B1_NARRATION.filter((l) => flag('--lines')!.split(',').includes(l.id)) : B1_NARRATION) {
      const name = `b1-${voice.id}-${line.id}`;
      if (voice.provider === 'elevenlabs-tts') {
        await run(B1, name, elevenLabsTtsAdapter({ store }), {
          brand: 'recipefix', modelEntryId: 'elevenlabs-v4-voice', provider: 'elevenlabs-tts', modelId: 'eleven_v4', modelVersion: 'v4', mode: 'tts',
          prompt: voice.ssml ? voice.ssml(line.spoken) : line.spoken, params: { ...elevenLabsVoiceParams(voice.voiceEnv!), line: line.id }, purpose: 'calibration',
        }, Number(((line.spoken.length / 1000) * 0.22 + 0.005).toFixed(4)), 'mp3', (r) => (r.media ? { loudness: loudness(r.media.file), alignment: syncAnswerMeta(store, r.key)?.alignment ?? null, line: line.id, voice: voice.id } : {}));
      } else {
        await run(B1, name, geminiTtsAdapter({ store }), {
          brand: 'recipefix', modelEntryId: 'google-gemini-3.8-flash-tts', provider: 'gemini-tts', modelId: 'gemini-3.8-flash-tts', modelVersion: '3.8', mode: 'tts',
          prompt: line.spoken, params: { voice: voice.voice!, style: voice.style!, line: line.id }, purpose: 'calibration',
        }, 0.01, 'wav', (r) => (r.media ? { loudness: loudness(r.media.file), line: line.id, voice: voice.id } : {}));
      }
    }
  }
}

/** Re-speaks ONE line with the same brand voice and settings as the final, with a respelling of a hard term. A new variant is a new request: never a retry of a submit_unknown. */
async function b1fix() {
  const lineId = flag('--line'), tag = flag('--tag'), spoken = flag('--spoken');
  if (!lineId || !tag || !spoken) throw new Error('--line, --tag and --spoken are required');
  const line = B1_NARRATION.find((l) => l.id === lineId);
  if (!line) throw new Error(`no line ${lineId}`);
  const store = new GenerationStore(path.join(B1, '_generations'));
  const voice = B1_TTS_VOICES.find((v) => v.id === 'el-brand')!;
  await run(B1, `b1-el-brand-${lineId}fix${tag}`, elevenLabsTtsAdapter({ store }), {
    brand: 'recipefix', modelEntryId: 'elevenlabs-v4-voice', provider: 'elevenlabs-tts', modelId: 'eleven_v4', modelVersion: 'v4', mode: 'tts',
    prompt: spoken, params: { ...elevenLabsVoiceParams(voice.voiceEnv!), line: lineId, fix: tag }, purpose: 'calibration',
  }, Number(((spoken.length / 1000) * 0.22 + 0.005).toFixed(4)), 'mp3', (r) => (r.media ? { loudness: loudness(r.media.file), alignment: syncAnswerMeta(store, r.key)?.alignment ?? null, line: lineId, voice: voice.id, captionText: line.text, spokenAs: spoken } : {}));
}

async function main() {
  if (cmd === 'a1') await a1();
  else if (cmd === 'review') await review();
  else if (cmd === 'reject') await reject();
  else if (cmd === 'b1-tts') await b1tts();
  else if (cmd === 'b1-fix') await b1fix();
  else throw new Error('usage: generate.ts a1|review|reject|b1-tts|b1-fix');
  const used = ledger.spent() + ledger.reserved() - start.spent - start.reserved;
  console.log(`lane: new spend+reserved $${used.toFixed(4)} of $${ceiling.toFixed(2)}; ledger $${ledger.spent().toFixed(4)} of $${ledger.capUsd.toFixed(2)}`);
}

main().catch((e) => { console.error(e instanceof Error ? e.message : e); process.exitCode = 1; });
