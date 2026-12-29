'use client';

import { useActionState, useState } from 'react';
import type { KeyState } from './keyActions';

/** One field for the key: to open the room, or to choose a new key. The key goes only to the server action. */
export function KeyForm({ action, label, button, fresh }: { action: (state: KeyState, form: FormData) => Promise<KeyState>; label: string; button: string; fresh?: boolean }) {
  const [state, send, busy] = useActionState(action, {});
  const [seen, setSeen] = useState(false);
  if (state.saved) return <p role="status" className="mt-6 leading-relaxed text-dink">Saved. Open <a className="text-brass underline" href="https://socialmedia.isaacmineo.com">socialmedia.isaacmineo.com</a> on any device and type your key. Each device stays signed in for 90 days.</p>;
  return (
    <form action={send} className="mt-6 flex flex-col gap-3">
      {/* Gives a password manager a name to file the key under. */}
      <input type="text" id="username" autoComplete="username" value="post review room" readOnly hidden />
      <label htmlFor="key" className="text-sm text-dmut">{label}</label>
      <div className="flex gap-2">
        <input id="key" name="key" type={seen ? 'text' : 'password'} autoComplete={fresh ? 'new-password' : 'current-password'} autoCapitalize="none" autoCorrect="off" spellCheck={false} required autoFocus maxLength={200}
          aria-invalid={!!state.problem} aria-describedby="key-problem"
          className="min-w-0 flex-1 rounded-lg border border-hair2 bg-[rgba(8,17,15,0.5)] px-3 py-3 text-base text-dink outline-none focus:border-brass" />
        <button type="button" onClick={() => setSeen(!seen)} className="rounded-lg border border-hair2 px-4 text-sm text-dmut hover:text-dink">{seen ? 'Hide' : 'Show'}</button>
      </div>
      <p id="key-problem" role="alert" className="text-sm text-tally empty:hidden">{state.problem}</p>
      <button disabled={busy} className="rounded-lg bg-brass px-4 py-3 text-base font-medium text-deep disabled:opacity-50">{busy ? 'One moment…' : button}</button>
    </form>
  );
}
