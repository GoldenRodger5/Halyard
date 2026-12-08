/* eslint-disable no-console -- a CLI: stdout is its interface */
import { readFileSync } from 'node:fs';
import { MEDIA_ROOT, type ReviewInput, addReview, applyWaivers, assetIdOf, briefFor, openCheckFinding, openFindings, patterns, recordCheckRun, resolveFinding, resolveFolder, status } from './ops.js';
import { folderKind, folderVersion, runFolderChecks } from './folder.js';
import { SEVERITIES, type FindingState, STATES, oneOf } from './schema.js';
import { DEFAULT_GALLERY_DIR, writeGallery } from './gallery.js';
import { ledgerPath, loadView } from './store.js';
import { buildOwnerAttestation } from './ownerAttestation.js';

export const LEDGER_COMMANDS = ['add', 'list', 'resolve', 'brief', 'patterns', 'status', 'check', 'gallery', 'attest'] as const;

/** `critique <run-dir>` is the older viewer review; the ledger subcommands are routed here by name. */
export const isLedgerCommand = (arg: string | undefined): boolean => !!arg && (LEDGER_COMMANDS as readonly string[]).includes(arg);

const USAGE = `usage: pnpm mk critique <add|list|resolve|brief|patterns|status|check|gallery|attest> ...
  add <review.json> [--asset <folder>]       append a review (scores + findings) for one asset
  list [--asset X] [--open] [--all]          current findings (superseded ones are hidden unless --all)
  resolve --id F... --state fixed_verified|waived|superseded|open --reason "..."
  brief --asset X                            targeted-fix brief: open findings, current version first, worst first
  patterns                                   categories open or raised on 2+ assets (check candidates)
  status                                     per asset: scores, open defects, awaiting owner, readiness (ready_for_owner, approved)
  check <folder> [--file <name>] [--phrases <file>] [--dry]  video folder: finalHold, coverFrame, frameUse, dashes, visibleText, disclosureSize on the current final (record.json final.file, else --file, else the only mp4);
                                              slide folder (png, no mp4): dashes, visibleText, frameUse; numbered posts (post.txt [x01]): xPosts.
                                              Appends automated findings on fail, supersedes older-version ones
  attest --asset X [--copy-file <post.txt>] [--version <sha256>]  print the signed owner attestation (JSON) the publish path requires; refuses unless the OWNER's review cleared the
                                              current bytes with no automated waiver. EVERY approved hash is computed from the asset folder: its own files, the ig-jpeg/derivation.json
                                              JPEGs proven to come from them, and the exact copy. --sha is refused. --version only asserts the expected version. Key: $HALYARD_PUBLICATION_APPROVAL_KEY. Never publishes.
  gallery [--out <dir>]                      write index.html: the owner review gallery, every campaign slot in posting order (default out /Volumes/T9/Halyard-media/claude-20261208-owner-gallery/)
  common: --ledger <file> (default $HALYARD_CRITIQUE_LEDGER or /Volumes/T9/Halyard-media/critique-ledger/ledger.jsonl)`;

export function runCritiqueCli(args: string[], out: (s: string) => void = console.log): number {
  const [cmd, ...rest] = args;
  const flag = (n: string) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : undefined; };
  const has = (n: string) => rest.includes(n);
  const ledger = ledgerPath(flag('--ledger'));
  const positional = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1]!.startsWith('--') && !['--open', '--dry', '--all'].includes(rest[i - 1]!)));

  if (cmd === 'add') {
    const file = positional[0];
    if (!file) throw new Error(USAGE);
    const input = JSON.parse(readFileSync(file, 'utf8')) as ReviewInput & { assets?: ReviewInput[] };
    const items = input.assets ?? [input];
    for (const item of items) {
      const assetArg = flag('--asset') ?? item.assetId;
      const id = assetIdOf(assetArg);
      let version = item.assetVersion;
      if (!version) {
        // the same resolution `check` uses, so slide, image and post folders (no .mp4) get a version too
        const folder = resolveFolder(assetArg);
        version = folderVersion(folder, folderKind(folder, flag('--file')), flag('--file'));
      }
      const r = addReview(ledger, { ...item, assetId: id }, { version });
      out(`${id}: ${r.addedFindings} findings added, ${r.skipped} already present${r.review ? `; scores ${r.review.total} ${r.review.pass ? 'PASS' : 'FAIL'}` : ''}`);
    }
    return 0;
  }
  if (cmd === 'attest') {
    const asset = flag('--asset');
    const copyFile = flag('--copy-file');
    // Every approved hash is COMPUTED from the asset folder (its files, the proven Instagram JPEG derivatives, the copy).
    if (rest.includes('--sha')) throw new Error('--sha is refused: an attestation covers only hashes computed from the asset folder, never ones a caller supplies.');
    if (!asset) throw new Error(USAGE);
    const attestation = buildOwnerAttestation(loadView(ledger), assetIdOf(asset), {
      folder: resolveFolder(asset),
      copy: copyFile ? readFileSync(copyFile, 'utf8') : undefined,
      expectVersionSha256: flag('--version'),
    }, process.env.HALYARD_PUBLICATION_APPROVAL_KEY);
    out(JSON.stringify(attestation, null, 2));
    return 0;
  }
  if (cmd === 'list') {
    const view = loadView(ledger);
    const asset = flag('--asset');
    const fs = has('--open') ? openFindings(view, asset && assetIdOf(asset)) : view.findings.filter((f) => (!asset || f.assetId === assetIdOf(asset)) && (has('--all') || f.state !== 'superseded'));
    for (const f of fs) out(`${f.id} ${f.state.padEnd(14)} ${f.severity.padEnd(7)} ${f.category.padEnd(24)} ${f.assetId} @${f.timestampSec ?? '-'}  ${f.detail.slice(0, 90)}`);
    out(`${fs.length} findings`);
    return 0;
  }
  if (cmd === 'resolve') {
    const id = flag('--id'); const state = flag('--state');
    if (!id || !state) throw new Error(USAGE);
    const f = resolveFinding(ledger, id, oneOf(STATES, state, '--state') as FindingState, flag('--reason'));
    out(`${f.id} is now ${f.state}${f.stateReason ? ` (${f.stateReason})` : ''}`);
    return 0;
  }
  if (cmd === 'brief') {
    const asset = flag('--asset');
    if (!asset) throw new Error(USAGE);
    out(briefFor(loadView(ledger), assetIdOf(asset)));
    return 0;
  }
  if (cmd === 'patterns') {
    const rows = patterns(loadView(ledger));
    if (!rows.length) out('no open or repeated categories');
    for (const r of rows) out(`${r.category.padEnd(24)} assets ${r.distinctAssets}  findings ${r.findings}  open ${r.open}  ${r.repeat ? 'REPEAT' : 'single'}  ${r.coveredBy ? `check: ${r.coveredBy}` : 'no automated check yet'}  [${r.assets.join(', ')}]`);
    return 0;
  }
  if (cmd === 'status') {
    const s = status(loadView(ledger));
    out(`${'asset'.padEnd(46)} ${'scores'.padEnd(15)} ${'open defects'.padEnd(26)} ${'awaiting owner'.padEnd(14)} ${'checks'.padEnd(7)} readiness`);
    for (const a of s.assets) out(`${a.assetId.padEnd(46)} ${(a.scores ? `${a.total!.toFixed(1)} ${a.pass ? 'PASS' : 'FAIL'}` : 'no scores').padEnd(15)} ${`${a.openTotal} (blockers ${a.openBlockers}, major ${a.openMajors})`.padEnd(26)} ${String(a.awaitingOwner).padEnd(14)} ${a.checks.replace('_', ' ').padEnd(7)} ${a.level}`);
    out(`campaign readiness: ${s.readyForOwner} of ${s.reviewed} reviewed assets ready_for_owner (passing scores, automated checks pass on the current version, no open blocker or major apart from owner gates), ${s.approved} approved (owner gates resolved too). The full v1 set is 13 videos, 4 carousels, 4 images, 12 text posts.`);
    return 0;
  }
  if (cmd === 'gallery') {
    const outDir = flag('--out') ?? DEFAULT_GALLERY_DIR;
    const { file, summary } = writeGallery(loadView(ledger), { outDir, ledgerPath: ledger, mediaRoot: MEDIA_ROOT });
    const t = summary.total;
    out(`wrote ${file}`);
    for (const r of summary.byType) out(`${r.type.padEnd(9)} plan ${String(r.plan).padStart(2)}  in page ${String(r.slots).padStart(2)}  ready ${String(r.ready).padStart(2)}  not ready ${String(r.notReady).padStart(2)}`);
    out(`${'total'.padEnd(9)} plan ${String(t.plan).padStart(2)}  in page ${String(t.slots).padStart(2)}  ready ${String(t.ready).padStart(2)}  not ready ${String(t.notReady).padStart(2)}; ${summary.filmsToListenTo} films still to listen to`);
    return 0;
  }
  if (cmd === 'check') {
    const dir = positional[0];
    if (!dir) throw new Error(USAGE);
    const folder = resolveFolder(dir);
    const assetId = assetIdOf(dir);
    const run = runFolderChecks(folder, { file: flag('--file'), phrasesFile: flag('--phrases') });
    const { picked, version, label } = run;
    // a failure a reviewer waived for this exact version (an OCR false positive) counts as a pass; a new version is checked afresh
    const results = applyWaivers(loadView(ledger), assetId, version, run.results);
    out(`checking ${label}`);
    if (picked && picked.via === 'override' && picked.recordFinal && picked.recordFinal !== picked.name && !has('--dry')) throw new Error(`--file ${picked.name} is not record.json final.file (${picked.recordFinal}); refusing to write to the ledger. Use --dry to look, or fix record.json.`);
    for (const r of results) out(`${r.passed ? 'PASS' : 'FAIL'} ${r.check}: ${r.detail}`);
    const failed = results.filter((r) => !r.passed);
    if (has('--dry')) { out(`${assetId}: ${failed.length ? `${failed.length} failed` : 'all checks passed'} (dry run, nothing written)`); return failed.length ? 2 : 0; }
    let line = `${assetId}: ${failed.length ? `${failed.length} failed` : 'all checks passed'}`;
    const view0 = loadView(ledger);
    const fresh = failed.filter((f) => !openCheckFinding(view0, assetId, version, f.check));
    if (failed.length) {
      const reviewId = `automated-check-${version.sha256.slice(0, 8)}`;
      const r = addReview(ledger, {
        assetId, reviewId, reviewerKind: 'automated',
        findings: fresh.map((f) => ({ dimension: f.dimension, category: f.category, severity: oneOf(SEVERITIES, f.severity, 'severity'), ...(f.timestampSec !== undefined ? { timestampSec: f.timestampSec } : {}), detail: `[${f.check}] ${f.detail}`, requestedFix: f.requestedFix })),
      }, { version });
      line += `; ${r.addedFindings} automated findings appended, ${failed.length - fresh.length + r.skipped} already on file`;
    }
    const { superseded } = recordCheckRun(ledger, assetId, version, results.map((r) => ({ check: r.check, passed: r.passed, ...(r.method ? { method: r.method } : {}) })));
    for (const x of superseded) out(`superseded ${x.id}: ${x.reason}`);
    out(`${line}; ${superseded.length} older-version findings superseded`);
    return failed.length ? 2 : 0;
  }
  out(USAGE);
  return 1;
}
