'use server';

import { redirect } from 'next/navigation';
import { requireOperator } from '@/lib/auth';
import { keyProblem, removeKey, setKey, tryKey } from '@/lib/reviewKey';

export interface KeyState { problem?: string; saved?: boolean }

export async function openWithKey(_: KeyState, form: FormData): Promise<KeyState> {
  const key = String(form.get('key') ?? '').trim();
  if (!key) return { problem: 'Type your access key.' };
  const result = await tryKey(key);
  if (result === 'wrong') return { problem: 'That is not the key. Try again.' };
  if (result === 'paused') return { problem: 'Too many wrong tries today, so the key is paused until midnight in New York. Sign in with your account instead.' };
  redirect('/posts');
}

export async function saveKey(_: KeyState, form: FormData): Promise<KeyState> {
  await requireOperator();
  const key = String(form.get('key') ?? '').trim();
  const problem = keyProblem(key);
  if (problem) return { problem };
  await setKey(key);
  return { saved: true };
}

export async function turnKeyOff(): Promise<void> {
  await requireOperator();
  await removeKey();
  redirect('/posts/key');
}
