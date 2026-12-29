'use client';
import { useEffect, useRef, useState } from 'react';
import { Icon, app, isVideo } from './look';
import type { RoomPost } from './types';
import s from './room.module.css';

/** A still from the post. A film's is read from the film itself, and only once its row is near the screen. */
export function Thumb({ post: p }: { post: RoomPost }) {
  const [near, setNear] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!box.current) return;
    const seen = new IntersectionObserver((e) => { if (e.some((x) => x.isIntersecting)) { setNear(true); seen.disconnect(); } }, { rootMargin: '150px' });
    seen.observe(box.current);
    return () => seen.disconnect();
  }, []);
  const a = app(p.brand);
  return (
    <span ref={box} className={s.th} style={{ '--c': a.ground, '--ci': a.ink } as React.CSSProperties}>
      {!p.media.length ? <Icon name={p.platform} /> : near && (isVideo(p)
        ? <video src={`${p.media[0]}#t=0.5`} preload="metadata" muted playsInline tabIndex={-1} aria-hidden="true" />
        : <img src={p.media[0]} alt="" className={s.th} />)}
    </span>
  );
}
