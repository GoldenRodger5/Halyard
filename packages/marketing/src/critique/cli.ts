/* eslint-disable no-console -- a CLI: stdout is its interface */
import { readFileSync } from 'node:fs';
import { type ReviewInput, addReview, assetIdOf, assetVersionOf, briefFor, openFindings, patterns, resolveFinding, resolveFolder, status } from './ops.js';
import { runChecks } from './checks.js';
import { SEVERITIES, type FindingState, STATES, oneOf } from './schema.js';
import { ledgerPath, loadView } from './store.js';

export const LEDGER_COMMANDS = ['add', 'list', 'resolve', 'brief', 'patterns', 'status', 'check'] as const;

/** `critique <run-dir>` is the older viewer review; the ledger subcommands are routed here by name. */
export const isLedgerCommand = (arg: string | undefined): boolean => !!arg && (LEDGER_COMMANDS as readonly string[]).includes(arg);

const USAGE = `usage: pnpm mk critique <add|list|resolve|brief|patterns|status|check> ...
  add <review.json> [--asset <folder>]       append a review (scores + findings) for one asset
  list [--asset X] [--open]                  current findings
  resolve --id F... --state fixed_verified|waived|open --reason "..."
  brief --asset X                            targeted-fix brief: that asset's open findings, worst first
  patterns                                   categories open or raised on 2+ assets (check candidates)
  status                                     per asset: scores, pass, open blockers; campaign readiness
  check <final-folder> [--dry]               run finalHold, coverFrame, frameUse, dashes; append automated findings on fail
  common: --ledger <file> (default $HALYARD_CRITIQUE_LEDGER or /Volumes/T9/Halyard-media/critique-ledger/ledger.jsonl)`;

export function runCritiqueCli(args: string[], out: (s: string) => void = console.log): number {
  const [cmd, ...rest] = args;
  const flag = (n: string) => { const i = rest.indexOf(n); return i >= 0 ? rest[i + 1] : undefined; };
  const has = (n: string) => rest.includes(n);
  const ledger = ledgerPath(flag('--ledger'));
  const positional = rest.filter((a, i) => !a.startsWith('--') && !(i > 0 && rest[i - 1]!.startsWith('--') && !['--open', '--dry'].includes(rest[i - 1]!)));

  if (cmd === 'add') {
    const file = positional[0];
    if (!file) throw new Error(USAGE);
    const input = JSON.parse(readFileSync(file, 'utf8')) as ReviewInput & { assets?: ReviewInput[] };
    const items = input.assets ?? [input];
    for (const item of items) {
      const assetArg = flag('--asset') ?? item.assetId;
      const id = assetIdOf(assetArg);
      let version = item.assetVersion;
      if (!version) version = assetVersionOf(resolveFolder(assetArg));
      const r = addReview(ledger, { ...item, assetId: id }, { version });
      out(`${id}: ${r.addedFindings} findings added, ${r.skipped} already present${r.review ? `; scores ${r.review.total} ${r.review.pass ? 'PASS' : 'FAIL'}` : ''}`);
    }
    return 0;
  }
  if (cmd === 'list') {
    const view = loadView(ledger);
    const asset = flag('--asset');
    const fs = (has('--open') ? openFindings(view, asset && assetIdOf(asset)) : view.findings.filter((f) => !asset || f.assetId === assetIdOf(asset)));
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
    for (const a of s.assets) out(`${a.assetId.padEnd(46)} ${a.scores ? `total ${a.total!.toFixed(1)} ${a.pass ? 'PASS' : 'FAIL'}` : 'no scores     '}  open ${a.openTotal} (blockers ${a.openBlockers}, major ${a.openMajors})  ${a.ready ? 'READY' : 'not ready'}`);
    out(`campaign readiness: ${s.ready} of ${s.reviewed} reviewed assets ready (passing scores, no open blocker or major finding). The full v1 set is 13 videos, 4 carousels, 4 images, 12 text posts.`);
    return 0;
  }
  if (cmd === 'check') {
    const dir = positional[0];
    if (!dir) throw new Error(USAGE);
    const folder = resolveFolder(dir);
    const assetId = assetIdOf(dir);
    const version = assetVersionOf(folder);
    const { results } = runChecks(folder);
    for (const r of results) out(`${r.passed ? 'PASS' : 'FAIL'} ${r.check}: ${r.detail}`);
    const failed = results.filter((r) => !r.passed);
    if (failed.length && !has('--dry')) {
      const reviewId = `automated-check-${version.sha256.slice(0, 8)}`;
      const r = addReview(ledger, {
        assetId, reviewId, reviewerKind: 'automated',
        findings: failed.map((f) => ({ dimension: f.dimension, category: f.category, severity: oneOf(SEVERITIES, f.severity, 'severity'), ...(f.timestampSec !== undefined ? { timestampSec: f.timestampSec } : {}), detail: `[${f.check}] ${f.detail}`, requestedFix: f.requestedFix })),
      }, { version });
      out(`${assetId}: ${failed.length} failed; ${r.addedFindings} automated findings appended, ${r.skipped} already on file`);
    } else out(`${assetId}: ${failed.length ? `${failed.length} failed (dry run, nothing written)` : 'all checks passed'}`);
    return failed.length ? 2 : 0;
  }
  out(USAGE);
  return 1;
}
