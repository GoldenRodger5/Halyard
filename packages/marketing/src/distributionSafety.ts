import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { StudioRecord } from './studio.js';
import { REPO_ROOT } from './runContext.js';
export interface DistributionApproval {
  brand: 'recipefix'; approved: boolean; approvedBy: string; approvedAt: string;
  creativeDigest: string; posts: string[]; scheduledTime: string | null;
  accounts: Record<string, { id: string; username: string; ownershipConfirmed: boolean; target?: Record<string, unknown> }>;
  critiqueOverrideReason?: string;
}
const OTHER_BRAND = new Set(['64295','54896','23940','8692','9034','46296']);
export function creativeDigest(record: StudioRecord): string {
  const media = [...new Set(Object.values(record.posts).flatMap((p) => p.media))].sort().map((file) => ({ file, sha256: createHash('sha256').update(readFileSync(path.resolve(REPO_ROOT,file))).digest('hex') }));
  return createHash('sha256').update(JSON.stringify({ record, media })).digest('hex');
}
export function assertDistributionApproval(approval: DistributionApproval | null, digest: string, posts: string[], at?: string): asserts approval is DistributionApproval {
  if (!approval || approval.brand !== 'recipefix' || approval.approved !== true || !approval.approvedBy?.trim() || !Number.isFinite(Date.parse(approval.approvedAt))) throw new Error('Exact creative batch and RecipeFix account ownership need owner approval before any provider action');
  if (approval.creativeDigest !== digest || JSON.stringify([...approval.posts].sort()) !== JSON.stringify([...posts].sort()) || (approval.scheduledTime ?? null) !== (at ?? null)) throw new Error('Approval does not match these media, captions, platforms or schedule');
  for (const post of posts) {
    const a = approval.accounts[post];
    if (!a?.ownershipConfirmed || !a.id || !a.username || OTHER_BRAND.has(a.id)) throw new Error(`${post}: RecipeFix-owned account approval is missing or belongs to MomentCircuit`);
  }
}
/** Resolve a wall-clock slot using IANA rules for THAT day, including DST. */
export function scheduleInstant(day: string, slot: string, zone = 'America/New_York'): string {
  if (zone.startsWith('+') || zone.startsWith('-')) throw new Error('Use an IANA time zone');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !/^\d{2}:\d{2}$/.test(slot)) throw new Error('Invalid schedule date/time');
  const fmt = new Intl.DateTimeFormat('en-CA', {timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
  const wall = (ms: number) => { const p = Object.fromEntries(fmt.formatToParts(ms).map((v)=>[v.type,v.value])); return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`; };
  const target = `${day}T${slot}`;
  const nominal = Date.parse(target+'Z');
  if (!Number.isFinite(nominal)) throw new Error('Invalid schedule date');
  let instant = nominal;
  for (let i=0;i<4;i++) instant += nominal-Date.parse(wall(instant)+'Z');
  if (wall(instant) !== target || wall(instant-3600000) === target || wall(instant+3600000) === target) throw new Error('Nonexistent or ambiguous local time; choose another slot');
  return new Date(instant).toISOString();
}
