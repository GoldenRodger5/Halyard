import { APP_ORDER, Icon, app, count, platformName, plural, postName, secureLink, type Clock } from './look';
import { Copy } from './Copy';
import { byType, lead, standout, typicalMiss, type TypeResult } from './findings';
import { landed, range, Track } from './Views';
import type { RoomHint, RoomPost } from './types';
import s from './room.module.css';

type Go = (tab: 'up' | 'out', id: string) => void;
const where = (t: { brand: string; platform: string }) => `${app(t.brand).name} ${platformName(t.platform)}`;
const Name = ({ brand, children }: { brand: string; children?: React.ReactNode }) => <><img src={app(brand).icon} alt="" />{children ?? app(brand).name}</>;

export function Insights({ posts, hints, brand, time, go }: { posts: RoomPost[]; hints: RoomHint[]; brand: string; time: Clock; go: Go }) {
  const mine = posts.filter((p) => !brand || p.brand === brand);
  const notes = hints.filter((h) => !brand || !h.brand || h.brand === brand);
  const of = (kind: RoomHint['kind']) => notes.filter((h) => h.kind === kind);
  const counted = mine.flatMap((p) => p.measuredAt ?? []).sort().at(-1);
  return (
    <section className={s.ins} aria-label="Insights">
      <div className={s.wrap}>
        <Working posts={mine} go={go} />
        <Guesses posts={mine} go={go} />
        <Words hints={of('word')} go={go} />
        <Trends use={of('trend')} avoid={of('avoid')} time={time} />
        {of('idea').length > 0 && (
          <section><h2>Ideas for the next posts</h2><p className={s.lead}>Suggestions only. Nothing here is made or queued.</p>
            {of('idea').map((h) => <div key={h.id} className={s.idea}><h3>{h.brand && <img src={app(h.brand).icon} alt="" />}<span>{h.body.idea}</span></h3>{h.body.opens && <p>Opens with: {h.body.opens}</p>}</div>)}
          </section>
        )}
        {counted && <p className={s.lead}>Views last counted {time.short(counted)} at {time.time(counted)}.</p>}
      </div>
    </section>
  );
}

function Working({ posts, go }: { posts: RoomPost[]; go: Go }) {
  const groups = new Map<string, TypeResult[]>();
  for (const t of byType(posts)) { const k = `${t.brand}|${t.platform}`; groups.set(k, [...(groups.get(k) ?? []), t]); }
  const order = (b: string) => (APP_ORDER.indexOf(b) + 1 || 99);
  const all = [...groups.values()].sort((a, b) => order(a[0]!.brand) - order(b[0]!.brand) || a[0]!.platform.localeCompare(b[0]!.platform));
  // Where nothing has passed three views, a comparison would be about nothing.
  const quiet = all.filter((l) => l.every((t) => t.best.firstDay! <= 3)), loud = all.filter((l) => !quiet.includes(l));
  const star = standout(loud.flat());
  // The widest gaps first, and only a handful: the tables below hold the rest.
  const leads = loud.flatMap((l) => lead(l) ?? []).sort((a, b) => Number(b.clear) - Number(a.clear) || b.first.usual / Math.max(1, b.second.usual) - a.first.usual / Math.max(1, a.second.usual)).slice(0, 5);
  const finds = leads.map((r) =>
    r.clear
      ? `On ${where(r.first)}, “${r.first.category}” leads with about ${plural(r.first.usual, 'view')} (${plural(r.first.posts, 'post')}), against ${count(r.second.usual)} for “${r.second.category}” (${plural(r.second.posts, 'post')}).`
      : `On ${where(r.first)}, the best two types do about the same, with about ${plural(r.first.usual, 'view')} for “${r.first.category}” and ${count(r.second.usual)} for “${r.second.category}”.`);
  if (star) finds.push(`The standout is “${postName(star.best)}” on ${where(star)}, with ${count(star.best.firstDay!)} views where about ${count(star.usual)} is usual. More posts built like it are worth a try.`);
  return (
    <section><h2>What is working</h2>
      <p className={s.lead}>{loud.length ? 'Usual views in the first day, by type of post. A type with only a few posts is a first hint, not an answer. Pick an app above to see only that one.' : 'No post here has had its first full day counted yet.'}</p>
      {finds.length > 0 && <ul className={s.find}>{finds.map((f) => <li key={f}>{f}</li>)}</ul>}
      <div className={s.cols}>
        {loud.map((l) => (
          <div key={where(l[0]!)}><h3><Name brand={l[0]!.brand}>{app(l[0]!.brand).name} on {platformName(l[0]!.platform)}</Name></h3>
            <table><thead><tr><th>Type</th><th style={{ width: '30%' }} aria-label="Size" /><th className={s.r}>Usual views</th><th className={s.r}>Posts</th><th className={s.r}>Best</th></tr></thead>
              <tbody>{l.map((t) => (
                <tr key={t.category}><td>{t.category}</td><td><span className={s.wb} style={{ width: `${(t.usual / Math.max(1, l[0]!.usual)) * 100}%` }} /></td><td className={s.r}>{count(t.usual)}</td><td className={s.r}>{t.posts}</td>
                  <td className={s.r}><button type="button" style={{ color: 'var(--brass)', minHeight: 28 }} aria-label={`Open the best post, ${count(t.best.firstDay!)} views`} onClick={() => go('out', t.best.id)}>{count(t.best.firstDay!)}</button></td></tr>
              ))}</tbody></table>
          </div>
        ))}
      </div>
      {quiet.length > 0 && <p className={s.lead} style={{ margin: '18px 0 0' }}>Left out, because no post there has had more than 3 views in its first day: {quiet.map((l) => where(l[0]!)).join(', ')}.</p>}
    </section>
  );
}

function Guesses({ posts, go }: { posts: RoomPost[]; go: Go }) {
  const done = posts.filter((p) => p.forecast && p.firstDay !== null).reverse();
  const hit = done.filter(landed).length, after = done.some((p) => p.forecast!.after);
  const off = typicalMiss(done.map((p) => ({ likely: p.forecast!.likely, got: p.firstDay! })))?.toFixed(1);
  return (
    <section><h2>Our guesses against what happened</h2>
      <p className={s.lead}>{!done.length ? 'No post with a guess has had its first full day counted yet.'
        : `${hit} of ${done.length} posts landed inside the guessed range, and a typical guess was off by about ${off} times, high or low.${after ? ' Guesses marked with a star were worked out afterward, using only posts that came before each one.' : ''}`}</p>
      {done.length > 0 && (
        <><div className={s.key}><span><i />Guessed range</span><span><u />Views after a day</span></div>
          <table className={s.gt}><thead><tr><th>Post</th><th className={s.hide}>1 view on the left, 1,000 on the right</th><th className={s.r}>Guess</th><th className={s.r}>Got</th></tr></thead>
            <tbody>{done.slice(0, 40).map((p) => (
              <tr key={p.id}><td><button type="button" className={s.l} onClick={() => go('out', p.id)}><Icon name={p.platform} /><img src={app(p.brand).icon} alt={app(p.brand).name} /><span>{postName(p)}</span></button></td>
                <td className={s.hide}><Track forecast={p.forecast} got={p.firstDay} ground="var(--deep)" /></td><td className={s.r}><b>{count(p.forecast!.likely)}</b> ({range(p.forecast!)}){p.forecast!.after && '*'}</td><td className={s.r}><b>{count(p.firstDay!)}</b></td></tr>
            ))}</tbody></table>
          {done.length > 40 && <p className={s.lead} style={{ margin: '12px 0 0' }}>The 40 newest are listed. The score counts all {done.length}.</p>}</>
      )}
    </section>
  );
}

function Words({ hints, go }: { hints: RoomHint[]; go: Go }) {
  const brands = [...new Set(hints.flatMap((h) => h.brand ?? []))];
  return (
    <section><h2>Words people search for</h2>
      <p className={s.lead}>{hints.length ? 'Google searches where your own sites showed up. Use the exact words in a caption, a title or on screen, where they fit.' : 'No search words have been added yet.'}</p>
      <div className={s.cols}>{brands.map((b) => (
        <div key={b}><h3><Name brand={b} /></h3>
          {hints.filter((h) => h.brand === b).map((h) => (
            <div key={h.id} className={s.word}>
              <div>{h.body.phrase}<p>{[h.body.seen ? `Showed up ${plural(h.body.seen, 'time')}` : h.body.why ?? 'A topic you already cover', h.used ? `in ${plural(h.used, 'coming post')}` : h.fitIds?.length ? `could fit ${plural(h.fitIds.length, 'coming post')}` : 'not in any coming post'].join(', ')}.</p></div>
              {h.fitIds?.[0] && <button type="button" className={s.small} onClick={() => go('up', h.fitIds![0]!)}>See one</button>}
              <Copy text={h.body.phrase ?? ''} className={s.small}>Copy</Copy>
            </div>
          ))}
        </div>
      ))}</div>
    </section>
  );
}

function Trends({ use, avoid, time }: { use: RoomHint[]; avoid: RoomHint[]; time: Clock }) {
  const found = [...use, ...avoid].map((h) => h.foundOn).sort().at(-1);
  const row = (h: RoomHint) => (
    <div key={h.id} className={s.trend}><p>{h.body.use}</p>
      <p className={s.m}>{h.body.why} {(h.body.links ?? []).flatMap((l) => secureLink(l) ?? []).slice(0, 2).map((l, i) => <a key={l} href={l} target="_blank" rel="noopener noreferrer">{i ? 'Second source' : 'Source'}</a>)}</p></div>
  );
  return (
    <section><h2>Trends worth using now</h2>
      <p className={s.lead}>{found ? `Last looked up ${time.short(`${found}T17:00:00Z`)}. What to do comes first, then why.` : 'No trends have been added yet.'}</p>
      {use.map(row)}
      {avoid.length > 0 && <><h3 style={{ margin: '30px 0 10px' }}>Leave these alone</h3>{avoid.map(row)}</>}
    </section>
  );
}
