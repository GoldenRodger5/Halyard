'use client';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { savePinned, saveVerdict } from './actions';
import { Insights } from './Insights';
import { APP_ORDER, HOW_TO_PIN, Icon, app, clock, count, isComing, isVideo, platformName, postName, secureLink, type Clock } from './look';
import { Copy } from './Copy';
import { Thumb } from './Thumb';
import { range, ViewsBox } from './Views';
import type { RoomData, RoomPost, Verdict } from './types';
import s from './room.module.css';

type Tab = 'up' | 'out' | 'pin' | 'bad' | 'ins';
interface View { tab: Tab; app: string; platform: string; type: string; search: string }

const TABS: [Tab, string][] = [['up', 'Coming up'], ['out', 'Past posts'], ['pin', 'Comments to pin'], ['bad', 'Needs a look'], ['ins', 'Insights']];
const START: View = { tab: 'up', app: '', platform: '', type: '', search: '' };
const STORED = 'halyard-posts-view';
const STATUS: Record<RoomPost['status'], [string, string]> = {
  scheduled: ['Scheduled', 'var(--hold)'], waiting: ['Waiting for room in the queue', 'var(--brass)'], published: ['Published', 'var(--ok)'], failed: ['Did not post', 'var(--red)'],
};
const MARKS = { good: 'Looks good', change: 'Change asked', failed: 'Did not post' } as const;

const inTab = (p: RoomPost, tab: Tab) =>
  tab === 'up' ? isComing(p)
  : tab === 'out' ? !isComing(p)
  : tab === 'bad' ? p.status === 'failed' || (p.verdict === 'change' && p.status !== 'published')
  : tab === 'pin' ? p.status === 'published' && !!p.pinComment && !p.pinned
  : false;

function passes(p: RoomPost, v: View): boolean {
  return (!v.app || p.brand === v.app) && (!v.platform || p.platform === v.platform) && (!v.type || p.category === v.type)
    && (!v.search || `${p.caption} ${p.title ?? ''}`.toLowerCase().includes(v.search.toLowerCase()));
}
const listed = (posts: RoomPost[], v: View) => {
  const l = posts.filter((p) => inTab(p, v.tab) && passes(p, v));
  return v.tab === 'out' || v.tab === 'pin' ? l.reverse() : l;
};
const onPhone = () => window.innerWidth <= 760;

export function ReviewRoom({ data, operator }: { data: RoomData; operator: boolean }) {
  const [posts, setPosts] = useState(data.posts);
  const [view, setView] = useState<View>(START);
  const [currentId, setCurrentId] = useState(() => (data.posts.find((p) => isComing(p) && p.at > data.now) ?? data.posts.find(isComing) ?? data.posts[0])?.id ?? null);
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState<{ text: string; wrong?: boolean }>({ text: '' });
  const time = useMemo(() => clock(data.timeZone, data.now), [data.timeZone, data.now]);
  const shown = useMemo(() => listed(posts, view), [posts, view]);
  const current = posts.find((p) => p.id === currentId) ?? null;
  const list = useRef<HTMLDivElement>(null);
  const line = useRef<Promise<unknown>>(Promise.resolve());

  const remember = (v: View) => { try { localStorage.setItem(STORED, JSON.stringify({ ...v, search: '' })); } catch { /* private window */ } };
  const show = useCallback((next: View, keep?: string | null) => {
    setView(next); remember(next);
    const l = listed(posts, next);
    if (next.tab !== 'ins' && !l.some((p) => p.id === keep)) setCurrentId((next.tab === 'up' ? l.find((p) => p.at > data.now) ?? l[0] : l[0])?.id ?? null);
  }, [posts, data.now]);

  // Comes back to the tab and filters used last time on this device.
  useEffect(() => {
    try {
      const v = { ...START, ...(JSON.parse(localStorage.getItem(STORED) ?? '{}') as Partial<View>), search: '' };
      if (!TABS.some(([t]) => t === v.tab)) v.tab = 'up';
      if (v.tab !== START.tab || v.app || v.platform || v.type) show(v, null);
    } catch { /* nothing stored */ }
  }, []);

  const scrollToCurrent = (block: ScrollLogicalPosition) => requestAnimationFrame(() => list.current?.querySelector('[aria-current=true]')?.scrollIntoView({ block }));
  const pick = (id: string) => { setCurrentId(id); setSaved({ text: '' }); setOpen(true); if (onPhone()) window.scrollTo(0, 0); };
  const go = (tab: Tab, id: string) => { const v = { ...START, tab }; setView(v); remember(v); pick(id); if (!onPhone()) scrollToCurrent('center'); };

  /** Shown at once, sent in order, and put back if the server refuses. */
  function change(ids: string[], patch: Partial<RoomPost>, send: () => Promise<unknown>) {
    const before = new Map(posts.filter((p) => ids.includes(p.id)).map((p) => [p.id, p]));
    setPosts((all) => all.map((p) => (ids.includes(p.id) ? { ...p, ...patch } : p)));
    setSaved({ text: 'Saving…' });
    line.current = line.current.then(send).then(() => setSaved({ text: 'Saved' }), () => {
      const back = Object.keys(patch).filter((k) => k !== 'note') as (keyof RoomPost)[];
      setPosts((all) => all.map((p) => { const b = before.get(p.id); return b ? { ...p, ...Object.fromEntries(back.map((k) => [k, b[k]])) } : p; }));
      setSaved({ text: 'Not saved. Check your connection, then try again.', wrong: true });
    });
  }
  const judge = (ids: string[], verdict: Exclude<Verdict, ''>, note: string) => change(ids, { verdict, note: verdict === 'good' ? '' : note }, () => saveVerdict(ids, verdict, note));
  const pin = (p: RoomPost) => change([p.id], { pinned: !p.pinned }, () => savePinned(p.id, !p.pinned));

  const keys = useRef<(e: KeyboardEvent) => void>(() => {});
  useEffect(() => {
    keys.current = (e) => {
      const el = e.target as HTMLElement;
      if (/INPUT|TEXTAREA|SELECT/.test(el.tagName) || e.metaKey || e.ctrlKey || e.altKey || view.tab === 'ins') return;
      const step = e.key === 'j' || e.key === 'ArrowDown' ? 1 : e.key === 'k' || e.key === 'ArrowUp' ? -1 : 0;
      if (!step) return;
      const next = shown[Math.max(0, shown.findIndex((p) => p.id === currentId) + step)];
      if (next) { e.preventDefault(); setCurrentId(next.id); setSaved({ text: '' }); scrollToCurrent('nearest'); }
    };
  });
  useEffect(() => { const on = (e: KeyboardEvent) => keys.current(e); addEventListener('keydown', on); return () => removeEventListener('keydown', on); }, []);

  const insights = view.tab === 'ins';
  const others = current?.group && current.media.length ? posts.filter((p) => p.id !== current.id && p.group === current.group && p.brand === current.brand) : [];

  return (
    <main className={[s.room, insights && s.insights, open && !insights && s.open].filter(Boolean).join(' ')}>
      <header>
        <h1>Social media</h1>
        <div className={s.tabs} role="tablist" aria-label="Posts and insights">
          {TABS.map(([tab, label]) => (
            <button key={tab} type="button" role="tab" aria-selected={view.tab === tab} onClick={() => { setOpen(false); show({ ...view, tab, type: '' }, null); }}>
              {label}{tab !== 'ins' && <b>{posts.filter((p) => inTab(p, tab)).length}</b>}
            </button>
          ))}
        </div>
        <span className={s.asof}>{data.syncedAt ? `Queue read ${time.short(data.syncedAt)}, ${time.time(data.syncedAt)}` : 'Queue not read yet'}{operator && <> · <a href="/posts/key">Access key</a></>}</span>
      </header>
      <Filters posts={posts} view={view} onChange={(v) => show(v, currentId)} />
      {insights ? <Insights posts={posts} hints={data.hints} brand={view.app} time={time} go={go} /> : (
        <>
          <section className={s.left} aria-label="Posts">
            <Types posts={posts} view={view} onChange={(v) => show(v, currentId)} />
            <List refList={list} posts={shown} currentId={currentId} time={time} pick={pick} empty={view} anyPin={posts.some((p) => p.pinComment)} />
          </section>
          {current ? (
            <>
              <Stage key={current.id} post={current} back={() => { setOpen(false); scrollToCurrent('center'); }} />
              <section className={s.right} aria-label="Review">
                <Details key={current.id} post={current} others={others} words={data.hints.filter((h) => h.fitIds?.includes(current.id)).slice(0, 3).map((h) => h.body.phrase!)} time={time} pick={pick} pin={pin} />
                <Judge key={`j${current.id}`} post={current} others={others} judge={judge} saved={saved} />
              </section>
            </>
          ) : <><section className={s.stage} /><section className={s.right} /></>}
        </>
      )}
    </main>
  );
}

function Chip({ on, onClick, n, children }: { on: boolean; onClick: () => void; n: number | null; children: React.ReactNode }) {
  return <button type="button" className={s.chip} aria-pressed={on} onClick={onClick}>{children}{n !== null && <b>{n}</b>}</button>;
}

/** How many posts a choice would leave, with the other filters kept. */
const left = (posts: RoomPost[], v: View) => (v.tab === 'ins' ? null : posts.filter((p) => inTab(p, v.tab) && passes(p, v)).length);

function Filters({ posts, view, onChange }: { posts: RoomPost[]; view: View; onChange: (v: View) => void }) {
  const brands = [...new Set([...APP_ORDER, ...posts.map((p) => p.brand)])].filter((b) => posts.some((p) => p.brand === b));
  const platforms = [...new Set(posts.map((p) => p.platform))].sort((a, b) => platformName(a).localeCompare(platformName(b)));
  return (
    <div className={s.bar}>
      <div className={s.grp} role="group" aria-label="App"><span>App</span>
        {brands.map((b) => <Chip key={b} on={view.app === b} n={left(posts, { ...view, app: b, type: '' })} onClick={() => onChange({ ...view, app: view.app === b ? '' : b, type: '' })}><img src={app(b).icon} alt="" />{app(b).name}</Chip>)}
      </div>
      <div className={`${s.grp} ${s.pf}`} role="group" aria-label="Platform"><span>Platform</span>
        {platforms.map((p) => <Chip key={p} on={view.platform === p} n={left(posts, { ...view, platform: p })} onClick={() => onChange({ ...view, platform: view.platform === p ? '' : p })}><Icon name={p} />{platformName(p)}</Chip>)}
      </div>
      {(view.app || view.platform || view.type || view.search) && <button type="button" className={s.clear} onClick={() => onChange({ ...START, tab: view.tab })}>Clear filters</button>}
      <input type="search" className={s.q} placeholder="Search captions" aria-label="Search captions" value={view.search} onChange={(e) => onChange({ ...view, search: e.target.value })} />
    </div>
  );
}

function Types({ posts, view, onChange }: { posts: RoomPost[]; view: View; onChange: (v: View) => void }) {
  const types = [...new Set(posts.filter((p) => inTab(p, view.tab) && (!view.app || p.brand === view.app)).map((p) => p.category))].sort();
  return (
    <div className={s.types} role="group" aria-label="Type of post">
      <Chip on={!view.type} n={left(posts, { ...view, type: '' })} onClick={() => onChange({ ...view, type: '' })}>All types</Chip>
      {types.map((t) => <Chip key={t} on={view.type === t} n={left(posts, { ...view, type: t })} onClick={() => onChange({ ...view, type: view.type === t ? '' : t })}>{t}</Chip>)}
    </div>
  );
}

function Mark({ post: p }: { post: RoomPost }) {
  const m = p.verdict || (p.status === 'failed' ? 'failed' : null);
  return m && <span className={`${s.mk} ${s[m] ?? ''}`} title={MARKS[m]} role="img" aria-label={MARKS[m]}><Icon name={m === 'good' ? 'good' : 'alert'} /></span>;
}

function List({ refList, posts, currentId, time, pick, empty, anyPin }: { refList: React.RefObject<HTMLDivElement | null>; posts: RoomPost[]; currentId: string | null; time: Clock; pick: (id: string) => void; empty: View; anyPin: boolean }) {
  const days = new Map<string, RoomPost[]>();
  for (const p of posts) { const d = time.day(p.at); days.set(d, [...(days.get(d) ?? []), p]); }
  const heads = useRef(new Map<string, HTMLElement>());
  const jump = (d: string) => { const e = heads.current.get(d), box = refList.current; if (e && box) { if (onPhone()) e.scrollIntoView(); else box.scrollTo({ top: e.offsetTop - box.offsetTop }); } };
  const filtered = empty.app || empty.platform || empty.type || empty.search;
  return (
    <>
      <div className={s.days}>
        {[...days].map(([d, a]) => (
          <button key={d} type="button" aria-label={`${time.dayName(a[0]!.at)}, ${a.length} posts`} onClick={() => jump(d)}>
            {time.weekday(a[0]!.at)}<strong>{time.date(a[0]!.at)}</strong>
            <i>{[...new Set(a.map((p) => p.brand))].sort().map((b) => <span key={b} style={{ flex: a.filter((p) => p.brand === b).length, background: app(b).bar }} />)}</i>
          </button>
        ))}
      </div>
      <div className={s.list} ref={refList}>
        {posts.length === 0 && (
          <div className={s.empty}><strong>{empty.tab === 'pin' && !filtered ? 'Nothing to pin right now' : 'No posts here'}</strong>
            {filtered ? 'Clear a filter to see more.' : empty.tab === 'pin' ? (anyPin ? 'Each comment shows up here once its post is live.' : 'No comments have been written yet.') : empty.tab === 'bad' ? 'Every post went out, and you have not asked for a change.' : ''}</div>
        )}
        {[...days].map(([d, a]) => (
          <div key={d}>
            <h2 ref={(e) => { if (e) heads.current.set(d, e); else heads.current.delete(d); }}>{time.dayName(a[0]!.at)}<span>{a.length} {a.length === 1 ? 'post' : 'posts'}</span></h2>
            {a.map((p) => (
              <button key={p.id} type="button" className={s.row} aria-current={p.id === currentId} onClick={() => pick(p.id)}>
                <Thumb post={p} />
                <span><small><img src={app(p.brand).icon} alt={app(p.brand).name} /><Icon name={p.platform} /><span>{time.time(p.at)}, {platformName(p.platform)}, {p.category}</span></small><p>{postName(p)}</p></span>
                <span className={s.end}>
                  {p.status === 'published' ? p.views !== null && <span className={s.num}><b>{count(p.views)}{p.atLeast && '+'}</b>{p.views === 1 ? 'view' : 'views'}</span>
                    : isComing(p) && p.forecast && <span className={s.num}><b>~{count(p.forecast.likely)}</b>{range(p.forecast)}</span>}
                  <Mark post={p} />
                </span>
              </button>
            ))}
          </div>
        ))}
      </div>
    </>
  );
}

/** What TikTok's own bars and buttons hide, in percent of an upright film. */
const COVERED: [string, number, number, number, number][] = [['Search bar', 0, 0, 100, 11.7], ['Buttons', 52.9, 84, 16, 28.3], ['Name and caption', 81.25, 0, 100, 18.75]];

function Stage({ post: p, back }: { post: RoomPost; back: () => void }) {
  const [bars, setBars] = useState(false);
  const pics = useRef<HTMLDivElement>(null);
  const a = app(p.brand), video = isVideo(p), live = secureLink(p.url), film = video ? secureLink(p.media[0]) : null;
  const turn = (d: number) => pics.current?.scrollBy({ left: d * pics.current.clientWidth, behavior: 'smooth' });
  return (
    <section className={s.stage} aria-label="Preview" style={{ '--c': a.ground, '--ci': a.ink } as React.CSSProperties}>
      <div className={s.sh}>
        <img src={a.icon} alt="" /><div><strong>{a.name}</strong><span><Icon name={p.platform} />{platformName(p.platform)}, @{p.handle}</span></div>
        <button type="button" className={s.back} onClick={back}>All posts</button>
      </div>
      <div className={s.screen}>
        {video ? (
          <div className={`${s.film} ${p.wide ? s.wide : ''}`}>
            <video src={`${p.media[0]}#t=0.5`} controls playsInline preload="metadata" />
            {bars && <div className={s.bars}>{COVERED.map(([label, top, l, width, height]) => <div key={label} style={{ top: `${top}%`, left: `${l}%`, width: `${width}%`, height: `${height}%` }}>{label}</div>)}</div>}
          </div>
        ) : p.media.length ? (
          <div className={s.pics} ref={pics} tabIndex={0} role="group" aria-label={`${p.media.length} pictures`}>{p.media.map((m, i) => <img key={m} src={m} alt={`Picture ${i + 1} of ${p.media.length}`} />)}</div>
        ) : <div className={s.words}><header><img src={a.icon} alt="" />@{p.handle}</header>{p.caption}</div>}
      </div>
      <div className={s.sf}>
        {!video && p.media.length > 1 && <><button type="button" onClick={() => turn(-1)}>Previous</button><button type="button" onClick={() => turn(1)}>Next picture</button></>}
        {video && p.platform === 'tiktok' && !p.wide && <button type="button" aria-pressed={bars} onClick={() => setBars(!bars)}>Show what TikTok covers</button>}
        {!p.media.length && <Copy text={p.caption}>Copy the post</Copy>}
        {live ? <a href={live} target="_blank" rel="noopener noreferrer">Open the live post</a> : film && <a href={film} target="_blank" rel="noopener noreferrer">Open the film</a>}
      </div>
    </section>
  );
}

const long = (n: number) => (n >= 60 ? `${Math.floor(n / 60)} min ${n % 60} s` : `${n} seconds`);

function Details({ post: p, others, words, time, pick, pin }: { post: RoomPost; others: RoomPost[]; words: string[]; time: Clock; pick: (id: string) => void; pin: (p: RoomPost) => void }) {
  const [label, colour] = STATUS[p.status];
  const x = p.platform === 'x';
  return (
    <div className={s.info}>
      <div>
        <span className={s.tag} style={{ '--s': colour } as React.CSSProperties}>{label}</span><span className={s.tag} style={{ '--s': app(p.brand).bar } as React.CSSProperties}>{p.category}</span>
        <h2>{postName(p)}</h2>
        <p className={s.when}>{p.status === 'published' ? 'Went out ' : p.status === 'failed' ? 'Was due ' : 'Goes out '}<b>{time.dayName(p.at)} at {time.time(p.at)}</b>.{p.seconds ? ` ${long(p.seconds)} long.` : ''}</p>
      </div>
      {p.problem && <p className={s.bad}>{p.problem}</p>}
      <ViewsBox post={p} />
      <section>
        <h3>{x ? 'First reply to post' : 'Comment to paste and pin'}</h3>
        {p.pinComment ? (
          <div className={s.pin}>
            <blockquote>{p.pinComment}</blockquote>
            <Copy text={p.pinComment} className={s.copy}>Copy comment</Copy>
            {p.status === 'published' && <button type="button" className={`${s.copy} ${s.done}`} aria-pressed={p.pinned} onClick={() => pin(p)}>{p.pinned ? 'Done' : x ? 'I replied' : 'I pinned it'}</button>}
            <p>{HOW_TO_PIN[p.platform] ?? 'Once it is live, post this as a comment.'}</p>
          </div>
        ) : <div className={`${s.pin} ${s.none}`}><p>No comment was written for this post.</p></div>}
      </section>
      {p.media.length > 0 && <section><h3>Caption<Copy text={p.caption} className={s.small}>Copy caption</Copy></h3><p className={s.cap}>{p.caption}</p></section>}
      {words.length > 0 && <section><h3>Search words that could fit</h3><div className={s.words2}>{words.map((w) => <Copy key={w} text={w} className={s.small}>{w}</Copy>)}</div></section>}
      {others.length > 0 && (
        <section className={s.also}><h3>The same film also posts to</h3>
          {others.map((o) => <button key={o.id} type="button" onClick={() => pick(o.id)}><Icon name={o.platform} />{platformName(o.platform)}, {time.short(o.at)} at {time.time(o.at)}<Mark post={o} /></button>)}
        </section>
      )}
    </div>
  );
}

function Judge({ post: p, others, judge, saved }: { post: RoomPost; others: RoomPost[]; judge: (ids: string[], v: Exclude<Verdict, ''>, note: string) => void; saved: { text: string; wrong?: boolean } }) {
  const [every, setEvery] = useState(false);
  const [note, setNote] = useState(p.note);
  const box = useRef<HTMLTextAreaElement>(null);
  const unsent = useRef<(() => void) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const ids = [p.id, ...(every ? others.map((o) => o.id) : [])];
  // A note typed just before moving to another post is still sent.
  useEffect(() => () => { clearTimeout(timer.current); unsent.current?.(); }, []);

  function say(v: Exclude<Verdict, ''>) {
    clearTimeout(timer.current); unsent.current = null;
    if (v === 'good') setNote('');
    judge(ids, v, v === 'good' ? '' : note);
    if (v === 'change') requestAnimationFrame(() => box.current?.focus());
  }
  function type(text: string) {
    setNote(text); clearTimeout(timer.current);
    unsent.current = () => { unsent.current = null; judge(ids, 'change', text); };
    timer.current = setTimeout(() => unsent.current?.(), 700);
  }
  if (p.status === 'published') return null;
  return (
    <div className={s.act}>
      <div className={s.two}>
        <button type="button" className={s.good} aria-pressed={p.verdict === 'good'} onClick={() => say('good')}>Looks good</button>
        <button type="button" className={s.change} aria-pressed={p.verdict === 'change'} onClick={() => say('change')}>Change this</button>
      </div>
      {p.verdict === 'change' && (
        <>
          <textarea ref={box} className={s.note} aria-label="What should change" placeholder="What should change?" maxLength={2000} value={note} onChange={(e) => type(e.target.value)} />
          <p>{p.status === 'scheduled' ? 'This one is already scheduled, so it still goes out on time unless it is changed first.' : 'This one is held back until you say it looks good.'}</p>
        </>
      )}
      {others.length > 0 && <label className={s.all}><input type="checkbox" checked={every} onChange={(e) => setEvery(e.target.checked)} />Also for the {others.length === 1 ? 'other place' : `${others.length} other places`} this film posts</label>}
      <div className={`${s.save} ${saved.wrong ? s.wrong : ''}`} role="status">{saved.text}</div>
    </div>
  );
}
