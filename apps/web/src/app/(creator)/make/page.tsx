import { STARTERS } from '@/lib/creator/catalog';
import { draftSchema, type Draft } from '@/lib/creator/contract';
import { makerReady } from '@/lib/creator/maker';
import { readSaved } from '@/lib/creator/store';
import { MakeForm } from '../MakeForm';

export const dynamic = 'force-dynamic';

/** `?from=` opens a saved template, idea, prompt, style or character. */
export default async function MakePage({ searchParams }: { searchParams: Promise<{ from?: string }> }) {
  const [{ from }, saved, ready] = await Promise.all([searchParams, readSaved(), makerReady()]);
  const s = saved.find((x) => x.id === from);
  let start: Partial<Draft> | null = STARTERS.find((x) => `start-${x.id}` === from)?.draft ?? null;
  if (s?.kind === 'style') start = { look: `saved:${s.id}` };
  else if (s?.kind === 'character') start = { characters: [s.id] };
  else if (s) { const d = draftSchema.partial().safeParse(s.body.draft ?? {}); start = { ...(d.success ? d.data : {}), words: s.body.draft?.words ?? s.body.words, ...(s.kind === 'template' ? { template: s.name } : {}) }; }
  return <MakeForm key={from ?? ''} start={start} saved={saved.filter((x) => x.kind === 'style' || x.kind === 'character')} ready={ready} />;
}
