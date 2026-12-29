'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState, useTransition } from 'react';
import type { ChatEvent } from '@/lib/creator/chat';
import { drawingUrl, filesIn, planToDraft, splitFiles, withFiles, type ChatMessage, type ChatPlan } from '@/lib/creator/chatShapes';
import { tellerName } from '@/lib/creator/catalog';
import { PLATFORM_NAMES, type Platform, type Saved } from '@/lib/creator/contract';
import { create, saveThing } from './actions';
import { AddFiles, appOf, Files, list, Phone, Pop } from './parts';

const STARTS = ['Pitch me five ideas that look nothing like each other', 'I have a feeling but no idea yet. Ask me one question', 'Take one of my apps somewhere strange', 'Invent an animation style nobody has seen'];
const DIALS = ['Weirder', 'Warmer', 'Funnier', 'Simpler', 'A different style', 'Start later in the action'];

/** What was just sent, held so it can go back in the box if it never reached the server. */
type Sent = { mine: ChatMessage; said: string; add: string[] };

export function Chat({ id, start, waiting = false, chats, saved }: { id: string | null; start: ChatMessage[]; waiting?: boolean; chats: Array<{ id: string; title: string; busy?: boolean }>; saved: Saved[] }) {
  const router = useRouter();
  const [chatId, setChatId] = useState(id), [messages, setMessages] = useState(start);
  const [text, setText] = useState(''), [files, setFiles] = useState<string[]>([]), [live, setLive] = useState<{ text: string; doing: string } | null>(null);
  const [problem, setProblem] = useState(''), [older, setOlder] = useState<DOMRect | null>(null), [kept, setKept] = useState<string[]>([]);
  const [busy, go] = useTransition();
  // The chat whose answer is being made while this page is not connected to it.
  const [away, setAway] = useState<{ id: string; sent: Sent | null } | null>(waiting && id ? { id, sent: null } : null);
  const line = useRef<AbortController | null>(null);
  const talk = useRef<HTMLDivElement>(null), box = useRef<HTMLTextAreaElement>(null), asked = useRef(false);
  const plan = [...messages].reverse().find((m) => m.shown?.what === 'plan')?.shown as ({ what: 'plan' } & ChatPlan) | undefined;
  const app = appOf(plan?.app);

  async function send(words: string, add: string[] = []) {
    const said = words.trim();
    if (!said || live || away) return;
    setProblem(''); setText(''); setFiles([]);
    const mine: ChatMessage = { id: -Date.now(), role: 'user', body: withFiles(said, add), shown: null };
    setMessages((m) => [...m, mine]); setLive({ text: '', doing: 'Thinking' });
    const now = chatId ?? crypto.randomUUID(), leave = new AbortController();
    line.current = leave;
    let got = false, kept = false;
    const back = (why: string) => { setProblem(why); setMessages((m) => m.filter((x) => x !== mine)); setText(said); setFiles(add); };
    // The address is the chat's own as soon as the server has it, so a reload lands back here.
    const settle = () => { setChatId(now); window.history.replaceState(null, '', `/chat/${now}`); };
    try {
      const res = await fetch('/api/creator/chat', { method: 'POST', signal: leave.signal, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ chatId: now, text: said, files: add }) });
      if (!res.ok || !res.body) { back(((await res.json().catch(() => ({}))) as { error?: string }).error ?? 'That did not go through. Try again.'); setLive(null); return; }
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      for (let rest = ''; ;) {
        const { value, done } = await reader.read();
        if (done) break;
        const lines = (rest + value).split('\n'); rest = lines.pop()!;
        for (const e of lines.filter(Boolean).map((l) => JSON.parse(l) as ChatEvent)) {
          if (e.type === 'chat') { kept = true; settle(); }
          else if (e.type === 'text') setLive((l) => ({ text: (l?.text ?? '') + e.text, doing: '' }));
          else if (e.type === 'drawing') setLive((l) => ({ text: l?.text ?? '', doing: e.what === 'plan' ? 'Drawing the scenes' : 'Writing up the ideas' }));
          else if (e.type === 'looking') setLive((l) => ({ text: l?.text ?? '', doing: 'Looking around' }));
          else if (e.type === 'done') { got = true; setMessages((m) => [...m, e.message]); setLive(null); }
          // Before the server has the message it goes back in the box. After an answer it is only a note.
          else if (got) setProblem(e.message);
          else { got = true; back(e.message); }
        }
      }
      if (!got) throw new Error('cut off');
    } catch {
      // The phone slept, the page was left or the signal dropped. The server carries on, so go and fetch what it makes.
      if (!got) { if (kept) settle(); setAway({ id: now, sent: { mine, said, add } }); }
    }
    line.current = null;
    setLive(null);
  }

  // Coming back after a while: the old connection is often dead without saying so, so drop it and ask afresh.
  useEffect(() => {
    let left = 0;
    const seen = () => { if (document.visibilityState === 'hidden') left = Date.now(); else if (left && Date.now() - left > 5000) line.current?.abort(); };
    document.addEventListener('visibilitychange', seen);
    return () => document.removeEventListener('visibilitychange', seen);
  }, []);

  useEffect(() => {
    if (!away) return;
    let over = false, next: ReturnType<typeof setTimeout>, misses = 0;
    const look = async () => {
      try {
        const res = await fetch(`/api/creator/chat?id=${away.id}`, { cache: 'no-store' });
        if (over) return;
        if (res.status === 401) { setProblem('Not signed in. Reload the page.'); return setAway(null); }
        const found = res.ok ? ((await res.json()) as { messages: ChatMessage[]; waiting: boolean }) : null;
        if (over) return;
        const arrived = !away.sent || found?.messages.some((m) => m.role === 'user' && m.body === away.sent!.mine.body);
        if (found && arrived) {
          setMessages(found.messages); setChatId(away.id); window.history.replaceState(null, '', `/chat/${away.id}`);
          if (!found.waiting) {
            if (found.messages.at(-1)?.role === 'user') setProblem('That answer never arrived. Send it again.');
            return setAway(null);
          }
        } else if (++misses >= 3 && away.sent) {
          // The server answers but never got the message.
          const { mine, said, add } = away.sent;
          setMessages((m) => m.filter((x) => x !== mine)); setText(said); setFiles(add);
          setProblem('That did not go through. Try again.'); return setAway(null);
        }
      } catch { /* no signal yet */ }
      if (!over) next = setTimeout(look, 3000);
    };
    void look();
    return () => { over = true; clearTimeout(next); };
  }, [away]);

  // A question that came along from the Make page is asked once.
  useEffect(() => {
    if (asked.current || id) return;
    asked.current = true;
    let q: string | null = null;
    try { q = sessionStorage.getItem('halyard-ask'); sessionStorage.removeItem('halyard-ask'); } catch { /* private window */ }
    if (q) void send(q);
  });
  // The question goes to the top, so its answer is read from the beginning.
  useEffect(() => { if (messages.length) [...(talk.current?.querySelectorAll('.me') ?? [])].at(-1)?.scrollIntoView({ block: 'start' }); }, [messages.length]);

  const keep = async (kind: 'idea' | 'prompt', name: string, body: unknown) => { const x = await saveThing(kind, name, body); if ('problem' in x) setProblem(x.problem); else setKept((k) => [...k, name]); };
  const make = (p: ChatPlan, see: 'rough' | 'look' | 'final') => { setProblem(''); go(async () => {
    try { const x = await create({ ...planToDraft(p, saved.filter((s) => s.kind === 'style')), files: filesIn(messages), see }, chatId); if ('problem' in x) setProblem(x.problem); else router.push(`/make/${x.id}`); } catch { setProblem('That did not go through. Try again.'); }
  }); };
  const aim = (t: string) => { setText(t); box.current?.focus(); };

  return (
    <main className="two talkpage" style={{ '--app': plan ? app.ground : '#1d2233', '--appt': plan ? app.ink : '#fff' } as React.CSSProperties}>
      <section className="work">
        {(chats.length > 0 || messages.length > 0) && <div className="row chatbar">{chats.length > 0 && <button type="button" className="lnk" onClick={(e) => setOlder(e.currentTarget.getBoundingClientRect())}>Older chats</button>}{(chatId || messages.length > 0) && <a className="lnk" href="/chat">New chat</a>}</div>}
        <div className="talk" ref={talk}>
          {!messages.length && !live && !away && <div className="hello"><h1 className="big">What do you feel like making?</h1><p>Say anything, half an idea is plenty. You get ideas back, then a drawn plan, and you change it together until it&apos;s right.</p>{chats.filter((c) => c.busy).map((c) => <p key={c.id}><Link className="lnk" href={`/chat/${c.id}`}>Still working on “{c.title}”. Open it</Link></p>)}<div className="starts">{STARTS.map((s) => <button type="button" key={s} onClick={() => void send(s)}>{s}</button>)}</div></div>}
          {messages.map((m, i) => m.role === 'user' ? <Mine key={m.id} body={m.body} /> : (
            <div key={m.id} className="it">
              {m.body && m.body.split(/\n{2,}/).map((p, j) => <p key={j} className={m.shown?.what === 'failed' ? 'bad' : undefined}>{p}</p>)}
              {m.shown?.what === 'failed' && i === messages.length - 1 && messages[i - 1] && <button type="button" className="lnk" disabled={!!live || !!away} onClick={() => { const again = splitFiles(messages[i - 1]!.body); void send(again.words, again.files); }}>Try again</button>}
              {m.shown?.what === 'ideas' && <ol className="ideas">{m.shown.ideas.map((x) => <li key={x.title}><h3>{x.title}</h3><p>{x.pitch}</p><p className="how">{x.style}</p>{x.why && <p className="how">{x.why}</p>}
                <div className="row"><button type="button" className="go s l" disabled={!!live || !!away} onClick={() => void send(`Let's go with "${x.title}". Show me the plan.`)}>Plan this one</button><button type="button" className="lnk" disabled={!!live || !!away} onClick={() => void send(`More ideas in the spirit of "${x.title}", but push them further apart.`)}>More like it</button>
                  {kept.includes(x.title) ? <span className="said">Saved</span> : <button type="button" className="lnk" onClick={() => void keep('idea', x.title, { words: `${x.title}. ${x.pitch}`, draft: { lookWords: x.style, words: `${x.title}. ${x.pitch}` } })}>Save</button>}</div></li>)}</ol>}
              {m.shown?.what === 'plan' && <PlanCard p={m.shown} last={i === messages.length - 1 || m.shown === plan} busy={busy || !!live || !!away} make={make} aim={aim} kept={kept} keep={keep} />}
            </div>))}
          {live && <div className="it" aria-live="polite">{live.text.split(/\n{2,}/).filter(Boolean).map((p, j) => <p key={j}>{p}</p>)}{live.doing && <p className="doing"><i />{live.doing}</p>}</div>}
          {away && !live && <div className="it" aria-live="polite"><p className="doing"><i />Still working on it. You can close this and come back.</p></div>}
        </div>
        <div className="box">
          {problem && <p className="bad" role="alert">{problem}</p>}
          {plan && !live && !away && <div className="chips tight">{DIALS.map((x) => <button type="button" key={x} onClick={() => void send(`${x}.`)}>{x}</button>)}</div>}
          <form className="words" onSubmit={(e) => { e.preventDefault(); void send(text, files); }}>
            <Files files={files} drop={(f) => setFiles(files.filter((x) => x !== f))} />
            <textarea ref={box} aria-label="Message" rows={1} placeholder={messages.length ? 'Change anything' : 'A dragon made of old sails, learning to fly…'} value={text} maxLength={8000} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && innerWidth > 900) { e.preventDefault(); void send(text, files); } }} />
            <div className="row end"><AddFiles files={files} add={(f) => setFiles(f.slice(0, 6))} label="Add a picture" wrong={setProblem} /><button className="go s" disabled={!text.trim() || !!live || !!away}>Send</button></div>
          </form>
        </div>
      </section>
      <aside className="stage">{plan ? <Storyboard p={plan} /> : <><Phone><div className="blankfilm"><b>Nothing planned yet</b><span>The plan is drawn here, scene by scene, while you talk.</span></div></Phone></>}</aside>
      {older && <Pop title="Older chats" at={older} close={() => setOlder(null)}>{chats.map((c) => <Link key={c.id} className="opt" href={`/chat/${c.id}`}><span><b>{c.title}</b>{c.busy && ' (still working)'}</span></Link>)}</Pop>}
    </main>
  );
}

function Mine({ body }: { body: string }) {
  const { words, files } = splitFiles(body);
  return <div className="me">{words}{files.length > 0 && <div className="files">{files.map((f) => /\.(jpe?g|png|webp|gif)$/i.test(f) ? <img key={f} src={`/api/creator/file/uploads/${f}`} alt={f.slice(9)} /> : <span key={f}>{f.slice(9)}</span>)}</div>}</div>;
}
const told = (p: ChatPlan) => { const d = planToDraft(p); return d.voice === 'auto' ? d.voiceWords || tellerName('auto') : `${tellerName(d.voice!)}${d.voiceWords ? `: ${d.voiceWords}` : ''}`; };
function PlanCard({ p, last, busy, make, aim, kept, keep }: { p: ChatPlan; last: boolean; busy: boolean; make: (p: ChatPlan, see: 'rough' | 'look' | 'final') => void; aim: (t: string) => void; kept: string[]; keep: (kind: 'prompt', name: string, body: unknown) => Promise<void> }) {
  const where = p.platforms.map((x) => PLATFORM_NAMES[x as Platform] ?? x);
  return <div className="plan">
    {p.original && <div className="note"><b>I&apos;ll make an original.</b> You named {p.original.asked.replace(/\.$/, '')}. {p.original.made}</div>}
    <h3>{p.title}{p.seconds ? `, ${p.seconds} seconds` : ''}</h3><p className="how">{p.style}</p>{p.voice && <p className="how">Told by {told(p)}</p>}
    <div className="board">{p.scenes.map((s, i) => <button type="button" key={i} onClick={() => aim(`Change scene ${i + 1}: `)} aria-label={`Change scene ${i + 1}`}>{drawingUrl(s.drawing) ? <img src={drawingUrl(s.drawing)!} alt="" /> : <span className="none">{i + 1}</span>}<b>{s.time ?? `${i + 1}`}</b><span>{s.shows}</span>{s.says && <q>{s.says}</q>}</button>)}</div>
    {last && <><div className="row"><button type="button" className="go s" disabled={busy} onClick={() => make(p, 'rough')}>Make a rough first</button><button type="button" className="go s l" disabled={busy} onClick={() => make(p, 'look')}>Test the style</button><button type="button" className="lnk" disabled={busy} onClick={() => make(p, 'final')}>Make the finished one</button>
      {kept.includes(p.title) ? <span className="said">Saved</span> : <button type="button" className="lnk" onClick={() => void keep('prompt', p.title, { words: p.words, draft: planToDraft(p) })}>Save this prompt</button>}</div>
      <p className="cost">No extra cost{where.length ? `. For ${list(where)}` : ''}. Tap a scene to change it.</p></>}
  </div>;
}
function Storyboard({ p }: { p: ChatPlan }) {
  const drawn = p.scenes.filter((s) => drawingUrl(s.drawing)), [i, setI] = useState(0);
  useEffect(() => { if (drawn.length < 2) return; const t = setInterval(() => setI((x) => x + 1), 2400); return () => clearInterval(t); }, [drawn.length]);
  const s = drawn[i % Math.max(1, drawn.length)];
  return <><Phone>{s ? <img className="v" src={drawingUrl(s.drawing)!} alt="" /> : <div className="blankfilm"><b>{p.title}</b><span>{p.style}</span></div>}</Phone><p className="under">{p.title}, drawn as a plan. {s?.shows}</p></>;
}
