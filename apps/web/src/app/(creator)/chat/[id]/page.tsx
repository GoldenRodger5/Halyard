import { notFound } from 'next/navigation';
import { readChat, readChats } from '@/lib/creator/chat';
import { readSaved } from '@/lib/creator/store';
import { Chat } from '../../Chat';

export const dynamic = 'force-dynamic';
export default async function OldChat({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [chat, chats, saved] = await Promise.all([/^[0-9a-f-]{36}$/.test(id) ? readChat(id) : null, readChats(), readSaved()]);
  if (!chat) notFound();
  return <Chat key={id} id={id} start={chat.messages} waiting={chat.waiting} chats={chats} saved={saved} />;
}
