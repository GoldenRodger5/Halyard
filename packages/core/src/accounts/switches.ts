/**
 * The global kill switches, read from the one row that owns them.
 *
 * `settings` has a single row (`id = true`). `publishing_enabled` and
 * `generation_enabled` are the same columns the worker handlers, the studio
 * readiness page and `/master/system` read and write; there is no second flag.
 * Anything that can publish or spend model money outside the worker pipeline
 * (a manual script, a verification replay) reads it through here so that a
 * switch that is OFF is OFF everywhere.
 *
 * Fails closed: a missing row, a false value, or a read error all mean off.
 */

/** The smallest shape of a pg Pool / Client / test double that these helpers need. */
export interface SwitchDb {
  query(sql: string): Promise<{ rows: unknown[] }>;
}

export interface PublishingSwitch {
  enabled: boolean;
  reason: string | null;
}

/** The exact query `publishHandler` has always run. */
export const PUBLISHING_SWITCH_SQL =
  'select publishing_enabled, publishing_disabled_reason from settings where id = true';

export async function readPublishingSwitch(db: SwitchDb): Promise<PublishingSwitch> {
  const result = await db.query(PUBLISHING_SWITCH_SQL);
  const row = result.rows[0] as
    | { publishing_enabled: boolean; publishing_disabled_reason: string | null }
    | undefined;
  return { enabled: row?.publishing_enabled === true, reason: row?.publishing_disabled_reason ?? null };
}

/** Thrown by a manual path that was asked to publish while publishing is off. */
export class PublishingSwitchOff extends Error {
  constructor(readonly reason: string | null) {
    super(
      `Publishing is switched off (settings.publishing_enabled is false${reason ? `: ${reason}` : ''}). ` +
        'This script would send a real post, so it refuses. Turn publishing on deliberately in /master/system, then run it.',
    );
    this.name = 'PublishingSwitchOff';
  }
}

/** Refuse unless publishing is on. Call before opening a token or touching an adapter. */
export async function assertPublishingOn(db: SwitchDb): Promise<void> {
  const state = await readPublishingSwitch(db);
  if (!state.enabled) throw new PublishingSwitchOff(state.reason);
}

export async function readGenerationSwitch(db: SwitchDb): Promise<boolean> {
  const result = await db.query('select generation_enabled from settings where id = true');
  return (result.rows[0] as { generation_enabled: boolean } | undefined)?.generation_enabled === true;
}
