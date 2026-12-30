/** Existing Founder executor surface only. No owner/Grok credential or arbitrary origin. */
import type { FounderClaim } from './founderExecution.js';
export interface FounderExecutionView { id: string; brand: string; route: string; state: string; receipt: string | null }
export interface FounderSource {
  list(): Promise<FounderExecutionView[]>;
  claim(id: string): Promise<FounderClaim | null>;
  finish(input: { id: string; claim: string; state: 'handed_off' | 'blocked' | 'uncertain'; receipt: string | null; detail: string }): Promise<void>;
}
export function founderSource(token = process.env.FOUNDER_GROWTH_EXECUTOR_TOKEN, fetchImpl: typeof fetch = fetch): FounderSource {
  if (!token?.trim()) throw new Error('founder_executor_not_configured');
  const post = async (op: string, body: unknown): Promise<Record<string, unknown>> => {
    const r = await fetchImpl(`https://founder.isaacmineo.com/api/growth-executor/${op}`, { method: 'POST', redirect: 'error',
      headers: { authorization: `Bearer ${token.trim()}`, 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(15_000) });
    if (!r.ok) throw new Error(`founder_executor_http_${r.status}`);
    return await r.json() as Record<string, unknown>;
  };
  return {
    list: async () => (await post('list', {})).executions as FounderExecutionView[],
    claim: async (id) => (await post('claim', { id })).claim as FounderClaim | null,
    finish: async input => { await post('finish', input); },
  };
}
