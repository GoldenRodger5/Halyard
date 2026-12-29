/** Where the operator sets the access key for the post review room. Only the studio's sign-in opens this page; the key does not. */
import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { getOperator } from '@/lib/auth';
import { keySetAt } from '@/lib/reviewKey';
import { KeyForm } from '../KeyForm';
import { KeyPanel } from '../KeyGate';
import { saveKey, turnKeyOff } from '../keyActions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Access key', description: 'Private.', robots: { index: false, follow: false } };

export default async function KeyPage() {
  if (!(await getOperator())) redirect('/signin?account=1');
  const setAt = await keySetAt();
  return (
    <KeyPanel title={setAt ? 'Change your access key' : 'Choose your access key'}>
      <p className="mt-3 leading-relaxed text-dmut">
        It opens the post review room and nothing else in Halyard. Use six characters or more, and not a password you use anywhere else.
        {setAt && ' A new key signs out every device that used the old one.'}
      </p>
      <KeyForm action={saveKey} label="New access key" button="Save key" fresh />
      {setAt && <form action={turnKeyOff} className="mt-6"><button className="text-sm text-dmut underline hover:text-dink">Turn the key off</button></form>}
      <p className="mt-6 text-sm"><a className="text-dmut underline hover:text-dink" href="/posts">Back to the posts</a></p>
    </KeyPanel>
  );
}
