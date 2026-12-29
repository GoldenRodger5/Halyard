'use client';
import { useState } from 'react';

export function Copy({ text, children, className }: { text: string; children: React.ReactNode; className?: string }) {
  const [said, say] = useState<string | null>(null);
  async function copy() {
    try { await navigator.clipboard.writeText(text); say('Copied'); } catch { say('Select the words to copy'); }
    setTimeout(() => say(null), 1600);
  }
  return <button type="button" className={className} onClick={copy} aria-live="polite">{said ?? children}</button>;
}
