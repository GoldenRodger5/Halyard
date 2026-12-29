/** The social media creator: Make, Chat, Library, and Posts beside them. docs/CREATOR.md. */
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { supabaseConfigured } from '@/lib/auth';
import { howManyRunning } from '@/lib/creator/store';
import { isPostsHost } from '@/lib/postsHost';
import { getReviewer, keySetAt } from '@/lib/reviewKey';
import { KeyGate } from '../posts/KeyGate';
import { Nav } from './Nav';
import './creator.css';

export const metadata: Metadata = { title: 'Halyard', icons: { icon: '/branding/social.svg' }, description: 'Private.', robots: { index: false, follow: false } };

export default async function CreatorLayout({ children }: { children: React.ReactNode }) {
  if (!(await getReviewer())) {
    if (await isPostsHost()) return <KeyGate ready={(await keySetAt()) !== null} />;
    if (supabaseConfigured()) redirect('/signin');
    return <main style={{ padding: 40 }}>Supabase Auth is not configured. For local work, set HALYARD_DEV_UNAUTHENTICATED=1.</main>;
  }
  const running = await missing(howManyRunning());
  return (
    <div className="cr">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Martian+Mono:wght@500&family=Onest:wght@400;500;600;700&display=swap" precedence="default" />
      <Nav running={running ?? 0} />
      {running === null ? <main className="lib"><h1 className="big">Almost there</h1><p>This opens with the next database update. Your posts are fine.</p></main> : children}
    </div>
  );
}
/** 42P01: the creator's tables are not in this database yet. */
async function missing<T>(read: Promise<T>): Promise<T | null> {
  try { return await read; } catch (err) { if ((err as { code?: string }).code === '42P01') return null; throw err; }
}
