import { describe, expect, it } from 'vitest';
import { studioLocalDatabaseConfig } from './studioLocalDb.js';

describe('local Studio database targeting', () => {
  it.each(['localhost', '127.0.0.1', '[::1]'])('passes explicit safe fields for %s, never a connection string', host => {
    expect(studioLocalDatabaseConfig(`postgresql://review@${host}:55436/local_review`)).toEqual({
      host: host === '[::1]' ? '::1' : host, port: 55436, user: 'review', password: '',
      database: 'local_review', ssl: false, max: 2,
    });
  });
  it.each([
    'postgres://review@127.0.0.1/local?host=remote.example',
    'postgres://review@localhost/local?%68ost=remote.example',
    'postgres://review@localhost/local?hostaddr=203.0.113.1',
    'postgres://review@localhost/local?sslmode=require',
    'postgres://review@remote.example/local',
    'https://review@localhost/local',
    'postgres://review@localhost/local#override',
    'postgres://localhost/local',
    'postgres://review@localhost/',
    'postgres://review@localhost:0/local',
    'invalid-private-value',
  ])('refuses ambiguous or nonlocal input without exposing its value', input => {
    expect(() => studioLocalDatabaseConfig(input)).toThrow('explicit local PostgreSQL URL');
    try { studioLocalDatabaseConfig(input); } catch (error) {
      expect(String(error)).not.toContain(input);
    }
  });
});
