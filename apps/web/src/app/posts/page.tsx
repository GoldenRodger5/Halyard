/**
 * The post review room: everything queued and posted for the brands, to watch, judge and pin.
 *
 * Outside the studio's shell on purpose. It has its own address (middleware.ts) and one job, and the
 * studio's rooms are about pieces Halyard made itself. The studio's sign-in opens it, and so does its own access key (lib/reviewKey.ts).
 * docs/POST_REVIEW_ROOM.md.
 */
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { supabaseConfigured } from '@/lib/auth';
import { isPostsHost } from '@/lib/postsHost';
import { getReviewer, keySetAt } from '@/lib/reviewKey';
import { readRoom } from '@/lib/reviewRoom';
import { Nav } from '../(creator)/Nav';
import '../(creator)/creator.css';
import { KeyGate } from './KeyGate';
import { ReviewRoom } from './ReviewRoom';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Social media', icons: { icon: '/branding/social.svg' }, description: 'Private.', robots: { index: false, follow: false } };

export default async function PostsPage() {
  const reviewer = await getReviewer();
  if (!reviewer) {
    if (await isPostsHost()) return <KeyGate ready={(await keySetAt()) !== null} />;
    if (supabaseConfigured()) redirect('/signin');
    return <Message title="Sign in">Supabase Auth is not configured. For local work, set HALYARD_DEV_UNAUTHENTICATED=1.</Message>;
  }
  const data = await readRoom();
  if ('missing' in data) return <Message title="Not connected yet">The list of posts is added with the next database update. Nothing is wrong with your posts.</Message>;
  return (
    <div className="cr beside">
      <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Martian+Mono:wght@500&family=Onest:wght@400;500;600;700&display=swap" precedence="default" />
      <Nav /><ReviewRoom data={data} operator={reviewer === 'operator'} />
    </div>
  );
}

function Message({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-deep px-6 text-dink">
      <div className="max-w-md">
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        <p className="mt-3 leading-relaxed text-dmut">{children}</p>
      </div>
    </main>
  );
}
