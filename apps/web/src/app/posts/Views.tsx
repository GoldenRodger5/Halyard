import { app, count, platformName, plural, isComing } from './look';
import type { RoomForecast, RoomPost } from './types';
import s from './room.module.css';

/** Where a view count sits on a log line from 0 to 1,000 and over, in percent. */
const at = (n: number) => Math.min(100, (Math.log10(n + 1) / 3) * 100);
export const range = (f: RoomForecast) => `${count(f.low)}–${count(f.high)}`;
export const landed = (p: RoomPost) => (p.forecast && p.firstDay !== null ? p.firstDay >= p.forecast.low && p.firstDay <= p.forecast.high : null);

export function Track({ forecast: f, got, ground }: { forecast: RoomForecast | null; got: number | null; ground: string }) {
  return (
    <div className={s.track} style={{ '--t': ground } as React.CSSProperties} title={f ? `Guess ${range(f)}` : undefined}>
      {f && <i style={{ left: `${at(f.low)}%`, width: `${Math.max(2, at(f.high) - at(f.low))}%` }} />}
      {got !== null && <u style={{ left: `${Math.min(98.5, Math.max(1.5, at(got)))}%` }} />}
    </div>
  );
}

const joined = (v: number[]) => (v.length > 1 ? `${v.slice(0, -1).map(count).join(', ')} and ${count(v.at(-1)!)}` : count(v[0]!));

/** Which results the number came from, with the results themselves. */
export function source(p: RoomPost, f: RoomForecast): string {
  const { by, like = [], usual = 0 } = f.basis, name = app(p.brand).name, on = platformName(p.platform);
  if (by === 'like' && like.length === 1) return `The one ${name} post like it on ${on} got ${joined(like)}, and the account usually gets about ${count(usual)}.`;
  if (by === 'like' && like.length) return `The last ${like.length} ${name} posts like it on ${on} got ${joined(like)}.`;
  if (by === 'account') return `${name} has not posted one like it on ${on} yet. Its recent posts there get about ${count(usual)}.`;
  if (by === 'single' && like.length) return `${name} has only one result on ${on}, ${plural(like[0]!, 'view')}, so this is halfway between that and your other apps.`;
  if (by === 'platform') return `${name} has no results yet on ${on}, so this starts at half of what your other apps get there.`;
  return '';
}

/** The guess before a post goes out, and what became of it after. */
export function ViewsBox({ post: p }: { post: RoomPost }) {
  const f = p.forecast;
  if (p.status === 'failed' || (isComing(p) && !f)) return null;
  if (isComing(p)) {
    return (
      <section><h3>Guessed views</h3>
        <div className={s.guess}><strong>About {plural(f!.likely, 'view')}</strong>
          <p className={s.likely}>Most likely between {count(f!.low)} and {count(f!.high)} in the first day.</p>
          <Track forecast={f} got={f!.likely} ground="var(--raised)" />
          <p>{[f!.reason, source(p, f!)].filter(Boolean).join(' ')}</p>
          {f!.basis.jump && <p>It could also take off: {count(f!.basis.jump.posts)} of the {count(f!.basis.jump.of)} posts counted on this account did, reaching {count(f!.basis.jump.least)}{f!.basis.jump.posts > 1 && ' or more'}.</p>}</div>
      </section>
    );
  }
  if (p.views === null) {
    return <section><h3>How it did</h3><div className={s.guess}><strong>Views not counted yet</strong><p>{p.platform === 'x' ? 'X shows its first count about a day after a post goes out.' : 'The first count usually comes within a few hours of a post going out.'}</p></div></section>;
  }
  const got = p.firstDay;
  return (
    <section><h3>How it did</h3>
      <div className={s.guess}><strong>{p.atLeast && 'At least '}{plural(p.views, 'view')}{p.likes ? `, ${plural(p.likes, 'like')}` : ''}</strong>
        {f && <Track forecast={f} got={got ?? p.views} ground="var(--raised)" />}
        <p>{p.atLeast ? 'Read from the public page, which shows fewer than Instagram counts. Its full number comes about a day after the post.' : got === null ? 'Counted before its first day was over, so it is still climbing.' : !f ? 'There were too few earlier posts to make a guess.'
          : `${got !== p.views ? `It had ${count(got)} after a day. ` : ''}The guess ${f.after ? 'would have been' : 'was'} about ${count(f.likely)}, between ${count(f.low)} and ${count(f.high)}. ${landed(p) ? 'It landed where expected.' : got > f.high ? 'It did better than expected.' : 'It did worse than expected.'}`}</p></div>
    </section>
  );
}
