import type pg from 'pg';
export interface PublicationAsset {
  id: string; publicUrl: string; mimeType: string; kind: 'video' | 'audio' | 'image';
  width?: number; height?: number; durationSeconds?: number; altText?: string | null;
}
export interface PublicationAssetRow {
  id: string; public_url: string | null; storage_path: string | null; mime_type: string;
  width: number | null; height: number | null; duration_seconds: string | number | null;
  caption: string | null; alt_text: string | null; batch: number;
}
/** One exact ordered selection for review and execution; never omit a missing slot. */
export async function publicationAssets(client: Pick<pg.Pool, 'query'>, renderIds: string[], attachedIds: string[]): Promise<{ assets: PublicationAsset[]; stored: PublicationAssetRow[] }> {
  if (!renderIds.length && !attachedIds.length) return { assets: [], stored: [] };
  const { rows } = await client.query<PublicationAssetRow>(`
    with wanted as (
      select 0 as batch, x.position, r.output_asset_id as asset_id
        from unnest($1::uuid[]) with ordinality as x(id,position)
        left join renders r on r.id=x.id
      union all
      select 1 as batch, x.position, x.id as asset_id
        from unnest($2::uuid[]) with ordinality as x(id,position)
    )
    select a.id,a.public_url,a.storage_path,a.mime_type,a.width,a.height,
           a.duration_seconds,a.caption,a.alt_text,w.batch
      from wanted w left join assets a on a.id=w.asset_id and a.archived_at is null
     order by w.batch,w.position`, [renderIds, attachedIds]);
  if (rows.length !== renderIds.length + attachedIds.length || rows.some(r=>!r.id || !r.mime_type)) throw new Error('Publication media is missing or archived; rebuild the exact review.');
  return { stored: rows, assets: rows.map(row => ({ id: row.id, publicUrl: row.public_url ?? '', mimeType: row.mime_type,
    kind: row.mime_type.startsWith('video') ? 'video' : row.mime_type.startsWith('audio') ? 'audio' : 'image',
    width: row.width ?? undefined, height: row.height ?? undefined,
    durationSeconds: row.duration_seconds ? Number(row.duration_seconds) : undefined,
    altText: row.batch === 0 ? row.caption : row.alt_text ?? row.caption,
  })) };
}
