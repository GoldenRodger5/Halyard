/* eslint-disable no-console -- a CLI: stdout is its interface */
/**
 * `pnpm mk jobs <list|resume|reconcile|abandon>`: operate the durable generation jobs.
 *
 *   jobs list [--store DIR]                         every job: state, provider, brand, estimate vs actual
 *   jobs resume [--store DIR]                       poll/download/verify persisted operations; never resubmits
 *   jobs reconcile KEY --evidence "..." (--found OPERATION_ID | --not-submitted | --lost-billed USD)
 *   jobs abandon KEY --reason "..."                 release the reservation of a job that was never sent
 *
 * The store defaults to `_generations` beside the canonical ledger.
 */
import path from 'node:path';
import { abandonUndispatched, GenerationStore, reconcileSubmitUnknown, resumeGenerations, type GenerationRecord } from './generationJobs.js';
import { Ledger } from './ledger.js';
import { providerAdapters, rightsForProvider } from './providerAdapters.js';
import { LEDGER_FILE, SPEND_CAP_USD } from './runContext.js';

const line = (r: GenerationRecord) =>
  `${r.key.slice(0, 16)} ${r.state.padEnd(15)} ${r.request.provider}/${r.request.modelId} ${r.request.brand} ${r.request.mode} est $${r.estimateUsd.toFixed(4)}` +
  `${r.settlement ? ` actual $${r.settlement.actualUsd.toFixed(4)} (${r.settlement.source})` : ''}${r.operationId ? ` op ${r.operationId}` : ''}${r.error ? ` | ${r.error.slice(0, 120)}` : ''}`;

export async function jobsCommand(rest: string[]): Promise<void> {
  const flag = (name: string) => { const i = rest.indexOf(name); return i >= 0 ? rest[i + 1] : undefined; };
  const [sub, key] = rest;
  const ledger = new Ledger(LEDGER_FILE, SPEND_CAP_USD);
  const store = new GenerationStore(flag('--store') ?? path.join(path.dirname(LEDGER_FILE), '_generations'));
  const full = (k: string | undefined) => {
    const match = store.all().filter((r) => k && r.key.startsWith(k));
    if (match.length !== 1) throw new Error(`Key prefix ${k ?? '(none)'} matches ${match.length} jobs.`);
    return match[0]!.key;
  };
  if (sub === 'list') {
    const all = store.all().sort((a, b) => a.history[0]!.at.localeCompare(b.history[0]!.at));
    for (const r of all) console.log(line(r));
    console.log(`${all.length} jobs; ledger spent $${ledger.spent().toFixed(4)}, reserved $${ledger.reserved().toFixed(4)}, cap $${ledger.capUsd.toFixed(2)}`);
    return;
  }
  if (sub === 'resume') {
    const out = await resumeGenerations({ store, ledger, adapters: providerAdapters({ store }), rightsFor: (r) => rightsForProvider(r.request.provider) });
    for (const r of out) console.log(line(r));
    console.log(`${out.length} jobs advanced; nothing was resubmitted.`);
    return;
  }
  if (sub === 'reconcile') {
    const evidence = flag('--evidence') ?? '';
    const found = flag('--found');
    const lost = flag('--lost-billed');
    const resolution = found ? { found: { operationId: found }, evidence }
      : rest.includes('--not-submitted') ? { notSubmitted: true as const, evidence }
      : lost !== undefined ? { lostButBilled: { usd: Number(lost) }, evidence }
      : null;
    if (!resolution) throw new Error('reconcile needs --found OPERATION_ID, --not-submitted or --lost-billed USD, and --evidence.');
    console.log(line(reconcileSubmitUnknown({ store, ledger }, full(key), resolution)));
    return;
  }
  if (sub === 'abandon') {
    console.log(line(abandonUndispatched({ store, ledger }, full(key), flag('--reason') ?? '')));
    return;
  }
  console.log('usage: pnpm mk jobs <list|resume|reconcile KEY --evidence ... (--found OP | --not-submitted | --lost-billed USD)|abandon KEY --reason ...> [--store DIR]');
  process.exitCode = 1;
}
