'use client';
import { useRouter } from 'next/navigation';
import { useActionState, useEffect, useState } from 'react';
import { connect } from './actions';

/** Says so until the owner's Claude task is connected. After that (`ready`) it is one quiet link to use another task. */
export function Connect({ ready = false }: { ready?: boolean }) {
  const router = useRouter();
  const [state, send, busy] = useActionState<{ problem?: string; done?: boolean }, FormData>(connect, {});
  const [open, setOpen] = useState(false);
  // A page opened before connecting, or in another tab, would go on saying it is not connected.
  useEffect(() => {
    if (ready) return;
    const look = () => { if (document.visibilityState === 'visible') router.refresh(); };
    look();
    document.addEventListener('visibilitychange', look);
    return () => document.removeEventListener('visibilitychange', look);
  }, [ready, router]);
  if (state.done) return <div className="note" role="status"><b>Connected.</b> Create now sends work to Claude.</div>;
  return (
    <div className={ready && !open ? 'hint' : 'note'}>{ready ? 'Claude is connected. ' : <><b>Claude is not connected yet.</b> You can set up a request and it waits in line. </>}<button type="button" className="lnk" onClick={() => setOpen(!open)}>{open ? 'Close' : ready ? 'Use another task' : 'Connect it'}</button>
      {open && <form action={send} className="connect">
        <label>Address of the task<input name="url" required autoComplete="off" spellCheck={false} placeholder="https://api.anthropic.com/v1/claude_code/routines/…/fire" /></label>
        <label>Its token<input name="token" type="password" required autoComplete="off" placeholder="sk-ant-…" /></label>
        <p>Both come from the task&apos;s API trigger on claude.ai. The token is locked away and never shown again.</p>
        {state.problem && <p role="alert" className="bad">{state.problem}</p>}
        <button className="go s" disabled={busy}>{busy ? 'One moment…' : 'Connect'}</button>
      </form>}
    </div>
  );
}
