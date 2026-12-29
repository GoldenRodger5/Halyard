'use client';
import { useEffect, useRef, useState } from 'react';
import { APPS, fileUrl, freshUrl, NO_APP, PLATFORM_NAMES, type Narration, type Platform, type Saved } from '@/lib/creator/contract';
import { howLong, MADE, TELLERS, VOICES, type Look } from '@/lib/creator/catalog';
import { askUpload } from './actions';

export const appOf = (id: string | null | undefined) => (id ? APPS[id] : undefined) ?? NO_APP;
export const list = (a: string[]) => (a.length < 2 ? a[0] ?? 'nowhere yet' : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const isMovie = (p: string) => /\.(mp4|mov|webm)(\?|$)/i.test(p);

/** A place to choose from: beside the word on a computer, a sheet from the bottom on a phone. */
export function Pop({ title, at, close, children }: { title: string; at: DOMRect | null; close: () => void; children: React.ReactNode }) {
  const box = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = box.current!;
    d.showModal();
    if (at && innerWidth > 900) { d.style.left = `${Math.max(12, Math.min(at.left, innerWidth - 372))}px`; d.style.top = `${Math.max(12, Math.min(at.bottom + 10, innerHeight - d.offsetHeight - 16))}px`; }
  }, [at]);
  return <dialog ref={box} className="pop" aria-label={title} onClose={close} onClick={(e) => e.target === box.current && close()}><h3>{title}</h3>{children}</dialog>;
}
export const Opt = ({ name, line, on, color, pick }: { name: string; line?: string; on?: boolean; color?: string; pick: () => void }) => (
  <button type="button" className="opt" aria-pressed={!!on} onClick={pick}>{color && <i style={{ background: color }} />}<span><b>{name}</b>{line && <small>{line}</small>}</span>{on && <em>✓</em>}</button>
);

export interface Frame { id: string; name: string; line: string; note: string; picture: string | null; film: string | null; minutes: number | null; tags: string[] }
export const frameOf = (l: Look): Frame => ({
  id: l.id, name: l.name, line: l.line, note: howLong(l.minutes), minutes: l.minutes, tags: [l.made, ...l.moods],
  picture: l.sample ? `/api/creator/file/looks/${l.id}.jpg` : null, film: l.sample ? `/api/creator/file/looks/${l.id}.mp4` : null,
});
export const frameOfSaved = (s: Saved): Frame => {
  const pic = s.body.picture ? `/api/creator/file/${s.body.picture}` : null, how = s.body.card;
  return { id: `saved:${s.id}`, name: s.name, line: how?.line || s.body.words.slice(0, 80) || 'Yours', note: how?.minutes ? howLong(how.minutes) : 'Yours', minutes: how?.minutes ?? null, tags: ['mine', ...(how?.feels_like ?? [])], picture: pic && !isMovie(pic) ? pic : null, film: pic && isMovie(pic) ? pic : null };
};
export const madeName = (f: Frame) => MADE[f.tags[0] as keyof typeof MADE] ?? 'Yours';

const RING = <svg className="circ" viewBox="0 0 132 200" preserveAspectRatio="none" aria-hidden="true"><path d="M70 7C28 4 6 30 7 100c1 66 22 93 62 92 42-1 58-32 56-96C123 32 104 9 60 13" vectorEffect="non-scaling-stroke" /></svg>;
/** One frame of film. A look nobody has made yet says so with its name instead of a borrowed picture. */
export function FilmFrame({ f, on, pick }: { f: Frame; on: boolean; pick: () => void }) {
  const [gone, setGone] = useState(false);
  return (
    <button type="button" className="fr" aria-pressed={on} onClick={pick}>
      {f.picture && !gone ? <img src={f.picture} alt="" loading="lazy" onError={() => setGone(true)} /> : <span className="bare"><b>{f.name}</b>{f.line}</span>}
      {RING}<span>{f.name}</span><small>{f.picture && !gone ? f.note : 'new'}</small>
    </button>
  );
}

const HEART = <><path d="M12 21C5 15 2 12 2 8a5 5 0 0 1 10-2 5 5 0 0 1 10 2c0 4-3 7-10 13z" /></>;
const TALK = <path d="M12 3c5.5 0 10 3.6 10 8s-4.500 8-10 8l-5 3 1-4c-3.600-1.300-6-4-6-7 0-4.400 4.500-8 10-8z" />;
const SHARE = <path d="M14 4l8 8-8 8v-5C8 15 4 17 2 20c0-7 5-11 12-11z" />;
const TOPS: Record<Platform, React.ReactNode> = { tiktok: <>Following&ensp;<b>For You</b></>, instagram: 'Reels', youtube: 'Shorts', x: 'Post' };
export function Phone({ platform, handle, caption, children }: { platform?: Platform; handle?: string; caption?: string; children: React.ReactNode }) {
  return (
    <div className="phone"><div>{children}
      {platform && <div className="ui"><div className="t">{TOPS[platform]}</div><div className="r">{[HEART, TALK, SHARE].map((p, i) => <svg key={i} viewBox="0 0 24 24" aria-hidden="true">{p}</svg>)}</div><div className="b"><b>{handle}</b><br />{caption}</div></div>}
    </div></div>
  );
}
/** A film to watch, or a picture. A link that ran out or a dropped connection is said, with a way to load it again. */
export function Media({ src, sound = false, alt = '', film }: { src: string; sound?: boolean; alt?: string; film?: React.Ref<HTMLVideoElement> }) {
  const [tries, setTries] = useState(0), [gone, setGone] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => { setTries(0); setGone(false); }, [src]);
  // A file can fail before this page is awake to hear about it.
  useEffect(() => { const el = box.current?.firstElementChild; if (el instanceof HTMLVideoElement ? el.error : el instanceof HTMLImageElement && el.complete && !el.naturalWidth) setGone(true); }, [src, tries]);
  if (gone) return <div className="blankfilm" role="alert"><b>This did not load</b><span>The file is safe. Check your connection and load it again.</span><button type="button" className="go s l" onClick={() => { setTries(tries + 1); setGone(false); }}>Load it again</button></div>;
  const from = tries ? `${src}${src.includes('?') ? '&' : '?'}again=${tries}` : src;
  return <span ref={box} style={{ display: 'contents' }}>{isMovie(src.split('?')[0]!) ? <video key={from} ref={film} src={from} muted={!sound} controls={sound} loop autoPlay={!sound} playsInline preload="metadata" className="v" onError={() => setGone(true)} /> : <img key={from} className="v" src={from} alt={alt} onError={() => setGone(true)} />}</span>;
}
/** On a phone the files go to the share sheet, which is the only way into Photos. Everywhere else they download. */
export function SaveFiles({ files, wrong }: { files: Array<{ url: string; name: string }>; wrong: (text: string) => void }) {
  const [phone, setPhone] = useState(false), [state, setState] = useState<'idle' | 'busy' | File[]>('idle'), key = files.map((f) => f.url).join();
  useEffect(() => { setPhone(matchMedia('(pointer: coarse)').matches && !!navigator.canShare?.({ files: [new File(['x'], 'x.mp4', { type: 'video/mp4' })] })); }, []);
  useEffect(() => setState('idle'), [key]);
  const share = async (all: File[]) => {
    try { await navigator.share({ files: all }); setState('idle'); }
    // Getting a long film can outlast the tap, and then the phone wants a second one.
    catch (e) { if ((e as Error).name === 'NotAllowedError') setState(all); else { setState('idle'); if ((e as Error).name !== 'AbortError') wrong('Your phone would not take it that way. Use Download instead.'); } }
  };
  const get = async () => {
    setState('busy'); wrong('');
    try { await share(await Promise.all(files.map(async (f) => { const r = await fetch(f.url); if (!r.ok) throw new Error(); const b = await r.blob(); return new File([b], f.name, { type: b.type }); }))); }
    catch { setState('idle'); wrong('The file did not come through. Check your connection and try again.'); }
  };
  const many = files.length > 1;
  return <>
    {phone && <button type="button" className="go l" disabled={state === 'busy'} onClick={() => void (Array.isArray(state) ? share(state) : get())}>{state === 'busy' ? 'Getting it…' : Array.isArray(state) ? 'Ready. Tap to save' : many ? `Save all ${files.length}` : 'Save to phone'}</button>}
    {files.map((f, i) => <a key={f.url} className={many || phone ? 'lnk' : 'go l'} href={`${f.url}${f.url.includes('?') ? '&' : '?'}download=1`}>{many ? `Download ${i + 1}` : 'Download'}</a>)}
  </>;
}

/** Who tells it, with a line to listen to. */
export function VoicePick({ value, set, wrong }: { value: Narration; set: (v: Narration) => void; wrong: (text: string) => void }) {
  const [on, setOn] = useState<string | null>(null), sound = useRef<HTMLAudioElement | null>(null);
  useEffect(() => () => sound.current?.pause(), []);
  const hear = (id: string) => {
    sound.current?.pause();
    if (on === id) return setOn(null);
    const a = new Audio(`/voices/${id}.mp3`); sound.current = a; setOn(id);
    a.onended = () => setOn(null); a.play().catch(() => { setOn(null); wrong('That voice did not play. Try again.'); });
  };
  const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1), pick = (voice: string) => set({ ...value, voice });
  return <>
    {TELLERS.map((t) => <Opt key={t.id} name={cap(t.name)} line={t.line} on={value.voice === t.id} pick={() => pick(t.id)} />)}
    {VOICES.map((v) => <div key={v.id} className="hear"><Opt name={cap(v.name.replace(/^an? /, ''))} line={v.line} on={value.voice === v.id} pick={() => pick(v.id)} /><button type="button" aria-label={on === v.id ? 'Stop' : `Hear ${v.name}`} onClick={() => hear(v.id)}>{on === v.id ? <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 6h10v12H7z" /></svg> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l11 7-11 7z" /></svg>}</button></div>)}
    <div className="own">{value.voiceFile && <Opt name="My recording" line={value.voiceFile.slice(9)} on={value.voice === 'mine'} pick={() => pick('mine')} />}<AddFiles files={[]} only="audio/*" add={(f) => set({ ...value, voice: 'mine', voiceFile: f[0]! })} label={value.voiceFile ? 'Use another recording' : 'Use my own recording'} wrong={wrong} /></div>
    <label className="field">How it should sound, or the exact words to say<textarea rows={2} maxLength={2000} value={value.voiceWords} onChange={(e) => set({ ...value, voiceWords: e.target.value })} placeholder="Slow and dry. Whisper the last line. Or in Spanish." /></label>
  </>;
}
export const PlatformTabs = ({ all, at, pick }: { all: Platform[]; at: Platform; pick: (p: Platform) => void }) => (
  <div className="plats">{all.map((p) => <button key={p} type="button" aria-pressed={p === at} onClick={() => pick(p)}>{PLATFORM_NAMES[p]}</button>)}</div>
);

/** Sends files straight to the private folder. */
export function AddFiles({ files, add, label, wrong, only }: { only?: string; files: string[]; add: (paths: string[]) => void; label: string; wrong: (text: string) => void }) {
  const [busy, setBusy] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  async function send(chosen: FileList | null) {
    if (!chosen?.length) return;
    setBusy(true); wrong('');
    const paths: string[] = [];
    try {
      for (const f of [...chosen].slice(0, 6)) {
        if (f.size > 48 * 1024 * 1024) { wrong(`${f.name} is over 48 MB. Use a shorter or smaller one.`); continue; }
        const to = await askUpload(f.name);
        if ('problem' in to) { wrong(to.problem); continue; }
        const res = await fetch(to.url, { method: 'PUT', body: f, headers: { 'content-type': f.type || 'application/octet-stream' } });
        if (!res.ok) throw new Error();
        paths.push(to.path);
      }
    } catch { wrong('That file did not go through. Try again.'); }
    if (paths.length) add([...files, ...paths]);
    setBusy(false);
    if (input.current) input.current.value = '';
  }
  return <><input ref={input} type="file" multiple={!only} hidden accept={only ?? 'image/*,video/*,audio/*,application/pdf'} onChange={(e) => void send(e.target.files)} /><button type="button" className="lnk" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Adding…' : label}</button></>;
}
export function Files({ files, drop }: { files: string[]; drop: (path: string) => void }) {
  if (!files.length) return null;
  return <div className="files">{files.map((f) => <button type="button" key={f} onClick={() => drop(f)} aria-label={`Remove ${f.slice(9)}`}>{/\.(jpe?g|png|webp|gif)$/i.test(f) && <img src={`/api/creator/file/uploads/${f}`} alt="" />}<span>{f.slice(9)}</span>×</button>)}</div>;
}
/** Asks for a name in place, then saves. */
export function SaveAs({ label, name, save }: { label: string; name: string; save: (name: string) => Promise<string | null> }) {
  const [open, setOpen] = useState(false), [said, setSaid] = useState('');
  if (said) return <span className="said" role="status">{said}</span>;
  if (!open) return <button type="button" className="lnk" onClick={() => setOpen(true)}>{label}</button>;
  return (
    <form className="saveas" onSubmit={(e) => { e.preventDefault(); const n = String(new FormData(e.currentTarget).get('name')); void save(n).then((bad) => { setSaid(bad ?? 'Saved in your Library'); if (bad) setTimeout(() => setSaid(''), 3500); }); }}>
      <input name="name" aria-label="Name" defaultValue={name} maxLength={80} autoFocus required /><button className="go s">Save</button><button type="button" className="lnk" onClick={() => setOpen(false)}>Cancel</button>
    </form>
  );
}
export { fileUrl, freshUrl };
