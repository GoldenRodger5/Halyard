import { notFound } from 'next/navigation';
import { one } from '@/lib/db';
import { makerReady } from '@/lib/creator/maker';
import { readPiece } from '@/lib/creator/store';
import { PieceView } from '../../PieceView';

export const dynamic = 'force-dynamic';

export default async function PiecePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const piece = /^[0-9a-f-]{36}$/.test(id) ? await readPiece(id) : null;
  if (!piece) notFound();
  const [ready, control] = await Promise.all([makerReady(), one<{ mode: string }>('select mode from publishing_control')]);
  return <PieceView key={piece.versions[0]!.id} piece={piece} ready={ready} sends={control?.mode === 'manage'} />;
}
