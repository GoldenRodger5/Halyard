import { readChats } from '@/lib/creator/chat';
import { readSaved } from '@/lib/creator/store';
import { Chat } from '../Chat';

export const dynamic = 'force-dynamic';
export default async function NewChat() {
  const [chats, saved] = await Promise.all([readChats(), readSaved()]);
  return <Chat key="new" id={null} start={[]} chats={chats} saved={saved} />;
}
