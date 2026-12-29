import type { RoomPost } from './types';

/** Each app's own colours, from its brand kit: [name, ground, ink, bar]. An app not listed here still works. */
const APPS: Record<string, [string, string, string, string]> = {
  recipefix: ['RecipeFix', '#8a3d24', '#fff6ec', '#d9704c'],
  pantrylark: ['Pantrylark', '#f0c55a', '#262b3d', '#f0c55a'],
  wordcrag: ['WordCrag', '#1c2658', '#fbe9b8', '#7f93ff'],
  plantrant: ['PlantRant', '#1d4a38', '#fcf5ea', '#4fae7f'],
};
export function app(brand: string) {
  const [name, ground, ink, bar] = APPS[brand] ?? [brand, '#1f3532', '#edf5f2', '#92aaa5'];
  return { name, ground, ink, bar, icon: APPS[brand] ? `/branding/apps/${brand}.png` : '/icon-192.png' };
}
export const APP_ORDER = Object.keys(APPS);

export const PLATFORMS: Record<string, string> = { tiktok: 'TikTok', instagram: 'Instagram', youtube: 'YouTube', twitter: 'X' };
export const platformName = (p: string) => PLATFORMS[p] ?? p.charAt(0).toUpperCase() + p.slice(1);

/** Where the comment goes. X has no pinned replies. */
export const HOW_TO_PIN: Record<string, string> = {
  tiktok: 'Once it is live: open the post, paste this as a comment, then press and hold the comment and choose Pin.',
  instagram: 'Once it is live: open the post, paste this as a comment, then swipe or press and hold the comment and choose the pin.',
  youtube: 'Once it is live: open the Short, paste this as a comment, then use the three dots beside it and choose Pin.',
  twitter: 'X cannot pin a reply. Once it is live, post this as the first reply.',
};

const PATHS: Record<string, React.ReactNode> = {
  tiktok: <path d="M13 3v12.5a4 4 0 1 1-4-4M13 3c.4 3 2.4 5 5.5 5.2" />,
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.3 6.7v0" /></>,
  youtube: <><rect x="2" y="5" width="20" height="14" rx="4" /><path d="m10 9 5 3-5 3z" fill="currentColor" /></>,
  twitter: <path d="m4 4 16 16M20 4 4 20" />,
  good: <path d="m5 13 4.5 4.5L19 7" />,
  alert: <path d="M12 5v9M12 19v0" />,
};
export function Icon({ name }: { name: string }) {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{PATHS[name] ?? <circle cx="12" cy="12" r="8" />}</svg>;
}

export const count = (n: number) => n.toLocaleString('en-US');
export const plural = (n: number, one: string, many = `${one}s`) => `${count(n)} ${n === 1 ? one : many}`;
export const postName = (p: RoomPost) => (p.title || p.caption.split('\n')[0] || 'Untitled').replace(/\s*#shorts/i, '').trim();
export const isVideo = (p: RoomPost) => /\.(mp4|mov|webm)(\?|$)/i.test(p.media[0] ?? '');
export const isComing = (p: RoomPost) => p.status === 'waiting' || p.status === 'scheduled';
export const secureLink = (u: string | null | undefined) => (u && u.startsWith('https://') ? u : null);

/** Dates in the operator's zone, whatever the browser's is. */
export function clock(timeZone: string, now: string) {
  const f = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('en-US', { timeZone, ...o }); return (t: string) => x.format(new Date(t)); };
  const key = new Intl.DateTimeFormat('en-CA', { timeZone });
  const day = (t: string) => key.format(new Date(t));
  const long = f({ weekday: 'long', month: 'short', day: 'numeric' });
  const today = day(now), tomorrow = day(new Date(Date.parse(now) + 86_400_000).toISOString());
  return {
    day, today, time: f({ hour: 'numeric', minute: '2-digit' }), short: f({ month: 'short', day: 'numeric' }), weekday: f({ weekday: 'short' }), date: f({ day: 'numeric' }),
    dayName: (t: string) => (day(t) === today ? 'Today, ' : day(t) === tomorrow ? 'Tomorrow, ' : '') + long(t),
  };
}
export type Clock = ReturnType<typeof clock>;
