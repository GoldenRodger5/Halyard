import { describe, expect, it } from 'vitest';
import {
  OperatorAuthorityRefused, authorityDetail, cliOperatorAuthority, requireNamedActor, requireOperatorAuthority, webOperatorAuthority,
} from './operatorAuthority.js';

const KEY = 'a-test-approval-key-that-is-at-least-32-bytes-long';
const code = (fn: () => unknown): string => { try { fn(); return 'NONE'; } catch (e) { return e instanceof OperatorAuthorityRefused ? e.code : 'OTHER'; } };

describe('a named actor', () => {
  it.each([undefined, null, '', '   ', 7])('refuses a missing actor (%s)', (actor) => {
    expect(code(() => requireNamedActor(actor))).toBe('actor_required');
  });
  it.each(['human', 'operator', 'admin', 'system', 'worker', 'default', 'unknown', 'owner', 'cli', 'not-an-email', 'two words@example.test', 'system@localhost.test', 'human@example.test'])('refuses the placeholder or non-email "%s"', (actor) => {
    expect(code(() => requireNamedActor(actor))).toBe('actor_required');
  });
  it('accepts a real address and trims it', () => {
    expect(requireNamedActor('  owner@example.test ')).toBe('owner@example.test');
  });
});

describe('the CLI path: the approval key plus a named actor', () => {
  it('builds an authority that records the actor and a key fingerprint, never the key', () => {
    const a = cliOperatorAuthority({ actor: 'owner@example.test', approvalKey: KEY });
    expect(a).toMatchObject({ actor: 'owner@example.test', channel: 'cli_approval_key' });
    expect(a.keyFingerprint).toMatch(/^[a-f0-9]{12}$/);
    expect(JSON.stringify(authorityDetail(a))).not.toContain(KEY);
  });
  it.each([undefined, '', 'short-key'])('refuses a missing or short approval key (%s)', (approvalKey) => {
    expect(code(() => cliOperatorAuthority({ actor: 'owner@example.test', approvalKey }))).toBe('approval_key_required');
  });
  it('refuses an empty or default actor even with a valid key', () => {
    expect(code(() => cliOperatorAuthority({ actor: '', approvalKey: KEY }))).toBe('actor_required');
    expect(code(() => cliOperatorAuthority({ actor: 'admin', approvalKey: KEY }))).toBe('actor_required');
  });
});

describe('the web path: the existing operator sign-in', () => {
  it('builds an authority from a signed-in operator with an email', () => {
    expect(webOperatorAuthority({ email: 'owner@example.test', isDevBypass: false })).toMatchObject({ actor: 'owner@example.test', channel: 'web_operator', keyFingerprint: null });
  });
  it('refuses a development bypass, a missing session and an operator with no email', () => {
    expect(code(() => webOperatorAuthority({ email: 'dev@localhost.test', isDevBypass: true }))).toBe('operator_authority_required');
    expect(code(() => webOperatorAuthority(null))).toBe('operator_authority_required');
    expect(code(() => webOperatorAuthority({ email: null, isDevBypass: false }))).toBe('actor_required');
  });
});

describe('an authority cannot be forged by hand', () => {
  it('refuses a bare string and a hand-built object that looks right', () => {
    expect(code(() => requireOperatorAuthority('owner@example.test'))).toBe('operator_authority_required');
    expect(code(() => requireOperatorAuthority({ actor: 'owner@example.test', channel: 'web_operator', keyFingerprint: null }))).toBe('operator_authority_required');
    expect(code(() => requireOperatorAuthority(undefined))).toBe('operator_authority_required');
  });
  it('accepts one issued by a constructor', () => {
    const a = webOperatorAuthority({ email: 'owner@example.test', isDevBypass: false });
    expect(requireOperatorAuthority(a)).toBe(a);
  });
});
