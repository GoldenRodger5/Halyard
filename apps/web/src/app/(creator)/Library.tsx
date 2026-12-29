'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState } from 'react';
import { kindOf, lookOf, STARTERS } from '@/lib/creator/catalog';
import { PLATFORM_NAMES, type Piece, type Platform, type Saved, type SavedKind } from '@/lib/creator/contract';
import { forget, saveThing, tick } from './actions';
import { expected, minutesLeft, sayMinutes, type Took } from '@/lib/creator/timing';
import { AddFiles, appOf, Files, fileUrl, isMovie } from './parts';

type Tab = 'made' | SavedKind;
const TABS: Array<[Tab, string, string]> = [
  ['made', 'Made', 'Everything you make shows up here, finished or not.'], ['idea', 'Ideas', 'Ideas you save in the chat wait here until you want them.'],
  ['style', 'Styles', 'Describe a style on Make, ask to see it first, and save it if you like it.'], ['character', 'Characters', 'Someone you want to see again, in any style.'],
  ['template', 'Templates', 'A whole setup you liked, ready to fill in again.'], ['prompt', 'Prompts', 'Plans from the chat, kept word for word.'],
];
const STATE: Record<string, string> = { waiting: 'In line', sending: 'Starting', working: 'Being made', question: 'Has a question', done: 'Ready', failed: 'Did not work', quiet: 'Gone quiet', stopped: 'Stopped' };
const stateOf = (p: Piece) => { const v = p.versions[0]!; return v.state === 'done' && v.request.stop_after ? 'Rough' : v.postedAt ? 'On Posts' : STATE[v.state]!; };
const kindName = (p: Piece) => { const d = p.versions[0]!.request.draft; return d.kind === 'other' ? d.kindWords : kindOf(d.kind).name; };
const lookName = (p: Piece) => { const r = p.versions[0]!.request; return r.look_card?.name ?? lookOf(r.draft.look)?.name ?? (r.draft.lookWords ? 'Your own words' : 'Open'); };
function cover(p: Piece): string | null {
  for (const v of p.versions) { const f = v.result?.files[0], pic = f?.cover ?? f?.slides[0] ?? [...v.pictures].reverse().find((x) => !isMovie(x)); if (pic) return fileUrl(v.id, pic); }
  return null;
}
const count = (all: string[]) => [...all.reduce((m, x) => m.set(x, (m.get(x) ?? 0) + 1), new Map<string, number>())].sort((a, b) => b[1] - a[1]).map(([x]) => x);

export function Library({ pieces, saved, show, past }: { past: Took[]; pieces: Piece[]; saved: Saved[]; show?: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>(TABS.some(([t]) => t === show) ? (show as Tab) : 'made');
  const [f, setF] = useState({ app: '', place: '', kind: '', look: '', state: '' }), [find, setFind] = useState('');
  const [now, setNow] = useState<number | null>(null), busy = pieces.some((p) => ['waiting', 'sending', 'working'].includes(p.versions[0]!.state));
  useEffect(() => { setNow(Date.now()); if (!busy) return; const t = setInterval(() => { setNow(Date.now()); if (!document.hidden) void tick().then(() => router.refresh()).catch(() => undefined); }, 20_000); return () => clearInterval(t); }, [busy, router]);
  const left = (p: Piece) => { const v = p.versions[0]!, m = now && v.state === 'working' ? minutesLeft(v, expected(v, past).minutes, now) : null; return m ? `, about ${sayMinutes(m)} left` : ''; };
  const has = (t: string) => t.toLowerCase().includes(find.trim().toLowerCase());
  const facets = useMemo(() => ({
    app: count(pieces.map((p) => appOf(p.versions[0]!.request.app).name)), place: count(pieces.flatMap((p) => p.versions[0]!.request.draft.platforms.map((x: Platform) => PLATFORM_NAMES[x]))),
    kind: count(pieces.map(kindName)), look: count(pieces.map(lookName)), state: count(pieces.map(stateOf)),
  }), [pieces]);
  const made = pieces.filter((p) => { const r = p.versions[0]!.request; return (!f.app || appOf(r.app).name === f.app) && (!f.place || r.draft.platforms.some((x: Platform) => PLATFORM_NAMES[x] === f.place)) && (!f.kind || kindName(p) === f.kind) && (!f.look || lookName(p) === f.look) && (!f.state || stateOf(p) === f.state) && has(`${p.title} ${r.words}`); });
  const mine = saved.filter((s) => s.kind === tab && has(`${s.name} ${s.body.words}`)), filtered = !!find || Object.values(f).some(Boolean);
  const empty = TABS.find(([t]) => t === tab)![2];

  return (
    <main className="lib">
      <h1 className="big">Library</h1>
      <div className="chips big" role="tablist" aria-label="What to show">{TABS.map(([t, name]) => { const n = t === 'made' ? pieces.length : saved.filter((s) => s.kind === t).length; return <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}>{name}{n > 0 && <small>{n}</small>}</button>; })}</div>
      {(tab === 'made' ? pieces.length > 0 : saved.some((s) => s.kind === tab)) && <div className="filters">
        {tab === 'made' && ([['app', 'App'], ['place', 'Place'], ['kind', 'Kind'], ['look', 'Look'], ['state', 'Where it stands']] as const).map(([k, name]) => facets[k].length > 1 && <label key={k}><span>{name}</span><select value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })}><option value="">Any</option>{facets[k].map((x) => <option key={x}>{x}</option>)}</select></label>)}
        <label><span>Find</span><input type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Any word" /></label>
        {filtered && <button type="button" className="lnk" onClick={() => { setF({ app: '', place: '', kind: '', look: '', state: '' }); setFind(''); }}>Clear</button>}
      </div>}

      {tab === 'made' && (made.length ? <div className="tm">{made.map((p) => { const pic = cover(p), a = appOf(p.versions[0]!.request.app); return <Link key={p.id} href={`/make/${p.id}`}><div className="fm">{pic ? <img src={pic} alt="" loading="lazy" /> : <div className="noart" style={{ background: a.ground, color: a.ink }}>{p.title}</div>}</div><b>{p.title}</b><small>{stateOf(p)}{left(p)}, {a.name}</small></Link>; })}</div>
        : <Nothing text={filtered ? 'Nothing matches. Clear a filter.' : empty} to={filtered ? undefined : '/make'} go="Make something" />)}

      {tab === 'character' && <NewCharacter done={() => router.refresh()} />}
      {(tab === 'template' || tab === 'style' || tab === 'character') && <div className="tm">{mine.map((s) => <div key={s.id} className="card"><Link href={`/make?from=${s.id}`}><div className="fm">{s.body.picture && !isMovie(s.body.picture) ? <img src={`/api/creator/file/${s.body.picture}`} alt="" loading="lazy" /> : <div className="noart">{s.name}</div>}</div><b>{s.name}</b><small>{s.body.card?.line || s.body.words.slice(0, 90)}</small></Link><Drop s={s} /></div>)}</div>}
      {(tab === 'idea' || tab === 'prompt') && <div>{mine.map((s) => <div key={s.id} className="pr"><div><b>{s.name}</b><p>{s.body.words.replace(`${s.name}. `, '').slice(0, 320)}</p>{s.body.draft?.lookWords && <p>{s.body.draft.lookWords.slice(0, 200)}</p>}</div><div className="row"><Link className="go s l" href={`/make?from=${s.id}`}>Use it</Link><Drop s={s} /></div></div>)}</div>}
      {tab === 'template' && !find && <section><h2 className="sub">Starting points</h2><p className="hint">Filled in already. Change any of it.</p>{STARTERS.map((x) => <div key={x.id} className="pr"><div><b>{x.name}</b><p>{x.draft.words}</p></div><Link className="go s l" href={`/make?from=start-${x.id}`}>Use it</Link></div>)}</section>}
      {tab !== 'made' && !mine.length && !(tab === 'template' && !find) && <Nothing text={filtered && find ? 'Nothing matches.' : empty} to={tab === 'idea' || tab === 'prompt' ? '/chat' : tab === 'character' ? undefined : '/make'} go={tab === 'idea' || tab === 'prompt' ? 'Open the chat' : 'Open Make'} />}
    </main>
  );
}
const Nothing = ({ text, to, go }: { text: string; to?: string; go: string }) => <div className="nothing"><p>{text}</p>{to && <Link className="go s" href={to}>{go}</Link>}</div>;
function Drop({ s }: { s: Saved }) {
  const router = useRouter();
  return <button type="button" className="lnk quiet" aria-label={`Remove ${s.name}`} onClick={() => { if (confirm(`Remove ${s.name}?`)) void forget('saved', s.id).then(() => router.refresh()); }}>Remove</button>;
}
function NewCharacter({ done }: { done: () => void }) {
  const [open, setOpen] = useState(false), [pic, setPic] = useState<string[]>([]), [wrong, setWrong] = useState('');
  if (!open) return <div><button type="button" className="go s l" onClick={() => setOpen(true)}>New character</button></div>;
  return <form className="ask" onSubmit={(e) => { e.preventDefault(); const x = new FormData(e.currentTarget); void saveThing('character', String(x.get('name')), { words: String(x.get('words')), picture: pic[0] ? `uploads/${pic[0]}` : undefined }).then((r) => { if ('problem' in r) setWrong(r.problem); else { setOpen(false); setPic([]); done(); } }); }}>
    <label className="field">Name<input name="name" required maxLength={80} autoFocus /></label>
    <label className="field">Who they are and what they look like<textarea name="words" required maxLength={3000} placeholder="A nervous moth in a borrowed coat. Talks too fast. Always carrying a lamp." /></label>
    <Files files={pic} drop={() => setPic([])} />{wrong && <p className="bad" role="alert">{wrong}</p>}
    <div className="row"><button className="go s">Save</button><AddFiles files={[]} add={(f) => setPic(f.slice(0, 1))} label="Add a picture" wrong={setWrong} /><button type="button" className="lnk" onClick={() => setOpen(false)}>Cancel</button></div>
  </form>;
}
