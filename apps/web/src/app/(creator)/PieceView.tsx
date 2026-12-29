'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import { isFilm, KINDS, kindOf, lookOf, tellerName } from '@/lib/creator/catalog';
import { mediaOf, PLATFORM_NAMES, rowFor, RUNNING, STEPS, WHO, type Narration, type Piece, type Platform, type Version } from '@/lib/creator/contract';
import { expected, minutesLeft, sayMinutes, type Took } from '@/lib/creator/timing';
import { change, create, forget, saveThing, sendToPosts, tell, tick } from './actions';
import { Connect } from './Connect';
import { appOf, freshUrl, isMovie, Media, Opt, Phone, PlatformTabs, Pop, SaveAs, SaveFiles, VoicePick } from './parts';

const DIALS = ['Funnier', 'Calmer', 'Faster', 'Shorter', 'Stranger', 'More detail', 'Better opening', 'Better ending'];
const ago = (from: string, now: number) => { const m = Math.max(0, Math.round((now - Date.parse(from)) / 60_000)); return m < 1 ? 'just now' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`; };

export function PieceView({ piece, ready, sends, past }: { past: Took[]; piece: Piece; ready: boolean; sends: boolean }) {
  const router = useRouter();
  const [n, setN] = useState(piece.versions[0]!.n);
  const [place, setPlace] = useState<Platform | null>(null), [page, setPage] = useState(0), [picture, setPicture] = useState<string | null>(null);
  const [text, setText] = useState(''), [redo, setRedo] = useState<number[]>([]), [problem, setProblem] = useState('');
  const [more, setMore] = useState<DOMRect | null>(null), [posting, setPosting] = useState(false), [posted, setPosted] = useState('');
  const [voice, setVoice] = useState<Narration | null>(null), [voicing, setVoicing] = useState<DOMRect | null>(null), [lost, setLost] = useState(0), [comparing, setComparing] = useState(false);
  const film = useRef<HTMLVideoElement>(null), said = useRef<HTMLDivElement>(null);
  const [busy, go] = useTransition();
  const v = piece.versions.find((x) => x.n === n) ?? piece.versions[0]!, latest = v === piece.versions[0];
  const r = v.request, app = appOf(r.app), running = RUNNING.includes(v.state);
  const places = r.draft.platforms, at = place && places.includes(place) ? place : places[0]!;

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => { if (!document.hidden) void tick().then(() => { setLost(0); router.refresh(); }).catch(() => setLost((n) => n + 1)); }, 7000);
    return () => clearInterval(t);
  }, [running, router]);

  const act = (what: () => Promise<{ id: string } | { problem: string } | boolean>) => { setProblem(''); go(async () => {
    try { const x = await what(); if (typeof x === 'object' && 'problem' in x) setProblem(x.problem); else if (x === false) setProblem('That changed a moment ago. Here is how it is now.'); else setText(''); router.refresh(); }
    catch { setProblem('That did not go through. Try again.'); }
  }); };

  /** Pins what is said next to the second that is on screen. */
  const note = () => {
    const t = Math.max(0, film.current?.currentTime ?? 0); film.current?.pause();
    setText((x) => `${x.trim() ? `${x.trimEnd()}\n` : ''}At ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}: `);
    requestAnimationFrame(() => { const b = said.current?.querySelector('textarea'); b?.focus({ preventScroll: true }); b?.setSelectionRange(b.value.length, b.value.length); b?.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
  };
  const row = v.result ? rowFor(v.result, at) : null, media = row ? mediaOf(row) : [], shownPage = Math.min(page, Math.max(0, media.length - 1));
  const drawn = v.pictures.map((p) => freshUrl(v, p));
  const review = v.result?.review, beside = comparing && review?.beside ? freshUrl(v, review.beside) : null;
  const big = beside ?? (media.length ? freshUrl(v, media[shownPage]!) : picture ?? (v.state === 'question' && r.stop_after === 'rough' ? [...drawn].reverse().find(isMovie) : null) ?? drawn.at(-1) ?? null);
  const cover = (x: Version) => { const f = x.result?.files[0], p = f?.cover ?? f?.slides[0] ?? x.pictures.at(-1); return p && !isMovie(p) ? freshUrl(x, p) : null; };
  const scenes = v.plan?.scenes?.length ? v.plan.scenes : r.scenes ?? [];
  const styleName = v.lookCard?.name ?? r.look_card?.name ?? lookOf(r.draft.look)?.name;

  return (
    <main className="two first" style={{ '--app': app.ground, '--appt': app.ink } as React.CSSProperties}>
      <section className="work">
        <div><h1 className="big">{piece.title}</h1>
          <p className="meta">{app.name}, {r.draft.kind === 'other' ? r.draft.kindWords : kindOf(r.draft.kind).name}{styleName ? `, ${styleName.toLowerCase()}` : ''}{piece.chatId && <>. <Link href={`/chat/${piece.chatId}`}>Back to the chat</Link></>}</p></div>

        {v.state === 'done' && (v.result || r.stop_after) && <div className="acts">
          <div className="row">
            {latest && r.stop_after && <button type="button" className="go" disabled={busy} onClick={() => act(() => change(piece.id, { see: 'final', changes: text, redo, voice: voice ?? undefined }))}>{r.stop_after === 'rough' ? 'Make the finished one' : 'Make this'}</button>}
            {r.app && r.stop_after === null && <button type="button" className="go" onClick={() => setPosting(!posting)}>Send to Posts</button>}
            {media.length > 0 && <SaveFiles files={media.map((m, i) => ({ url: freshUrl(v, m), name: `${piece.title.replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase() || 'halyard'}${media.length > 1 ? `-${i + 1}` : ''}${/\.\w+$/.exec(m)?.[0] ?? ''}` }))} wrong={setProblem} />}
            <button type="button" className="lnk" onClick={(e) => setMore(e.currentTarget.getBoundingClientRect())}>Turn it into something else</button>
            <SaveAs label="Save as a template" name={piece.title} save={async (name) => { const x = await saveThing('template', name, { words: r.draft.words, draft: { ...r.draft, files: [] }, picture: cover(v)?.replace('/api/creator/file/', '').replace(/\?.*/, '') }); return 'problem' in x ? x.problem : null; }} />
          </div>
          {latest && r.stop_after && <p className="cost">{r.stop_after === 'rough' ? 'This is the rough. The finished one keeps what works.' : r.stop_after === 'look' ? 'These are only tests of the look.' : 'This is only the plan. Nothing has been made yet.'}</p>}
          {posting && <PostIt places={places} sends={sends} busy={busy} send={(when) => go(async () => { try { const x = await sendToPosts(v.id, piece.id, when); setPosted([x.done.length ? `On your Posts page for ${x.done.map((p) => PLATFORM_NAMES[p as Platform]).join(', ')}.` : '', x.problem ?? ''].filter(Boolean).join(' ')); if (x.done.length) setPosting(false); } catch { setPosted('That did not go through. Try again.'); } })} />}
          {(posted || v.postedAt) && <p className="cost" role="status">{posted || 'Already on your Posts page.'} <Link href="/posts">Open Posts</Link></p>}
        </div>}
        {problem && <p className="bad" role="alert">{problem}</p>}
        {piece.versions.length > 1 && <div><div className="lab"><h2>Versions</h2></div><div className="dark"><div className="vers">{piece.versions.map((x) => (
          <button type="button" key={x.id} className="fr" aria-current={x === v} onClick={() => { setN(x.n); setPage(0); setPicture(null); setComparing(false); }}>{cover(x) ? <img src={cover(x)!} alt="" /> : <span className="bare"><b>{x.n}</b></span>}<span>Version {x.n}</span><small>{x === v ? 'SHOWN' : ' '}</small></button>))}</div></div></div>}

        {v.plan?.original && <div className="note"><b>This is an original.</b> You named {v.plan.original.asked.replace(/\.$/, '')}. {v.plan.original.made}</div>}

        {running && <Progress v={v} ready={ready} past={past} lost={lost > 1} />}
        {running && <div className="row"><button type="button" className="lnk" disabled={busy} onClick={() => act(() => tell(v.id, 'stop'))}>Stop making this</button>{v.sessionUrl && <a className="lnk" href={v.sessionUrl} target="_blank" rel="noreferrer">Watch Claude work</a>}</div>}

        {v.state === 'question' && v.status?.question && <div className="ask" ref={said}>
          <h2>{v.status.question.text}</h2>
          <div className="picks">{v.status.question.options.map((o, i) => <button type="button" key={o} className={i === v.status!.question!.suggested ? 'go s' : 'go s l'} disabled={busy} onClick={() => act(() => tell(v.id, 'answer', o))}>{o}</button>)}</div>
          <Say label="Or say it your way" text={text} set={setText} button="Send" busy={busy} send={() => act(() => tell(v.id, 'answer', text))} />
        </div>}
        {['failed', 'quiet', 'stopped'].includes(v.state) && <div className="ask">
          <h2>{v.state === 'stopped' ? 'You stopped this one' : v.state === 'quiet' ? 'No word for a while' : 'This one did not work out'}</h2>
          {v.state !== 'stopped' && <p>{v.problem}</p>}
          {latest && <div className="row"><button type="button" className="go s" disabled={busy} onClick={() => act(() => tell(v.id, 'again'))}>Try again</button></div>}
          {!ready && <Connect />}
        </div>}

        {v.lookCard && <div className="note"><b>{v.lookCard.name}.</b> {v.lookCard.line ?? ([...v.lookCard.made_of, ...v.lookCard.feels_like].join(', ') || 'A new style.')}{' '}
          <SaveAs label="Save this look" name={v.lookCard.name} save={async (name) => { const x = await saveThing('style', name, { words: r.draft.lookWords, card: v.lookCard, picture: v.pictures.at(-1) ? `versions/${v.id}/${v.pictures.at(-1)}` : undefined }); return 'problem' in x ? x.problem : null; }} /></div>}

        {v.plan?.idea && <div className="cap"><h2>The idea</h2><p>{v.plan.idea}</p></div>}
        {scenes.length > 0 && <div className="cap"><div className="lab"><h2>Scenes</h2>{latest && v.state === 'done' && <span className="hint">Tap the ones to redo</span>}</div>
          <ol className="scenes">{scenes.map((s, i) => { const on = redo.includes(i + 1); return <li key={i}><button type="button" aria-pressed={on} disabled={!latest || v.state !== 'done'} onClick={() => setRedo(on ? redo.filter((x) => x !== i + 1) : [...redo, i + 1].sort((a, b) => a - b))}>{s.picture && <img src={freshUrl(v, s.picture)} alt="" />}<b>{s.time ?? i + 1}</b><span>{s.shows}{s.says && <q>{s.says}</q>}</span></button></li>; })}</ol></div>}

        {latest && ['done', 'stopped', 'failed'].includes(v.state) && <div ref={said}>
          <Say label={redo.length ? `What should change in scene ${redo.join(' and ')}?` : 'What should change?'} text={text} set={setText} button={`Make version ${v.n + 1}`} busy={busy} send={() => act(() => change(piece.id, { changes: text, redo, voice: voice ?? undefined }))} may={redo.length > 0 || !!voice} />
          {isFilm(r.draft.kind) && <p className="cost">Told by {tellerName((voice ?? r.draft).voice ?? 'auto')}{voice ? ' from the next version on' : ''}. <button type="button" className="lnk" onClick={(e) => setVoicing(e.currentTarget.getBoundingClientRect())}>Change the voice</button></p>}
          <div className="chips tight">{DIALS.map((x) => <button type="button" key={x} onClick={() => setText((t) => (t ? `${t.replace(/[.\s]*$/, '')}. ${x}.` : `${x}.`))}>{x}</button>)}</div>
        </div>}

        {row?.caption && <Caption place={PLATFORM_NAMES[at]} title={row.title} text={row.caption} />}
        {row?.comment && <Caption place={null} title={null} text={row.comment} />}
        {!!review?.notes.length && <div className="chk"><h2>What was made better</h2>
          {review.notes.map((c, i) => <div key={i} data-r={c.fixed ? 'pass' : 'warn'}><b>{c.fixed ? '✓' : '!'}</b><span>{WHO[c.who] ?? c.who}{c.at != null && ` at ${Math.floor(c.at / 60)}:${String(Math.floor(c.at % 60)).padStart(2, '0')}`}: {c.says}{c.fixed && <><br />{c.fixed}</>}</span></div>)}</div>}
        {v.result && <div className="chk"><h2>Checked before you saw it</h2>
          {v.result.checks.map((c, i) => <div key={i} data-r={c.result}><b>{c.result === 'pass' ? '✓' : c.result === 'warn' ? '!' : '✕'}</b><span>{c.name}{c.says && `: ${c.says}`}</span></div>)}
          {v.result.not_checked.map((c) => <div key={c}><b>?</b><span>{c}</span></div>)}</div>}

                <button type="button" className="lnk quiet" onClick={() => { if (confirm('Remove this from your Library?')) void forget('piece', piece.id).then(() => router.push('/library')); }}>Remove</button>
      </section>

      <aside className={big || row ? 'stage' : 'stage late'}>
        {row && places.length > 1 && <PlatformTabs all={places} at={at} pick={(p) => { setPlace(p); setPage(0); }} />}
        <Phone>{big ? <Media src={big} film={film} sound={isMovie(big) && (media.length > 0 || v.state === 'question')} /> : row?.text ? <div className="textpost">{row.text}</div> : <div className="blankfilm"><b>{running ? 'Nothing drawn yet' : piece.title}</b><span>{running ? 'Pictures show up here as they are made.' : r.words.slice(0, 160)}</span></div>}</Phone>
        {media.length > 1 && <div className="dots">{media.map((m, i) => <button type="button" key={m} aria-label={`Page ${i + 1}`} aria-current={i === shownPage} onClick={() => setPage(i)} />)}</div>}
        {!media.length && drawn.length > 1 && <div className="strip">{[...drawn.filter(isMovie), ...drawn.filter((p) => !isMovie(p)).slice(-8)].map((p) => <button type="button" key={p} aria-label="Show this picture" aria-current={p === big} onClick={() => setPicture(p)}>{isMovie(p) ? <video src={p} muted playsInline /> : <img src={p} alt="" />}</button>)}</div>}
        {review?.beside && <button type="button" className="lnk" aria-pressed={comparing} onClick={() => setComparing(!comparing)}>{comparing ? 'Back to the film' : 'See old and new side by side'}</button>}
        {big && !beside && isMovie(big) && latest && ['done', 'question'].includes(v.state) && <button type="button" className="go s l" onClick={note}>Say something about this moment</button>}
        <p className="under">{beside ? 'The old one is on the left, the new one on the right. No sound.' : row ? `Version ${v.n}${row.seconds ? `, ${Math.round(row.seconds)} seconds` : ''}${row.width ? `, ${row.width} × ${row.height}` : ''}${r.stop_after === 'rough' ? ', a rough' : ''}` : running ? 'If it is going the wrong way, stop it early.' : ''}</p>
      </aside>

      {voicing && <Pop title="Who tells it?" at={voicing} close={() => setVoicing(null)}><VoicePick value={voice ?? { voice: r.draft.voice ?? 'auto', voiceWords: r.draft.voiceWords ?? '', voiceFile: r.draft.voiceFile ?? null }} set={setVoice} wrong={setProblem} />{problem && <p className="bad hint" role="alert">{problem}</p>}<button type="button" className="go s" onClick={() => setVoicing(null)}>Done</button></Pop>}
      {more && <Pop title="Same idea, new shape" at={more} close={() => setMore(null)}>{KINDS.filter((k) => k.id !== 'other' && k.id !== r.draft.kind).map((k) => <Opt key={k.id} name={k.name[0]!.toUpperCase() + k.name.slice(1)} line={k.line} pick={() => { setMore(null); setProblem(''); go(async () => { const made = await create({ ...r.draft, kind: k.id, kindWords: '', seconds: k.seconds ?? null, scenes: [], title: '', see: 'rough', words: `${r.draft.words}\n\nThis was already made as ${isFilm(r.draft.kind) ? 'a film' : 'a post'} called "${piece.title}"${v.plan?.idea ? `: ${v.plan.idea}` : ''}. Keep the idea and rethink it for the new shape.` }, piece.chatId); if ('problem' in made) setProblem(made.problem); else router.push(`/make/${made.id}`); }); }} />)}</Pop>}
    </main>
  );
}

function Progress({ v, ready, past, lost }: { v: Version; ready: boolean; past: Took[]; lost: boolean }) {
  const [now, setNow] = useState<number | null>(null);
  useEffect(() => { setNow(Date.now()); const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  const guess = expected(v, past);
  if (v.state !== 'working') return <div className="ask"><h2>{ready ? 'In line' : 'Waiting for Claude to be connected'}</h2><p role="status">{v.problem ?? (ready ? 'It starts as soon as there is room. Three are made at a time.' : 'It keeps its place and starts by itself after that.')} About {sayMinutes(guess.minutes)} once it starts.</p>{!ready && <Connect />}</div>;
  const left = now ? minutesLeft(v, guess.minutes, now) : null, gone = now && v.sentAt ? Math.max(0, Math.floor((now - Date.parse(v.sentAt)) / 1000)) : 0;
  const clock = `${gone >= 3600 ? `${Math.floor(gone / 3600)}:` : ''}${String(Math.floor(gone / 60) % 60).padStart(gone >= 3600 ? 2 : 1, '0')}:${String(gone % 60).padStart(2, '0')}`;
  const at = Math.max(0, STEPS.findIndex(([id]) => id === v.status?.step));
  return <>
    {now && <div className="timer"><b>{left ? `About ${sayMinutes(left)} left` : 'Taking longer than expected'}</b><span>{left ? `Ready around ${new Date(now + left * 60_000).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}. ` : 'It is still working. '}<time role="timer">{clock}</time> so far</span></div>}
    {lost && <p className="bad" role="alert">No connection right now, so this may be behind. It keeps being made, and this page catches up by itself.</p>}
    <p className="lead">You can close this page. It keeps going, and the finished piece waits here.</p>
    <div className="bar" role="progressbar" aria-label="How far it is" aria-valuemin={0} aria-valuemax={100} aria-valuenow={v.status?.percent ?? 2}><i style={{ width: `${Math.max(2, v.status?.percent ?? 2)}%` }} /></div>
    <ol className="steps">{STEPS.slice(0, -1).map(([id, name], i) => <li key={id} className={i < at ? 'ok' : i === at ? 'on' : ''}><span>{i < at ? '✓' : i === at ? '●' : '○'}</span>{name}<time>{i === at ? v.status?.says ?? 'Starting' : ''}</time></li>)}</ol>
    {now && v.heardAt && now - Date.parse(v.heardAt) > 600_000 && <p className="hint">Last heard {ago(v.heardAt, now)} ago.</p>}
    {!guess.learned && <p className="hint">The time is a first guess. It gets better after a few finished ones.</p>}
  </>;
}
function Say({ label, text, set, button, busy, send, may = false }: { label: string; text: string; set: (t: string) => void; button: string; busy: boolean; send: () => void; may?: boolean }) {
  return <div className="words"><textarea aria-label={label} placeholder={label} value={text} maxLength={4000} onChange={(e) => set(e.target.value)} /><div className="row end"><button type="button" className="go s" disabled={busy || (!text.trim() && !may)} onClick={send}>{busy ? 'One moment…' : button}</button></div></div>;
}
function Caption({ place, title, text }: { place: string | null; title?: string | null; text: string }) {
  const [copied, setCopied] = useState(false);
  return <div className="cap"><div className="lab"><h2>{place ? `Caption for ${place}` : 'First comment'}</h2><button type="button" className="lnk" onClick={() => void navigator.clipboard.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1800); })}>{copied ? 'Copied' : 'Copy'}</button></div>{title && <p><b>{title}</b></p>}<p className="pre">{text}</p></div>;
}
function PostIt({ places, sends, busy, send }: { places: Platform[]; sends: boolean; busy: boolean; send: (when: string) => void }) {
  const [when, setWhen] = useState('');
  useEffect(() => { const t = new Date(Date.now() + 864e5); t.setHours(18, 0, 0, 0); setWhen(new Date(t.getTime() - t.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)); }, []);
  return <div className="ask"><label className="field">When should it go out?<input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} /></label>
    <p>It goes to {places.map((p) => PLATFORM_NAMES[p]).join(', ')} on your Posts page and is held there until you say it looks good.{!sends && ' Halyard does not send posts out by itself yet, so approving it there keeps it ready.'}</p>
    <button type="button" className="go s" disabled={busy || !when} onClick={() => send(new Date(when).toISOString())}>{busy ? 'Getting it ready…' : 'Put it on Posts'}</button></div>;
}
