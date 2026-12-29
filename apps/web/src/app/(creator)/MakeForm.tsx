'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useState, useTransition } from 'react';
import { tellerName, howLong, isFilm, KINDS, kindOf, LOOKS, MADE, MOODS } from '@/lib/creator/catalog';
import { APPS, EMPTY_DRAFT, NO_APP, onlyWords, PLATFORM_NAMES, PLATFORMS, SEE, type Draft, type Platform, type Saved, type SeeId } from '@/lib/creator/contract';
import { hear, HEARD, type Heard, type HeardKey } from '@/lib/creator/hear';
import { create, saveThing } from './actions';
import { Connect } from './Connect';
import { AddFiles, appOf, Files, FilmFrame, frameOf, frameOfSaved, list, Opt, Phone, PlatformTabs, Pop, SaveAs, VoicePick } from './parts';

type Which = 'kind' | 'seconds' | 'app' | 'platforms' | 'see' | 'characters' | 'voice';
const REMEMBER = 'halyard-make';
const TIMES = [6, 10, 15, 20, 30, 45, 60, 90];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function MakeForm({ start, saved, ready }: { start: Partial<Draft> | null; saved: Saved[]; ready: boolean }) {
  const router = useRouter();
  const [raw, setD] = useState<Draft>({ ...EMPTY_DRAFT, ...start });
  // What was picked by hand stays. Everything else follows the words while they are typed.
  const [hand, setHand] = useState<HeardKey[]>([]);
  const own = useMemo(() => saved.filter((s) => s.kind === 'style').map((s) => ({ id: `saved:${s.id}`, name: s.name })), [saved]);
  const heard = useMemo(() => hear(raw.words, own), [raw.words, own]), began = useMemo(() => hear(start?.words ?? '', own), [start, own]);
  const held = (k: HeardKey) => hand.includes(k) || (start !== null && k in start && same(heard[k], began[k]));
  const used = HEARD.filter((k) => k in heard && !held(k)), against = HEARD.filter((k) => k in heard && held(k) && !(k === 'app' && heard.guess) && !same(heard[k], raw[k]) && hand.includes(k));
  let d: Draft = { ...raw, ...Object.fromEntries(used.map((k) => [k, heard[k]])) };
  if (raw.only) d = onlyWords(d);
  else if (used.includes('kind')) { d.kindWords = ''; if (!used.includes('seconds') && !held('seconds')) d.seconds = kindOf(d.kind).seconds ?? null; }
  if (used.includes('voice')) { d.voiceWords = ''; d.voiceFile = null; }
  const appKnown = used.includes('app') || hand.includes('app') || start?.app !== undefined;
  const [pop, setPop] = useState<{ which: Which; at: DOMRect } | null>(null);
  const [filter, setFilter] = useState('');
  const [preview, setPreview] = useState<Platform | null>(null);
  const [problem, setProblem] = useState('');
  const [busy, go] = useTransition();
  const set = (x: Partial<Draft>, by: HeardKey[] = HEARD.filter((k) => k in x)) => { setD((o) => ({ ...o, ...x })); if (by.length) setHand((h) => [...new Set([...h, ...by])]); setProblem(''); };

  // The places and "show me" from last time. Never the app, because a film for the wrong app is a wasted film.
  const [opened] = useState(start);
  useEffect(() => {
    try { const last = JSON.parse(localStorage.getItem(REMEMBER) ?? '{}') as Partial<Draft>; setD((o) => ({ ...o, platforms: last.platforms ?? o.platforms, see: last.see ?? o.see, ...opened })); } catch { /* private window */ }
  }, [opened]);

  const styles = saved.filter((s) => s.kind === 'style'), people = saved.filter((s) => s.kind === 'character');
  const frames = useMemo(() => [...saved.filter((s) => s.kind === 'style').map(frameOfSaved), ...LOOKS.map(frameOf)], [saved]);
  const shown = frames.filter((f) => !filter || (filter === 'fast' ? (f.minutes ?? 999) <= 35 : f.tags.includes(filter)));
  const picked = frames.find((f) => f.id === d.look) ?? null, app = appOf(d.app), kind = kindOf(d.kind), film = isFilm(d.kind);
  const at = preview && d.platforms.includes(preview) ? preview : d.platforms[0] ?? 'tiktok';
  const toggle = (p: Platform) => set({ platforms: PLATFORMS.filter((x) => (x === p) !== d.platforms.includes(x)) });

  function shuffle() {
    const any = <T,>(a: T[]) => a[Math.floor(Math.random() * a.length)]!;
    const k = any(KINDS.filter((x) => x.id !== 'other' && x.id !== d.kind)), l = any(frames.filter((f) => f.id !== d.look));
    set({ kind: k.id, kindWords: '', seconds: k.seconds ?? null, look: l.id }); setFilter('');
    requestAnimationFrame(() => document.querySelector('.film [aria-pressed=true]')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' }));
  }
  function send() {
    setProblem('');
    if (!d.only && !appKnown && d.words.trim()) { const at = document.querySelector('[data-app]'); if (at) { at.scrollIntoView({ block: 'center' }); setPop({ which: 'app', at: at.getBoundingClientRect() }); } return setProblem('Pick the app, or no app. Then press Create.'); }
    try { localStorage.setItem(REMEMBER, JSON.stringify({ platforms: raw.platforms, see: d.see === 'look' ? 'rough' : d.see })); } catch { /* private window */ }
    go(async () => {
      try { const made = await create(d); if ('problem' in made) setProblem(made.problem); else router.push(`/make/${made.id}`); }
      catch { setProblem('That did not go through. Your words are still here, so try again.'); }
    });
  }
  function talk() {
    const about = d.words.trim() ? `Help me shape this: ${d.words.trim()}` : `Give me ideas${d.app ? ` for ${app.name}` : ''}. Surprise me.`;
    try { sessionStorage.setItem('halyard-ask', about); } catch { /* the chat opens empty */ }
    router.push('/chat');
  }
  const Blank = ({ which, children }: { which: Which; children: React.ReactNode }) => {
    // A span, because a button cannot run on from one line to the next.
    const open = (e: React.SyntheticEvent<HTMLElement>) => { e.preventDefault(); setPop({ which, at: e.currentTarget.getBoundingClientRect() }); };
    return <span role="button" tabIndex={0} className={used.includes(which as HeardKey) ? 'blank heard' : 'blank'} data-app={which === 'app' ? '' : undefined} aria-haspopup="dialog" onClick={open} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') open(e); }}>{children}</span>;
  };
  // With no look chosen, the phone leafs through what has been made before.
  const [turn, setTurn] = useState(0), samples = frames.filter((f) => f.film && f.tags[0] !== 'mine'), idle = !picked && !d.lookWords;
  useEffect(() => { if (!idle) return; const t = setInterval(() => setTurn((n) => n + 1), 4000); return () => clearInterval(t); }, [idle]);
  const example = picked ?? (idle ? samples[turn % Math.max(1, samples.length)] ?? null : null);
  const kindName = d.kind === 'other' ? d.kindWords || 'something else' : kind.name;

  const named = (k: HeardKey, from: Heard | Draft): string => {
    switch (k) {
      case 'app': return from.app ? APPS[from.app]!.name : 'no app';
      case 'seconds': return `${from.seconds} seconds`;
      case 'platforms': return list((from.platforms ?? []).map((p) => PLATFORM_NAMES[p]));
      case 'kind': return kindOf(from.kind ?? 'video').name;
      case 'look': return frames.find((f) => f.id === from.look)?.name.toLowerCase() ?? 'no look';
      case 'voice': return tellerName(from.voice ?? 'auto');
      case 'see': return SEE[from.see ?? 'rough'].name;
    }
  };
  // The way it is sent when only the words count: whatever they say, and nothing that was picked.
  const caught = d.only ? HEARD.filter((k) => k in heard && k !== 'see') : used;
  const hearsay = !raw.words.trim() ? 'The sentence above follows what you type. Tap a part of it to change it yourself.'
    : `${caught.length ? `From your words: ${list(caught.map((k) => named(k, heard) + (k === 'app' && heard.guess ? ' (my guess)' : '')))}.` : ''} ${d.only ? 'Claude decides everything else.' : ''}`.trim();

  return (
    <main className="two" style={{ '--app': app.ground, '--appt': app.ink } as React.CSSProperties}>
      <section className="work">
        {!ready && <Connect />}
        <h1 className="say">
          {d.only ? <>Make exactly what I describe, and show me <Blank which="see">{SEE[d.see].name}</Blank>.</> : <>
          Make a {film && d.seconds && <><Blank which="seconds">{d.seconds}-second</Blank> </>}<Blank which="kind">{kindName}</Blank> {d.app || !appKnown ? 'for' : 'with'} <Blank which="app">{!appKnown ? 'which app?' : d.app ? app.name : 'no app'}</Blank> to post on <Blank which="platforms">{list(d.platforms.map((p) => PLATFORM_NAMES[p]))}</Blank>{film && <>, told by <Blank which="voice">{tellerName(d.voice)}</Blank></>}, and show me <Blank which="see">{SEE[d.see].name}</Blank>.</>}
        </h1>
        <div className="words">
          <textarea aria-label="Describe it in your own words" placeholder="Say it like you'd say it to a friend. What happens, what it's about, how it should feel." value={d.words} onChange={(e) => set({ words: e.target.value })} maxLength={6000} />
          <Files files={d.files} drop={(f) => set({ files: d.files.filter((x) => x !== f) })} />
          <div className="row">
            <AddFiles files={d.files} add={(files) => set({ files: files.slice(0, 10) })} label="Add pictures or clips" wrong={setProblem} />
            <button type="button" className="lnk" onClick={(e) => setPop({ which: 'characters', at: e.currentTarget.getBoundingClientRect() })}>{d.characters.length ? `With ${list(people.filter((p) => d.characters.includes(p.id)).map((p) => p.name))}` : 'Add a character'}</button>
            <button type="button" className="lnk" onClick={talk}>{d.words.trim() ? 'Talk it through' : 'Give me ideas'}</button>
            {d.words.trim() && <SaveAs label="Save as a template" name={d.words.slice(0, 40)} save={async (name) => { const r = await saveThing('template', name, { words: d.words, draft: d, picture: picked?.picture?.replace('/api/creator/file/', '') }); return 'problem' in r ? r.problem : null; }} />}
          </div>
        </div>
        <div className="heardline">
          <p className="hint" role="status">{hearsay}</p>
          {!d.only && against.map((k) => <p key={k} className="hint">Your words say {named(k, heard)}, but you picked {named(k, raw)}. <button type="button" className="lnk" onClick={() => setHand((h) => h.filter((x) => x !== k))}>Use {named(k, heard)}</button></p>)}
          <label className="only"><input type="checkbox" checked={d.only} onChange={(e) => set({ only: e.target.checked })} /> Use only my description</label>
        </div>
        {!d.only && <div className="look">
          <div className="lab"><h2>The look</h2><button type="button" className="lnk" onClick={shuffle}>Surprise me</button></div>
          <div className="words slim">
            <textarea aria-label="Describe any style" rows={1} placeholder={picked ? `${picked.name}, but… (say what to change, or leave it)` : 'Any style you can describe. Or pick a frame to start from.'} value={d.lookWords} onChange={(e) => set({ lookWords: e.target.value })} maxLength={2000} />
            <Files files={d.lookFiles} drop={(f) => set({ lookFiles: d.lookFiles.filter((x) => x !== f) })} />
            {(d.lookWords || d.lookFiles.length > 0) && <div className="row"><AddFiles files={d.lookFiles} add={(f) => set({ lookFiles: f.slice(0, 6) })} label="Add a picture of the look" wrong={setProblem} />{d.see !== 'look' && <button type="button" className="lnk" onClick={() => set({ see: 'look' })}>Show me two test pictures first</button>}</div>}
          </div>
          <div className="chips" role="group" aria-label="Filter looks">
            {[['', 'All'], ...(styles.length ? [['mine', 'Yours']] : []), ['fast', 'Fast'], ...Object.entries(MADE), ...Object.entries(MOODS)].map(([id, name]) => <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id!)}>{name}</button>)}
          </div>
          <div className="film">{shown.map((f) => <FilmFrame key={f.id} f={f} on={f.id === d.look} pick={() => set({ look: f.id === d.look ? null : f.id })} />)}</div>
        </div>}
        <div className="row create">
          <button type="button" className="go" disabled={busy} onClick={send}>{busy ? 'Sending…' : 'Create'}</button>
          <p className="cost" role="status">{problem ? <b className="bad">{problem}</b> : <><b>No extra cost.</b> {picked?.minutes ? `About ${howLong(picked.minutes)}` : film ? 'Usually half an hour to a few hours' : 'Usually under half an hour'}, from your Claude plan.</>}</p>
        </div>
        {ready && <Connect ready />}
      </section>
      <aside className="stage">
        {d.platforms.length > 0 && <PlatformTabs all={d.platforms} at={at} pick={setPreview} />}
        <Phone platform={at} handle={d.app ? app.name.toLowerCase() : 'yourname'} caption="Your caption goes here">
          {example?.film ? <video key={example.id} src={example.film} poster={example.picture ?? undefined} muted loop autoPlay playsInline className="v" /> : example?.picture ? <img className="v" src={example.picture} alt="" />
            : <div className="blankfilm"><b>{picked?.name ?? (d.lookWords || 'Any look')}</b><span>{picked?.line ?? (d.lookWords ? 'Nobody has made this yet.' : 'Describe one, or pick a frame.')}</span></div>}
        </Phone>
        <p className="under">{idle && example ? `Any style you can think of. This one is ${example.name.toLowerCase()}.` : picked?.film || picked?.picture ? `An example of ${picked.name.toLowerCase()}, shown the way ${PLATFORM_NAMES[at]} shows it. Yours will be new.` : 'No example yet. Ask for the style first and you see it before anything is made.'}</p>
      </aside>

      {pop && <Pop key={pop.which} at={pop.at} close={() => setPop(null)} title={{ kind: 'What are we making?', seconds: 'How long?', app: 'Which app is it for?', platforms: 'Where will it go? Pick as many as you like.', see: 'What do you want to see first?', characters: 'Who is in it?', voice: 'Who tells it?' }[pop.which]}>
        {pop.which === 'kind' && <>
          <form className="inpop" onSubmit={(e) => { e.preventDefault(); const w = String(new FormData(e.currentTarget).get('w')).trim(); if (w) { set({ kind: 'other', kindWords: w, seconds: d.seconds ?? 15 }, ['kind']); setPop(null); } }}><input name="w" aria-label="Any other kind of post" placeholder="Anything else? Type it" defaultValue={d.kindWords} maxLength={120} /><button className="go s">Use</button></form>
          {KINDS.filter((k) => k.id !== 'other').map((k) => <Opt key={k.id} name={k.name[0]!.toUpperCase() + k.name.slice(1)} line={k.line} on={d.kind === k.id} pick={() => { set({ kind: k.id, kindWords: '', seconds: k.seconds ?? null }, ['kind']); setPop(null); }} />)}
        </>}
        {pop.which === 'seconds' && <div className="times">{TIMES.map((n) => <button key={n} type="button" aria-pressed={d.seconds === n} onClick={() => { set({ seconds: n }); setPop(null); }}>{n} s</button>)}</div>}
        {pop.which === 'app' && [[null, NO_APP] as const, ...Object.entries(APPS)].map(([id, a]) => <Opt key={a.name} name={a.name} line={a.line} color={a.ground} on={appKnown && d.app === id} pick={() => { set({ app: id }); setPop(null); }} />)}
        {pop.which === 'voice' && <><VoicePick value={d} set={({ voice, voiceWords, voiceFile }) => set({ voice, voiceWords, voiceFile })} wrong={setProblem} />{problem && <p className="bad hint" role="alert">{problem}</p>}<button type="button" className="go s" onClick={() => setPop(null)}>Done</button></>}
        {pop.which === 'platforms' && <>{PLATFORMS.map((p) => <Opt key={p} name={PLATFORM_NAMES[p]} on={d.platforms.includes(p)} pick={() => toggle(p)} />)}<button type="button" className="go s" onClick={() => setPop(null)}>Done</button></>}
        {pop.which === 'see' && (Object.keys(SEE) as SeeId[]).map((s) => <Opt key={s} name={SEE[s].name[0]!.toUpperCase() + SEE[s].name.slice(1)} line={SEE[s].line} on={d.see === s} pick={() => { set({ see: s }); setPop(null); }} />)}
        {pop.which === 'characters' && <>{people.map((p) => <Opt key={p.id} name={p.name} line={p.body.words.slice(0, 80)} on={d.characters.includes(p.id)} pick={() => set({ characters: d.characters.includes(p.id) ? d.characters.filter((x) => x !== p.id) : [...d.characters, p.id].slice(0, 6) })} />)}<p className="hint">{people.length ? 'Make more in the ' : 'A saved character can star in any style. Make one in the '}<Link href="/library?show=character">Library</Link>.</p></>}
      </Pop>}
    </main>
  );
}
