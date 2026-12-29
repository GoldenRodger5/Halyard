/** Where the owner chooses the access key: from a one-time setup link, or as the studio's operator. The key itself cannot change the key. */
import type { Metadata } from 'next';
import { getOperator } from '@/lib/auth';
import { keySetAt } from '@/lib/reviewKey';
import { KeyForm } from '../KeyForm';
import { KeyPanel } from '../KeyGate';
import { turnKeyOff } from '../keyActions';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Social media', icons: { icon: '/branding/social.svg' }, description: 'Private.', referrer: 'no-referrer', robots: { index: false, follow: false } };

export default async function KeyPage() {
  const operator = (await getOperator()) !== null;
  const keyOn = operator && (await keySetAt()) !== null;
  return (
    <KeyPanel title="Choose your key">
      <p className="mt-3 leading-relaxed text-dmut">
        You will type it to open your social media page on any device. Use six characters or more, and not a password you use anywhere else.
        {keyOn && ' A new key signs out every device that used the old one.'}
      </p>
      <KeyForm label="Your new key" button="Save and open" choose={{ operator }} />
      {keyOn && <form action={turnKeyOff} className="mt-6"><button className="text-sm text-dmut underline hover:text-dink">Turn the key off</button></form>}
    </KeyPanel>
  );
}
