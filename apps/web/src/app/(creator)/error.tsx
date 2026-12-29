'use client';
/** Anything that breaks while a creator page is drawn ends here, under the same header, instead of a blank page. */
export default function CreatorError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="lib">
      <h1 className="big">This page did not open</h1>
      <p className="lead">Nothing you made is lost, and anything being made keeps going.</p>
      <div className="row"><button type="button" className="go" onClick={() => { reset(); location.reload(); }}>Try again</button><a className="lnk" href="/library">Open the Library</a></div>
      {error.digest && <p className="hint">If it keeps happening, tell Claude this number: {error.digest}</p>}
    </main>
  );
}
