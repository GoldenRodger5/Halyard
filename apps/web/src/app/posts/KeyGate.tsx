import { KeyForm } from './KeyForm';
import { APP_ORDER, app } from './look';

export function KeyPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-deep px-6 text-dink">
      <div className="w-full max-w-md">
        <div className="mb-6 flex gap-3">{APP_ORDER.map((b) => <img key={b} src={app(b).icon} alt={app(b).name} width={48} height={48} className="rounded-xl" />)}</div>
        <h1 className="font-display text-4xl font-extrabold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

/** The first screen of the social media site. `ready` is false until the owner has chosen a key. */
export function KeyGate({ ready }: { ready: boolean }) {
  return (
    <KeyPanel title="Social media">
      <p className="mt-3 leading-relaxed text-dmut">Make posts for your apps, and see every one: what is coming up, what went out, and how it did.</p>
      {ready ? <KeyForm label="Your access key" button="Open" />
        : <p className="mt-6 leading-relaxed text-dink">This page has no key yet. Open the setup link from your chat with Claude to choose one.</p>}
    </KeyPanel>
  );
}
