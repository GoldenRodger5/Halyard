import { describe, expect, it } from 'vitest';
import {
  assertPublishingOn,
  PublishingSwitchOff,
  readGenerationSwitch,
  readPublishingSwitch,
  type SwitchDb,
} from './switches.js';

const dbReturning = (rows: unknown[]): SwitchDb & { sql: string[] } => {
  const sql: string[] = [];
  return {
    sql,
    query: async (text: string) => {
      sql.push(text);
      return { rows };
    },
  };
};

describe('publishing switch', () => {
  it('reads the settings row the worker reads', async () => {
    const db = dbReturning([{ publishing_enabled: true, publishing_disabled_reason: null }]);
    await readPublishingSwitch(db);
    expect(db.sql).toEqual([
      'select publishing_enabled, publishing_disabled_reason from settings where id = true',
    ]);
  });

  it('is on only for an explicit true', async () => {
    expect((await readPublishingSwitch(dbReturning([{ publishing_enabled: true }]))).enabled).toBe(true);
    expect((await readPublishingSwitch(dbReturning([{ publishing_enabled: false }]))).enabled).toBe(false);
    expect((await readPublishingSwitch(dbReturning([{ publishing_enabled: null }]))).enabled).toBe(false);
  });

  it('is off when the settings row is missing', async () => {
    expect((await readPublishingSwitch(dbReturning([]))).enabled).toBe(false);
  });

  it('assertPublishingOn refuses when off, and carries the reason', async () => {
    const db = dbReturning([{ publishing_enabled: false, publishing_disabled_reason: 'owner hold' }]);
    await expect(assertPublishingOn(db)).rejects.toBeInstanceOf(PublishingSwitchOff);
    await expect(assertPublishingOn(db)).rejects.toThrow(/owner hold/);
  });

  it('assertPublishingOn refuses when the read fails (fails closed)', async () => {
    const db: SwitchDb = {
      query: async () => {
        throw new Error('connection refused');
      },
    };
    await expect(assertPublishingOn(db)).rejects.toThrow(/connection refused/);
  });

  it('assertPublishingOn passes when on', async () => {
    await expect(assertPublishingOn(dbReturning([{ publishing_enabled: true }]))).resolves.toBeUndefined();
  });
});

describe('generation switch', () => {
  it('is on only for an explicit true', async () => {
    expect(await readGenerationSwitch(dbReturning([{ generation_enabled: true }]))).toBe(true);
    expect(await readGenerationSwitch(dbReturning([{ generation_enabled: false }]))).toBe(false);
    expect(await readGenerationSwitch(dbReturning([]))).toBe(false);
  });
});
