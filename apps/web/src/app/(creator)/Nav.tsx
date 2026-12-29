'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [['/make', 'Make'], ['/chat', 'Chat'], ['/library', 'Library'], ['/posts', 'Posts']] as const;

export function Nav({ running = 0 }: { running?: number }) {
  const path = usePathname();
  const at = path === '/' ? '/make' : path;
  return (
    <header className="top">
      <Link href="/make" className="mark">Halyard</Link>
      <nav>{TABS.map(([to, name]) => <Link key={to} href={to} aria-current={at.startsWith(to) ? 'page' : undefined}>{name}</Link>)}</nav>
      {running > 0 && <Link href="/library" className="busy"><i />{running} being made</Link>}
    </header>
  );
}
