'use server';

import { redirect } from 'next/navigation';
import { requireOperator } from '@/lib/auth';
import { keyProblem, removeKey, setKey, tryKey } from '@/lib/reviewKey';

export interface KeyState { problem?: string }

export async function openWithKey(_: KeyState, formData: FormData): Promise<KeyState> {
  const key = String(formData.get('key') ?? '').trim();
  if (!key) return { problem: 'Type your access key.' };
  const result = await tryKey(key);
  if (result === 'wrong') return { problem: 'That is not the key. Try again.' };
  if (result === 'paused') return { problem: 'Too many wrong tries today, so the key is paused until midnight in New York.' };
  redirect('/posts');
}

/** Chooses the key, with a one-time setup link or as the operator, and signs this device in. */
export async function saveKey(_: KeyState, formData: FormData): Promise<KeyState> {
  const link = String(formData.get('link') ?? '');
  if (!link) await requireOperator();
  const key = String(formData.get('key') ?? '').trim();
  const problem = keyProblem(key);
  if (problem) return { problem };
  if (!(await setKey(key, link || undefined))) return { problem: 'This link was already used or has run out. Ask Claude for a new one.' };
  await tryKey(key);
  redirect('/posts');
}

export async function turnKeyOff(): Promise<void> {
  await requireOperator();
  await removeKey();
  redirect('/posts/key');
}
