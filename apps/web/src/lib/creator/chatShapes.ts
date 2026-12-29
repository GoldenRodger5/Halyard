/** What the chat can put on screen beside its words. Safe in the browser. */
import { z } from 'zod';
import { draftSchema, EMPTY_DRAFT, PLATFORMS, type Draft } from './contract';
import { isFilm, KINDS, kindOf, LOOKS, TELLERS, VOICES } from './catalog';

const text = (max: number) => z.string().trim().max(max);
export const ideasSchema = z.object({
  ideas: z.array(z.object({ title: text(120), pitch: text(700), style: text(300), kind: text(120), seconds: z.number().nullish(), why: text(300).optional() })).min(1).max(6),
});
export const planSchema = z.object({
  title: text(120), app: z.string().nullish(), platforms: z.array(z.string()).default([]), kind: text(120), seconds: z.number().nullish(),
  look: z.string().nullish(), style: text(2000), words: text(4000), voice: text(400).nullish(),
  scenes: z.array(z.object({ time: text(40).optional(), shows: text(600), says: text(600).optional(), drawing: z.string().max(6000).optional() })).max(12).default([]),
  original: z.object({ asked: text(300), made: text(500) }).nullish(),
});
export type ChatIdeas = z.output<typeof ideasSchema>;
export type ChatPlan = z.output<typeof planSchema>;
/** `failed` marks an answer that never came; its words say why. It is kept so whoever left finds out. */
export type Shown = ({ what: 'ideas' } & ChatIdeas) | ({ what: 'plan' } & ChatPlan) | { what: 'failed' };
/** An answer may take this long before it counts as lost. A little over what the server allows itself. */
export const ANSWER_SECONDS = 330;
export interface ChatMessage { id: number; role: 'user' | 'assistant'; body: string; shown: Shown | null }

/** Files travel at the end of a message's words. */
const ADDED = /\n\n\[Added files: ([\w ./,-]+)\]$/;
export const withFiles = (words: string, files: string[]) => (files.length ? `${words}\n\n[Added files: ${files.join(', ')}]` : words);
export const splitFiles = (body: string) => ({ words: body.replace(ADDED, ''), files: ADDED.exec(body)?.[1]!.split(', ') ?? [] });
export const filesIn = (messages: ChatMessage[]) => [...new Set(messages.flatMap((m) => (m.role === 'user' ? splitFiles(m.body).files : [])))].slice(-10);

/** A plan from the chat as the same request the Make page sends. A kind or look it made up travels as words. */
export function planToDraft(p: ChatPlan, saved: Array<{ id: string; name: string }> = []): Partial<Draft> {
  const kind = KINDS.find((k) => k.id === p.kind)?.id;
  const own = saved.find((s) => s.name.toLowerCase() === p.look?.toLowerCase());
  const platforms = PLATFORMS.filter((x) => p.platforms.includes(x));
  const told = p.voice?.toLowerCase(), voice = [...TELLERS, ...VOICES].find((v) => told === v.id || told?.startsWith(`${v.id}:`) || told?.startsWith(`${v.id},`))?.id;
  const d = {
    ...EMPTY_DRAFT, title: p.title.slice(0, 80), app: p.app ?? null, platforms: platforms.length ? platforms : EMPTY_DRAFT.platforms, kind: kind ?? 'other', kindWords: kind ? '' : p.kind,
    seconds: isFilm(kind ?? 'other') ? Math.min(180, Math.max(4, Math.round(p.seconds ?? kindOf(kind ?? 'other').seconds ?? 15))) : null,
    look: own ? `saved:${own.id}` : LOOKS.find((l) => l.id === p.look)?.id ?? null, lookWords: p.style, words: p.words, voice: voice ?? 'auto', voiceWords: voice ? p.voice!.slice(voice.length).replace(/^[:,\s]+/, '') : p.voice ?? '', scenes: p.scenes.map(({ time, shows, says }) => ({ time, shows, says })),
  };
  const ok = draftSchema.safeParse(d);
  return ok.success ? ok.data : { ...d, app: null };
}
/** The model draws scenes as small SVGs. As an image it can neither run a script nor load anything. */
export const drawingUrl = (svg: string | undefined) => (svg && /^\s*<svg[\s>]/i.test(svg) ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(/\sxmlns=/.test(svg) ? svg : svg.replace(/<svg/i, '<svg xmlns="http://www.w3.org/2000/svg"'))}` : null);
