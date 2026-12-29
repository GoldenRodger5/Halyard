import { KeyForm } from './KeyForm';
import { openWithKey } from './keyActions';

export function KeyPanel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-deep px-6 text-dink">
      <div className="w-full max-w-md">
        <h1 className="font-display text-3xl font-extrabold">{title}</h1>
        {children}
      </div>
    </main>
  );
}

export function KeyGate() {
  return (
    <KeyPanel title="Post review room">
      <KeyForm action={openWithKey} label="Your access key" button="Open" />
      <p className="mt-6 text-sm text-dmut"><a className="underline hover:text-dink" href="/signin?account=1">Sign in with your account instead</a></p>
    </KeyPanel>
  );
}
