'use client';
import { useEffect, useRef, useState } from 'react';
import { APPS, fileUrl, NO_APP, PLATFORM_NAMES, type Platform, type Saved } from '@/lib/creator/contract';
import { howLong, MADE, type Look } from '@/lib/creator/catalog';
import { askUpload } from './actions';

export const appOf = (id: string | null | undefined) => (id ? APPS[id] : undefined) ?? NO_APP;
export const list = (a: string[]) => (a.length < 2 ? a[0] ?? 'nowhere yet' : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);
export const isMovie = (p: string) => /\.(mp4|mov|webm)$/i.test(p);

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
export function Media({ src, sound = false, alt = '' }: { src: string; sound?: boolean; alt?: string }) {
  return isMovie(src.split('?')[0]!) ? <video key={src} src={src} muted={!sound} controls={sound} loop autoPlay={!sound} playsInline className="v" /> : <img className="v" src={src} alt={alt} />;
}
export const PlatformTabs = ({ all, at, pick }: { all: Platform[]; at: Platform; pick: (p: Platform) => void }) => (
  <div className="plats">{all.map((p) => <button key={p} type="button" aria-pressed={p === at} onClick={() => pick(p)}>{PLATFORM_NAMES[p]}</button>)}</div>
);

/** Sends files straight to the private folder. */
export function AddFiles({ files, add, label, wrong }: { files: string[]; add: (paths: string[]) => void; label: string; wrong: (text: string) => void }) {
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
  return <><input ref={input} type="file" multiple hidden accept="image/*,video/*,audio/*,application/pdf" onChange={(e) => void send(e.target.files)} /><button type="button" className="lnk" disabled={busy} onClick={() => input.current?.click()}>{busy ? 'Adding…' : label}</button></>;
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
export { fileUrl };
