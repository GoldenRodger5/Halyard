'use client';

import { useActionState, useEffect, useState } from 'react';
import { openWithKey, saveKey, type KeyState } from './keyActions';

/** One field for the key. It goes only to the server action, never into an address. */
export function KeyForm({ label, button, choose }: { label: string; button: string; choose?: { operator: boolean } }) {
  const [state, send, busy] = useActionState<KeyState, FormData>(choose ? saveKey : openWithKey, {});
  const [seen, setSeen] = useState(false);
  // The one-time code sits after the #, which browsers do not send, and is cleared from the address once read.
  const [link, setLink] = useState<string | null>(null);
  useEffect(() => {
    if (!choose) return;
    setLink(location.hash.slice(1));
    history.replaceState(null, '', location.pathname);
  }, []);
  if (choose && !choose.operator && link === '') return <p className="mt-4 leading-relaxed text-dmut">Open the setup link again from your chat with Claude. This address works only from that link.</p>;
  return (
    <form action={send} className="mt-6 flex flex-col gap-3">
      {choose && <input type="hidden" name="link" value={link ?? ''} />}
      {/* Gives a password manager a name to file the key under. */}
      <input type="text" id="username" autoComplete="username" value="social media" readOnly hidden />
      <label htmlFor="key" className="text-sm text-dmut">{label}</label>
      <div className="flex gap-2">
        <input id="key" name="key" type={seen ? 'text' : 'password'} autoComplete={choose ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus maxLength={200}
          aria-invalid={!!state.problem} aria-describedby="key-problem"
          className="min-w-0 flex-1 rounded-lg border border-hair2 bg-[rgba(8,17,15,0.5)] px-3 py-3 text-base text-dink outline-none focus:border-brass" />
        <button type="button" onClick={() => setSeen(!seen)} className="rounded-lg border border-hair2 px-4 text-sm text-dmut hover:text-dink">{seen ? 'Hide' : 'Show'}</button>
      </div>
      <p id="key-problem" role="alert" className="text-sm text-tally empty:hidden">{state.problem}</p>
      <button disabled={busy} className="rounded-lg bg-brass px-4 py-3 text-base font-medium text-deep disabled:opacity-50">{busy ? 'One moment…' : button}</button>
    </form>
  );
}
