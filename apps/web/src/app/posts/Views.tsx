import { count, platformName, plural, isComing } from './look';
import type { RoomForecast, RoomPost } from './types';
import s from './room.module.css';

/** Where a view count sits on a log line from 0 to 1,000 and over, in percent. */
const at = (n: number) => Math.min(100, (Math.log10(n + 1) / 3) * 100);
export const range = (f: RoomForecast) => `${count(f.low)} to ${count(f.high)}`;
export const landed = (p: RoomPost) => (p.forecast && p.firstDay !== null ? p.firstDay >= p.forecast.low && p.firstDay <= p.forecast.high : null);

export function Track({ forecast: f, got, ground }: { forecast: RoomForecast | null; got: number | null; ground: string }) {
  return (
    <div className={s.track} style={{ '--t': ground } as React.CSSProperties} title={[f ? `Guess ${range(f)}` : 'No guess', got !== null && `got ${count(got)}`].filter(Boolean).join(', ')}>
      {f && <i style={{ left: `${at(f.low)}%`, width: `${Math.max(2, at(f.high) - at(f.low))}%` }} />}
      {got !== null && <u style={{ left: `${Math.min(98.5, Math.max(1.5, at(got)))}%` }} />}
    </div>
  );
}

function basis(p: RoomPost, f: RoomForecast): string {
  if (f.by === 'category') return `the last ${f.posts} posts of this type on this account`;
  if (f.by === 'account') return `the last ${f.posts} posts on this account, because this type is too new here`;
  return `${f.posts} posts on your ${platformName(p.platform)} accounts, because this one is too new`;
}

/** The guess before a post goes out, and what became of it after. */
export function ViewsBox({ post: p }: { post: RoomPost }) {
  const f = p.forecast;
  if (p.status === 'failed' || (isComing(p) && !f)) return null;
  if (isComing(p)) {
    return (
      <section><h3>Guessed views</h3>
        <div className={s.guess}><strong>{range(f!)} views</strong><Track forecast={f} got={null} ground="var(--raised)" />
          <p>Rough guess for the first day, from {basis(p, f!)}.{f!.best > f!.high * 2 && ` One of them reached ${count(f!.best)}, so a surprise is possible.`}</p></div>
      </section>
    );
  }
  if (p.views === null) {
    return <section><h3>How it did</h3><div className={s.guess}><strong>Views not counted yet</strong><p>The first count usually comes about a day after a post goes out.</p></div></section>;
  }
  const got = p.firstDay;
  return (
    <section><h3>How it did</h3>
      <div className={s.guess}><strong>{plural(p.views, 'view')}{p.likes ? `, ${plural(p.likes, 'like')}` : ''}</strong>
        {f && <Track forecast={f} got={got ?? p.views} ground="var(--raised)" />}
        <p>{got === null ? 'Counted before its first day was over, so it is still climbing.' : !f ? 'There were too few earlier posts to make a guess.'
          : `${got !== p.views ? `It had ${count(got)} after a day. ` : ''}The guess ${f.after ? 'would have been' : 'was'} ${range(f)}. ${landed(p) ? 'It landed where expected.' : got > f.high ? 'It did better than expected.' : 'It did worse than expected.'}`}</p></div>
    </section>
  );
}
